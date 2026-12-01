// Teste v685: calendário removido do topo (sem #hojeTop e sem #calModal): node topo685-test.mjs <pasta> <capturas>
import { chromium } from "playwright-core"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const D = path.resolve(process.argv[2]), SHOT = process.argv[3];
const srv = http.createServer((q, r) => { let f = path.join(D, q.url.split("?")[0]); if (f.endsWith("/")) f += "index.html"; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (/\.(html|js)$/.test(f)) b = Buffer.from(b.toString().replace(/apiKey:\s*"[^"]*"/g, 'apiKey:"COLE_"').replace(/login:\s*\{\s*email:[^}]*\}/g, "login: null"));
  r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); r.end(b); }).listen(0);
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const res = []; const ok = (n, c, x = "") => res.push((c ? "OK   " : "FALHA ") + n + (x ? "  → " + x : ""));
const d0 = new Date(); const dt = n => { const d = new Date(d0); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const ps = [{ id: "p0", name: "Iogurte teste", barcode: "7890000000001", quantity: "1", expiry: dt(1), category: "Perecíveis", createdAt: Date.now(), addedBy: "T" }];
const ctx = await br.newContext({ viewport: { width: 380, height: 800 }, hasTouch: true, isMobile: true });
await ctx.addInitScript(([ps]) => { if (localStorage.getItem("s")) return; localStorage.setItem("s", "1"); localStorage.setItem("validamais-dica-deslizar", "1"); localStorage.setItem("validamais-dica-scrub", "1"); localStorage.setItem("validamais-operador", JSON.stringify("Ronaldo Silva")); localStorage.setItem("validamais-perfil", "Perecíveis"); localStorage.setItem("validamais-produtos-v1", JSON.stringify(ps)); }, [ps]);
const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(4000);
ok("topo sem #hojeTop", await pg.evaluate(() => !document.querySelector("#hojeTop")));
ok("sem calendário (#calModal) no app", await pg.evaluate(() => !document.querySelector("#calModal")));
ok("cabeçalho mantém a marca e o menu ⋮", await pg.evaluate(() => { const h = document.querySelector("header"), b = document.getElementById("moreBtn"); return !!h && !!b && b.checkVisibility(); }));
await pg.screenshot({ path: SHOT + "/v685_topo.png" });
await pg.tap("#moreBtn"); await pg.waitForTimeout(400);
ok("menu ⋮ continua abrindo", await pg.evaluate(() => { const m = document.getElementById("moreMenu"); return !!m && !m.classList.contains("hidden"); }));
ok("sem erros de JS", errs.length === 0, errs.join("|"));
console.log(res.join("\n")); await br.close(); srv.close();
