// Monta vetor/vetor-v<VERSAO>.html e vetor/artefato.html (arquivo único, funciona offline) a partir de:
//   app.html                              — interface + separação de cores + exportação SVG
//   editor.html/.css/.js                  — editor vetorial (caneta, formas, pincéis, camadas…)
//   node_modules/esm-potrace-wasm         — Potrace compilado em WebAssembly (GPL-2.0), embutido no HTML
//   node_modules/paper                    — Paper.js (MIT), motor do editor
// Uso: npm run build:vetor
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const versao = readFileSync(join(here, "VERSAO"), "utf8").trim();

let potrace = readFileSync(join(root, "node_modules/esm-potrace-wasm/dist/index.js"), "utf8");
const exp = "export{z as potrace,Z as init};";
if (!potrace.includes(exp)) throw new Error("esm-potrace-wasm mudou: confira o export no fim de dist/index.js");
potrace = potrace.replace(exp, "window.potrace=z;window.potraceInit=Z;");
if (/<\/script/i.test(potrace)) throw new Error("o Potrace contém </script>");

let paperJs = readFileSync(join(root, "node_modules/paper/dist/paper-core.min.js"), "utf8");
if (/<\/script/i.test(paperJs)) throw new Error("o Paper.js contém </script>");
const part = (f) => readFileSync(join(here, f), "utf8");

const html = readFileSync(join(here, "app.html"), "utf8")
  .replace("<!--EDITOR_CSS-->", () => part("editor.css"))
  .replace("<!--EDITOR_HTML-->", () => part("editor.html"))
  .replace("<!--EDITOR_JS-->", () => part("editor.js"))
  .replace("<!--PAPER-->", () => `<script>/* Paper.js v0.12.18 (MIT) */\n${paperJs}\n</script>`)
  .replaceAll("{{VERSAO}}", versao)
  .replace("<!--POTRACE-->", () => `<script>/* Potrace (GPL-2.0) via esm-potrace-wasm */\n${potrace}\n</script>`);

for (const f of readdirSync(here)) if (/^vetor-v.*\.html$/.test(f)) unlinkSync(join(here, f));
const out = join(here, `vetor-v${versao}.html`);
writeFileSync(out, html);
writeFileSync(join(here, "artefato.html"), html);
console.log(`ok: ${out} (${(html.length / 1024).toFixed(0)} KB) + artefato.html`);
