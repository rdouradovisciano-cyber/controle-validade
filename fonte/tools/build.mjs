// Uso: node tools/build.mjs [--bump]
//   --bump  incrementa o número da versão (src/version.json) antes de gerar
// Gera dist/: copia src/, escreve js/version.js e version.json, e põe ?v=<seq> nos css/js do index.html.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src"), dist = path.join(root, "dist");
const verFile = path.join(src, "version.json");

const ver = JSON.parse(fs.readFileSync(verFile, "utf8"));
if (process.argv.includes("--bump")) { ver.seq += 1; fs.writeFileSync(verFile, JSON.stringify(ver) + "\n"); }

// data no fuso da loja (BUILD_DATE=AAAA.MM.DD permite fixar, p.ex. em testes)
const hoje = process.env.BUILD_DATE || new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date()).replaceAll("-", ".");
const versao = `${hoje}-${ver.seq}`;

const updates = JSON.parse(fs.readFileSync(path.join(src, "data/updates.json"), "utf8"));
if (process.argv.includes("--bump") && updates[0]) { updates[0].t = new Date().toISOString(); fs.writeFileSync(path.join(src, "data/updates.json"), JSON.stringify(updates)); }   // v855: a hora da versão é a hora real da publicação (não uma hora digitada)
const updatesApp = updates.slice(0, 5);   // v819: o app só mostra as 5 últimas novidades — não carrega o histórico inteiro (116 KB) a cada abertura
const nota = (updates[0] && updates[0].itens && updates[0].itens.length ? updates[0].itens.map(x => "• " + x).join("\n") : "");   // aviso mostra TODOS os itens da novidade, um por linha

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(src, dist, { recursive: true });
fs.rmSync(path.join(dist, "version.json")); // contador interno; o público é o version.json gerado abaixo
fs.rmSync(path.join(dist, "data"), { recursive: true, force: true });

fs.writeFileSync(path.join(dist, "js/version.js"),
  `/* gerado por tools/build.mjs — não editar */\nwindow.APP_VERSION=${JSON.stringify(versao)};\nwindow.UPDATES=${JSON.stringify(updatesApp)};\nwindow.UPDATES_H=${JSON.stringify(updates.slice(0, 20).map((u, i) => ({ v: (parseInt(String(versao).split("-").pop(), 10) || 0) - i, t: u.t, itens: u.itens })))};\n`);
fs.writeFileSync(path.join(dist, "version.json"), JSON.stringify({ versao, nota }) + "\n");

// v819: comprime js/*.js e css/*.css (esbuild, se instalado: npm i esbuild em fonte/). Sem ele, copia como está. Não renomeia nomes globais (scripts clássicos compartilham variáveis).
try {
  if (process.env.NOMIN) throw new Error("NOMIN: sem comprimir (para testes)");
  const esb = await import("esbuild"); let antes = 0, depois = 0;
  for (const [dir, loader] of [["js", "js"], ["css", "css"]]) for (const f of fs.readdirSync(path.join(dist, dir))) {
    if (!f.endsWith("." + loader)) continue; const fp = path.join(dist, dir, f), t = fs.readFileSync(fp, "utf8");
    const r = await esb.transform(t, { loader, minify: true, legalComments: "none", charset: "utf8" }); antes += t.length; depois += r.code.length; fs.writeFileSync(fp, r.code); }
  console.log("minificado:", Math.round(antes / 1024) + " KB →", Math.round(depois / 1024) + " KB");
} catch (e) { console.log("sem esbuild: arquivos sem comprimir (" + (e.code || e.message) + ")"); }

const htmlF = path.join(dist, "index.html");
let html = fs.readFileSync(htmlF, "utf8");
html = html.replace(/(href|src)="((?:css|js)\/[^"?]+)"/g, (_, a, f) => `${a}="${f}?v=${ver.seq}"`);
// compatibilidade: aparelhos com a versão antiga (até 2026.10.13-147) procuram esta linha no index.html para avisar da atualização
html = html.replace("</head>", `<!-- const APP_VERSION = "${versao}" -->\n</head>`);
fs.writeFileSync(htmlF, html);

console.log("build ok:", versao, "→", path.relative(root, dist));
