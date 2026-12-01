import fs from "node:fs";
const p = "tools/lista-int-fonte.txt";
let s = fs.readFileSync(p, "utf8").replace(/\r/g, "");
// page markers: "Folha 2", "Folha 5 (e 6)" — break before the following 6-digit code
s = s.replace(/Folha\s*([2-6])\s*(?=\()/g, "FOLHA$1 ")
     .replace(/Folha\s*([2-6])(?=\d{6})/g, "FOLHA$1\n")
     .replace(/(\)\s*)(?=\d{6})/g, "$1\n")
     .replace(/FOLHA[2-6](\s*\(e\s*6\))?/g, "");
const re = /(\d{6})\s*-\s*/g;
const out = [];
let m, prev = null, prevEnd = 0;
while ((m = re.exec(s))) {
  if (prev) {
    const desc = s.slice(prevEnd, m.index).trim().replace(/\s+/g, " ");
    if (desc) out.push({ c: prev, t: desc });
  }
  prev = m[1]; prevEnd = m.index + m[0].length;
}
if (prev) {
  const desc = s.slice(prevEnd).trim().replace(/\s+/g, " ");
  if (desc) out.push({ c: prev, t: desc });
}
fs.writeFileSync("tools/lista-int-json.json", JSON.stringify(out, null, 1) + "\n");
console.log("entradas:", out.length, "codigos unicos:", new Set(out.map(x => x.c)).size, "descricoes unicas:", new Set(out.map(x => x.t)).size);
console.log(out.map((x, i) => `${i + 1}. ${x.c}|${x.t}`).join("\n"));
