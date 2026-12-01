import fs from "node:fs";
const KEY = "AIzaSyD_fpeoZG7FdJi8q_Zn-IeaDeWe0arrkLs";
const BASE = "https://firestore.googleapis.com/v1/projects/validade-908fe/databases/(default)/documents/products";
const rep = JSON.parse(fs.readFileSync("tools/lista-int-match.json", "utf8"));
const alvos = rep.chosen.filter(x => x.status === "GRAVAR" || x.status.startsWith("ATUALIZAR"));
const feitos = [], erros = [];
for (const x of alvos) {
  for (const id of x.ids) {
    const url = `${BASE}/${id}?key=${KEY}&updateMask.fieldPaths=codigo_doacao`;
    const r = await fetch(url, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ fields: { codigo_doacao: { stringValue: x.c } } }) });
    const t = await r.text();
    if (r.ok) feitos.push({ c: x.c, produto: x.produto, id, antes: x.status.startsWith("ATUALIZAR") ? x.status.slice(10, -1) : "" });
    else erros.push({ c: x.c, produto: x.produto, id, status: r.status, body: t.slice(0, 300) });
  }
}
fs.writeFileSync("tools/lista-int-gravado.json", JSON.stringify({ em: new Date().toISOString(), feitos, erros }, null, 2) + "\n");
console.log(JSON.stringify({ gravados: feitos.length, erros: erros.length, feitos }, null, 2));
