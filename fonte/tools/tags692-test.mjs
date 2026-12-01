// Teste v653: cód. interno ao lado do EAN no cartão aberto: node interno653-test.mjs <pasta> <capturas>
import { chromium } from "playwright-core"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const D = path.resolve(process.argv[2]), SHOT = process.argv[3];
const srv = http.createServer((q, r) => { let f = path.join(D, q.url.split("?")[0]); if (f.endsWith("/")) f += "index.html"; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (/\.(html|js)$/.test(f)) b = Buffer.from(b.toString().replace(/apiKey:\s*"[^"]*"/g, 'apiKey:"COLE_"').replace(/login:\s*\{\s*email:[^}]*\}/g, "login: null"));
  r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); r.end(b); }).listen(0);
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const res = []; const ok = (n, c, x = "") => res.push((c ? "OK   " : "FALHA ") + n + (x ? "  → " + x : ""));
const d0 = new Date(); const dt = n => { const d = new Date(d0); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const mk = (id, name, bc, di, n) => ({ id, name, barcode: bc, ...(di ? { codigo_doacao: di } : {}), quantity: "1", expiry: dt(n), category: "Perecíveis", createdAt: Date.now(), addedBy: "T" });
const ps = [mk("p0", "Produto sem interno", "7890000000001", "", 1), mk("p1", "Produto com interno", "7890000000002", "88", 2)];
const ctx = await br.newContext({ viewport: { width: 380, height: 800 }, hasTouch: true, isMobile: true });
await ctx.addInitScript(([ps]) => { if (localStorage.getItem("s")) return; localStorage.setItem("s", "1"); localStorage.setItem("validamais-dica-deslizar", "1"); localStorage.setItem("validamais-dica-scrub", "1"); localStorage.setItem("validamais-operador", JSON.stringify("Ronaldo Silva")); localStorage.setItem("validamais-perfil", "Perecíveis"); localStorage.setItem("validamais-produtos-v1", JSON.stringify(ps)); }, [ps]);
const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(4000);
const abre = id => pg.evaluate(id => { const a = document.querySelector(`#list .pitem[data-id="${id}"]`); if (a && !a.classList.contains("open")) a.querySelector(".pi-main").click(); }, id);
await pg.waitForSelector("#list .pitem", { timeout: 20000 }); await pg.waitForTimeout(800);
await pg.screenshot({ path: SHOT + "/v680_lista.png" });
await pg.evaluate(() => { const id = document.querySelector("#list .pitem").dataset.id; localStorage.setItem("validamais-notas", JSON.stringify({ [id]: { t: "Etiqueta manual", por: "Ronaldo", em: Date.now(), l: [{ t: "Etiqueta manual", por: "Ronaldo", em: Date.now() }, { t: "Rebaixa feita", por: "Ronaldo", em: Date.now() }] } })); }); await pg.reload(); await pg.waitForSelector("#list .pitem", { timeout: 20000 }); await pg.waitForTimeout(800);
const ts = await pg.evaluate(() => [...document.querySelectorAll("#list .pi-tags .pi-tag")].map(e => ({ n: e.dataset.tagnome, w: Math.round(e.getBoundingClientRect().width), b: getComputedStyle(e.querySelector("b")).display })));
ok("etiquetas da lista só ícone e pequenas", ts.length > 0 && ts.every(x => x.b === "none" && x.w <= 34), JSON.stringify(ts));
if (ts.length) { await pg.tap('#list .pi-tags .pi-tag'); await pg.waitForTimeout(300); ok("tocar no ícone mostra o nome", (await pg.evaluate(() => document.body.innerText)).includes(ts[0].n)); }
await pg.screenshot({ path: SHOT + "/v692.png" });
ok("sem erros de JS", errs.length === 0, errs.join("|"));
console.log(res.join("\n")); await br.close(); srv.close();
