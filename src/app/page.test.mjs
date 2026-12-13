import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import Module from "node:module";
import { fileURLToPath } from "node:url";
import { afterEach, test } from "node:test";
import ts from "typescript";

const filename = fileURLToPath(new URL("./page.tsx", import.meta.url));
const compile = (source) => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const compiled = compile(await readFile(filename, "utf8"));
const dependencies = {};
for (const name of ["flower-assistant", "landing-copy"]) {
    const loaded = new Module(filename);
    loaded._compile(compile(await readFile(new URL(`../lib/${name}.ts`, import.meta.url), "utf8")), filename);
    dependencies[`@/lib/${name}`] = loaded.exports;
}
let dispose;
afterEach(() => dispose?.());
const flush = () => new Promise(setImmediate);

function mount() {
    const hooks = []; let cursor = 0, tree, queued = false, disposed = false;
    const react = {
        useState(initial) {
            const hook = hooks[cursor++] ??= { value: typeof initial === "function" ? initial() : initial };
            return [hook.value, (action) => {
                hook.value = typeof action === "function" ? action(hook.value) : action;
                if (!queued && !disposed) { queued = true; queueMicrotask(() => { queued = false; if (!disposed) render(); }); }
            }];
        },
        useRef(initial) { return (hooks[cursor++] ??= { value: { current: initial } }).value; },
        useEffect() { cursor++; },
    };
    const loaded = new Module(filename);
    loaded.paths = Module._nodeModulePaths(process.cwd());
    const require = loaded.require.bind(loaded);
    loaded.require = (specifier) => {
        if (specifier === "react") return react;
        if (specifier === "@tabler/icons-react") return new Proxy({}, { get: () => () => null });
        if (specifier === "next/link") return () => null;
        if (specifier === "@/components/language-provider") return { useLanguage: () => ({ locale: "ru" }) };
        if (dependencies[specifier]) return dependencies[specifier];
        if (specifier.startsWith("@/") || specifier.endsWith(".css")) return {};
        return require(specifier);
    };
    loaded._compile(`${compiled}\nexports.TestChatDemo = ChatDemo;`, filename);
    function render() { cursor = 0; tree = loaded.exports.TestChatDemo(); }
    function nodes(node) { if (!node || typeof node !== "object") return []; if (Array.isArray(node)) return node.flatMap(nodes); return [node, ...nodes(node.props?.children)]; }
    function text(node) { if (typeof node === "string" || typeof node === "number") return String(node); if (Array.isArray(node)) return node.map(text).join(""); return node?.props ? text(node.props.children) : ""; }
    const find = (predicate) => { const node = nodes(tree).find(predicate); assert.ok(node); return node; };
    dispose = () => { disposed = true; };
    render();
    return {
        prompt(label) { find((node) => node.type === "button" && text(node) === label).props.onClick(); },
        input(value) { find((node) => node.type === "input").props.onChange({ target: { value } }); },
        value: () => find((node) => node.type === "input").props.value,
        submit() { find((node) => node.type === "form").props.onSubmit({ preventDefault() {} }); },
        log: () => text(find((node) => node.props?.role === "log")),
    };
}

test("flower demo answers delivery and payment questions without claiming a real order or payment", async () => {
    const ui = mount();
    ui.prompt("Есть доставка?"); await flush();
    assert.match(ui.log(), /магазин должен подтвердить отдельно/);
    ui.prompt("Как оплатить?"); await flush();
    assert.match(ui.log(), /Онлайн-оплата картой не подключена/);
    assert.doesNotMatch(ui.log(), /Заказ сохранён|Оплата подтверждена/);
});

test("free text uses sample catalog prices, clears the input and handles unknown questions honestly", async () => {
    const ui = mount();
    ui.input("Какие цены?"); await flush(); ui.submit(); await flush();
    assert.equal(ui.value(), "");
    assert.match(ui.log(), /12\s000/);
    assert.match(ui.log(), /пример/);
    const before = ui.log();
    ui.input("   "); await flush(); ui.submit(); await flush();
    assert.equal(ui.log(), before);
    ui.input("Где мой заказ?"); await flush(); ui.submit(); await flush();
    assert.match(ui.log(), /Полный сценарий/);
});
