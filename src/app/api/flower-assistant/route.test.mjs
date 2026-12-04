import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import Module from "node:module";
import { test } from "node:test";
import ts from "typescript";

const compile = (text) => ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const assistant = new Module(import.meta.filename);
assistant._compile(compile(await readFile(new URL("../../../lib/flower-assistant.ts", import.meta.url), "utf8")), import.meta.filename);
let databaseCalls = 0;
const handler = new Module(import.meta.filename);
handler.paths = Module._nodeModulePaths(process.cwd());
const require = handler.require.bind(handler);
handler.require = (name) => {
    if (name === "@/lib/flower-assistant") return assistant.exports;
    if (name === "@/lib/prisma") return { prisma: { flowerOrder: { findUnique() { databaseCalls++; throw Error("Preview must not use storage"); }, create() { databaseCalls++; throw Error("Preview must not store an order"); } } } };
    return require(name);
};
handler._compile(compile(await readFile(new URL("../../../lib/flower-api.ts", import.meta.url), "utf8")), import.meta.filename);
const send = (body) => handler.exports.handleFlowerAssistantRequest(new Request("https://floral.example/api/flower-assistant", { method: "POST", body: JSON.stringify(body) }));

test("the entire public demo completes in three languages without storage, payment or a fabricated order ID", async () => {
    for (const locale of ["ru", "kk", "en"]) {
        const body = { locale, step: "occasion", draft: { ...assistant.exports.emptyFlowerOrder }, preview: true, idempotencyKey: "11111111-1111-4111-8111-111111111111" };
        let result;
        for (const message of ["День рождения", "1", "15000", "Завтра после 15:00", "Тестовый получатель", "+70000000000", "Тестовый адрес 10", "1", "Подтверждаю"]) {
            const response = await send({ ...body, message });
            assert.equal(response.status, 200);
            result = await response.json();
            body.step = result.step; body.draft = result.draft;
        }
        assert.equal(result.step, "complete", locale);
        assert.equal(result.orderId, undefined);
        assert.equal(result.reply, assistant.exports.flowerText(locale, "preview-complete"));
    }
    assert.equal(databaseCalls, 0);
});

test("public demo still requires an explicit confirmation and validates preview mode", async () => {
    const body = { locale: "ru", step: "confirm", draft: { ...assistant.exports.emptyFlowerOrder }, preview: true, idempotencyKey: "11111111-1111-4111-8111-111111111111", message: "пока не подтверждаю" };
    assert.equal((await (await send(body)).json()).step, "confirm");
    assert.equal((await send({ ...body, preview: "false" })).status, 400);
    assert.equal(databaseCalls, 0);
});
