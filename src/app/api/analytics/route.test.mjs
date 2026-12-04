import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import Module from "node:module";
import { test } from "node:test";
import ts from "typescript";

function load(source, context) {
    const loaded = new Module(import.meta.filename);
    loaded.paths = Module._nodeModulePaths(process.cwd());
    const require = loaded.require.bind(loaded);
    loaded.require = (name) => name === "@/lib/supabase/server" ? { createSupabaseServerClient: async () => context.client } : require(name);
    loaded._compile(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, import.meta.filename);
    return loaded.exports;
}
const analyticsSource = await readFile(new URL("./route.ts", import.meta.url), "utf8");
const feedbackSource = await readFile(new URL("../feedback/route.ts", import.meta.url), "utf8");
function setup() {
    const calls = [];
    const result = { data: null, error: null };
    const query = Object.fromEntries(["select","eq","upsert"].map((name) => [name, (...args) => { calls.push([name, ...args]); return query; }]));
    query.maybeSingle = async () => result;
    query.then = (resolve) => Promise.resolve(result).then(resolve);
    const context = { client: { auth: { getUser: async () => ({ data: { user: { id: "verified-owner" } }, error: null }) },
        rpc: async (...args) => { calls.push(["rpc",...args]); return result; }, from: (name) => { calls.push(["from",name]); return query; } } };
    return { context, calls, result, analytics: load(analyticsSource, context), feedback: load(feedbackSource, context) };
}
function post(body, origin = "https://floral.example") {
    return new Request("https://floral.example/api/feedback", { method: "POST", headers: { origin, "Content-Type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });
}

test("analytics requires a verified session, accepts only bounded periods and never accepts an owner from the request", async () => {
    const s = setup();
    assert.equal((await s.analytics.GET(new Request("https://floral.example/api/analytics?days=365"))).status, 400);
    assert.deepEqual(s.calls, []);
    s.result.data = { orders: 3 };
    const response = await s.analytics.GET(new Request("https://floral.example/api/analytics?days=7&owner_id=victim"));
    assert.deepEqual(s.calls, [["rpc", "business_activity", { requested_days: 7 }]]);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    assert.deepEqual(await response.json(), { orders: 3 });
    s.context.client.auth.getUser = async () => ({ data: { user: null }, error: null });
    assert.equal((await s.analytics.GET(new Request("https://floral.example/api/analytics"))).status, 401);
    s.context.client = null;
    assert.equal((await s.analytics.GET(new Request("https://floral.example/api/analytics"))).status, 503);
});

test("feedback validates origin, session, rating and length before saving only under the verified owner", async () => {
    const s = setup();
    assert.equal((await s.feedback.POST(post({ rating: 5, comment: "A helpful product" }, "https://other.example"))).status, 403);
    for (const body of [{ rating: 0, comment: "A helpful product" }, { rating: 3.5, comment: "A helpful product" }, { rating: 5, comment: "short" }, { rating: 5, comment: "x".repeat(2001) }, "{broken"]) {
        assert.equal((await s.feedback.POST(post(body))).status, 400);
    }
    assert.deepEqual(s.calls, []);
    const response = await s.feedback.POST(post({ rating: 4, comment: "  A helpful product  ", owner_id: "victim", created_at: "forged" }));
    assert.equal(response.status, 200);
    assert.deepEqual(s.calls, [["from","product_feedback"],["upsert",{ owner_id: "verified-owner", rating: 4, comment: "A helpful product" },{ onConflict: "owner_id" }]]);
    s.result.error = { code: "database_error" };
    assert.equal((await s.feedback.POST(post({ rating: 4, comment: "A helpful product" }))).status, 503);
    s.context.client.auth.getUser = async () => ({ data: { user: null }, error: null });
    assert.equal((await s.feedback.GET()).status, 401);
});
