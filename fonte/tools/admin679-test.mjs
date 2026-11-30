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
const run = async (nome, perfil) => { const ctx = await br.newContext({ viewport: { width: 380, height: 800 }, hasTouch: true });
  await ctx.addInitScript(([n, p]) => { if (localStorage.getItem("s")) return; localStorage.setItem("s", "1"); localStorage.setItem("validamais-dica-deslizar", "1"); localStorage.setItem("validamais-dica-scrub", "1"); localStorage.setItem("validamais-operador", JSON.stringify(n)); localStorage.setItem("validamais-perfil", p); }, [nome, perfil]);
  const pg = await ctx.newPage(); await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(3500);
  const r = await pg.evaluate(() => ({ perfil: localStorage.getItem("validamais-perfil"), escolha: !!document.getElementById("perfilBg"), admOp: !!document.querySelector('#perfilBg [data-p="Admin"]') })); await ctx.close(); return r; };
let r = await run("Renato Dourado", "Admin"); ok("Renato continua Admin (sem tela de escolha)", r.perfil === "Admin" && !r.escolha, JSON.stringify(r));
r = await run("Rodolfo", "Admin"); ok("Admin em outro nome volta a perguntar FLV/Perecíveis, sem opção Admin", r.escolha && !r.admOp, JSON.stringify(r));
r = await run("Rodolfo", "FLV"); ok("FLV de outro nome segue normal", r.perfil === "FLV" && !r.escolha, JSON.stringify(r));
console.log(res.join("\n")); await br.close(); srv.close();
