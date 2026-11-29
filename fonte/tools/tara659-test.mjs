// Teste v659: 3 TARAs mais usadas na Doação (FLV): node tara659-test.mjs <pasta> <capturas>
import { chromium } from "playwright-core"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const D = path.resolve(process.argv[2]), SHOT = process.argv[3];
const srv = http.createServer((q, r) => { let f = path.join(D, q.url.split("?")[0]); if (f.endsWith("/")) f += "index.html"; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (/\.(html|js)$/.test(f)) b = Buffer.from(b.toString().replace(/apiKey:\s*"[^"]*"/g, 'apiKey:"COLE_"').replace(/login:\s*\{\s*email:[^}]*\}/g, "login: null"));
  r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); r.end(b); }).listen(0);
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const res = []; const ok = (n, c, x = "") => res.push((c ? "OK   " : "FALHA ") + n + (x ? "  → " + x : ""));
const ctx = await br.newContext({ viewport: { width: 411, height: 860 }, hasTouch: true });
await ctx.addInitScript(() => { if (localStorage.getItem("s")) return; localStorage.setItem("s", "1"); localStorage.setItem("validamais-dica-deslizar", "1"); localStorage.setItem("validamais-dica-scrub", "1"); localStorage.setItem("validamais-operador", JSON.stringify("Ronaldo Silva")); localStorage.setItem("validamais-perfil", "FLV"); });
const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(4000);
await pg.evaluate(() => document.getElementById("tbDoacao").click()); await pg.waitForTimeout(800);
const abreProd = async () => { await pg.evaluate(() => { const b = document.getElementById("dAddItem"); if (b && b.offsetParent) b.click(); }); await pg.waitForTimeout(300);
  await pg.fill("#dBusca", "Banana"); await pg.waitForTimeout(400); await pg.evaluate(() => { const s = document.querySelector("#dSug button, #dSug [data-n], #dSug li, #dSug .sug"); if (s) s.click(); }); await pg.waitForTimeout(500); };
await abreProd();
const chips = () => pg.evaluate(() => [...document.querySelectorAll("#tOpc .tpc")].map(b => b.innerText.trim() + (b.classList.contains("on") ? "*" : "")));
let c = await chips(); ok("aparecem 3 botões de TARA fixos: 2, 4 e 6 kg (2 marcado)", c.join("|") === "2 kg*|4 kg|6 kg", c.join("|"));
await pg.screenshot({ path: SHOT + "/t659_a.png" });
await pg.evaluate(() => document.querySelector('#tOpc [data-tara="4"]').click()); await pg.waitForTimeout(300);
c = await chips(); ok("tocar em 4 kg troca a TARA", c.join("|") === "2 kg|4 kg*|6 kg" && (await pg.evaluate(() => document.getElementById("tCx").innerText.trim())) === "TARA", c.join("|"));
ok("a escolha fica guardada", await pg.evaluate(() => JSON.parse(localStorage.getItem("validamais-tara")).kg === 4));
// aprende com o uso: simula 4 lançamentos com TARA de 1,5
await pg.evaluate(() => localStorage.setItem("validamais-tara-uso", JSON.stringify({ "1.5": 4, "3": 1 })));
await pg.evaluate(() => localStorage.setItem("validamais-tara", JSON.stringify({ kg: 2 })));
await pg.reload(); await pg.waitForTimeout(3500); await pg.evaluate(() => document.getElementById("tbDoacao").click()); await pg.waitForTimeout(800); await abreProd();
c = await chips(); ok("os botões continuam 2, 4 e 6 (não mudam com o uso)", c.map(x => x.replace("*", "")).join("|") === "2 kg|4 kg|6 kg", c.join("|"));
// v661: TARA desligada sem querer (0) → dá para ligar de novo
await pg.evaluate(() => { localStorage.setItem("validamais-tara", JSON.stringify({ kg: 0 })); localStorage.removeItem("validamais-tara-uso"); });
await pg.reload(); await pg.waitForTimeout(3500); await pg.evaluate(() => document.getElementById("tbDoacao").click()); await pg.waitForTimeout(800); await abreProd();
ok("TARA desligada: a linha continua visível com os botões", await pg.evaluate(() => { const r = document.getElementById("dTara"); return !r.classList.contains("hidden") && r.querySelectorAll(".tpc").length === 3 && /desligada/i.test(document.getElementById("dLiq").innerText); }));
await pg.screenshot({ path: SHOT + "/t659_off.png" });
await pg.evaluate(() => document.querySelector('#tOpc [data-tara="2"]').click()); await pg.waitForTimeout(300);
ok("tocar em 2 kg liga a TARA de novo", await pg.evaluate(() => JSON.parse(localStorage.getItem("validamais-tara")).kg === 2 && !!document.querySelector("#tOpc .tpc.on")));
await pg.evaluate(() => document.querySelector('#tOpc [data-tara="2"]').click()); await pg.waitForTimeout(300);
ok("tocar de novo no balão ligado pesa sem TARA", await pg.evaluate(() => !document.querySelector("#tOpc .tpc.on") && /Sem TARA/.test(document.getElementById("dLiq").innerText)));
await pg.screenshot({ path: SHOT + "/t659_sem.png" });
await pg.evaluate(() => document.querySelector('#tOpc [data-tara="2"]').click()); await pg.waitForTimeout(300);
ok("e mais um toque volta com TARA", await pg.evaluate(() => !!document.querySelector("#tOpc .tpc.on")));
ok("sem erros de JS", errs.length === 0, errs.join(" | "));
console.log(res.join("\n")); await br.close(); srv.close();
