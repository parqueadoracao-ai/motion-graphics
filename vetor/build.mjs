// Monta vetor/vetor-v<VERSAO>.html e vetor/artefato.html (arquivo único, funciona offline) a partir de:
//   app.html                              — interface + separação de cores + exportação SVG
//   node_modules/esm-potrace-wasm         — Potrace compilado em WebAssembly (GPL-2.0), embutido no HTML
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

const html = readFileSync(join(here, "app.html"), "utf8")
  .replaceAll("{{VERSAO}}", versao)
  .replace("<!--POTRACE-->", () => `<script>/* Potrace (GPL-2.0) via esm-potrace-wasm */\n${potrace}\n</script>`);

for (const f of readdirSync(here)) if (/^vetor-v.*\.html$/.test(f)) unlinkSync(join(here, f));
const out = join(here, `vetor-v${versao}.html`);
writeFileSync(out, html);
writeFileSync(join(here, "artefato.html"), html);
console.log(`ok: ${out} (${(html.length / 1024).toFixed(0)} KB) + artefato.html`);
