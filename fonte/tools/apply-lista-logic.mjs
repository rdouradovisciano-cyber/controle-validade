import fs from "node:fs";
const p = "src/js/app.js";
let s = fs.readFileSync(p, "utf8");
const ini = s.indexOf("const lkey = s =>");
const fim = s.indexOf("const ST_NOME =");
if (ini < 0 || fim < 0 || fim <= ini) throw new Error("marcadores da lógica da lista não encontrados");
const bloco = `const lkey = s => norm(s || "").replace(/[^a-z0-9]+/g, " ").trim();
const lcompact = s => lkey(s).replace(/\\s/g, "").replace(/1\\.0/g, "1").replace(/1,/g, "1").replace(/unidade/g, "unid").replace(/kgkg/g, "kg").replace(/gg/g, "g");
const LISTA_ENT = LISTA_INT.split("\\n").filter(Boolean).map(l => { const [c, t] = l.split("|"); return { c, t, k: lkey(t), ck: lcompact(t) }; });
const LISTA_DESC = new Map(), LISTA_COD = new Map();
LISTA_ENT.forEach(e => { (LISTA_DESC.get(e.k) || LISTA_DESC.set(e.k, []).get(e.k)).push(e); (LISTA_COD.get(e.c) || LISTA_COD.set(e.c, []).get(e.c)).push(e); });
function listaIntCalc() {   // compara a lista do sistema com os cadastros; devolve gravar/corrigir/já certos/skip/faltaram
  const grupos = cadGroups(), porK = new Map(), porC = new Map();
  grupos.forEach(g => { const k = lkey(g.name), ck = lcompact(g.name); (porK.get(k) || porK.set(k, []).get(k)).push(g); (porC.get(ck) || porC.set(ck, []).get(ck)).push(g); });
  const ok = [], trocar = [], ja = [], pula = [], faltam = [];
  LISTA_ENT.forEach(e => {
    let hits = porK.get(e.k) || [], como = "exato";
    if (!hits.length) { const cs = porC.get(e.ck) || []; if (cs.length === 1) { hits = cs; como = "compacto"; } }
    if (!hits.length) { faltam.push(e); return; }
    if (hits.length > 1) { pula.push({ e, m: "esta descrição aparece em mais de um cadastro" }); return; }
    if ((LISTA_COD.get(e.c) || []).length > 1) { pula.push({ e, m: "o código " + e.c + " aparece mais de uma vez na lista" }); return; }
    if ((LISTA_DESC.get(e.k) || []).length > 1) { pula.push({ e, m: "esta descrição aparece mais de uma vez na lista" }); return; }
    const g = hits[0], dono = products.find(x => String(x.codigo_doacao || "").trim().toUpperCase() === e.c && !sameProd(x, g.p));
    if (dono) { pula.push({ e, m: "o código " + e.c + " já é de «" + dono.name + "»" }); return; }
    const atual = String(g.don || "").trim().toUpperCase(), item = { e, g, c: e.c, como };
    if (!atual) ok.push(item); else if (atual === e.c) ja.push(item); else trocar.push({ ...item, antes: atual });
  });
  const ord = (a, b) => a.g.name.localeCompare(b.g.name, "pt-BR");
  ok.sort(ord); trocar.sort(ord); ja.sort(ord); pula.sort((a, b) => a.e.t.localeCompare(b.e.t, "pt-BR")); faltam.sort((a, b) => a.t.localeCompare(b.t, "pt-BR"));
  return { ok, trocar, ja, pula, faltam };
}
const LINT_LOG = "validamais-interno-lista";
function listaIntAbrir(repinta) {
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "lintModal";
  const lin = (nome, cod, extra) => \`<div class="shrow"><span><b>\${esc(nome)}</b>\${extra ? \`<br><small class="note">\${esc(extra)}</small>\` : ""}</span><span class="shcod">\${esc(cod)}</span></div>\`;
  const fecha = () => { bg.remove(); try { repinta && repinta(); } catch (e) {} };
  const tela = (titulo, corpo, bts) => { bg.innerHTML = \`<section class="sheet" role="dialog" aria-modal="true" aria-label="\${esc(titulo)}"><div class="sheethead"><h2>\${esc(titulo)}</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>\${corpo}<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">\${bts}</div></section>\`; };
  const secao = (titulo, arr, linha) => arr.length ? \`<p class="note"><b>\${titulo} (\${arr.length})</b></p><div class="shit">\${arr.map(linha).join("")}</div>\` : "";
  const pack = x => [x.g.name, x.c, x.e.t];
  const mostraLog = (log, topo) => tela("Relatório da lista do sistema", \`<p class="note">\${topo || ""}Lista do sistema (inventário 01/12/2026, \${LISTA_ENT.length} itens) · \${new Date(log.em).toLocaleString("pt-BR")}</p>
    \${secao("✓ Códigos gravados", log.l || [], x => lin(x[0], x[1], x[2]))}
    \${secao("↻ Códigos corrigidos", log.corr || [], x => lin(x[0], x[1], (x[2] ? x[2] + " · " : "") + "antes " + x[3]))}
    \${secao("= Já estavam certos", log.ja || [], x => lin(x[0], x[1], x[2]))}
    \${secao("Não gravados", log.pula || [], x => \`<div class="shrow"><span><b>\${esc(x[0])}</b><br><small class="note">\${esc(x[1])}</small></span></div>\`)}
    \${secao("Faltaram na lista (sem cadastro)", log.faltam || [], x => \`<div class="shrow"><span><b>\${esc(x[1])}</b><small class="note"> · \${esc(x[0])}</small></span><span class="shcod">\${esc(x[0])}</span></div>\`)}\`, \`<button type="button" class="primary" data-x>Fechar</button>\`);
  if (repinta === "log") { const lg = store.get(LINT_LOG, null); if (lg) { mostraLog(lg); document.body.appendChild(bg); bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); }; } return; }
  const { ok, trocar, ja, pula, faltam } = listaIntCalc();
  tela("Conferir pela lista do sistema", \`<p class="note">Lista do sistema (inventário 01/12/2026): \${LISTA_ENT.length} itens. Confira antes de gravar: o código entra em todos os lotes do produto. O relatório final mostra também o que já estava certo e o que faltou.</p>
    \${secao("Serão gravados", ok, x => lin(x.g.name, x.c, x.e.t))}
    \${secao("Serão corrigidos", trocar, x => lin(x.g.name, x.c, x.e.t + " · antes " + x.antes))}
    \${secao("Já estavam certos", ja, x => lin(x.g.name, x.c, x.e.t))}
    \${secao("Não serão gravados", pula, x => \`<div class="shrow"><span><b>\${esc(x.e.t)}</b><br><small class="note">\${esc(x.m)}</small></span><span class="shcod">\${esc(x.e.c)}</span></div>\`)}
    \${secao("Faltaram na lista (sem cadastro)", faltam, x => \`<div class="shrow"><span><b>\${esc(x.t)}</b></span><span class="shcod">\${esc(x.c)}</span></div>\`)}\`,
    ok.length || trocar.length ? \`<button type="button" class="primary big" data-go>Gravar \${ok.length + trocar.length} \${ok.length + trocar.length === 1 ? "código" : "códigos"}</button><button type="button" class="secondary" data-x>Cancelar</button>\` : \`<button type="button" class="primary" data-x>Fechar</button>\`);
  document.body.appendChild(bg);
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) { fecha(); return; }
    if (e.target.closest("[data-go]")) {
      const feitos = [], corr = [], falhas = pula.map(x => [x.e.t, x.m]);
      ok.forEach(x => { const r = saveCode(x.g.p, "codigo_doacao", x.c); if (r) feitos.push([x.g.name, x.c, x.e.t]); else falhas.push([x.g.name, "o app recusou o código " + x.c]); });
      trocar.forEach(x => { const r = saveCode(x.g.p, "codigo_doacao", x.c); if (r) corr.push([x.g.name, x.c, x.e.t, x.antes]); else falhas.push([x.g.name, "o app recusou o código " + x.c]); });
      const log = { em: Date.now(), l: feitos, corr, ja: ja.map(pack), pula: falhas, faltam: faltam.map(x => [x.c, x.t]) };
      store.set(LINT_LOG, log);
      mostraLog(log, \`\${feitos.length} código(s) gravado(s) e \${corr.length} corrigido(s). \`);
      toast(feitos.length + corr.length + " códigos da lista gravados.");
    } };
}
`;
s = s.slice(0, ini) + bloco + s.slice(fim);
fs.writeFileSync(p, s);
console.log("lógica da lista atualizada");
