import fs from "node:fs";
const KEY = "AIzaSyD_fpeoZG7FdJi8q_Zn-IeaDeWe0arrkLs";
const BASE = "https://firestore.googleapis.com/v1/projects/validade-908fe/databases/(default)/documents/products";
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const lkey = s => norm(s).replace(/[^a-z0-9]+/g, " ").trim();
const compact = s => lkey(s).replace(/\s/g, "").replace(/1\.0/g, "1").replace(/1,/g, "1").replace(/unidade/g, "unid").replace(/kgkg/g, "kg").replace(/gg/g, "g");
const val = f => { if (!f) return ""; if (f.stringValue !== undefined) return f.stringValue; if (f.integerValue !== undefined) return f.integerValue; if (f.booleanValue !== undefined) return f.booleanValue; return ""; };
const docs = [];
let page = null;
while (true) {
  const url = BASE + "?pageSize=1000&key=" + KEY + (page ? "&pageToken=" + encodeURIComponent(page) : "");
  const r = await fetch(url); if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 300));
  const j = await r.json();
  for (const d of j.documents || []) { const p = {}; for (const [k, v] of Object.entries(d.fields || {})) p[k] = val(v); p._id = d.name.split("/").pop(); docs.push(p); }
  page = j.nextPageToken; if (!page) break;
}
const list = JSON.parse(fs.readFileSync("tools/lista-int-json.json", "utf8"));
const groups = new Map(), byCompact = new Map();
for (const p of docs) { if (!p.name) continue; const k = lkey(p.name); if (!groups.has(k)) groups.set(k, { name: p.name, ids: [], don: new Set(), ean: new Set(), plu: new Set(), cat: new Set() }); const g = groups.get(k); g.ids.push(p._id); if (p.codigo_doacao) g.don.add(String(p.codigo_doacao).trim()); if (p.barcode) g.ean.add(String(p.barcode).trim()); if (p.codigo_balanca) g.plu.add(String(p.codigo_balanca).trim()); g.cat.add(p.category || ""); (byCompact.get(compact(p.name)) || byCompact.set(compact(p.name), []).get(compact(p.name))).push(g); }
const found = [], byCode = new Map();
for (const e of list) {
  const k = lkey(e.t), ck = compact(e.t);
  let g = groups.get(k), como = "exato";
  if (!g) { const cg = byCompact.get(ck); if (cg && cg.length === 1) { g = cg[0]; como = "compacto"; } }
  if (g) found.push({ ...e, g, como });
  (byCode.get(e.c) || byCode.set(e.c, []).get(e.c)).push(e.t);
}
const ambig = [...byCode.entries()].filter(([, v]) => v.length > 1);
const dupDesc = new Map(); for (const e of list) (dupDesc.get(lkey(e.t)) || dupDesc.set(lkey(e.t), []).get(lkey(e.t))).push(e.c);
const chosen = [];
for (const x of found) {
  let status;
  if (ambig.some(([c]) => c === x.c)) status = "codigo repetido na lista";
  else if (dupDesc.get(lkey(x.t)).length > 1) status = "descricao repetida na lista";
  else {
    const donos = [...x.g.don].filter(Boolean);
    if (!donos.length) status = "GRAVAR";
    else if (donos.length === 1 && donos[0] === x.c) status = "OK (ja tinha)";
    else status = "ATUALIZAR (de " + donos.join(",") + ")";
  }
  chosen.push({ c: x.c, t: x.t, produto: x.g.name, status, como: x.como, qtd: x.g.ids.length, cats: [...x.g.cat].join("/"), ids: x.g.ids });
}
const missing = list.filter(e => !found.some(x => x.c === e.c && x.t === e.t));
const usedCodes = new Map();
for (const p of docs) if (p.codigo_doacao) (usedCodes.get(String(p.codigo_doacao).trim()) || usedCodes.set(String(p.codigo_doacao).trim(), []).get(String(p.codigo_doacao).trim())).push(p.name);
const ownerConflict = chosen.filter(x => (x.status === "GRAVAR" || x.status.startsWith("ATUALIZAR")) && usedCodes.get(x.c) && usedCodes.get(x.c).some(n => lkey(n) !== lkey(x.produto)));
const dice = (a, b) => { const A = lkey(a).split(" ").filter(Boolean), B = lkey(b).split(" ").filter(Boolean); const sa = new Set(A), sb = new Set(B); let hit = 0; for (const t of sa) if (sb.has(t)) hit++; return 2 * hit / (sa.size + sb.size); };
const sug = missing.map(e => ({ ...e, perto: [...groups.values()].map(g => ({ nome: g.name, score: dice(e.t, g.name) })).filter(x => x.score >= 0.5).sort((a, b) => b.score - a.score).slice(0, 3) }));
const out = { totalProdutos: docs.length, grupos: groups.size, entradasLista: list.length, encontradas: found.length, gravar: chosen.filter(x => x.status === "GRAVAR").length, atualizar: chosen.filter(x => x.status.startsWith("ATUALIZAR")).length, jaOk: chosen.filter(x => x.status === "OK (ja tinha)").length, faltaram: missing.length, codigosRepetidos: ambig, descricoesRepetidas: [...dupDesc.entries()].filter(([, v]) => v.length > 1), ownerConflict: ownerConflict.map(x => ({ ...x, donos: usedCodes.get(x.c) })), chosen, missing: sug };
fs.writeFileSync("tools/lista-int-match.json", JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ ...out, chosen: undefined, missing: undefined }, null, 1));
