/* app.js */
(() => {
"use strict";
if (window.__LOGIN_WAIT) return;
const C = window.VALIDA_CONFIG || {}, V = window.V || {}, fb = C.firebase || {};
const PER = "Perecíveis", FIS = "Fiscal";   // Fiscal de loja: só consulta, vê os cadastros de FLV e Perecíveis juntos
const CATS = ["Ovos","FLV","Padaria","Laticínios","Mercearia","Bebidas","Congelados","Higiene e limpeza","Outros", PER];
// setor escolhido na abertura (sessionStorage): "FLV" (tudo que não é Perecíveis, como sempre foi) ou "Perecíveis" (cadastros e validades próprios)
// perfil do aparelho (escolhido uma vez): "FLV" e "Perecíveis" entram direto e só nesse setor; "Admin" acessa os dois
const PERFIL_K = "validamais-perfil";
let PERFIL_REAL = (() => { try { const s = localStorage.getItem(PERFIL_K); if (s === "Admin" && !ehRenatoReal()) return null;   // v679: Admin só no aparelho do Renato — em outro nome volta a escolher FLV/Perecíveis
  return s === "FLV" || s === PER || s === FIS || s === "Admin" ? s : null; } catch (e) { return null; } })();
// v629: «Ver como usuário normal» — o aparelho continua Admin, mas o app se comporta como o perfil do setor aberto até voltar
const VER_K = "validamais-ver-como";
let VER_COMO = (() => { try { const v = localStorage.getItem(VER_K); return PERFIL_REAL === "Admin" && (v === "FLV" || v === PER || v === FIS) ? v : null; } catch (e) { return null; } })();
let PERFIL = VER_COMO || PERFIL_REAL;   // v928: PERFIL_REAL continua sendo o Admin (para as permissões); PERFIL é o modo de exibição
// v506/v928: o setor aberto segue o perfil — inclusive no «ver como» — e, no Admin, o último setor escolhido
const setorOk = s => s === "FLV" || s === PER || s === FIS ? s : null;
let SETOR = VER_COMO || setorOk(PERFIL_REAL) || (() => { try { return setorOk(localStorage.getItem("validamais-setor-adm")) || setorOk(sessionStorage.getItem("validamais-setor")); } catch (e) { return null; } })() || PER;
const setorDe = p => p.category === PER ? PER : p.category === FIS ? FIS : "FLV";   // Perecíveis tem cadastro próprio; FLV usa o cadastro «FLV» e as demais categorias
const doSetor = p => { const s = setorDe(p); if (SETOR === FIS) return true; if (SETOR === PER) return s === PER; return s === "FLV"; };
let formBip = false;   // o código do produto novo veio do bipe (ou de um produto já cadastrado)
let CATS_VIS, CATSET;   // CATSET = categoria gravada nos cadastros do setor atual
const derivaSetor = () => { CATS_VIS = SETOR === PER ? [PER] : SETOR === FIS ? CATS : CATS.filter(c => c !== PER); CATSET = SETOR === PER ? PER : "FLV"; document.body.dataset.setor = SETOR; document.body.dataset.perfil = PERFIL || ""; };
derivaSetor();
const ADM_L = "validamais-admin-h";
const adminHash = async pin => { const b = new TextEncoder().encode("valida+|" + pin); try { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join(""); } catch (e) { let h = 5381; for (const c of "valida+|" + pin) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return "x" + h; } };
function adminLer() {   // senha (hash) do Admin: nuvem quando houver, senão este aparelho. Devolve {h} ou {erro}
  return new Promise(res => {
    const local = () => { try { return localStorage.getItem(ADM_L) || ""; } catch (e) { return ""; } };
    const ini = Date.now(), tenta = () => {
      if (!cloud) return res({ h: local() });
      const d = window.vmDb && window.vmDb(); if (!d) { if (Date.now() - ini > 6000) return res({ erro: "Sem conexão com a nuvem. Tente de novo." }); return setTimeout(tenta, 250); }
      let fim = false, un = null; const t = setTimeout(() => { if (!fim) { fim = true; try { un && un(); } catch (e) {} res({ erro: "A nuvem não respondeu. Tente de novo." }); } }, 8000);
      un = V.onSnapshot(V.doc(d, "sh_cfg", "admin"), sn => { if (fim) return; fim = true; clearTimeout(t); try { un && un(); } catch (e) {} const h = sn.exists() ? (sn.data().h || "") : ""; try { if (h) localStorage.setItem(ADM_L, h); } catch (e) {} res({ h }); },
        err => { if (fim) return; fim = true; clearTimeout(t); res({ erro: "Não consegui ler a senha na nuvem." }); }); };
    tenta(); });
}
async function adminGravar(h) { try { localStorage.setItem(ADM_L, h); } catch (e) {} const d = window.vmDb && window.vmDb(); if (cloud && d) await V.setDoc(V.doc(d, "sh_cfg", "admin"), { h }); }
function pinModal({ titulo, texto, ok = "Confirmar", dois = false }) {   // devolve a senha digitada ou null
  return new Promise(res => { const bg = document.createElement("div"); bg.className = "askbg"; bg.style.cssText = "position:fixed;inset:0;z-index:2147483000";
    bg.innerHTML = `<div class="ask perfil"><div class="ai">🔐</div><h3>${titulo}</h3><p>${texto}</p><input type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Senha (4 a 8 números)" id="pinA" style="width:100%;text-align:center;font-size:22px;letter-spacing:6px">${dois ? '<input type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Repita a senha" id="pinB" style="width:100%;text-align:center;font-size:22px;letter-spacing:6px;margin-top:8px">' : ""}<p id="pinE" style="color:#ff8f8f;margin:8px 0 0;min-height:18px"></p><div class="arow"><button type="button" class="secondary" data-n>Cancelar</button><button type="button" class="ok" data-o>${ok}</button></div></div>`;
    document.body.appendChild(bg); const a = bg.querySelector("#pinA"); setTimeout(() => a.focus(), 50);
    const go = () => { const v = a.value.trim(); if (!/^\d{4,8}$/.test(v)) { bg.querySelector("#pinE").textContent = "Use de 4 a 8 números."; return; } if (dois && bg.querySelector("#pinB").value.trim() !== v) { bg.querySelector("#pinE").textContent = "As senhas não são iguais."; return; } bg.remove(); res(v); };
    bg.onclick = e => { if (e.target.closest("[data-n]")) { bg.remove(); res(null); } else if (e.target.closest("[data-o]")) go(); };
    bg.onkeydown = e => { if (e.key === "Enter") go(); }; });
}
async function adminSenha(motivo) {   // true se a senha do Admin foi confirmada (ou criada, na primeira vez)
  if (motivo === "Admin" && !ehRenatoReal()) { toast("O acesso Admin é só do Renato."); return false; }   // v679: mesmo com a senha, só o operador Renato vira Admin
  const r = await adminLer(); if (r.erro) { toast(r.erro); return false; }
  if (!r.h) {   // ainda não existe senha de Admin: quem entrar primeiro cria
    const n = await pinModal({ titulo: "Criar senha do Admin", texto: "Esta senha protege o acesso Admin em todos os aparelhos. Guarde-a: só você deve saber.", ok: "Criar senha", dois: true }); if (!n) return false;
    try { await adminGravar(await adminHash(n)); } catch (e) { toast("Não consegui salvar a senha na nuvem."); return false; } toast("Senha do Admin criada."); return true; }
  for (let i = 0; i < 3; i++) { const n = await pinModal({ titulo: "Senha do Admin", texto: motivo === "troca" ? "Para trocar o perfil deste aparelho, digite a senha do Admin." : "Digite a senha do Admin para entrar.", ok: "Entrar" }); if (!n) return false;
    if (await adminHash(n) === r.h) return true; toast("Senha incorreta."); }
  return false;
}
function perfilEscolher(troca, comAdmin) {   // pergunta uma vez qual é o setor deste aparelho
  const bg = document.createElement("div"); bg.className = "askbg"; bg.id = "perfilBg";
  const op = (v, ic, t, s) => `<button type="button" class="perfop${PERFIL === v ? " on" : ""}" data-p="${v}"><span>${ic}</span><b>${t}</b><small>${s}</small></button>`;
  bg.innerHTML = `<div class="ask perfil"><div class="ai">👤</div><h3>${troca ? "Perfil deste aparelho" : "Qual é o seu setor?"}</h3><p>${troca ? "Escolha o novo perfil." : "Você escolhe uma vez e o app abre direto no seu setor."}</p>
    ${op("FLV", "🥬", "FLV", "Hortifruti")}${op(PER, "🧀", "Perecíveis", "Validades e etiquetas")}${op(FIS, "🔎", "Fiscal de loja", "Consulta cadastros e códigos")}${(comAdmin || PERFIL === "Admin") && ehRenatoReal() ? op("Admin", "🛡️", "Admin", "Acesso a todos os setores") : ""}${troca ? '<button type="button" class="secondary" data-x style="margin-top:8px;width:100%">Cancelar</button>' : ""}</div>`;
  const aplica = v => { try { localStorage.setItem(PERFIL_K, v); sessionStorage.removeItem("validamais-setor");
      localStorage.removeItem(VER_K);   // v928: perfil escolhido de verdade nunca herda o modo «ver como»
      if (v !== "Admin") localStorage.removeItem("validamais-setor-adm");   // nem guarda setor de Admin quando o aparelho vira FLV/Perecíveis/Fiscal
    } catch (err) {} location.reload(); };
  let ocupado = false;
  bg.onclick = async e => { if (troca && (e.target === bg || e.target.closest("[data-x]"))) return bg.remove();
    const b = e.target.closest("[data-p]"); if (!b || ocupado) return; const v = b.dataset.p; if (v === PERFIL) return bg.remove();
    ocupado = true;
    try {
      if (v === "Admin" || (troca && PERFIL !== "Admin")) { if (!(await adminSenha(v === "Admin" ? "Admin" : "troca"))) return; }   // Admin e troca de perfil exigem a senha do Admin
      aplica(v);
    } finally { ocupado = false; } };
  document.body.appendChild(bg);
}
if (!PERFIL) perfilEscolher(false);
const $ = id => document.getElementById(id);
const LK = "validamais-produtos-v1", LC = "validamais-ultima-categoria", TK = "validamais-tam";
let calDia = null, calSem = 0;   // v881: calendário (null = hoje, "v" = vencidos, "" = tudo)
let selOn = false; const selIds = new Set();   // v875: seleção para retirada em lote (declarado aqui em cima: o 1º render já usa)
let novoF = false, novoVisto = new Set(), novoIni = false, meuNovo = 0;   // «Últimos lançados»: filtro ligado · lotes que já tocaram o efeito · 1º desenho feito · hora do lote que ESTE aparelho acabou de lançar (declarados aqui em cima: o render() roda cedo)
let catInicial = true;   // v622: o 1º desenho já filtra pelo setor da loja — antes ele pintava "todos" e refazia a lista logo em seguida
const NOVO_MS = 30 * 60 * 1000, NOVO_N = 15;   // «NOVO» fica 30 min no item; o filtro mostra os 15 últimos
const lancMs = p => { const v = p.createdAt; if (v === null) return Date.now(); const n = v && v.toMillis ? v.toMillis() : Number(v); return n > 0 ? n : 0; };   // quando o lote foi lançado (createdAt null = acabou de ser enviado, a nuvem ainda não carimbou)
let fmF = {}, curTab = "Loja", tierF = "", openId = "", pesOpen = "", acaoF = "";   // pesOpen: pesável aberta (só ela mostra «Lançar etiqueta» e «Editar»); pesTipo: atalho de tipo escolhido na aba Pesáveis
const FM_K = "validamais-fm-fav", FM_BAIXA = 10, FM_ALTA = 50;
const FM_G = [
  { k: "v", t: "Vence em", o: [["x", "Vencidos"], ["0", "Hoje"], ["3", "3 dias"], ["7", "7 dias"], ["14", "14 dias"]] },
  { k: "l", t: "Lançado", o: [["h", "Hoje"], ["o", "Ontem"], ["s", "Esta semana"]] },
  { k: "q", t: "Quantidade", o: [["b", "Baixa (até " + FM_BAIXA + ")"], ["a", "Alta (" + FM_ALTA + " ou mais)"]] }
], FM_B = [["m", "Meus lançamentos"], ["f", "Sem foto"], ["c", "Sem código"]];
let fmUsou = "";   // v975: o que a pessoa fez no Filtrar (vai para o histórico do Admin ao fechar)
let fmFav = (() => { try { return JSON.parse(localStorage.getItem(FM_K)) || {}; } catch (e) { return {}; } })(), fmOuve = false, fmSheet = null;
//    // tierF: filtro por faixa de urgência (v/h/a/y); openId: linha de validade aberta
const LOJA = C.loja || "Sam's Club Radial Leste";
const EMPTY_FLV = '<div class="empty"><svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="#9db8a4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 28h44l-5 22a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z"/><path d="M22 28c0-9 4-16 10-16s10 7 10 16"/><path d="M32 12c0-4 3-7 8-7 0 5-3 8-8 7z"/></svg><p>Nenhum produto do FLV com validade para vencer no momento.</p></div>';
const SKEL = '<div class="skel" role="status" aria-label="Carregando produtos">' + [58, 72, 46, 64].map((w, k) => `<article class="pitem prok skelc" aria-hidden="true" style="--d:${k * 0.15}s"><div class="pi-main"><div class="sk sk-ic"></div><div class="pi-txt"><div class="sk sk-t" style="width:${w}%"></div><div class="sk sk-m"></div></div><div class="sk sk-b"></div></div></article>`).join("") + '</div>';
const etqImg = {}, etqImgBusy = {};   // v955: fotos das etiquetas do Fiscal (memória)
let products = [], lixeira = [], outros = [], rawAll = [], db = null, scanner = null, toastTimer, carregando = false;   // carregando: Firebase ainda não respondeu (mostra silhuetas)
window.vmProducts = () => products;
window.vmRegister = o => registerProduct(o);
window.vmDb = () => db;
const cloud = !!fb.apiKey && !/COLE_|SEU_/.test(fb.apiKey + fb.projectId);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
// código de etiqueta usado também pela aba Pesáveis: declarado aqui em cima porque a lista pode ser desenhada já na abertura
// v1009: o último dígito (o vermelho) do código de balança NÃO entra no código da etiqueta; exceção: queijo minas frescal. Para desfazer: PLU_SEM_VM = false.
const PLU_SEM_VM = true, pluExc = n => /queijo/.test(norm(n || "")) && /minas/.test(norm(n || "")) && /frescal/.test(norm(n || ""));
const pluSem = (plu, nome) => { const t = String(plu == null ? "" : plu); return t.length > 1 && !pluExc(nome) ? t.slice(0, -1) : t; };   // v1023: código de balança sem o último dígito (Pesáveis)
const pluBase = (plu, nome) => { const t = String(plu == null ? "" : plu); return PLU_SEM_VM && SETOR === FIS && t.length > 1 && !pluExc(nome) ? t.slice(0, -1) : t; };   // v1011: só no Fiscal; FLV e Perecíveis mantêm o código completo
const pluIgual = (p, item) => !!(p && p.codigo_balanca) && (Number(p.codigo_balanca) === item || Number(pluBase(p.codigo_balanca, p.name)) === item);   // etiqueta lida: vale o código completo ou sem o dígito vermelho
const labelCode = p => p.barcode ? { code: String(p.barcode), kg: false } : p.codigo_balanca ? { code: pluBase(p.codigo_balanca, p.name), kg: true } : { code: "", kg: false };   // etiqueta: EAN se o produto tem; senão o código de balança; nunca o de doação
// aba Pesáveis: o cadastro abrevia o nome (QJ/QJO = queijo, MUSS = mussarela, PC = peça, FRAC = fracionado…), então a busca entende as duas formas
const PES_ABREV = { qj: "queijo", qjo: "queijo", queijos: "queijo", muss: "mussarela", mussarelas: "mussarela", pc: "peca", peca: "peca", pecas: "peca", frac: "fracionado", fracao: "fracionado", fracionado: "fracionado", fracionada: "fracionado", fracionados: "fracionado", fracionadas: "fracionado", def: "defumado", defumado: "defumado", defumada: "defumado", defumados: "defumado", defumadas: "defumado", fat: "fatiado", fatiado: "fatiado", fatiada: "fatiado", fatiados: "fatiado", fatiadas: "fatiado", cond: "condimentado", condimentado: "condimentado", condimentada: "condimentado", condimentados: "condimentado", condimentadas: "condimentado" };
const pesCanon = t => PES_ABREV[t] || t;   // palavra do nome na forma “cheia”
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const ico = (n, c = "ic ti") => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;   // ícone de linha do sprite (index.html) — no lugar de emoji nos botões e rótulos
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// ---------- tela de conferência (abre pelo link enviado no WhatsApp; não usa Firebase) ----------
function b64e(o) { let s = ""; new TextEncoder().encode(JSON.stringify(o)).forEach(c => { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s + "=".repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0)))); }
const hashStr = s => { let h = 5381; for (const ch of s) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
const nBR = n => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const totTxt = (k, u, n) => [k > 0 ? nBR(k) + " kg" : "", u > 0 ? nBR(u) + " un" : "", n + (n === 1 ? " item" : " itens")].filter(Boolean).join(" · ");
function confUrl(d) {
  const o = { d: d.data, l: LOJA, k: d.totalKg, u: d.totalUn, i: d.itens.map(i => [i.cod || "-", i.nome, nBR(i.qtd) + " " + i.unidade]) };
  return location.origin + location.pathname.replace(/index\.html$/, "") + "#conf=" + b64e(o);
}
function confMode() {
  if (!location.hash.startsWith("#conf=")) return false;
  ["main.app", "#sectorBox", "#fabWrap", "#fabScrim", "#side", "#sideBg", "#modal", "#toast"].forEach(q => { const el = document.querySelector(q); if (el) el.classList.add("hidden"); });
  const view = $("confView"); view.classList.remove("hidden"); let d;
  try { d = b64d(location.hash.slice(6)); } catch { view.innerHTML = '<p class="note">Link inválido ou incompleto. Peça para reenviar.</p>'; return true; }
  const KEY = "validamais-cv-" + hashStr(location.hash); let on = store.get(KEY, []);
  const day = new Date(d.d + "T00:00:00").toLocaleDateString("pt-BR"), title = "DOAÇÃO FLV";
  const draw = () => { const n = on.filter(Boolean).length;
    view.innerHTML = `<h1 class="romtitle">${esc(title)}</h1><p class="note">Data: ${day} · Loja: ${esc(d.l)}</p><div class="prog"><div style="width:${d.i.length ? Math.round(n / d.i.length * 100) : 0}%"></div></div><p class="note"><b>${n} de ${d.i.length}</b> conferidos · toque no item para riscar</p>` +
      d.i.map((r, x) => `<label class="crow ${on[x] ? "done" : ""}" data-x="${x}"><input type="checkbox" ${on[x] ? "checked" : ""}><span class="ct"><b>${esc(r[0])}</b> · ${esc(r[1])}</span><span class="cq">${esc(r[2])}</span></label>`).join("") +
      `<p class="romtotal">TOTAL: ${totTxt(d.k, d.u, d.i.length)}</p><div class="toolbar" style="margin-top:12px"><button class="primary big" id="cvSend">Enviar conferência no WhatsApp</button><button class="secondary" id="cvReset">Desmarcar tudo</button></div><p class="note" style="text-align:center"><a href="./">Abrir o Valida+</a></p>`; };
  view.onchange = e => { const l = e.target.closest("[data-x]"); if (!l) return; on[Number(l.dataset.x)] = e.target.checked; store.set(KEY, on); draw(); };
  view.onclick = async e => {
    if (e.target.id === "cvReset" && confirm("Desmarcar todos os itens?")) { on = []; store.set(KEY, on); draw(); }
    if (e.target.id !== "cvSend") return;
    const n = on.filter(Boolean).length, t = [`CONFERÊNCIA - ${title}`, `Data: ${day}`, `Loja: ${d.l}`, `Conferidos: ${n} de ${d.i.length}`, "------------------------",
      ...d.i.map((r, x) => on[x] ? `[x] ~${r[0]} | ${r[1]} | ${r[2]}~` : `[ ] ${r[0]} | ${r[1]} | ${r[2]}`), "------------------------", `TOTAL: ${totTxt(d.k, d.u, d.i.length)}`].join("\n");
    if (navigator.share) { try { await navigator.share({ title: "Conferência", text: t }); } catch {} } else window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
  };
  draw(); return true;
}
if (confMode()) return;

// ---------- datas e status ----------
const today = () => { const t = new Date(); t.setHours(0,0,0,0); return t; };
const iso = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const daysLeft = e => /^\d{4}-\d\d-\d\d$/.test(e || "") ? Math.round((new Date(e + "T00:00:00") - today()) / 864e5) : null;
// ---------- nota curta por item (aparece no cartão aberto; vale para todos os aparelhos via sh_cfg/notas) ----------
const NTLK = "validamais-notas";
let notasNuvem = {};
// v624: várias notas por item. v = {t (texto juntado, p/ versões antigas), por, em, l:[{t,por,em}]}. Nota antiga sem `l` vira uma lista de 1.
const NT_MAX = 5;
const notasDe = id => { const v = notaDe(id); if (!v) return []; return Array.isArray(v.l) && v.l.length ? v.l.filter(x => x && x.t) : [{ t: v.t, por: v.por, em: v.em }]; };
const notaDe = id => { const l = store.get(NTLK, {})[id], c = notasNuvem[id], v = (c && c.em >= ((l && l.em) || 0)) ? c : (l || c); return v && v.t ? v : null; };
// v476: notas mais usadas — ranking = quantas vezes o mesmo texto aparece nas notas atuais (aparelho + nuvem) + contador local de usos; completa com sugestões prontas
const NTF = "validamais-notas-freq", NT_PRONTAS = ["Rebaixa feita", "Na câmara", "Já na promoção", "Etiqueta manual", "Gôndola 3", "Conferir", "Vai para doação", "Embalagem estufada", "Chamar fornecedor"];
const notasTop = (n = 5) => { const sc = new Map(), nk = t => norm(t).trim(), nome = {};
  const soma = (t, k) => { const c = String(t || "").trim(); if (!c) return; const key = nk(c); nome[key] = nome[key] || c; sc.set(key, (sc.get(key) || 0) + k); };
  const lista = v => (v && Array.isArray(v.l) && v.l.length ? v.l : [v]).forEach(x => soma(x && x.t, 1));
  Object.values(store.get(NTLK, {})).forEach(lista); Object.values(notasNuvem).forEach(lista); Object.entries(store.get(NTF, {})).forEach(([t, c]) => soma(t, c));
  const oc = new Set(ntOcultas().map(nk));
  const top = [...sc.entries()].filter(([k]) => !oc.has(k)).sort((a, b) => b[1] - a[1]).map(([k]) => nome[k]);
  NT_PRONTAS.forEach(t => { if (!oc.has(nk(t)) && !top.some(x => nk(x) === nk(t))) top.push(t); }); return top.slice(0, n); };
let ntEdit = false;   // v478: o X dos atalhos só aparece no modo «Editar atalhos»
const NTH = "validamais-notas-ocultas", ntOcultas = () => store.get(NTH, []);   // v477: atalhos que a pessoa tirou da lista
const notaUso = t => { const c = String(t || "").trim(); if (!c) return; const f = store.get(NTF, {}); f[c] = (f[c] || 0) + 1; store.set(NTF, f); };
function notaGrava(id, lista) {
  const l = lista.slice(0, NT_MAX), v = { t: l.map(x => x.t).join(" · "), por: myName().slice(0, 40), em: Date.now(), l };
  if (!l.length && !notaDe(id)) return;
  const m = store.get(NTLK, {}); m[id] = v; store.set(NTLK, m);
  if (db) V.setDoc(V.doc(db, "sh_cfg", "notas"), { n: { [id]: v } }, { merge: true }).catch(e => { console.warn(e); toast("Nota salva só neste aparelho (a nuvem recusou)."); });
  render();
}
function notaAdd(id, texto, extra) { const t = String(texto || "").trim().slice(0, 60); if (!t) return; const l = notasDe(id);
  if (l.some(x => norm(x.t) === norm(t))) return render();
  if (l.length >= NT_MAX) return toast("No máximo " + NT_MAX + " notas por produto. Toque no × de uma para tirar.");
  ntNovo = null; notaUso(t); notaGrava(id, l.concat({ t, por: myName().slice(0, 40), em: Date.now(), ...(extra || {}) })); }
// v805: ao marcar «Já na promoção», pergunta até que dia ela vale; a data aparece em destaque na estrela (azul; vermelha quando já passou)
function promoAte(id, atual, cb) {   // v809: calendário do mês inteiro (com setas); 5 dias em amarelo contando hoje; passado bloqueado
  const p = products.find(x => x.id === id); if (!p) return; const old = document.getElementById("promoModal"); if (old) old.remove();
  const ymd = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
  const h0 = new Date(); h0.setHours(12, 0, 0, 0); const hojeV = ymd(h0), amV = ymd(new Date(h0.getTime() + 4 * 864e5));
  const MES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"], DS = ["D", "S", "T", "Q", "Q", "S", "S"];
  let mes = new Date(atual ? atual + "T12:00:00" : h0); mes.setDate(1); mes.setHours(12, 0, 0, 0);
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "promoModal"; document.body.appendChild(bg);
  const desenha = () => { const m = mes.getMonth(), y = mes.getFullYear(), pri = new Date(y, m, 1, 12).getDay(), nd = new Date(y, m + 1, 0).getDate(); let cel = "";
    for (let k = 0; k < pri; k++) cel += '<span class="pcv"></span>';
    for (let d = 1; d <= nd; d++) { const v = ymd(new Date(y, m, d, 12)), pas = v < hojeV, am = v >= hojeV && v <= amV;
      cel += `<button type="button" class="pcd${v === hojeV ? " hoje" : ""}${v === atual ? " sel" : ""}" ${pas ? "disabled" : `data-pd="${v}"`} aria-label="${d} de ${MES[m]}"><b>${d}</b></button>`; }
    const antOk = !(y === h0.getFullYear() && m === h0.getMonth());
    bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Promoção até quando"><div class="sheethead"><h2>Promoção até quando?</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note"><b>${esc(p.name)}</b></p>
      <div class="pcal"><div class="pcm"><button type="button" class="secondary" data-mm="-1" ${antOk ? "" : "disabled"} aria-label="Mês anterior">‹</button><b>${MES[m]} ${y}</b><button type="button" class="secondary" data-mm="1" aria-label="Próximo mês">›</button></div><div class="pcw">${DS.map(x => `<span>${x}</span>`).join("")}</div><div class="pcg">${cel}</div></div></section>`; };
  desenha();
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) return bg.remove(); const mm = e.target.closest("[data-mm]"); if (mm) { if (mm.disabled) return; mes.setMonth(mes.getMonth() + Number(mm.dataset.mm)); return desenha(); }
    const b = e.target.closest("[data-pd]"); if (b) { const v = b.dataset.pd; bg.remove(); cb(v); } };
}
function notaTira(id, texto) { notaGrava(id, notasDe(id).filter(x => norm(x.t) !== norm(texto))); }
function notaSalva(id, texto) { const t = String(texto || "").trim(); if (!t) return notaGrava(id, []); notaGrava(id, []); notaAdd(id, t); }   // compat: «Remover» antigo (texto vazio) limpa tudo
// v624: cada tipo de nota tem cor e ícone próprios (bate o olho e já sabe); o autor e a hora ficam pequenos ao lado
const NT_TIPOS = [[/rebaix/, "rb", "🏷️"], [/camara|geladeira|freezer|refriger/, "cm", "❄️"], [/produto na area|na area|area de venda|na loja|no salao/, "ar", "🛒"], [/promoc/, "pm", "🔥"], [/etiqueta/, "et", "🖨️"], [/gondola|ilha|bancada|corredor|expositor|prateleira|vitrine/, "lc", "📍"], [/doac/, "dc", "💛"], [/descart|perda|lixo|quebra/, "pd", "🗑️"], [/confer/, "cf", "🔍"], [/fornecedor|estufad|avaria|amass|problema|vazand/, "al", "⚠️"]];   // v895: um ícone para cada ideia (doação ≠ perda, conferir ≠ alerta)
const ntTipo = t => { const n = norm(t); const x = NT_TIPOS.find(k => k[0].test(n)); return x ? { c: x[1], i: x[2] } : { c: "ot", i: "📝" }; };
const ntQuando = em => { if (!em) return ""; const d = new Date(em), h = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), hj = new Date(); hj.setHours(0, 0, 0, 0); const dia = Math.round((hj - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return dia <= 0 ? h : dia === 1 ? "ontem " + h : String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0"); };
const ntMeta = x => [String(x.por || "").split(" ")[0], ntQuando(x.em)].filter(Boolean).join(" · ");
// v626: só a mensagem (autor e hora continuam gravados, mas não aparecem)
// v630: cada nota pode ter cor escolhida (x.c); sem escolha vale a cor do tipo
const NT_CORES = [["rb", "Verde"], ["cm", "Azul"], ["pm", "Vermelho"], ["al", "Amarelo"], ["dc", "Laranja"], ["lc", "Roxo"], ["et", "Cinza"]];
let ntMaisId = "";   // v680: produto cujo «Mais» (Conferir e Outra) está aberto
let ntNovo = null, ntEd = null, intNovo = null;   // intNovo = id do produto cujo «cód. interno» está sendo digitado
const NT_FAV = ["Rebaixa feita", "Já na promoção", "Produto na area", "Câmara", "Etiqueta manual", "Conferir"];   // v818: MESMA sequência no filtro, no cartão e no cartão aberto
const NT_CURTO = { "produto na area": "Área", "ja na promocao": "Promo", "rebaixa feita": "Rebaixa", "camara": "Câmara", "etiqueta manual": "Etiqueta", "conferir": "Conferir" };
// v658: filtro por QUANTIDADE simplificado: só «Todos · 10+ · 30+ · 50+» (itens com aquela quantidade ou mais); sem contagens nem textos extras
const QT_FAIXAS = [["Todos", 0], ["10", 10], ["30", 30, 0, 10], ["+50", 50, 1]];
let qtSel = -1;
const qtDe = p => { const n = parseFloat(String(p.quantity == null ? "" : p.quantity).replace(",", ".")); return isFinite(n) ? n : 0; };
let etSel = "";   // v801: filtro por etiqueta (norm do nome); vazio = todos
const ntOk = p => !etSel || notasDe(p.id).some(x => norm(x.t) === etSel);
function ntFiltroPinta(cat) {
  const bar = document.getElementById("ntFiltro"); if (!bar) return;
  const base = products.filter(p => !p.retirado && (!cat || p.category === cat)), cnt = {};
  base.forEach(p => notasDe(p.id).forEach(x => { const k = norm(x.t); cnt[k] = (cnt[k] || 0) + 1; }));
  const itens = ntPicker().filter(t => cnt[norm(t)] || norm(t) === etSel);
  { const nb = document.getElementById("novoBtn"); if (nb) nb.dataset.emBarra = ""; }
  if (!itens.length) { bar.classList.add("hidden"); bar.innerHTML = ""; etSel = ""; return; }
  bar.classList.remove("hidden");
  const h = `<div class="qtf-ln etf-ln" role="group" aria-label="Filtrar por etiqueta"><button type="button" class="qtf${etSel ? "" : " on"}" data-etfil="" aria-pressed="${!etSel}">Todos</button>${itens.map(t => { const k = norm(t), tp = ntTipo(t), on = etSel === k; return `<button type="button" class="qtf${on ? " on" : ""}" data-etfil="${esc(k)}" aria-pressed="${on}" aria-label="${esc(t)}"><i aria-hidden="true">${tp.i}</i><b>${cnt[k] || 0}</b></button>`; }).join("")}</div>${etSel ? (() => { const t = itens.find(x => norm(x) === etSel) || etSel, tp = ntTipo(t); return `<div class="etf-info" role="status"><span>Você está vendo: <i aria-hidden="true">${tp.i}</i> <b>${esc(t)}</b> <em>${cnt[etSel] || 0}</em></span><button type="button" data-etfil="">Sair do filtro</button></div>`; })() : ""}`;
  if (bar._h !== h) { bar._h = h; bar.innerHTML = h; }
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-etfil]"); if (!b) return; const k = b.dataset.etfil; etSel = !k || etSel === k ? "" : k; render(); const on = document.querySelector("#ntFiltro .qtf.on"); if (on && etSel) on.scrollIntoView({ inline: "center", block: "nearest" }); });
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-qtfil]"); if (!b) return; const i = Number(b.dataset.qtfil); qtSel = i < 1 || qtSel === i ? -1 : i; render(); });
function notaEdita(id, t, novoT, cor) { const l = notasDe(id).map(x => norm(x.t) === norm(t) ? { ...x, t: (novoT || x.t).trim().slice(0, 60), ...(cor ? { c: cor } : {}) } : x); notaGrava(id, l); }
// v771: ordem fixa das etiquetas (sempre o mesmo lugar para cada uma): as favoritas na ordem da lista, depois as outras por nome
// v803: busca tolerante — acentos/maiúsculas ignorados, várias palavras, PLU / código interno / código de barras (parte do número) e 1–2 letras erradas
const levB = (a, b, mx) => { if (Math.abs(a.length - b.length) > mx) return mx + 1; let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const c = [i]; let mn = i; for (let j = 1; j <= b.length; j++) { const v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); c[j] = v; if (v < mn) mn = v; } if (mn > mx) return mx + 1; p = c; } return p[b.length]; };
const buscaNN = new Map();
function buscaScore(p, q) {
  const nm = norm(p.name || ""); let h = buscaNN.get(nm); if (!h) { h = nm.split(/[^a-z0-9]+/).filter(Boolean); buscaNN.set(nm, h); if (buscaNN.size > 4000) buscaNN.clear(); }
  const cods = [p.barcode, p.codigo_balanca, p.codigo_doacao].map(x => String(x == null ? "" : x).toLowerCase()).filter(Boolean), toks = norm(q).split(/\s+/).filter(Boolean); if (!toks.length) return 0;
  let tot = 0;
  for (const t of toks) { let sc = 0;
    if (/^\d+$/.test(t)) { for (const c of cods) { if (c === t) sc = Math.max(sc, 100); else if (c.endsWith(t) || c.startsWith(t)) sc = Math.max(sc, 60); else if (t.length >= 3 && c.includes(t)) sc = Math.max(sc, 40); } }
    else if (cods.some(c => c === t)) sc = 100;
    if (!sc) { for (const w of h) { if (w === t) sc = Math.max(sc, 90); else if (w.startsWith(t)) sc = Math.max(sc, 80); else if (t.length >= 3 && w.includes(t)) sc = Math.max(sc, 50); } }
    if (!sc && t.length >= 4 && !/^\d+$/.test(t)) { const mx = t.length <= 6 ? 1 : 2; for (const w of h) { if (w.length < 3) continue; if (levB(w, t, mx) <= mx || (w.length > t.length && levB(w.slice(0, t.length), t, mx) <= mx)) { sc = Math.max(sc, 30); break; } } }
    if (!sc) return 0; tot += sc; }
  return tot / toks.length; }
let ntPOrd = null, ntPT = 0;   // v798: ordem dos atalhos no cartão aberto: do mais usado ao menos usado; «Conferir» sempre à mostra
const ntPicker = () => NT_FAV.slice();   // v818: sequência fixa (sem ordenar por uso)
const ntOrdem = (a, b) => { const f = NT_FAV.map(norm), ia = f.indexOf(norm(a.t)), ib = f.indexOf(norm(b.t)), ka = ia < 0 ? 99 : ia, kb = ib < 0 ? 99 : ib; return ka - kb || norm(a.t).localeCompare(norm(b.t)); };
const ntTag = (x, ex) => { const k = ntTipo(x.t), c = NT_CORES.some(z => z[0] === x.c) ? x.c : k.c; return `<span class="pi-tag tp-${c}"${ex ? "" : ` data-tagnome="${esc(x.t)}" title="${esc(x.t)}" aria-label="${esc(x.t)}"`}><i aria-hidden="true">${k.i}</i><b${ex ? ` data-nted="${esc(x.t)}" title="Toque para editar ou mudar a cor"` : ""}>${esc(x.t)}</b>${ex ? `<button type="button" class="pi-tagx" data-ntdel="${esc(x.t)}" aria-label="Tirar a nota ${esc(x.t)}">×</button>` : ""}</span>`; };
// ícone por tipo de produto (só Perecíveis; dá para desligar em 🎨 Cores e prazos)
const ICK = "validamais-icones", iconesOn = () => store.get(ICK, true) !== false;
const FXK = "validamais-fx", fxOn = () => store.get(FXK, true) !== false, fxAplica = () => { document.documentElement.dataset.fx = fxOn() ? "on" : "off"; }; fxAplica();
const ICONES = [[/ravioli|\brana\b|massa|nhoque|lasanha|tortellini|capeletti|capelete|fettuccine|espaguete/, "🍝"], [/pop ?cheese/, "🧀"], [/b[uú]fala/, "🐃"], [/coalho/, "🍢"], [/requeij|cream cheese|polengh|polenghi|catupiry|cottage|ricota|ricotta|frescal|petit suisse/, "🥣"], [/queijo|qj|qjo|q\.j|muss|mozz|mussarela|muçarela|minas|parmes|provolone|prato|gorgonzola|brie|gouda|cheese|reino|canastra|colonial|meia cura|emmental|edam|azul|montanhes|le vin|su[ií]ço|grana|tilsit|raclette|pecorino|halloumi|padr[aã]o zero/, "🧀"], [/manteiga/, "🧈"], [/ovo/, "🥚"], [/iogurte|leite|vitamina|nata|coalhada|danone|creme de leite|kefir|bebida l[aá]ctea|molico|ninho/, "🥛"], [/camar[aã]o/, "🦐"], [/polvo|tent[aá]culo|lula/, "🐙"], [/peixe|salm[aã]o|til[aá]pia|bacalhau|atum|sardinha|merluza/, "🐟"], [/peru|blanquet/, "🦃"], [/frango|chester|coxa|sobrecoxa/, "🍗"], [/salsicha|linguica|linguiça|calabresa|hot ?dog|vienna|viena|frankfurt/, "🌭"], [/bacon|torresmo/, "🥓"], [/presunto|lombo|copa|pernil|apresuntado|fiambre|tender/, "🐖"], [/mortadela/, "🍖"], [/salame|salaminho|peperoni|pepperoni|pastrami/, "🍕"], [/carne|bife|picanha|alcatra|maminha|patinho|costela|hamb[uú]rguer|fil[eé]|bovin|su[ií]n/, "🥩"], [/guioza|gyoza/, "🥟"], [/sorvete|congelad|pizza|nuggets|empanad|polpa|açaí|acai|steak/, "🧊"], [/p[aã]o|bolo|torta|biscoito|massa folhada|croissant/, "🥖"], [/suco|refrigerante|[aá]gua|cerveja|vinho/, "🥤"], [/salada|alface|r[uú]cula|folha|verdura|legume/, "🥗"], [/doce|chocolate|sobremesa|pudim|mousse|gelatina/, "🍮"]];
// ícone escolhido à mão (vale para todos os lotes do produto e para todos os aparelhos: sh_cfg/icones)
const ICMK = "validamais-icones-map", icKey = n => norm(n).replace(/[.\/\[\]*`~]/g, "_").slice(0, 80) || "_";
let icoNuvem = {};
const icoEscolhido = p => { const k = icKey(p.name), l = store.get(ICMK, {})[k], c = icoNuvem[k], v = (c && c.em >= ((l && l.em) || 0)) ? c : (l || c); return v ? v.e : null; };   // "" = sem ícone
function iconeSalva(p, e) {   // e: emoji | "" (sem ícone) | null (automático)
  const k = icKey(p.name), v = { e: e === null ? null : e, em: Date.now() }, m = store.get(ICMK, {}); m[k] = v; store.set(ICMK, m);
  if (db) V.setDoc(V.doc(db, "sh_cfg", "icones"), { m: { [k]: v } }, { merge: true }).catch(x => { console.warn(x); toast("Ícone salvo só neste aparelho (a nuvem recusou)."); });
  render();
}
const ICO_OPC = ["🧀", "🥛", "🧈", "🥚", "🍝", "🥓", "🌭", "🍖", "🐖", "🦃", "🍗", "🥩", "🍕", "🐟", "🦐", "🧊", "🍦", "🥣", "🥫", "🍿", "🧆", "🍢", "🐃", "🐄", "🥖", "🥐", "🥗", "🥦", "🍅", "🍎", "🍓", "🍇", "🍫", "🍮", "🍯", "🥜", "🥤", "🧃", "🍔", "🥪", "🌮", "🍱", "🍣", "🧁", "📦", "⭐"];
function iconePicker(id) {
  const p = products.find(x => x.id === id); if (!p) return;
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "icoModal";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Escolher ícone"><div class="sheethead"><h2>Ícone do produto</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note"><b>${esc(p.name)}</b><br>Vale para todos os lotes e todos os aparelhos.</p>
    <div class="icogrid">${ICO_OPC.map(e => `<button type="button" data-e="${e}">${e}</button>`).join("")}</div>
    <div class="toolbar" style="margin-top:12px"><button type="button" class="secondary" data-auto>🔄 Automático</button><button type="button" class="secondary" data-nenhum>🚫 Sem ícone</button></div></section>`;
  document.body.appendChild(bg);
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) return bg.remove(); const b = e.target.closest("[data-e]"); if (b) { iconeSalva(p, b.dataset.e); return bg.remove(); } if (e.target.closest("[data-auto]")) { iconeSalva(p, null); return bg.remove(); } if (e.target.closest("[data-nenhum]")) { iconeSalva(p, ""); bg.remove(); } };
}
const iconeDe = p => { return "";   // v471: emojis removidos de vez — só fotos (sem foto aparece um quadrado neutro com câmera)
  if (!iconesOn() || !p || p.category !== PER) return ""; const esc1 = icoEscolhido(p); if (esc1 !== null && esc1 !== undefined) return esc1; const n = String(p.name || "").toLowerCase(); const m = ICONES.find(([r]) => r.test(n + " ")); return m ? m[1] : "📦"; };
// ---------- foto do produto (Perecíveis e FLV): uma miniatura por nome, em sh_cfg/foto-<nome>; só é baixada quando o item é aberto ----------
const FTK = "validamais-fotos-per", fotoK = n => "foto-" + icKey(n), fotoCache = {};
// v596: só para o operador «Renato»: no cartão aberto da Validades (e no Editar) ganha «Buscar na internet» e pode trocar a foto mesmo já existindo uma. Função (hoisted) para poder ser usada antes de `myName` existir
function ehRenatoReal() { try { return /\brenato\b/.test(norm(JSON.parse(localStorage.getItem("validamais-operador")) || "")); } catch (e) { return false; } }
function ehRenato() { if (VER_COMO) return false; try { return /\brenato\b/.test(norm(JSON.parse(localStorage.getItem("validamais-operador")) || "")); } catch (e) { return false; } }
function fotoHtml(k, ed) { const d = fotoVal(k); if (d === undefined) return "";
  const adm = PERFIL === "Admin", ren = ehRenato(), img = d ? `<img class="pf-img" src="${d}" alt="Foto do produto" data-fz="1">` : "";
  const bt = (a, t) => `<button type="button" class="secondary pf-btn" ${a}="1">${t}</button>`, net = bt("data-fnet", ico("bus") + "Buscar na internet");
  if (!d) return bt("data-fadd", ico("cam") + "Tirar foto") + bt("data-fgal", ico("img") + "Escolher imagem") + net;   // sem foto: botões no cartão
  if (!ed && !ren) return "";                                                                     // v472: com foto, o cartão aberto não repete a imagem (ela já está no quadrado e abre em tela cheia ao toque)
  return (ed ? img : "") + (bt("data-fadd", ico("cam") + "Trocar") + bt("data-fgal", ico("img") + "Outra imagem") + (adm || ren ? bt("data-fcorr", "✨ Refazer contorno (IA)") : "")) + net + (adm ? bt("data-fdel", ico("lixo") + "Apagar") : ""); }
function fotoPaint(id) { fotoVer++; const p = products.find(x => x.id === id); if (!p) return; document.querySelectorAll(`.pi-foto[data-id="${CSS.escape(id)}"]`).forEach(el => { el.innerHTML = fotoHtml(fotoK(p.name), el.dataset.ed === "1"); }); }
function fotoCarrega(id) {
  const p = products.find(x => x.id === id); if (!p) return; const k = fotoK(p.name);
  if (fotoCache[k] === undefined && fotosPronto) fotoCache[k] = "";   // a consulta geral já trouxe todas: sem ela, não tem foto
  if (fotoCache[k] !== undefined) return fotoPaint(id);
  if (!db) { const m = store.get(FTK, {}); fotoCache[k] = m[k] || ""; return fotoPaint(id); }
  let un = null, fim = false; const t = setTimeout(() => { if (!fim) { fim = true; fotoCache[k] = ""; fotoPaint(id); try { un && un(); } catch (e) {} } }, 6000);
  try { un = V.onSnapshot(V.doc(db, "sh_cfg", k), sn => { if (fim) return; fim = true; clearTimeout(t); fotoCache[k] = sn.exists() && sn.data().d ? sn.data().d : ""; fotoPaint(id); try { un && un(); } catch (e) {} }, () => { if (fim) return; fim = true; fotoCache[k] = ""; fotoPaint(id); }); } catch (e) { fotoCache[k] = ""; fotoPaint(id); }
}
// miniatura no lugar do emoji (Perecíveis e FLV): uma única consulta traz as fotos de todos os produtos e continua ouvindo mudanças
let fotosPronto = false, fotosOuvindo = false, fotosErro = false, saudeRepinta = null;
// v512: se o nome ganhou gramagem depois da foto (ex.: «Batido Zero» → «Batido Zero 170g»), usa a foto do nome sem a gramagem
const semGram = n => String(n || "").replace(/\d+(?:[.,]\d+)?\s*(?:g|gr|grs|kg|mg|ml|l|lt|litros?|un|und|unid|unids|unidades?|uni|fatias?|pcs?|p[cç]s?|sach[eê]s?)(?![a-zà-ú])/gi, " ").replace(/\s+/g, " ").trim();
// foto pela chave; se não houver, tenta a do nome sem gramagem (undefined = ainda não carregou)
const fotoVal = k => { const d = fotoCache[k]; if (d) return d; try { const b = semGram(String(k).slice(5)); const kb = b ? fotoK(b) : k; return kb !== k && fotoCache[kb] ? fotoCache[kb] : d; } catch (e) { return d; } };
const fotoDe = p => p && iconesOn() ? (fotoVal(fotoK(p.name)) || "") : "";
const icoVazio = () => `<span class="ico-vazio" aria-hidden="true">${ico("cam", "ic")}</span>`;   // v471
const icoHtml = p => { const d = fotoDe(p), e = iconeDe(p); if (!d && !e) return iconesOn() && p && p.category === PER ? icoVazio() : "";   // inline (Pesáveis): miniatura ou emoji
  const s = d ? silPronto(d) : "", sl = d && s !== d, sw = d && s === d && silEspera(d);
  return `<span class="ico${d ? " ico-foto" : ""}${sl ? " sil" : ""}${sw ? " silw" : ""}" data-id="${esc(p.id)}">${d ? `<img class="ico-img" src="${s}" alt="" decoding="async">` : e}</span>`; };
const icoEmoji = p => fotoDe(p) ? "" : (iconeDe(p) ? `<span class="ico" data-id="${esc(p.id)}">${iconeDe(p)}</span>` : "");   // lista de Validades: emoji só quando não há foto
const VSK = "validamais-visao", visaoDe = () => { const v = store.get(VSK, "lista"); return v === "grade" || v === "compacto" ? v : "lista"; };   // v460: Validades em lista ou grade (Configurações → Cores e prazos)
// v466: nome do grupo = 1ª palavra, sem pontuação; Q, Q.J, QJ, QJO, QJEO e QUEIJOS entram todos em QUEIJO (e as abreviações do cadastro, como MUSS → MUSSARELA)
// v469: Minas, Parmesão, Provolone(te), Requeijão e Kit ficam no grupo OUTROS (pedido do usuário)
const pesGrupo = n => { const t = norm(String(n || "").trim().split(/\s+/)[0] || "").replace(/[^a-z0-9]/g, ""); if (!t) return "OUTROS"; if (/^q[jeos]{0,3}$/.test(t) || t.startsWith("queij")) return "QUEIJO"; if (/^(minas|kit|parmes|provolon|requeij)/.test(t)) return "OUTROS"; return (PES_ABREV[t] || t).toUpperCase(); };
// v467: junta o máximo possível — (1) 1ª palavra normalizada; (2) palavras parecidas (SALAME/SALAMINHO, PROVOLONE/PROVOLONETE) viram um grupo, o maior dá o nome; (3) item sozinho entra no grupo do mesmo tipo (mesmo emoji do cadastro, ex. GORGONZOLA → QUEIJO); o que sobrar vai para OUTROS
const pesTipo = p => { const m = ICONES.find(([r]) => r.test(String(p.name || "").toLowerCase() + " ")); return m ? m[1] : ""; };
function pesAgrupa(rows) {
  const gm = new Map(); rows.forEach(p => { const w = pesGrupo(p.name); (gm.get(w) || gm.set(w, []).get(w)).push(p); });
  const ks = [...gm.keys()].sort((a, b) => gm.get(b).length - gm.get(a).length || a.length - b.length), reps = [], fin = new Map();
  const parecido = (a, b) => { let c = 0; while (c < a.length && c < b.length && a[c] === b[c]) c++; return c >= 5 && c >= 0.8 * Math.min(a.length, b.length); };
  ks.forEach(k => { const r = reps.find(x => parecido(x, k)); const alvo = r || k; if (!r) reps.push(k); (fin.get(alvo) || fin.set(alvo, []).get(alvo)).push(...gm.get(k)); });
  const tipoG = {}; fin.forEach((l, k) => { if (l.length < 2) return; l.forEach(p => { const t = pesTipo(p); if (t) { (tipoG[t] = tipoG[t] || {})[k] = (tipoG[t][k] || 0) + 1; } }); });
  const outros = []; const gs = [];
  fin.forEach((l, k) => { if (l.length >= 2 || k === "OUTROS") { gs.push([k, l]); return; }
    const t = pesTipo(l[0]), c = t && tipoG[t], melhor = c && Object.keys(c).sort((a, b) => c[b] - c[a])[0];
    if (melhor) fin.get(melhor).push(l[0]); else outros.push(l[0]); });
  const ex = gs.find(g => g[0] === "OUTROS"); if (ex) ex[1].push(...outros); else if (outros.length) gs.push(["OUTROS", outros]);   // um só OUTROS, sempre por último
  gs.sort((a, b) => (a[0] === "OUTROS") - (b[0] === "OUTROS") || a[0].localeCompare(b[0], "pt-BR"));
  gs.forEach(g => g[1].sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "pt-BR", { sensitivity: "base" })));
  return gs;
}
const pesAb = new Set();   // v465: grupos de Pesáveis abertos (começa vazio: tudo recolhido)
const gRec = new Set(["v", "h", "a", "y", "ok"]);   // v463: o app SEMPRE abre com os grupos de urgência recolhidos (resumo limpo); toque no título abre/fecha
// v540: foto só com o produto (silhueta). Tira o fundo claro ligado às bordas da imagem, no próprio aparelho; se não der certeza, mantém a foto quadrada.
const SILK = "validamais-silhueta", silOn = () => true,   // v545: recorte é o padrão oficial (opção removida do menu)
   silCache = new Map(); let silFilaN = 0, silTm = 0;
function silRecorta(src) { return silRecorta1(src, 24).then(r => r && r !== "branco" ? r : silRecorta1(src, 6)); }   // v592: produto branco → 2ª tentativa com fundo mais exigente + contorno cinza
// v597: fundo «xadrez» (a falsa transparência que o Google/prints salvam como pixels): dois cinzas neutros que se alternam. Se as bordas mostram isso, pinta de branco o xadrez ligado às bordas (o resto do recorte segue igual, como fundo branco)
function silXadrez(px, w, h) {
  const gr = o => Math.max(px[o], px[o + 1], px[o + 2]) - Math.min(px[o], px[o + 1], px[o + 2]) <= 10, L = o => (px[o] + px[o + 1] + px[o + 2]) / 3, N = w * h;
  const lados = [[0, 1, w], [(h - 1) * w, 1, w], [0, w, h], [w - 1, w, h]], hist = new Array(256).fill(0); let nb = 0, ng = 0;
  lados.forEach(([a, p, n]) => { for (let k = 0; k < n; k++) { nb++; const o = (a + k * p) * 4; if (gr(o)) { hist[Math.round(L(o))]++; ng++; } } });
  if (ng < nb * .6) return null;                                                    // borda não é cinza neutro
  const sm = hist.map((_, i) => { let s = 0; for (let k = -8; k <= 8; k++) s += hist[Math.min(255, Math.max(0, i + k))]; return s; });
  let p1 = 0; for (let i = 1; i < 256; i++) if (sm[i] > sm[p1]) p1 = i;
  let p2 = -1; for (let i = 0; i < 256; i++) if (Math.abs(i - p1) >= 25 && (p2 < 0 || sm[i] > sm[p2])) p2 = i;
  if (p2 < 0 || sm[p1] < ng * .2 || sm[p2] < ng * .15) return null;        // precisa de dois tons bem presentes
  const lo = Math.min(p1, p2) - 16, hi = Math.max(p1, p2) + 16, salto = Math.abs(p1 - p2) * .35; let sal = 0;
  lados.forEach(([a, p, n]) => { for (let k = 1; k < n; k++) { const o1 = (a + (k - 1) * p) * 4, o2 = (a + k * p) * 4; if (gr(o1) && gr(o2) && Math.abs(L(o1) - L(o2)) >= salto) sal++; } });
  if (sal < 6) return null;                                                         // fundo liso/degradê não é xadrez (precisa alternar)
  const xz = new Uint8Array(N), pil = [], ok = o => gr(o) && L(o) >= lo && L(o) <= hi;
  lados.forEach(([a, p, n]) => { for (let k = 0; k < n; k++) { const i = a + k * p; if (!xz[i] && ok(i * 4)) { xz[i] = 1; pil.push(i); } } });
  while (pil.length) { const i = pil.pop(), xx = i % w, yy = (i / w) | 0; for (const j of [xx > 0 ? i - 1 : -1, xx < w - 1 ? i + 1 : -1, yy > 0 ? i - w : -1, yy < h - 1 ? i + w : -1]) { if (j < 0 || xz[j] || !ok(j * 4)) continue; xz[j] = 1; pil.push(j); } }
  let n = 0; for (let i = 0; i < N; i++) if (xz[i]) { const o = i * 4; px[o] = px[o + 1] = px[o + 2] = 255; px[o + 3] = 255; n++; }
  xz.lo = lo; xz.hi = hi; return n > N * .1 ? xz : null; }
function silRecorta1(src, TT) { const apertado = TT < 24; return new Promise(res => { const im = new Image(); im.onerror = () => res(false); im.onload = () => { try {
  const W0 = im.naturalWidth, H0 = im.naturalHeight; if (W0 < 24 || H0 < 24) return res(false);
  const s = Math.min(1, 360 / Math.max(W0, H0)), w = Math.round(W0 * s), h = Math.round(H0 * s), c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h), px = d.data, N = w * h; const xzm = silXadrez(px, w, h);   // xzm: pixels de xadrez (fundo certo)
  const bord = []; for (let i = 0; i < w; i++) { bord.push(i, (h - 1) * w + i); } for (let j = 0; j < h; j++) { bord.push(j * w, j * w + w - 1); }
  let r = 0, g = 0, b = 0, tr = 0; bord.forEach(i => { const o = i * 4; r += px[o]; g += px[o + 1]; b += px[o + 2]; if (px[o + 3] < 200) tr++; }); const nb = bord.length; r /= nb; g /= nb; b /= nb;
  let trAll = 0; for (let i = 3; i < px.length; i += 4) if (px[i] < 200) trAll++;   // v847: recorte que encosta nas bordas (embalagem inteira) também tem transparência — não vira «fundo preto»
  if (tr > nb * .05 || trAll > N * .02) return res(/^data:image\/png/.test(src) ? src + "#a" : false);   // já tem transparência (recorte da IA): usa como está
  if ((r + g + b) / 3 < 218) return res(false);   // fundo não é claro: não arrisca
  const dist = o => Math.max(Math.abs(px[o] - r), Math.abs(px[o + 1] - g), Math.abs(px[o + 2] - b));
  let vz = 0; bord.forEach(i => { if (dist(i * 4) > 30) vz++; }); if (vz > nb * .45) return res(false);   // borda cheia de produto: sem fundo para tirar
  const bg = new Uint8Array(N), pil = []; bord.forEach(i => { if (!bg[i] && dist(i * 4) <= TT) { bg[i] = 1; pil.push(i); } });
  while (pil.length) { const i = pil.pop(), xx = i % w, yy = (i / w) | 0; for (const j of [xx > 0 ? i - 1 : -1, xx < w - 1 ? i + 1 : -1, yy > 0 ? i - w : -1, yy < h - 1 ? i + w : -1]) { if (j < 0 || bg[j]) continue; if (dist(j * 4) <= TT) { bg[j] = 1; pil.push(j); } } }
  let nbg = 0; for (let i = 0; i < N; i++) if (bg[i]) nbg++; const f = nbg / N; if (f < .1 || f > .93) return res(false);
  // um bloco só de produto (se o recorte virou pedaços soltos, a foto não serve)
  const vis = new Uint8Array(N); let maior = 0, tot = 0; for (let i = 0; i < N; i++) { if (bg[i] || vis[i]) continue; let n = 0; const st = [i]; vis[i] = 1; while (st.length) { const k = st.pop(); n++; const xx = k % w, yy = (k / w) | 0; for (const j of [xx > 0 ? k - 1 : -1, xx < w - 1 ? k + 1 : -1, yy > 0 ? k - w : -1, yy < h - 1 ? k + w : -1]) { if (j >= 0 && !bg[j] && !vis[j]) { vis[j] = 1; st.push(j); } } } tot += n; if (n > maior) maior = n; }
  if (maior < tot * .85 || maior < N * .08) return res(false);
  // v571: produto branco sobre fundo branco: o flood entra pelas partes brancas da embalagem e abre «buracos» na borda; fecha esses recortes (fechamento morfológico) e devolve os pixels originais
  // v599: só produto com bastante branco (≥10%) precisa desse «fechamento»; produto colorido (iogurte, suco) tem cantos brancos entre as peças que são FUNDO e não podem voltar
  const branca = (() => { let kb = 0, kt = 0; for (let i = 0; i < N; i++) { if (bg[i]) continue; kt++; if (dist(i * 4) <= 42) kb++; } return kt > 0 && kb > kt * .1; })();
  if (branca) { const r = Math.max(4, Math.round(Math.max(w, h) * .07)), P = new Uint8Array(N); for (let i = 0; i < N; i++) P[i] = bg[i] ? 0 : 1;
    const morf = (S, dil) => { const A = new Uint8Array(N), B = new Uint8Array(N), cs = new Int32Array(Math.max(w, h) + 1);
      for (let y = 0; y < h; y++) { cs[0] = 0; for (let x = 0; x < w; x++) cs[x + 1] = cs[x] + S[y * w + x]; for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r), c = cs[x1 + 1] - cs[x0]; A[y * w + x] = dil ? (c > 0 ? 1 : 0) : (c === x1 - x0 + 1 ? 1 : 0); } }
      for (let x = 0; x < w; x++) { cs[0] = 0; for (let y = 0; y < h; y++) cs[y + 1] = cs[y] + A[y * w + x]; for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r), c = cs[y1 + 1] - cs[y0]; B[y * w + x] = dil ? (c > 0 ? 1 : 0) : (c === y1 - y0 + 1 ? 1 : 0); } }
      return B; };
    const C = morf(morf(P, true), false), Hh = new Uint8Array(N);
    // v572: só devolve o que fica «cercado» de produto (produto à esquerda, à direita, acima e abaixo: pelo menos 3 dos 4 lados); cantos de fora não voltam, sem blocos brancos
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { const i = y * w + x; if (!bg[i]) s = 1; else if (s) Hh[i]++; } s = 0; for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!bg[i]) s = 1; else if (s) Hh[i]++; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = 0; y < h; y++) { const i = y * w + x; if (!bg[i]) s = 1; else if (s) Hh[i]++; } s = 0; for (let y = h - 1; y >= 0; y--) { const i = y * w + x; if (!bg[i]) s = 1; else if (s) Hh[i]++; } }
    for (let i = 0; i < N; i++) if (bg[i] && C[i] && Hh[i] >= 3) bg[i] = 0; }
  if (xzm) for (let i = 0; i < N; i++) if (xzm[i]) bg[i] = 1;   // v597: o que era xadrez continua fundo, mesmo entre dois potes
  // v597: borda do JPEG: a franja cinza (mistura produto+xadrez) colada no fundo também sai (2 px)
  if (xzm) { const ne = o => { const m = (px[o] + px[o + 1] + px[o + 2]) / 3; return Math.max(px[o], px[o + 1], px[o + 2]) - Math.min(px[o], px[o + 1], px[o + 2]) <= 16 && m >= xzm.lo - 10 && m <= 205; };
    for (let it = 0; it < 2; it++) { const rm = []; for (let i = 0; i < N; i++) { if (bg[i] || !ne(i * 4)) continue; const xx = i % w, yy = (i / w) | 0; if ((xx > 0 && bg[i - 1]) || (xx < w - 1 && bg[i + 1]) || (yy > 0 && bg[i - w]) || (yy < h - 1 && bg[i + w])) rm.push(i); } rm.forEach(i => { bg[i] = 1; }); } }
  // v588: quadradinhos brancos. 1) descasca o branco que ficou colado no fundo (até 3 px); 2) confere se sobrou bloco branco no contorno: se sobrou, o recorte é recusado (a foto vai para a Saúde do app para ser trocada)
  { const nw = o => dist(o) <= 42;
    { let kp = 0, kw = 0; for (let i = 0; i < N; i++) { if (bg[i]) continue; kp++; if (nw(i * 4)) kw++; } if (kp && kw > kp * .5 && !apertado) return res("branco"); }   // produto quase todo branco (garrafa branca): o fundo se mistura e o recorte come pedaços do produto
    for (let it = 0; it < (apertado ? 0 : 3); it++) { const rm = []; for (let i = 0; i < N; i++) { if (bg[i] || !nw(i * 4)) continue; const xx = i % w, yy = (i / w) | 0; if ((xx > 0 && bg[i - 1]) || (xx < w - 1 && bg[i + 1]) || (yy > 0 && bg[i - w]) || (yy < h - 1 && bg[i + w])) rm.push(i); } if (!rm.length) break; rm.forEach(i => { bg[i] = 1; }); }
    let bx0 = w, by0 = h, bx1 = 0, by1 = 0; for (let i = 0; i < N; i++) if (!bg[i]) { const xx = i % w, yy = (i / w) | 0; if (xx < bx0) bx0 = xx; if (xx > bx1) bx1 = xx; if (yy < by0) by0 = yy; if (yy > by1) by1 = yy; }
    const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1, q = Math.max(6, Math.round(Math.min(bw, bh) * .16));
    for (const [cx, cy] of [[bx0, by0], [bx1 - q + 1, by0], [bx0, by1 - q + 1], [bx1 - q + 1, by1 - q + 1]]) { let op = 0, br = 0; for (let yy = cy; yy < cy + q; yy++) for (let xx = cx; xx < cx + q; xx++) { const i = yy * w + xx; if (i < 0 || i >= N || bg[i]) continue; op++; if (nw(i * 4)) br++; } if (!apertado && op > q * q * .55 && br > op * .6) return res(false); }   // canto cheio de branco = quadradinho
    let rim = 0, per = 0; for (let i = 0; i < N; i++) { if (bg[i]) continue; const xx = i % w, yy = (i / w) | 0; let perto = false; for (let k = 1; k <= 4 && !perto; k++) { if ((xx - k >= 0 && bg[i - k]) || (xx + k < w && bg[i + k]) || (yy - k >= 0 && bg[i - k * w]) || (yy + k < h && bg[i + k * w])) perto = true; } if (!perto) continue; per++; if (nw(i * 4)) rim++; }
    if (!apertado && per > 20 && rim > per * .5) return res(false); }
  // v597: com xadrez, só o maior bloco é produto (pontinhos soltos do ruído do JPEG viram fundo)
  if (xzm) { const vs = new Uint8Array(N), comp = []; let mx = -1, mn = 0; for (let i = 0; i < N; i++) { if (bg[i] || vs[i]) continue; const cl = [i]; vs[i] = 1; for (let q = 0; q < cl.length; q++) { const k = cl[q], xx = k % w, yy = (k / w) | 0; for (const j of [xx > 0 ? k - 1 : -1, xx < w - 1 ? k + 1 : -1, yy > 0 ? k - w : -1, yy < h - 1 ? k + w : -1]) { if (j >= 0 && !bg[j] && !vs[j]) { vs[j] = 1; cl.push(j); } } } if (cl.length > mn) { mn = cl.length; mx = comp.length; } comp.push(cl); }
    comp.forEach((cl, n) => { if (n !== mx) cl.forEach(i => { bg[i] = 1; }); }); }
  // bordas suaves: pixel de produto colado no fundo fica meio transparente
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < N; i++) { const o = i * 4; if (bg[i]) { px[o + 3] = 0; continue; } const xx = i % w, yy = (i / w) | 0; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
    const viz = (xx > 0 && bg[i - 1]) + (xx < w - 1 && bg[i + 1]) + (yy > 0 && bg[i - w]) + (yy < h - 1 && bg[i + w]); if (viz) px[o + 3] = viz > 1 ? 120 : 190; if (apertado && viz) { px[o] = 120; px[o + 1] = 126; px[o + 2] = 132; px[o + 3] = 255; } }   // contorno cinza em produto branco
  x.putImageData(d, 0, 0); const pw = x1 - x0 + 1, ph = y1 - y0 + 1, m = 2, o = document.createElement("canvas"); o.width = pw + 2 * m; o.height = ph + 2 * m; o.getContext("2d").drawImage(c, x0, y0, pw, ph, m, m, pw, ph);
  res(o.toDataURL("image/png"));
} catch (e) { res(false); } }; im.src = src; }); }
const silPend = new Set();
const silTrocados = new Map();   // nome → recorte pronto, só desta sessão (para mostrar «deu certo» na Saúde)
// v545: recortes guardados no aparelho (IndexedDB), para a foto já abrir só com o produto, sem piscar o quadrado
const SIL = { db: null, pronto: false, mem: new Map(), chaves: new Map() };
const silKey = d => { let k = SIL.chaves.get(d); if (k) return k; let h = 5381; for (let i = 0; i < d.length; i += 7) h = ((h << 5) + h + d.charCodeAt(i)) | 0; k = "9:" + d.length + ":" + h; SIL.chaves.set(d, k); return k; };
async function silIdbCarrega() {
  try { SIL.db = await new Promise(ok => { try { const r = indexedDB.open("validamais-sil", 1); r.onupgradeneeded = () => r.result.createObjectStore("s"); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); } catch (e) { ok(null); } });
    if (SIL.db) { const st = SIL.db.transaction("s").objectStore("s"), ks = await idbReq(st.getAllKeys()), vs = await idbReq(st.getAll()); ks.forEach((k, i) => SIL.mem.set(k, vs[i] || false)); }
  } catch (e) { console.warn("sil-cache", e); }
  SIL.pronto = true; try { fotoIcones(); } catch (e) {}
  setTimeout(() => { try { [...SIL.mem].forEach(([k, v]) => silReduz(k, v)); } catch (e) {} }, 5000); }   // v821: reduz os recortes antigos grandes (uma vez, em segundo plano)
setTimeout(silIdbCarrega, 0);   // roda em qualquer modo (nuvem ou local)
// v821: o recorte guardado no aparelho fica pequeno (até 240 px, WebP): são ~10 KB em vez de ~100 KB por foto — a lista abre e pinta bem mais leve. Recortes antigos grandes são reduzidos aos poucos, em segundo plano.
function silEncolhe(v) { return new Promise(res => { try { const f = v.endsWith("#a") ? "#a" : "", u = f ? v.slice(0, -2) : v, im = new Image(); im.onerror = () => res(null);
  im.onload = () => { try { const W = im.naturalWidth, H = im.naturalHeight; if (!W || !H) return res(null); const k = Math.min(1, 240 / Math.max(W, H)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); let o = c.toDataURL("image/webp", .85); if (!/^data:image\/webp/.test(o)) o = c.toDataURL("image/png"); res(o.length < u.length * .8 ? o + f : null); } catch (e) { res(null); } };
  im.src = u; } catch (e) { res(null); } }); }
const SIL_GRANDE = 30000;
function silReduz(k, v) { if (typeof v !== "string" || v.length < SIL_GRANDE) return; silEnfileira(() => silEncolhe(v)).then(o => { if (!o || SIL.mem.get(k) !== v) return; SIL.mem.set(k, o); try { SIL.db && SIL.db.transaction("s", "readwrite").objectStore("s").put(o, k); } catch (e) {} }).catch(() => {}); }
function silGrava(d, v) { try { const k = silKey(d); SIL.mem.set(k, v); if (SIL.db) SIL.db.transaction("s", "readwrite").objectStore("s").put(v || 0, k); silReduz(k, v); } catch (e) {} }
// true enquanto o recorte desta foto ainda não está pronto: a tela esconde a foto (sem quadrado) até ficar pronta
const silEspera = d => !!d && (!SIL.pronto || silPend.has(d));
// só repinta quando a fila de recortes acaba (uma vez), senão a tela pisca a cada foto
// v566: telas que não repintam sozinhas (escolha «Cebola — qual?», janelas): troca no lugar as fotos que estavam esperando o recorte
function silPatch() { document.querySelectorAll(".silw").forEach(el => { const im = el.querySelector("img"); if (!im) return; const d = im.getAttribute("src"); if (!d || silPend.has(d)) return; const v = silCache.get(d); el.classList.remove("silw"); if (v) { im.src = v; el.classList.add("sil"); } }); }
// v775: recortes das fotos um por vez, cedendo a vez à tela entre eles (antes todos de uma vez travavam a abertura/toque)
let silSerie = Promise.resolve();
function silEnfileira(fn) { const r = silSerie.then(() => new Promise(ok => (window.requestIdleCallback ? requestIdleCallback(() => ok(), { timeout: 400 }) : setTimeout(ok, 40)))).then(fn); silSerie = r.catch(() => {}); return r; }
function silPronto(d, forca) { if (!d) return d; if (silCache.has(d)) return silCache.get(d) || d; if (!SIL.pronto) return d;
  const k = silKey(d); if (SIL.mem.has(k) && !forca) { const v = SIL.mem.get(k); silCache.set(d, v); return v || d; }
  silCache.set(d, false); silPend.add(d); silFilaN++;
  // v622: quando o recorte termina, troca só o src da imagem — reconstruir a lista fazia a foto sumir e voltar
  silEnfileira(() => silRecorta(d)).then(v => { silCache.set(d, v); silGrava(d, v); silPend.delete(d); silFilaN--; if (silFilaN <= 0) { clearTimeout(silTm); silTm = setTimeout(() => { if (silFilaN > 0) return; try { silPatch(); } catch (e) {} try { saudeRepinta && saudeRepinta(); } catch (e) {} }, 120); } }); return d; }

// v761: «Corrigir contorno» — limpa os pixels soltos/claros que sobraram na borda do recorte (cada toque limpa um pouco mais; dá para desfazer)
function silLimpa(src) { return new Promise(res => { const im = new Image(); im.onload = () => { try {
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h), px = d.data, N = w * h;
  const op = i => px[i * 4 + 3] > 24, claro = i => { const o = i * 4, mn = Math.min(px[o], px[o + 1], px[o + 2]), mx = Math.max(px[o], px[o + 1], px[o + 2]); return mn >= 170 && mx - mn <= 40; };
  const borda = i => { const xx = i % w, yy = (i / w) | 0; return xx === 0 || yy === 0 || xx === w - 1 || yy === h - 1 || !op(i - 1) || !op(i + 1) || !op(i - w) || !op(i + w); };
  for (let it = 0; it < 2; it++) { const rm = []; for (let i = 0; i < N; i++) if (op(i) && claro(i) && borda(i)) rm.push(i); rm.forEach(i => { px[i * 4 + 3] = 0; }); }   // descasca o claro colado no fundo
  for (let it = 0; it < 2; it++) { const rm = []; for (let i = 0; i < N; i++) { if (!op(i)) continue; const xx = i % w, yy = (i / w) | 0; let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = xx + dx, Y = yy + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && op(Y * w + X)) n++; } if (n <= 3) rm.push(i); } rm.forEach(i => { px[i * 4 + 3] = 0; }); }   // tira pontinhos e pontas finas
  const vs = new Uint8Array(N), comps = []; for (let i = 0; i < N; i++) { if (vs[i] || !op(i)) continue; const cl = [i]; vs[i] = 1; for (let q = 0; q < cl.length; q++) { const k = cl[q], xx = k % w, yy = (k / w) | 0; for (const j of [xx > 0 ? k - 1 : -1, xx < w - 1 ? k + 1 : -1, yy > 0 ? k - w : -1, yy < h - 1 ? k + w : -1]) if (j >= 0 && !vs[j] && op(j)) { vs[j] = 1; cl.push(j); } } comps.push(cl); }
  const mxc = comps.reduce((a, b) => Math.max(a, b.length), 0); comps.forEach(cl => { if (cl.length < mxc * .04) cl.forEach(i => { px[i * 4 + 3] = 0; }); });   // pedaços soltos
  for (let i = 0; i < N; i++) { if (!op(i) || px[i * 4 + 3] < 255) continue; if (borda(i)) px[i * 4 + 3] = 170; }   // borda suave
  x.putImageData(d, 0, 0); res(c.toDataURL("image/png")); } catch (e) { res(null); } }; im.onerror = () => res(null); im.src = src; }); }
async function fotoManual(id, canvas, aviso) {   // v844: contorno manual (quadrado/oval) sobre a foto atual
  toast(aviso); const bin = atob(canvas.toDataURL("image/png").split(",")[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); const blob = new Blob([u8], { type: "image/png" }); const r = await fotoContorna(new File([blob], "foto.png", { type: "image/png" }), true);
  if (r) { fotoGaleria = false; await fotoSalva(id, r, true); } }
async function fotoCorrige(id) {
  const p = products.find(x => x.id === id); if (!p) return; const d = fotoDe(p); if (!d) { toast("Este produto ainda não tem foto."); return; }
  const antes = d.replace(/#a$/, "");
  // 1) IA: refaz o recorte do zero na foto guardada, com borda suave de verdade (resolve produto branco em fundo branco) e grava para todos os aparelhos
  try { const im0 = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = antes; });
    // v842: foto já recortada tem partes transparentes — achata sobre branco para a IA enxergar o produto inteiro
    const fl = document.createElement("canvas"); fl.width = im0.naturalWidth; fl.height = im0.naturalHeight; const fx = fl.getContext("2d", { willReadFrequently: true }); fx.fillStyle = "#fff"; fx.fillRect(0, 0, fl.width, fl.height); fx.drawImage(im0, 0, 0);
    let area0 = 0; try { const o = document.createElement("canvas"); o.width = fl.width; o.height = fl.height; const ox = o.getContext("2d", { willReadFrequently: true }); ox.drawImage(im0, 0, 0); const dd = ox.getImageData(0, 0, o.width, o.height).data; for (let i = 3; i < dd.length; i += 4) if (dd[i] > 127) area0++; } catch (e) {}
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = fl.toDataURL("image/png"); });
    const b = await mlRemoveFundo(im, t => toast(t), true);
    if (b && area0) { const bi = await createImageBitmap(b), o2 = document.createElement("canvas"); o2.width = bi.width; o2.height = bi.height; const x2 = o2.getContext("2d", { willReadFrequently: true }); x2.drawImage(bi, 0, 0); const d2 = x2.getImageData(0, 0, o2.width, o2.height).data; let a1 = 0; for (let i = 3; i < d2.length; i += 4) if (d2[i] > 127) a1++;
      if (a1 < area0 * 0.75) return fotoManual(id, fl, "A IA cortou parte do produto. Abra o quadrado ou o oval em volta dele."); }
    if (!b) return fotoManual(id, fl, "A IA não achou o produto com clareza. Abra o quadrado ou o oval em volta dele.");
    if (b) { fotoGaleria = false; await fotoSalva(id, b, true); toast("Contorno refeito pela IA.", "Desfazer", async () => { try { const r = await (await fetch(antes)).blob(); fotoGaleria = false; await fotoSalva(id, r, true); } catch (e) {} }); return; } } catch (e) { console.warn("ia-contorno", e); }
  // 2) sem IA (sem rede para baixar o modelo, ou não achou o produto): limpeza simples dos pixels da borda
  const cur = silCache.get(d); if (!cur) { toast("Não consegui corrigir esta foto."); return; }
  toast("Corrigindo o contorno…"); const nv = await silLimpa(cur); if (!nv) { toast("Não consegui corrigir esta foto."); return; }
  const troca = v => { silCache.set(d, v); silGrava(d, v); document.querySelectorAll("img.ico-img, img.pf-img").forEach(im => { if (im.getAttribute("src") === (v === nv ? cur : nv)) im.src = v; }); try { render(); } catch (e) {} };
  troca(nv); toast("Contorno limpo. Toque de novo para limpar mais.", "Desfazer", () => troca(cur)); }
const fotosConhecidas = () => !db || FIDB.lido || fotosPronto;   // v608: antes das fotos do aparelho serem lidas, não sabemos se o produto tem foto
const icoLado = p => fotoDe(p) || !iconesOn() || !p || p.category !== PER ? "" : !fotosConhecidas() ? `<span class="ico-tile ico-carr" aria-hidden="true"></span>` : `<span class="ico-tile ico-vazio" aria-hidden="true">${ico("cam", "ic")}</span>`;   // v458: emoji do produto num quadrado do mesmo tamanho da foto
// v473: a nota vira um balão amarelo no canto da foto do produto (sem foto/quadrado, o ícone continua ao lado do nome)
const leadNota = p => { const l = fotoLado(p) || icoLado(p); if (!l) return ""; const n = notaDe(p.id), pm = n && /ja na promocao/.test(norm(n.t)); const conf = notasDe(p.id).some(x => norm(x.t) === "conferir"), pa = pm ? notasDe(p.id).find(x => /ja na promocao/.test(norm(x.t))) : null, ate = pa && /^\d{4}-\d\d-\d\d$/.test(pa.ate || "") ? pa.ate : "", acabou = ate && daysLeft(ate) !== null && daysLeft(ate) < 0; return `<span class="pi-lead${pm ? " promo" : ""}${conf ? " confere" : ""}">${l}${pm ? `<em class="pi-ate${acabou ? " fim" : ""}${ate ? "" : " sem"}" data-promoate="${esc(p.id)}" role="button" aria-label="Promoção até">${ate ? (acabou ? "ACABOU " : "até ") + esc(fmtCurto(ate).slice(0, 5)) : "＋ até quando?"}</em>` : ""}${conf ? '<em class="pi-excl" aria-label="Conferir">!</em>' : ""}</span>`; };
const fotoLado = p => { const d = fotoDe(p); if (!d) return ""; const s = silPronto(d); return `<span class="ico ico-foto ico-lado${s !== d ? " sil" : ""}${s === d && silEspera(d) ? " silw" : ""}" data-id="${esc(p.id)}"><img class="ico-img" src="${s}" alt="" decoding="async"></span>`; };   // lista de Validades: foto na lateral
// v622: quando muda só a foto (chegou do aparelho/nuvem ou terminou o recorte), troca a imagem no lugar — nunca reconstrói a lista inteira
function fotosPatchLista() {
  const L = $("list");
  if (!L || !L.querySelector(".pitem")) { render(); return; }   // ainda é o esqueleto: este é o 1º desenho com foto
  const porId = new Map(products.map(p => [p.id, p]));
  L.querySelectorAll(".pitem .pi-lead").forEach(lead => {
    const p = porId.get((lead.closest(".pitem") || {}).dataset.id); if (!p) return;
    const d = fotoDe(p), im = lead.querySelector("img.ico-img"), span = lead.querySelector(".ico-lado, .ico-vazio, .ico-tile");
    if (!d) { if (span && (span.classList.contains("ico-foto") || span.classList.contains("ico-carr"))) lead.innerHTML = icoLado(p); return; }
    let el = im && im.parentElement;
    if (!im || !el || !el.classList.contains("ico-lado")) { lead.innerHTML = fotoLado(p); return; }
    const v = silPronto(d);
    if (im.getAttribute("src") !== v) im.src = v;
    el.classList.toggle("sil", v !== d); el.classList.remove("silw");
    if (v === d && silEspera(d)) el.classList.add("silw");   // v622: continua visível até o recorte entrar (CSS próprio)
    const n = notaDe(p.id); lead.classList.toggle("promo", !!n && /ja na promocao/.test(norm(n.t)));
  });
  L.querySelectorAll(".pgp .pgt[data-id]").forEach(el => {
    const p = porId.get(el.dataset.id); if (!p || !p.name) return;
    const d0 = fotoVal(fotoK(p.name)); if (!d0) return;
    const d = silPronto(d0), im = el.querySelector("img");
    if (im && im.getAttribute("src") !== d) im.src = d;
    el.classList.toggle("sil", d !== d0); el.classList.remove("silw");
    if (d === d0 && silEspera(d0)) el.classList.add("silw");
  });
  try { document.querySelectorAll("#plLista .ico-lado[data-pid]").forEach(el => {
    const ft = plFt[el.dataset.pid]; if (!ft) return;
    const v = silPronto(ft), im = el.querySelector("img");
    if (im && im.getAttribute("src") !== v) im.src = v;
    el.classList.toggle("sil", v !== ft); el.classList.remove("silw");
    if (v === ft && silEspera(ft)) el.classList.add("silw");
  }); } catch (e) {}
}
let fotoIcTimer = 0, fotoVer = 0, famMemo = { p: null, n: -1, v: -1, m: new Map() };
// foto para os balões e linhas da Doação (FLV): a do nome exato; senão a de qualquer produto da mesma família (1ª palavra: Banana, Tomate…)
function famFotos() { if (famMemo.p === products && famMemo.n === products.length && famMemo.v === fotoVer) return famMemo.m;
  const m = new Map(); products.forEach(p => { if (!p || !p.name) return; const d = fotoCache[fotoK(p.name)]; if (!d) return; const k = dFamKey(p.name); if (k && !m.has(k)) m.set(k, d); });
  famMemo = { p: products, n: products.length, v: fotoVer, m }; return m; }
function balFoto(w) { if (!iconesOn() || !w) return ""; const ex = fotoCache[fotoK(w)]; if (ex) return ex; const k = dFamKey(w); return k ? (famFotos().get(k) || "") : ""; }
function fotoIcones() { clearTimeout(fotoIcTimer); fotoIcTimer = setTimeout(() => { fotoVer++; try { fotosPatchLista(); } catch (e) { try { render(); } catch (x) {} } try { if (SETOR === FIS || (curTab === "Cadastros" && !(document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)))) cadPaint(); } catch (e) {} try { if ($("dTop6")) renderDon(); } catch (e) {} try { if ($("eLista")) renderLabels(); } catch (e) {} try { if ($("pesLista") && $("pesLista").children.length) renderPesaveis(); } catch (e) {} }, 60); }
// v517: fotos guardadas no aparelho (IndexedDB): aparecem na hora ao abrir; a nuvem só atualiza o que mudou
const FIDB = { db: null };
const idbReq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function fidbCarrega() {
  try { FIDB.db = await new Promise(ok => { try { const r = indexedDB.open("validamais-fotos-cache", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
    if (!FIDB.db) return; const st = FIDB.db.transaction("f").objectStore("f"), ks = await idbReq(st.getAllKeys()), vs = await idbReq(st.getAll()); let n = 0;
    ks.forEach((k, i) => { if (fotoCache[k] === undefined && vs[i]) { fotoCache[k] = vs[i]; n++; } });
    FIDB.n = ks.length; FIDB.mudou = n > 0;   // v622: um único aviso, depois de marcar como lido — evita o desenho sem foto seguido do com foto
  } catch (e) { console.warn("fotos-cache", e); } finally { FIDB.lido = true; fotoIcones(); }
}
function fidbGrava(ch) {   // ch: [[chave, dado|null]]
  try { if (!FIDB.db || !ch.length) return; const st = FIDB.db.transaction("f", "readwrite").objectStore("f"); ch.forEach(([k, d]) => d ? st.put(d, k) : st.delete(k)); } catch (e) { console.warn("fotos-cache", e); }
}
// v1073: quando a foto foi salva, por quem e se substituiu outra (campos em, por, tr do documento da foto)
const fotoMeta = {};
function fotoQuando(k) { const m = fotoMeta[k]; if (!m || !m.tr || !m.em) return ""; return "Trocada em " + new Date(m.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às") + (m.por ? " · " + m.por : ""); }   // só fala quando a foto foi trocada
function fotosTodas() {
  if (fotosOuvindo) return; fotosOuvindo = true;
  if (!db) { const m = store.get(FTK, {}); Object.keys(m).forEach(k => { fotoCache[k] = m[k]; }); fotosPronto = true; return; }
  const t0 = Date.now();
  try { V.onSnapshot(V.query(V.collection(db, "sh_cfg"), V.where("d", ">=", "data:")), { includeMetadataChanges: true }, sn => {   // com metadata: avisa também quando só a origem muda (cache → servidor)
    const gr = []; sn.docChanges().forEach(c => { const x = c.type === "removed" ? null : c.doc.data(), d = x ? (x.d || "") : ""; if (x) fotoMeta[c.doc.id] = { em: x.em, por: x.por, tr: x.tr, n: x.n }; else delete fotoMeta[c.doc.id]; if (fotoCache[c.doc.id] !== d) { fotoCache[c.doc.id] = d; gr.push([c.doc.id, d || null]); } }); fidbGrava(gr);
    if (!sn.metadata.fromCache || Date.now() - t0 > 6000) fotosPronto = true;
    fotoIcones(); try { saudeRepinta && saudeRepinta(); } catch (e) {}
    try { if (curTab === "Etiquetas" && flvLike()) renderLabels(); } catch (e) {}   // v501: foto chegou, repinta a lista de etiquetas
  }, e => { console.warn("fotos", e); fotosErro = true; try { saudeRepinta && saudeRepinta(); } catch (x) {} });
    setTimeout(() => { if (!fotosPronto && !fotosErro) { fotosPronto = true; try { saudeRepinta && saudeRepinta(); } catch (e) {} } }, 7000);   // se a nuvem não confirmar, vale o que veio do cache
  } catch (e) { console.warn("fotos", e); fotosErro = true; }
}
function fotoReduz(file) {   // miniatura: lado maior 360 px, JPEG (~10–25 KB)
  return new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { URL.revokeObjectURL(u); const f = Math.min(1, 360 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * f); c.height = Math.round(im.height * f);
      const cx = c.getContext("2d"); if (file.type === "image/png") { cx.drawImage(im, 0, 0, c.width, c.height); let d = c.toDataURL("image/png"), k = 1; while (d.length > 240000 && k > .5) { k -= .15; c.width = Math.round(im.width * f * k); c.height = Math.round(im.height * f * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); d = c.toDataURL("image/png"); } return ok(d); }   // v762: PNG com transparência (recorte da IA) fica como está
      cx.fillStyle = "#fff"; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height); let q = 0.65, d = c.toDataURL("image/jpeg", q); while (d.length > 90000 && q > 0.3) { q -= 0.1; d = c.toDataURL("image/jpeg", q); } ok(d); };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; im.src = u; });
}
// v756: REMOVER FUNDO AUTOMÁTICO por IA, no próprio aparelho (modelo U²-Net pequeno, ~4,5 MB, baixado uma vez e guardado). Se não ficar bom: «Contornar com o dedo» (v755).
let mlSess = null;
async function mlCarrega(msg) {
  if (mlSess) return mlSess;
  if (!window.ort) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "ml/ort.wasm.min.js"; sc.onload = ok; sc.onerror = () => no(new Error("ort")); document.head.appendChild(sc); });
  ort.env.wasm.wasmPaths = "ml/"; ort.env.wasm.numThreads = 1; ort.env.logLevel = "error";
  msg("Preparando a IA… (na 1ª vez baixa ~15 MB e guarda no aparelho)");
  const r = await fetch("ml/u2netp.onnx"); if (!r.ok) throw new Error("modelo"); const buf = await r.arrayBuffer();
  mlSess = await ort.InferenceSession.create(buf, { executionProviders: ["wasm"] }); return mlSess; }
// devolve um Blob JPEG com o produto sobre fundo branco, cortado em volta; ou null se a IA não achou um produto claro
async function mlRemoveFundo(im, msg, alfa) {   // alfa: devolve PNG com transparência de verdade (borda suave da IA, sem recorte por cor)
  const sess = await mlCarrega(msg); msg("Removendo o fundo…"); await new Promise(r => setTimeout(r, 30));
  const S = 320, c = document.createElement("canvas"); c.width = c.height = S; const cx = c.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0, S, S);
  const px = cx.getImageData(0, 0, S, S).data, N = S * S, arr = new Float32Array(3 * N); let mx = 1; for (let i = 0; i < N; i++) { const q = i * 4; mx = Math.max(mx, px[q], px[q + 1], px[q + 2]); }
  const M = [0.485, 0.456, 0.406], D = [0.229, 0.224, 0.225];
  for (let i = 0; i < N; i++) for (let ch = 0; ch < 3; ch++) arr[ch * N + i] = (px[i * 4 + ch] / mx - M[ch]) / D[ch];
  const out = await sess.run({ [sess.inputNames[0]]: new ort.Tensor("float32", arr, [1, 3, S, S]) }), pr = out[sess.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) { lo = Math.min(lo, pr[i]); hi = Math.max(hi, pr[i]); } const rg = Math.max(1e-6, hi - lo);
  const mc = document.createElement("canvas"); mc.width = mc.height = S; const mcx = mc.getContext("2d"), md = mcx.createImageData(S, S);
  for (let i = 0; i < N; i++) { const a = Math.round(255 * (pr[i] - lo) / rg); md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = 255; md.data[i * 4 + 3] = a; } mcx.putImageData(md, 0, 0);
  const k = Math.min(1, 1400 / Math.max(im.width, im.height)), W = Math.round(im.width * k), H = Math.round(im.height * k);
  const oc = document.createElement("canvas"); oc.width = W; oc.height = H; const ox = oc.getContext("2d", { willReadFrequently: true }); ox.drawImage(im, 0, 0, W, H);
  const mk = document.createElement("canvas"); mk.width = W; mk.height = H; const mkx = mk.getContext("2d", { willReadFrequently: true }); mkx.imageSmoothingQuality = "high"; mkx.drawImage(mc, 0, 0, W, H);
  const id = ox.getImageData(0, 0, W, H), m = mkx.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4; let a = m[q + 3] / 255; const t0 = alfa ? .45 : .3, t1 = alfa ? .85 : .7; a = a <= t0 ? 0 : a >= t1 ? 1 : (a - t0) / (t1 - t0); a = a * a * (3 - 2 * a);
    if (a > .5) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (alfa) { id.data[q + 3] = Math.round(255 * a); continue; } id.data[q] = id.data[q] * a + 255 * (1 - a); id.data[q + 1] = id.data[q + 1] * a + 255 * (1 - a); id.data[q + 2] = id.data[q + 2] * a + 255 * (1 - a); id.data[q + 3] = 255; }
  if (alfa) { const T = W * H, bg = new Uint8Array(T), st = []; const op = i => id.data[i * 4 + 3] > 127;   // v842: o que não é fundo ligado às bordas e ficou transparente por dentro do produto (rótulo claro, embalagem branca) volta a ser produto
    const push = i => { if (!bg[i] && !op(i)) { bg[i] = 1; st.push(i); } };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (st.length) { const i = st.pop(), x = i % W; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < T - W) push(i + W); }
    for (let i = 0; i < T; i++) if (!bg[i] && !op(i)) { id.data[i * 4 + 3] = 255; n++; if (i % W < x0) x0 = i % W; } }
  if (alfa) { // v846: foto de catálogo com fundo liso (branco): se a IA tirou só parte (ex.: embalagem clara tratada como fundo), vale o fundo liso ligado às bordas
    const T = W * H, d = id.data, cor = (x, y) => { const o = (y * W + x) * 4; return [d[o], d[o + 1], d[o + 2]]; }, cs = [cor(1, 1), cor(W - 2, 1), cor(1, H - 2), cor(W - 2, H - 2)];
    const ref = [0, 1, 2].map(c => Math.round(cs.reduce((s, v) => s + v[c], 0) / 4)), liso = cs.every(v => Math.max(Math.abs(v[0] - ref[0]), Math.abs(v[1] - ref[1]), Math.abs(v[2] - ref[2])) <= 14);
    if (liso) { const vis = new Uint8Array(T), st = []; const perto = i => { const o = i * 4; return Math.max(Math.abs(d[o] - ref[0]), Math.abs(d[o + 1] - ref[1]), Math.abs(d[o + 2] - ref[2])) <= 24; };
      const push = i => { if (!vis[i] && perto(i)) { vis[i] = 1; st.push(i); } };
      for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
      while (st.length) { const i = st.pop(), x = i % W; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < T - W) push(i + W); }
      let nf = 0; for (let i = 0; i < T; i++) if (!vis[i]) nf++;
      if (nf > n * 1.3 && nf < T * 0.97) { let fx0 = W, fy0 = H, fx1 = 0, fy1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (vis[i]) { d[i * 4 + 3] = 0; continue; } d[i * 4 + 3] = 255; if (x < fx0) fx0 = x; if (x > fx1) fx1 = x; if (y < fy0) fy0 = y; if (y > fy1) fy1 = y; }
        n = nf; x0 = fx0; y0 = fy0; x1 = fx1; y1 = fy1; } } }
  if (n < W * H * 0.04 || n > W * H * 0.97) return null;   // nada achado, ou a foto toda é «produto»
  ox.putImageData(id, 0, 0); const mg = Math.round(0.04 * Math.max(x1 - x0, y1 - y0)), sx = Math.max(0, x0 - mg), sy = Math.max(0, y0 - mg), sw = Math.min(W, x1 + mg) - sx, sh = Math.min(H, y1 + mg) - sy;
  const fc = document.createElement("canvas"); fc.width = sw; fc.height = sh; const fx = fc.getContext("2d"); if (!alfa) { fx.fillStyle = "#fff"; fx.fillRect(0, 0, sw, sh); } fx.drawImage(oc, sx, sy, sw, sh, 0, 0, sw, sh);
  return new Promise(res => fc.toBlob(b => res(b), alfa ? "image/png" : "image/jpeg", 0.92)); }
function fotoContorna(file, direto) { return new Promise(res => {
  const im = new Image(), u = URL.createObjectURL(file);
  im.onerror = () => { URL.revokeObjectURL(u); res(file); };
  im.onload = () => {
    const ov = document.createElement("div"); ov.id = "ctn"; document.body.appendChild(ov); document.documentElement.classList.add("ctn-on");
    const sai = v => { document.documentElement.classList.remove("ctn-on"); ov.remove(); URL.revokeObjectURL(u); res(v); };
    const Wd = Math.round(Math.min(window.innerWidth - 20, im.width * (window.innerHeight * 0.55) / im.height)), prev = `<img class="ctn-img" src="${u}" alt="" style="width:${Wd}px">`;
    const btn = c => ov.querySelector('[data-c="' + c + '"]');
    let vivo = true;
    if (direto) { vivo = false; setTimeout(() => lasso(), 0); return; }   // v844: «Refazer contorno» sem acerto da IA: vai direto para o quadrado/oval
    // ---- passo 1: IA automática ----
    ov.innerHTML = '<div class="ctn-t"><b>Removendo o fundo…</b><small id="ctnMsg">Iniciando…</small></div><div class="ctn-ld">' + prev + '</div><div class="ctn-b"><button type="button" class="secondary" data-c="x">✕ Cancelar</button><button type="button" class="secondary" data-c="m">✎ Contornar com o dedo</button></div>';
    const msg = t => { const e = ov.querySelector("#ctnMsg"); if (e) e.textContent = t; };
    ov.addEventListener("click", e => { const c = e.target.closest && e.target.closest("[data-c]"); if (!c || c.disabled) return; const a = c.dataset.c;
      if (a === "x") { vivo = false; return sai(null); } if (a === "p") return sai(file); if (a === "m") { vivo = false; return lasso(); }
      if (a === "ia") return sai(resultado); });
    let resultado = null;
    mlRemoveFundo(im, msg, true).then(b => { if (!vivo) return;
      if (!b) { toast("A IA não achou o produto com clareza. Contorne com o dedo."); vivo = false; return lasso(); }
      resultado = b; const ru = URL.createObjectURL(b);
      ov.innerHTML = '<div class="ctn-t"><b>Fundo removido</b><small>Confira se o produto ficou inteiro. Se faltou ou sobrou algo, contorne com o dedo.</small></div><div class="ctn-ld"><img class="ctn-img ctn-res" src="' + ru + '" alt="" style="max-width:' + (window.innerWidth - 20) + 'px;max-height:' + Math.round(window.innerHeight * 0.55) + 'px"></div><div class="ctn-b"><button type="button" class="secondary" data-c="x">✕ Cancelar</button><button type="button" class="secondary" data-c="m">🪄 Tirar fundo à mão</button><button type="button" class="secondary" data-c="p">Pular</button><button type="button" class="ctn-ok" data-c="ia">✓ Usar</button></div>'; })
      .catch(err => { if (!vivo) return; console.warn(err); toast("Sem a IA agora (precisa baixar o modelo uma vez). Contorne com o dedo."); vivo = false; lasso(); });
    // ---- passo 2 (reserva): contorno com o dedo ----
    function lasso() {
    ov.innerHTML = '<div class="ctn-t"><b>Contorne o produto</b><small id="ctnD">Toque no fundo (o quadrado atrás do produto) para apagá-lo. Toque de novo se sobrar alguma parte.</small></div><div class="ctn-m"><button type="button" data-m="v" class="on">🪄 Tirar fundo</button><button type="button" data-m="q">▭ Quadrado</button><button type="button" data-m="o">⬭ Oval</button></div><div class="ctn-t2" id="ctnTw"><span>Força</span><input type="range" id="ctnT" min="8" max="110" value="24" aria-label="Força para apagar o fundo"></div><canvas id="ctnC"></canvas><div class="ctn-b"><button type="button" class="secondary" data-c="x">✕ Cancelar</button><button type="button" class="secondary" data-c="r" disabled>↺ Refazer</button><button type="button" class="secondary" data-c="p">Pular</button><button type="button" class="ctn-ok" data-c="ok" disabled>✓ Usar contorno</button></div>';
    const cv = ov.querySelector("#ctnC"), cx = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
    const k = Math.min((window.innerWidth - 20) / im.width, (window.innerHeight * 0.6) / im.height), W = Math.round(im.width * k), H = Math.round(im.height * k);
    cv.style.width = W + "px"; cv.style.height = H + "px"; cv.width = W * dpr; cv.height = H * dpr;
    let pts = [], fechado = false, des = false, modo = "v", oi = null;
    // v845: «Tirar fundo» — toque no fundo e ele (a cor parecida ligada ao ponto tocado) fica transparente
    const sc = Math.min(1, 1400 / Math.max(im.width, im.height)), wc = document.createElement("canvas"); wc.width = Math.round(im.width * sc); wc.height = Math.round(im.height * sc); const wx = wc.getContext("2d", { willReadFrequently: true });
    const wcReset = () => { wx.clearRect(0, 0, wc.width, wc.height); wx.drawImage(im, 0, 0, wc.width, wc.height); }; wcReset(); let toques = 0;
    const varinha = (px, py) => { const w = wc.width, h = wc.height, d = wx.getImageData(0, 0, w, h), a = d.data, T = Number(ov.querySelector("#ctnT").value) || 24, x0 = Math.max(0, Math.min(w - 1, Math.round(px / W * w))), y0 = Math.max(0, Math.min(h - 1, Math.round(py / H * h))), o0 = (y0 * w + x0) * 4;
      if (a[o0 + 3] < 20) return; const r0 = a[o0], g0 = a[o0 + 1], b0 = a[o0 + 2], vis = new Uint8Array(w * h), st = [y0 * w + x0]; vis[st[0]] = 1;
      while (st.length) { const i = st.pop(), o = i * 4; if (a[o + 3] >= 20 && Math.max(Math.abs(a[o] - r0), Math.abs(a[o + 1] - g0), Math.abs(a[o + 2] - b0)) > T) continue; a[o + 3] = 0; const x = i % w; if (x > 0 && !vis[i - 1]) { vis[i - 1] = 1; st.push(i - 1); } if (x < w - 1 && !vis[i + 1]) { vis[i + 1] = 1; st.push(i + 1); } if (i >= w && !vis[i - w]) { vis[i - w] = 1; st.push(i - w); } if (i < w * h - w && !vis[i + w]) { vis[i + w] = 1; st.push(i + w); } }
      wx.putImageData(d, 0, 0); toques++; };
    const caminho = () => { cx.beginPath(); pts.forEach((q, i) => i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])); if (fechado) cx.closePath(); };
    const pinta = () => { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      if (modo === "v") { for (let yy = 0; yy < H; yy += 12) for (let xx = 0; xx < W; xx += 12) { cx.fillStyle = ((xx + yy) / 12) % 2 ? "#cfd3d8" : "#f4f6f8"; cx.fillRect(xx, yy, 12, 12); } cx.drawImage(wc, 0, 0, W, H); return; }
      cx.drawImage(im, 0, 0, W, H);
      if (pts.length > 1) { if (fechado) { cx.save(); cx.beginPath(); cx.rect(0, 0, W, H); pts.forEach((q, i) => i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])); cx.closePath(); cx.fillStyle = "rgba(255,255,255,.82)"; cx.fill("evenodd"); cx.restore(); }
        caminho(); cx.lineWidth = 3; cx.lineJoin = "round"; cx.lineCap = "round"; cx.strokeStyle = "#e8a800"; cx.setLineDash(fechado ? [] : [7, 5]); cx.stroke(); cx.setLineDash([]); } };
    pinta();
    const pos = e => { const r = cv.getBoundingClientRect(); return [Math.min(W, Math.max(0, e.clientX - r.left)), Math.min(H, Math.max(0, e.clientY - r.top))]; };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} const p0 = pos(e); if (modo === "v") { varinha(p0[0], p0[1]); pinta(); btn("ok").disabled = !toques; btn("r").disabled = !toques; return; } des = true; pts = [p0]; oi = p0; fechado = false; btn("ok").disabled = true; btn("r").disabled = true; pinta(); });
    cv.addEventListener("pointermove", e => { if (!des) return; const q = pos(e);
      if (modo === "q") { pts = [[oi[0], oi[1]], [q[0], oi[1]], [q[0], q[1]], [oi[0], q[1]]]; pinta(); return; }
      if (modo === "o") { const cxo = (oi[0] + q[0]) / 2, cyo = (oi[1] + q[1]) / 2, rx = Math.abs(q[0] - oi[0]) / 2, ry = Math.abs(q[1] - oi[1]) / 2; pts = []; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI; pts.push([cxo + rx * Math.cos(a), cyo + ry * Math.sin(a)]); } pinta(); return; }
      const l = pts[pts.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 3) { pts.push(q); pinta(); } });
    const fim = e => { if (!des) return; des = false;
      if (modo === "q") { let ar = 0; if (pts.length === 4) ar = Math.abs(pts[2][0] - pts[0][0]) * Math.abs(pts[2][1] - pts[0][1]); if (ar < W * H * 0.03) { pts = []; fechado = false; pinta(); toast("Arraste na diagonal para abrir o quadrado em volta do produto."); return; } fechado = true; pinta(); btn("ok").disabled = false; btn("r").disabled = false; return; }
      let a = 0; for (let i = 0; i < pts.length; i++) { const q = pts[i], n = pts[(i + 1) % pts.length]; a += q[0] * n[1] - n[0] * q[1]; } a = Math.abs(a / 2);
      if (pts.length < 12 || a < W * H * 0.03) { pts = []; fechado = false; pinta(); toast("Contorne o produto inteiro, dando a volta nele."); return; }
      fechado = true; pinta(); btn("ok").disabled = false; btn("r").disabled = false; };
    cv.addEventListener("pointerup", fim); cv.addEventListener("pointercancel", fim);
    ov.onclick = e => { const mb = e.target.closest && e.target.closest("[data-m]"); if (mb) { modo = mb.dataset.m; ov.querySelectorAll("[data-m]").forEach(b => b.classList.toggle("on", b === mb)); pts = []; fechado = false; btn("ok").disabled = true; btn("r").disabled = true; ov.querySelector("#ctnTw").style.display = modo === "v" ? "" : "none"; if (modo === "v") { wcReset(); toques = 0; } ov.querySelector("#ctnD").textContent = modo === "v" ? "Toque no fundo (o quadrado atrás do produto) para apagá-lo. Toque de novo se sobrar alguma parte." : modo === "o" ? "Arraste o dedo na diagonal para abrir um oval em volta do produto." : "Arraste o dedo na diagonal para abrir um quadrado em volta do produto. O fundo será removido."; return pinta(); }
      const c = e.target.closest && e.target.closest("[data-c]"); if (!c || c.disabled) return; const a = c.dataset.c;
      if (a === "x") return sai(null); if (a === "p") return sai(file); if (a === "r") { if (modo === "v") { wcReset(); toques = 0; btn("ok").disabled = true; btn("r").disabled = true; return pinta(); } pts = []; fechado = false;  btn("ok").disabled = true; btn("r").disabled = true; return pinta(); }
      if (modo === "v") { const w = wc.width, h = wc.height, a = wx.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 <= x0 || y1 <= y0) { toast("Nada sobrou da foto. Toque em Refazer."); return; } const m2 = 2, sx = Math.max(0, x0 - m2), sy = Math.max(0, y0 - m2), sw = Math.min(w, x1 + m2 + 1) - sx, sh = Math.min(h, y1 + m2 + 1) - sy, o = document.createElement("canvas"); o.width = sw; o.height = sh; o.getContext("2d").drawImage(wc, sx, sy, sw, sh, 0, 0, sw, sh); return o.toBlob(b => sai(b || file), "image/png"); }
      // a === "ok": recorta no tamanho original (no máximo 1400 px), tudo fora do contorno em branco
      const s = Math.min(1, 1400 / Math.max(im.width, im.height)), sx = im.width / W;
      const xs = pts.map(q => q[0] * sx * s), ys = pts.map(q => q[1] * sx * s), m = 0.03 * Math.max(im.width, im.height) * s;
      const x0 = Math.max(0, Math.min(...xs) - m), y0 = Math.max(0, Math.min(...ys) - m), x1 = Math.min(im.width * s, Math.max(...xs) + m), y1 = Math.min(im.height * s, Math.max(...ys) + m);
      const o = document.createElement("canvas"); o.width = Math.max(8, Math.round(x1 - x0)); o.height = Math.max(8, Math.round(y1 - y0)); const ox = o.getContext("2d");
      ox.fillStyle = "#fff"; ox.fillRect(0, 0, o.width, o.height); ox.save(); ox.translate(-x0, -y0); ox.beginPath(); pts.forEach((q, i) => i ? ox.lineTo(q[0] * sx * s, q[1] * sx * s) : ox.moveTo(q[0] * sx * s, q[1] * sx * s)); ox.closePath(); ox.clip(); ox.drawImage(im, 0, 0, im.width * s, im.height * s); ox.restore();
      o.toBlob(b => sai(b || file), "image/jpeg", 0.92); };
    }
  }; im.src = u; }); }

const fotoContornaOpc = async (file, ehGaleria) => (ehRenato() && ehGaleria) ? fotoContorna(file) : file;   // só o Renato, só imagens da galeria

async function fotoSalva(id, file, semLog) {
  const p = products.find(x => x.id === id); if (!p || !file) return; const k = fotoK(p.name), fotoTinha = !!fotoCache[k];
  let gOrig = fotoGaleria; { const g = fotoGaleria; fotoGaleria = false; file = await fotoContornaOpc(file, g); if (!file) return; }
  try { const d = await fotoReduz(file); fotoCache[k] = d; const meta = { n: p.name.slice(0, 120), por: myName().slice(0, 40), em: Date.now(), tr: fotoTinha }; fotoMeta[k] = meta;
    if (db) await V.setDoc(V.doc(db, "sh_cfg", k), { d, ...meta }); else { const m = store.get(FTK, {}); m[k] = d; store.set(FTK, m); }
    fotoPaint(id); toast("Foto salva para todos os lotes deste produto."); if (!semLog) logAtv("foto", `${p.name} · ${gOrig ? "imagem da galeria/internet" : "tirada na câmera"}${fotoTinha ? " (trocou a existente)" : " (foto nova)"}`); }
  catch (e) { console.warn(e); delete fotoCache[k]; fotoPaint(id); toast("Não consegui salvar a foto."); }
}
async function fotoGravaNome(name, file) {   // grava a foto pelo nome (usado no cadastro, antes de existir o id)
  file = await fotoContornaOpc(file, true); if (!file) return false;
  const k = fotoK(name), tinha = !!fotoCache[k]; try { const d = await fotoReduz(file); fotoCache[k] = d; const meta = { n: name.slice(0, 120), por: myName().slice(0, 40), em: Date.now(), tr: tinha }; fotoMeta[k] = meta;
    if (db) await V.setDoc(V.doc(db, "sh_cfg", k), { d, ...meta }); else { const m = store.get(FTK, {}); m[k] = d; store.set(FTK, m); } return true; }
  catch (e) { console.warn(e); delete fotoCache[k]; return false; }
}
// v508: ao trocar o nome do produto, a foto (guardada pelo nome) vai junto para o nome novo, se o novo ainda não tiver foto
// v515: recupera fotos "órfãs" (guardadas num nome que não existe mais) para produtos sem foto cujo nome ficou mais longo/curto
const FT_STOP = new Set(["de", "da", "do", "das", "dos", "com", "sem", "e", "un", "uni", "unid", "unidade", "unidades", "bandeja", "caixa", "embalagem", "pacote", "pc", "kg"]);
const fotoToks = n => new Set(semGram(norm(n || "")).split(/[^a-z0-9]+/).filter(t => t.length > 1 && !/^\d+$/.test(t) && !FT_STOP.has(t)));
function fotoCasar(SS) {
  const nomes = new Map(), usadas = new Set(); rawAllAtivos().forEach(p => { if (!p.name) return; usadas.add(fotoK(p.name)); if (setSet(p) === SS && !p.retirado) nomes.set(fotoK(p.name), p.name); });
  const orfas = Object.keys(fotoCache).filter(k => k.startsWith("foto-") && fotoCache[k] && !usadas.has(k)).map(k => ({ k, nome: k.slice(5), t: fotoToks(k.slice(5)) })).filter(o => o.t.size >= 2);
  const out = [];
  nomes.forEach((nome, k) => { if (fotoVal(k)) return; const tn = fotoToks(nome); if (tn.size < 2) return; let melhor = null, emp = false;
    orfas.forEach(o => { const [a, b] = o.t.size <= tn.size ? [o.t, tn] : [tn, o.t]; if (![...a].every(t => b.has(t))) return; const sc = a.size;
      if (!melhor || sc > melhor.sc) { melhor = { o, sc }; emp = false; } else if (sc === melhor.sc && fotoCache[o.k] !== fotoCache[melhor.o.k]) emp = true; });
    if (melhor && !emp) out.push({ nome, de: melhor.o.nome }); });
  return out;
}
function fotoMove(de, para) {
  try { if (!de || !para) return; const ko = fotoK(de), kn = fotoK(para); if (ko === kn) return;
    let d = fotoCache[ko]; if (d === undefined && !db) d = (store.get(FTK, {}))[ko] || ""; if (!d || fotoCache[kn]) return;
    fotoCache[kn] = d; const o = fotoMeta[ko] || {}, meta = { n: String(para).slice(0, 120), por: o.por || myName().slice(0, 40), em: o.em || Date.now() }; if (typeof o.tr === "boolean") meta.tr = o.tr; fotoMeta[kn] = meta;
    if (db) V.setDoc(V.doc(db, "sh_cfg", kn), { d, ...meta }).catch(e => { console.warn(e); delete fotoCache[kn]; }); else { const m = store.get(FTK, {}); m[kn] = d; store.set(FTK, m); }
    fotoIcones(); } catch (e) { console.warn(e); }
}
async function fotoApaga(id) {
  const p = products.find(x => x.id === id); if (!p || PERFIL !== "Admin") return; const k = fotoK(p.name);
  if (!(await askConfirm({ icon: "🗑", title: "Apagar a foto?", text: p.name, sub: "Vale para todos os aparelhos.", ok: "Apagar", cancel: "Cancelar" }))) return;
  fotoCache[k] = ""; if (db) V.deleteDoc(V.doc(db, "sh_cfg", k)).catch(e => console.warn(e)); else { const m = store.get(FTK, {}); delete m[k]; store.set(FTK, m); } fotoPaint(id);
}
function fotoZoom(src, leg) { const bg = document.createElement("div"); bg.className = "askbg fzv"; bg.innerHTML = `<button type="button" class="fz-x" aria-label="Fechar">${ico("fechar", "ic")}</button><img src="${src}" alt="Foto do produto">${leg ? `<div class="fz-leg">${leg}</div>` : ""}<small class="fz-dica">Toque duas vezes para ampliar</small>`; const im = bg.querySelector("img"); let z = false;
  im.ondblclick = e => { e.stopPropagation(); z = !z; im.classList.toggle("z", z); };
  bg.onclick = e => { if (e.target === im) return; bg.remove(); }; document.body.appendChild(bg); }
// v475: segurar a foto (0,5 s) amplia em tela cheia; um toque rápido abre/fecha o cartão normalmente
(function fotoSegurar() {
  let t = null, seg = false, x0 = 0, y0 = 0; const alvo = e => { const ic = e.target.closest && e.target.closest(".ico-foto"); return ic && ic.closest("#list, #pesLista") ? ic : null; }, para = () => { clearTimeout(t); t = null; };
  document.addEventListener("pointerdown", e => { const ic = alvo(e); if (!ic) return; seg = false; para(); x0 = e.clientX; y0 = e.clientY;
    t = setTimeout(() => { const im = ic.querySelector("img"); if (!im) return; seg = true; try { navigator.vibrate && navigator.vibrate(15); } catch (er) {} fotoZoom(im.getAttribute("src"), legFoto(ic.dataset.id)); }, 500); });
  document.addEventListener("pointermove", e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) para(); });
  ["pointerup", "pointercancel"].forEach(n => document.addEventListener(n, para));
  document.addEventListener("click", e => { if (seg && alvo(e)) { e.stopPropagation(); e.preventDefault(); } seg = false; }, true);
  document.addEventListener("contextmenu", e => { if (alvo(e)) e.preventDefault(); });
})();
const legFoto = id => { const p = products.find(x => x.id === id); return p ? `<b>${esc(nomeBonito(p.name))}</b><span>Qtd ${esc(p.quantity)} · vence ${fmtCurto(p.expiry)}</span>` : ""; };
// ---------- aparência e prazos personalizáveis (cores + dias do vermelho/amarelo + tamanho da letra) ----------
const VK = "validamais-visual", VIS_PAD = { red: 3, yel: null, cores: { v: "#8a3a45", h: "#bf4a52", a: "#c7514a", y: "#c9a22f", g: "#4a9a78" }, fonte: "normal" };
let visCloud = null;   // padrão da loja (Firestore sh_cfg/visual), definido pelo Admin
const visNorm = o => { const c = o || {}; return { red: Number(c.red) >= 1 ? Math.min(30, Number(c.red)) : VIS_PAD.red, yel: Number(c.yel) >= 1 ? Math.min(60, Number(c.yel)) : null, cores: { ...VIS_PAD.cores, ...(c.cores || {}) }, fonte: c.fonte === "grande" ? "grande" : "normal" }; };
const visCfg = () => visNorm(store.get(VK, null) || visCloud);
const limit = c => { const v = visCfg(); if (v.yel) return Math.max(v.yel, v.red); const b = c === PER ? 7 : (C.alertaDias && (C.alertaDias[c] ?? C.alertaDias.padrao)) ?? 3; return Math.max(b, v.red); };
function visAplica() {
  const v = visCfg(), r = document.documentElement.style, lum = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return 0; const n = parseInt(m[1], 16), f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(n >> 16) + .7152 * f((n >> 8) & 255) + .0722 * f(n & 255); };
  Object.entries({ v: "cv", h: "ch", a: "ca", y: "cy", g: "cg" }).forEach(([k, n]) => { r.setProperty("--" + n, v.cores[k]); r.setProperty("--t" + n, lum(v.cores[k]) > .4 ? "#1a1405" : "#fff"); });
  document.documentElement.dataset.fonte = v.fonte;
}
const status = p => { const d = daysLeft(p.expiry); return d === null ? "ok" : d < 0 ? "expired" : d <= limit(p.category) ? "soon" : "ok"; };
const when = d => d === null ? "Sem validade" : d < 0 ? `Vencido há ${-d} dia${d < -1 ? "s" : ""}` : d === 0 ? "Vence hoje" : d === 1 ? "Vence amanhã" : `Vence em ${d} dias`;
const fmt = e => daysLeft(e) === null ? "Sem validade" : new Date(e + "T00:00:00").toLocaleDateString("pt-BR");
const fmtCurto = e => { const f = fmt(e), m = /^(\d\d\/\d\d)\/(\d{4})$/.exec(f); return m && Number(m[2]) === new Date().getFullYear() ? m[1] : f; };   // 17/11 (sem o ano quando é o ano atual)
const MIUDAS = new Set(["de", "da", "do", "das", "dos", "e", "com", "sem", "para", "em", "a", "o", "c/", "s/"]);
const nomeBonito = n => String(n || "").toLowerCase().replace(/[^\s]+/g, (w, i) => {   // só na exibição da lista: «QJ MUSS FAT INTERF ROHDEN KG» → «QJ Muss Fat Interf Rohden KG»
  if (/^\d+([.,]\d+)?(g|kg|ml|l|mg|un|und)$/.test(w)) return w.replace(/(\d)l$/, "$1L");   // 400g, 1kg, 500ml, 1L
  if (["uht", "pet", "uv"].includes(w)) return w.toUpperCase();
  if (/^[^aeiouáéíóúâêôãõà]{1,3}$/.test(w) && /[a-zç]/.test(w)) return w.toUpperCase();   // sem vogal e curta: KG, PC, QJ, UHT
  if (i > 0 && MIUDAS.has(w)) return w;                                                  // de, da, com…
  return w.replace(/^([^a-zà-ú0-9]*)([a-zà-ú])/, (m, p1, c) => p1 + c.toUpperCase());
});
const stLabel = p => daysLeft(p.expiry) === null ? "Sem validade" : ({ expired: "Vencido", soon: "A vencer", ok: "No prazo" })[status(p)];

function vmOk(find) {   // feedback curto: vibra e dá um "pulo" dourado na linha confirmada
  try { if (navigator.vibrate) navigator.vibrate([16, 30, 16]); } catch (_) {}
  let k = 0; const go = () => { k++; let el = null; try { el = typeof find === "function" ? find() : null; } catch (_) {}
    if (el) { el.classList.remove("vmok"); void el.offsetWidth; el.classList.add("vmok"); setTimeout(() => el.classList.remove("vmok"), 800); }
    else if (k < 6) setTimeout(go, 250); };
  setTimeout(go, 60);
}
window.vmOk = vmOk;
// ---------- últimos lançados: «NOVO» no item, efeito ao lançar e filtro com os 15 mais recentes ----------
function haQuanto(t) {   // «agora» · «há 5 min» · «há 2 h» · «ontem 14:05» · «08/11 14:05»
  const m = Math.floor((Date.now() - t) / 60000); if (m < 1) return "agora"; if (m < 60) return "há " + m + " min"; if (m < 720) return "há " + Math.floor(m / 60) + " h";
  const d = new Date(t), n = new Date(), hm = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), dia = x => x.toDateString();
  if (dia(d) === dia(n)) return "hoje " + hm; if (dia(d) === dia(new Date(n.getTime() - 864e5))) return "ontem " + hm;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " + hm;
}
function novoEfeito() {   // o lote lançado há pouco entra com um brilho dourado (uma vez só por lote neste aparelho); no 1º desenho da abertura só marca, sem piscar tudo
  const els = [...document.querySelectorAll("#list .pitem.pnovo")];
  if (!novoIni) { if (carregando || !products.length) return; novoIni = true; els.forEach(el => novoVisto.add(el.dataset.id)); return; }
  let primeiro = null;
  els.forEach(el => { const id = el.dataset.id; if (novoVisto.has(id)) return; novoVisto.add(id); el.classList.add("chega"); setTimeout(() => el.classList.remove("chega"), 1700); if (!primeiro) primeiro = el; });
  if (!primeiro) return;
  if (meuNovo && Date.now() - meuNovo < 10000) {   // fui eu que lancei: leva o item até a tela e vibra
    meuNovo = 0; try { const gk = (/ pr(v|h|a|y)\b/.exec(primeiro.className) || [0, "ok"])[1]; if (gRec.has(gk)) { gRec.delete(gk); const lst = $("list"); lst.dataset.rec = [...gRec].join(" "); const gh = lst.querySelector(`.pgh[data-g="${gk}"]`); if (gh) { gh.classList.remove("rec"); gh.setAttribute("aria-expanded", "true"); } } } catch (e) {}
    try { primeiro.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } catch (e) {}
    try { if (fxOn() && navigator.vibrate) navigator.vibrate([16, 30, 16]); } catch (e) {}
  }
}
setInterval(() => {   // os «há 5 min» andam sozinhos e o «NOVO» some depois de 30 min, sem redesenhar a lista
  document.querySelectorAll("#list .pi-lt").forEach(e => { e.textContent = haQuanto(Number(e.dataset.lt)); });
  document.querySelectorAll("#list .pitem.pnovo").forEach(el => { if (Date.now() - Number(el.dataset.lt) >= NOVO_MS) { el.classList.remove("pnovo"); const b = el.querySelector(".pi-novo"); if (b) b.remove(); } });
}, 30000);
function toast(msg, action, fn) {
  const t = $("toast"); t.textContent = msg + " "; t.style.transition = t.style.translate = t.style.opacity = ""; t.classList.remove("pop"); void t.offsetWidth; t.classList.add("pop");
  if (action) { const b = document.createElement("button"); b.textContent = action === "Desfazer" ? "↶ Desfazer" : action; if (action === "Desfazer") b.className = "tdesf"; b.onclick = () => { t.classList.add("hidden"); fn(); }; t.append(b); }   /* v748: esconde antes, para o aviso de confirmação do fn() aparecer */
  t.classList.remove("hidden"); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), action ? 7000 : Math.max(2500, Math.min(7000, 1800 + String(msg).length * 55)));   // some sozinho; texto longo fica mais tempo; com «Desfazer», 6 s
}
// v880: deslizar o aviso (para os lados ou para cima) tira da tela — sem desfazer nada
(function toastDeslizar() {
  const t = $("toast"); let pid = null, x0 = 0, y0 = 0, dx = 0, dy = 0, arrastou = false;
  const volta = () => { t.style.transition = "translate .18s, opacity .18s"; t.style.translate = ""; t.style.opacity = ""; };
  t.addEventListener("pointerdown", e => { pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; arrastou = false; t.style.transition = ""; });
  window.addEventListener("pointermove", e => { if (e.pointerId !== pid) return; dx = e.clientX - x0; dy = Math.min(0, e.clientY - y0);
    if (!arrastou && Math.hypot(dx, dy) < 10) return; if (!arrastou) { arrastou = true; clearTimeout(toastTimer); t.classList.remove("pop"); }
    if (Math.abs(dx) >= -dy) dy = 0; t.style.translate = (dy ? 0 : dx) + "px " + dy + "px"; t.style.opacity = String(Math.max(.2, 1 - Math.max(Math.abs(dx), -dy * 2) / 220)); });
  const solta = e => { if (e.pointerId !== pid) return; pid = null; if (!arrastou) return;
    if (e.type === "pointerup" && (Math.abs(dx) > 70 || dy < -35)) { t.style.transition = "translate .18s, opacity .18s"; t.style.translate = dy ? "0 -120px" : (dx < 0 ? "-110vw" : "110vw") + " 0"; t.style.opacity = "0";
      toastTimer = setTimeout(() => { t.classList.add("hidden"); t.style.transition = t.style.translate = t.style.opacity = ""; }, 190); }
    else { volta(); toastTimer = setTimeout(() => t.classList.add("hidden"), 4000); } };
  window.addEventListener("pointerup", solta); window.addEventListener("pointercancel", solta);
  t.addEventListener("click", e => { if (arrastou) { arrastou = false; e.preventDefault(); e.stopPropagation(); } }, true);   // arrasto que começa no botão não desfaz
  ["touchstart", "touchmove", "touchend"].forEach(n => t.addEventListener(n, e => e.stopPropagation(), { passive: true }));
})();
const LIXO_MS = 3 * 864e5;   // lixeira: cadastros excluídos ficam 3 dias e depois somem de vez
const persist = () => { if (!db) store.set(LK, products.concat(lixeira, outros)); };
const LLK = "validamais-lixo-local";
function lixoLocalLer() { const agora = Date.now(); const l = store.get(LLK, []).filter(p => agora - Number(p.lixo) <= LIXO_MS); return l.map(p => ({ ...p, loc: true })); }
function lixoLocalGravar(l) { store.set(LLK, l.map(({ loc, ...r }) => r)); }
const RET_MS = 30 * 864e5;   // quanto tempo um produto fica em «Retirados da loja»
function separaLixo(arr) {
  arr = arr.filter(p => !String(p.name || "").startsWith("__AUTOTESTE__"));   // itens criados pelo autoteste nunca aparecem
  rawAll = arr;
  const agora = Date.now(), venc = arr.filter(p => (p.lixo && agora - Number(p.lixo) > LIXO_MS) || (p.retirado && p.retEm && agora - Number(p.retEm) > RET_MS));   // lixeira vencida e retirados há mais de 30 dias saem de vez
  outros = arr.filter(p => !doSetor(p) && !venc.includes(p));   // do outro setor: não aparece aqui (e é preservado no modo local)
  const meu = arr.filter(doSetor);
  products = meu.filter(p => !p.lixo && !venc.includes(p)).map(p => p.category === "KÓRIN" ? { ...p, category: "FLV" } : p); lixeira = meu.filter(p => p.lixo && !venc.includes(p));
  if (db) { const loc = lixoLocalLer().filter(doSetor); if (loc.length) lixeira = lixeira.concat(loc); }   // lixeira deste aparelho (quando a nuvem não aceita o campo "lixo")
  if (venc.length) { if (db) venc.forEach(p => V.deleteDoc(V.doc(db, "products", p.id)).catch(() => {})); else persist(); }
}

// ---------- lista ----------
function fillCategories() {
  const opt = (id, first) => { const el = $(id); el.innerHTML = ""; el.add(new Option(first, "")); CATS_VIS.forEach(c => el.add(new Option(c, c))); };
  opt("category", "Selecione"); opt("categoryFilter", "Todas as categorias"); opt("exportCategory", "Selecione a categoria");
}
function sirene() {   // aba Validades pisca em branco, sem som, só quando há produto que vence hoje (os já vencidos não contam)
  const fx = fxOn(), n = products.filter(p => { const d = daysLeft(p.expiry); return !p.retirado && d !== null && (fx ? d <= 0 : d === 0); }).length, b = $("tbLoja");
  b.classList.toggle("siren", n > 0); $("sirN").textContent = n > 99 ? "99+" : n; b.title = n ? n + (fx ? " produto(s) vencido(s) ou vencendo hoje" : " produto(s) vencendo hoje") : "";
}
setInterval(() => { if (typeof sirene === "function") sirene(); }, 60000);
// ---------- histórico de produtos (o que entrou, mudou ou saiu — e quem) ----------
const PHK = "validamais-phbase", PLK = "validamais-phlog", PHF = ["name", "expiry", "quantity", "category", "barcode", "codigo_balanca", "codigo_doacao", "retirado"];
const PH_CORTE = (() => { let c = Number(localStorage.getItem("validamais-ph-corte2") || 0); if (!c) { c = Date.now(); try { localStorage.setItem("validamais-ph-corte2", String(c)); } catch (e) {} } return c; })();   // só entra no histórico o que for cadastrado depois deste momento
const HIST_MS = 3 * 864e5;   // históricos (produtos e etiquetas) guardam no máximo 3 dias
let phBase = store.get(PHK, null), phLog = (store.get(PLK, []) || []).filter(e => Date.now() - (e.t || 0) < HIST_MS), lastAct = 0;
["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); }, true));
const phLite = p => { const r = {}; Object.keys(p).forEach(k => { if (k === "foto" || k === "createdAt" || k === "updatedAt") return; r[k] = p[k]; }); return r; };
function phDiff() {
  if (db && !window.__hReady) return;
  const cur = {}; products.forEach(p => { cur[p.id] = phLite(p); });
  if (!phBase) { phBase = cur; store.set(PHK, cur); return; }
  const t = Date.now(), who = (t - lastAct < 8000) ? myName() : "outro aparelho (ou com o app fechado)", ev = [];
  const nasc = i => { const o = products.find(x => x.id === i) || {}, v = o.createdAt || o.updatedAt, n = v && v.toMillis ? v.toMillis() : Number(v); return n || 0; };
  const add = Object.keys(cur).filter(i => !phBase[i] && nasc(i) >= PH_CORTE), del = Object.keys(phBase).filter(i => !cur[i]), chg = [];
  Object.keys(cur).forEach(i => { const a = phBase[i], b = cur[i]; if (!a) return;
    const d = []; PHF.forEach(f => { if (String(a[f] ?? "") !== String(b[f] ?? "")) d.push(f === "expiry" ? `validade ${fmt(a.expiry)} → ${fmt(b.expiry)}` : f === "quantity" ? `qtd ${a.quantity} → ${b.quantity}` : f === "retirado" ? (b.retirado ? "retirado da loja" : "voltou para a loja") : `${f === "name" ? "nome" : f === "category" ? "setor" : f}: ${a[f] || "—"} → ${b[f] || "—"}`); });
    if (d.length) chg.push({ n: b.name, d: d.join("; ") }); });
  if (add.length) ev.push({ t, who, k: "add", n: add.length, it: add.slice(0, 40).map(i => ({ n: cur[i].name, d: cur[i].expiry ? "validade " + fmt(cur[i].expiry) : "" })) });
  // só produtos novos entram no histórico (saídas e alterações não são mais guardadas)
  phLog = phLog.filter(e => Date.now() - (e.t || 0) < HIST_MS); store.set(PLK, phLog);
  if (ev.length) { phLog = ev.concat(phLog).slice(0, 300); while (phLog.length > 1 && JSON.stringify(phLog).length > 900000) phLog.pop(); store.set(PLK, phLog); phBase = cur; store.set(PHK, cur); if (!$("phModal").classList.contains("hidden")) phDraw(); }
}
const phWhen = t => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
function phDraw() {
  const q = norm($("phBusca").value || "");
  const rows = phLog.map((e, i) => ({ e, i })).filter(({ e }) => e.k === "add" && e.t >= PH_CORTE).filter(({ e }) => !q || e.it.some(x => norm(x.n || x.name || "").includes(q)));
  $("phList").innerHTML = rows.length ? rows.map(({ e, i }) => {
    const nm = x => esc(x.n || x.name || "?"), tit = e.k === "add" ? `${ico("mais")}Entrou · ${e.n} produto(s)` : e.k === "del" ? `${ico("lixo")}Saiu · ${e.n} produto(s)` : `${ico("lapis")}Alterado · ${e.n} produto(s)`;
    const lines = e.it.slice(0, 8).map(x => `<div>• ${nm(x)}${x.d ? " <small class='muted'>" + esc(x.d) + "</small>" : x.expiry ? " <small class='muted'>validade " + fmt(x.expiry) + "</small>" : ""}</div>`).join("") + (e.n > 8 ? `<div class="muted">… e mais ${e.n - 8}</div>` : "");
    return `<div class="phe ${e.k}"><b>${tit}</b><small class="muted">${phWhen(e.t)} · ${esc(e.who)}</small>${lines}${e.k === "del" ? (e.rest ? `<small class="muted">${ico("ok")}já restaurado</small>` : `<button type="button" class="secondary" data-phr="${i}">${ico("voltar")}Restaurar ${e.it.length > 1 ? "estes " + e.it.length : "este"}</button>`) : ""}</div>`;
  }).join("") : '<p class="muted">Nenhum produto novo ainda. Quando alguém cadastrar um produto, ele aparece aqui.</p>';
}
window.phOpen = () => { phLog = phLog.filter(e => Date.now() - (e.t || 0) < HIST_MS); store.set(PLK, phLog); $("phBusca").value = ""; phDraw(); $("phModal").classList.remove("hidden"); };
async function phRestore(i) {
  const e = phLog[i]; if (!e || e.rest) return;
  const ok = await askConfirm({ icon: "↩", title: "Restaurar produtos?", text: e.it.length + " produto(s)", sub: "Eles voltam para a lista com os dados de antes.", ok: "Restaurar", cancel: "Cancelar" });
  if (!ok) return; const ts = db ? V.serverTimestamp() : null;
  e.it.forEach(d => { const data = { ...d }; delete data.id;
    if (db) V.addDoc(V.collection(db, "products"), { ...data, createdAt: ts, updatedAt: ts }).catch(() => toast("Não foi possível restaurar na nuvem."));
    else products.push({ ...data, id: uid(), updatedAt: Date.now() }); });
  e.rest = true; store.set(PLK, phLog); if (!db) { persist(); render(); } phDraw(); toast(e.it.length + " produto(s) restaurado(s).");
}
const gruposOn = () => false;   // v708: «Agrupar por urgência» removido do menu — Perecíveis fica sempre na lista inteira (só cores)
// v649: enquanto alguém digita uma etiqueta, redesenhos vindos de outros aparelhos esperam (antes apagavam o campo e fechavam o teclado)
let renderPend = false;
// v671: câmera/galeria abertas -> não redesenha a lista (o campo de foto sumia e a foto se perdia no Android)
let fotoEsp = 0;
function fotoEspFim(ms) { const t = fotoEsp; setTimeout(() => { if (fotoEsp === t) { fotoEsp = 0; if (renderPend) { renderPend = false; try { render(); } catch (e) {} } } }, ms); }
document.addEventListener("visibilitychange", () => { if (fotoEsp && !document.hidden) fotoEspFim(4000); });
window.addEventListener("focus", () => { if (fotoEsp) fotoEspFim(4000); });
const fotoIn = cam => { const k = cam ? "validamais-fotoGCam" : "validamais-fotoGGal"; let i = document.getElementById(k); if (i) return i;
  i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; if (cam) i.setAttribute("capture", "environment"); i.id = k; i.hidden = true;
  i.addEventListener("change", () => { const f = i.files && i.files[0], id = i.dataset.fin; if (f && id) fotoSalva(id, f); i.value = ""; fotoEsp = 0; if (renderPend) { renderPend = false; setTimeout(() => { try { render(); } catch (e) {} }, 400); } });
  document.body.appendChild(i); return i; };
let fotoGaleria = false;   // v755: true quando a imagem veio da galeria (ex.: salva da internet) — aí o Renato pode contornar o produto
function fotoEscolhe(id, cam) { fotoGaleria = !cam; const i = fotoIn(cam); i.dataset.fin = id; fotoEsp = Date.now(); fotoEspFim(180000); i.click(); }
const ntDigitando = () => { if (fotoEsp) return true; const f = document.activeElement; return !!(f && f.matches && f.matches(".pitem.open .nt-novo, .pitem.open [data-ntedt], .pitem.open .int-in")); };
document.addEventListener("pointerdown", e => { const f = document.activeElement; if (f && f.matches && f.matches(".nt-novo,[data-ntedt],.int-in") && e.target !== f && !(e.target.closest && e.target.closest("[data-intok],[data-ntok]"))) f.blur(); }, true);   // v671: tocar em OK não fecha o teclado antes do clique (a lista era redesenhada e o OK sumia)
document.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest("[data-intok],[data-ntok]")) e.preventDefault(); }, true);
document.addEventListener("focusout", () => { setTimeout(() => { if (renderPend && !ntDigitando()) { renderPend = false; try { render(); } catch (e) {} } }, 250); });
// v819: guarda a lista (sem as fotos) para pintar na abertura seguinte antes dos scripts (ver index.html)
let snapTm = 0;
const snapSig = () => { try { return ["validamais-perfil", "validamais-ver-como", "validamais-setor-adm", "validamais-operador"].map(k => localStorage.getItem(k)).join("|") + "|" + sessionStorage.getItem("validamais-setor"); } catch (e) { return ""; } };
function snapSalva(h, n, fora) { clearTimeout(snapTm); if (fora || !n || h === SKEL || carregando || !fotosConhecidas()) return;
  const sg0 = snapSig();   // v924: a assinatura vale para o setor em que a tela foi desenhada (se trocar de setor antes dos 2,5 s, não grava a lista do setor antigo)
  snapTm = setTimeout(() => { try { if (snapSig() !== sg0) return; const corta = (x, n) => x.replace(new RegExp('<(span|div) class="([^"]*)"([^>]*)><img([^>]*?) src="data:[^"]{' + n + ',}"', "g"), '<$1 class="$2 silw"$3><img$4').replace(new RegExp(' src="data:[^"]{' + n + ',}"', "g"), "");
      const cartoes = x => x.split("<article ").slice(0, 31).join("<article ");
      const h1 = cartoes(h); let t = corta(h1, SIL_GRANDE); if (t.length > 600000) t = corta(h1, 1);   // mantém só fotos pequenas (recortes já reduzidos); se pesar demais, vai sem fotos if (t.length > 700000) return;   // só a 1ª tela (~30 cartões) já basta para a abertura instantânea
    localStorage.setItem("vm-snap", JSON.stringify({ sig: snapSig(), d: new Date().toLocaleDateString("sv"), h: t, tot: ($("listTotal") || {}).textContent || "" })); } catch (e) {} }, 2500); }
function render() {
  if (ntDigitando()) { renderPend = true; return; } renderPend = false;
  if (!db && !fotosOuvindo) fotosTodas();   // v622: no modo local, carrega as fotos do aparelho ANTES do 1º desenho (antes ficavam para depois e a lista piscava)
  retOverlay(); phDiff();
  { const cf = $("categoryFilter"), oth = [...new Set(products.map(p => p.category).filter(c => c && c !== CATSET))].sort(), sig = oth.join("|");
    if (cf.dataset.sig !== sig) { const cur = catInicial ? CATSET : cf.value; cf.innerHTML = ""; cf.add(new Option("Todos os setores", "")); [CATSET, ...oth].forEach(c => cf.add(new Option(c, c)));
      cf.value = [...cf.options].some(o => o.value === cur) ? cur : CATSET; cf.dataset.sig = sig; }
    catInicial = false;   // v622: só a 1ª pintagem é forçada no setor; depois, respeita o escolhido pela pessoa
    cf.classList.toggle("hidden", !oth.length); document.querySelector("#tabLoja .filters").classList.toggle("hidden", !oth.length); $("verTodos").classList.toggle("hidden", !!oth.length); }
  const q = $("search").value.trim().toLowerCase(), cat = $("categoryFilter").value, st = $("statusFilter").value; ntFiltroPinta(cat); { const bv = $("buscaVolta"); if (bv) bv.classList.toggle("hidden", !(q || st || etSel)); }
  const base = products.filter(p => !p.retirado && (!cat || p.category === cat)), ex = base.filter(p => status(p) === "expired").length, so = base.filter(p => status(p) === "soon").length;
  const ainda = carregando && !products.length;   // Firebase ainda não respondeu: não mostra "0"
  $("countAll").textContent = ainda ? "–" : products.length;
  { const nr = products.filter(p => p.retirado).length; $("verRet").classList.toggle("hidden", !nr && !retView); $("verRet").innerHTML = retView ? ico("voltar") + "Voltar às validades" : ico("caixa") + `Retirados da loja (${nr})`; $("verRetTop").classList.toggle("hidden", !retView); }
  { const vt = $("verTodos"); if (vt) vt.textContent = ainda ? "Conectando…" : cat ? `Ver todos os ${products.length} cadastrados` : "Voltar ao " + SETOR; }
  // os dois atalhos saíram da tela: ficam no menu ⋮; o link só aparece quando é preciso voltar
  { $("verTodos").classList.toggle("hidden", !!cat);
    const nr2 = products.filter(p => p.retirado).length; if ($("mnTodosT")) $("mnTodosT").textContent = `Ver todos os ${products.length} cadastrados`; }
  document.querySelectorAll("#tabLoja .stats .stat").forEach((e, i) => e.classList.toggle("on", (i === 1 && st === "soon") || (i === 2 && st === "expired"))); $("countSoon").textContent = ainda ? "–" : so; $("countExpired").textContent = ainda ? "–" : ex;
  { const fora = cat ? products.filter(p => !p.retirado && p.category !== cat && daysLeft(p.expiry) !== null && daysLeft(p.expiry) >= 0 && daysLeft(p.expiry) <= 1).length : 0;
    $("outAlert").classList.toggle("hidden", !fora); $("outAlert").innerHTML = `${ico("alerta")}${fora} produto(s) de OUTROS setores vencem em até 1 dia — toque para ver todos`; }
  $("topAlert").classList.toggle("hidden", !(ex || so));
  $("topAlert").textContent = `Atenção: ${ex} vencido(s) e ${so} vencendo em breve.`;
  sirene();
  // escala de atenção: vencido · vence hoje · 1 a 3 dias (vermelho, ação imediata) · até o prazo de alerta (amarelo; 7 dias em Perecíveis)
  const prioDe = p => { const dl = daysLeft(p.expiry); if (dl === null || p.retirado) return ""; if (dl < 0) return "v"; if (dl === 0) return "h"; if (status(p) !== "soon") return ""; return dl <= visCfg().red ? "a" : "y"; };
  const PRIOI = { v: ico("s-v"), h: ico("s-h"), a: ico("s-a"), y: ico("s-y") };
  { const c = { v: 0, h: 0, a: 0, y: 0 }, lim = limit(cat || CATSET); base.forEach(p => { const k = prioDe(p); if (k) c[k]++; });
    const t = $("tiers"); if (t) { t.classList.toggle("hidden", retView); t.querySelectorAll("[data-t]").forEach(b => { b.querySelector("b").textContent = ainda ? "–" : c[b.dataset.t]; b.classList.toggle("on", tierF === b.dataset.t); b.classList.toggle("zero", !c[b.dataset.t]); });
      const ly = t.querySelector('[data-t="y"] span'); if (ly) ly.textContent = "Até " + lim + " dias";
      const IC = { v: ico("s-v", "ic ti only"), h: ico("s-h", "ic ti only"), a: ico("s-a", "ic ti only"), y: ico("s-y", "ic ti only") }; $("tiersSum").innerHTML = ["v", "h", "a", "y"].map(k => `<i class="${c[k] ? "nz" : "z"}${tierF === k ? " on" : ""}">${IC[k]}${ainda ? "–" : c[k]}</i>`).join("");
      const ab = tiersAberto(); t.classList.toggle("aberto", ab); $("tiersBar").setAttribute("aria-expanded", ab ? "true" : "false"); $("tiersTog").textContent = ab ? "▴ recolher" : "▾ ver"; } }
  // selo de lote (1/3, 2/3, 3/3): mesma conta e mesma ordem do formulário — o que vence primeiro é o Lote 1; retirado não entra
  const grupos = {}; products.forEach(p => { if (p.retirado) return; const k = p.barcode ? "b" + p.barcode : "n" + norm(p.name || ""); (grupos[k] = grupos[k] || []).push(p); });
  const lotes = {}; Object.keys(grupos).forEach(k => { const ls = grupos[k]; if (ls.length < 2) return;
    ls.sort((a, b) => (a.expiry || "9999").localeCompare(b.expiry || "9999"));
    ls.forEach((p, i) => { lotes[p.id] = { i: i + 1, n: ls.length }; }); });
  const hoje = products.filter(p => !p.retirado && daysLeft(p.expiry) === 0 && (!cat || p.category === cat));
  $("todayBanner").classList.toggle("hidden", !hoje.length);
  $("todayBanner").innerHTML = `${ico("s-a")}VENCEM HOJE (${hoje.length}): ` + hoje.slice(0, 5).map(p => esc(p.name)).join(", ") + (hoje.length > 5 ? "…" : "");
  if (!hoje.length) alarmed = false; else if (!alarmed && actx) { alarmed = true; alarm(); }
  const nvF = novoF && !q && !retView;
  const agr = cat !== PER || gruposOn();   // Perecíveis: por padrão a lista inteira, só com a cor; o agrupamento por urgência é opção no menu ⋮
  { const mg = $("mnGrupos"); if (mg) { mg.classList.toggle("hidden", CATSET !== PER); $("mnGruposT").textContent = gruposOn() ? "Mostrar lista inteira (só cores)" : "Agrupar por urgência"; } }
  const recOn = agr && !(document.documentElement.dataset.estilo === "cal" && calDia !== "") && !!cat && !q && qtSel < 0 && !tierF && !nvF && !fmAtivo() && !st && !acaoF && !retView;   // v463: só recolhe quando os títulos de grupo aparecem   // «Últimos lançados» ligado (buscando ou vendo retirados, o filtro fica de lado)
  // v879: «sem validade» lista só lançamentos sem data (cadastro automático nasce com quantidade 1 e fica escondido) (pode juntar um nome: «sem validade queijo»)
  const sv = /^\s*sem\s+validade\b(.*)$/.exec(norm(q));
  const svOk = p => { if (p.retirado || daysLeft(p.expiry) !== null || Number(p.quantity) === 1 || (sv[1].trim() && !(buscaScore(p, sv[1]) > 0))) return false; p._bs = 1; return true; };
  // v881: visual «Calendário da semana» — semana no topo filtra a lista pelo dia; busca e filtros passam por cima
  const calAtivo = document.documentElement.dataset.estilo === "cal" && cat !== "FLV" && !q && !retView && !st && !tierF && !etSel && !acaoF && !nvF && !fmAtivo() && qtSel < 0;
  const calHoje = calIso(0), calSel = calDia === null ? calHoje : calDia, calFiltra = calAtivo && calSel !== "";
  const calOk = p => !calFiltra || p.id === openId || (calSel === "v" ? daysLeft(p.expiry) < 0 : p.expiry === calSel);
  calPinta(calAtivo, calSel, cat);
  const rows = retView ? products.filter(p => p.retirado).sort((a, b) => (Number(b.retEm) || 0) - (Number(a.retEm) || 0)) : products.filter(p => sv ? svOk(p) : q ? (!p.retirado && (p._bs = buscaScore(p, q)) > 0)   // v670: busca não traz retirados; buscando: procura em TODOS os setores, com ou sem validade
      : (!p.retirado && (!cat || p.category === cat) && !((cat === "FLV" || cat === PER) && daysLeft(p.expiry) === null) && (!st || status(p) === st) && (!tierF || prioDe(p) === tierF) && (!acaoF || (daysLeft(p.expiry) ?? 9) <= 0) && (!nvF || lancMs(p) > 0) && fmOk(p) && ntOk(p) && calOk(p)))
    .sort((a, b) => q && !retView ? (b._bs - a._bs) || (a.expiry || "9999").localeCompare(b.expiry || "9999") || (a.name || "").localeCompare(b.name || "", "pt-BR", { sensitivity: "base" })   /* v963: mesma nota de busca → vence antes aparece primeiro (antes: só pelo nome, e lotes do mesmo nome ficavam na ordem de lançamento) */ : etSel ? (a.expiry || "9999").localeCompare(b.expiry || "9999") || (a.name || "").localeCompare(b.name || "", "pt-BR", { sensitivity: "base" }) : nvF ? lancMs(b) - lancMs(a) : cat ? (a.expiry || "9999").localeCompare(b.expiry || "9999")
      : (a.name || "").localeCompare(b.name || "", "pt-BR", { sensitivity: "base" }) || (a.expiry || "9999").localeCompare(b.expiry || "9999"))
    .slice(0, nvF && !etSel ? NOVO_N : 9e9);
  let lastG = ""; const gcnt = {}; rows.forEach(p => { const k = retView ? "x" : (prioDe(p) || "ok"); gcnt[k] = (gcnt[k] || 0) + 1; });
  // v489: prévia dentro da barra do grupo (fechado): até 4 itens mais urgentes com foto e dias
  const gprev = {}; if (agr && cat && !q && !tierF && !nvF && !fmAtivo() && !retView) rows.forEach(p => { if (p.retirado) return; const k = prioDe(p) || "ok"; if (k === "ok") return; (gprev[k] = gprev[k] || []).push(p); });
  const prevHtml = g => { const l = gprev[g]; if (!l || !l.length) return ""; const fo = iconesOn();
    const base = { v: 72, h: 72, a: 60, y: 48 }[g] || 46;
    const th = l.slice(0, 4).map((p, i) => { const sz = base - i * 5, dl = daysLeft(p.expiry), tag = dl === null ? "" : dl < 0 ? "venc." : dl === 0 ? "hoje" : dl + "d", d0 = fo ? fotoVal(fotoK(p.name)) : "", d = d0 ? silPronto(d0) : "", sl = d && d !== d0, sw = d0 && d === d0 && silEspera(d0);
      return fo ? `<div class="pgt${d ? "" : " vz"}${sl ? " sil" : ""}${sw ? " silw" : ""}" data-id="${esc(p.id)}" style="--s:${sz}px">${d ? `<img src="${d}" alt="" decoding="async">` : ico("cam", "ic")}${tag ? `<u>${tag}</u>` : ""}</div>` : ""; }).join("");
    const mais = l.length > 4 ? `<div class="pgm">+${l.length - 4}</div>` : "";
    return `<div class="pgp" aria-hidden="true">${th}${mais}<div class="pgn">${l.slice(0, 4).map(p => esc(nomeBonito(p.name))).join(" · ")}${l.length > 4 ? "…" : ""}</div></div>`; };
  const listaHtml = rows.length ? rows.map(p => { const dl = daysLeft(p.expiry), cls = dl === null ? "none" : dl <= 0 ? "expired" : status(p), lo = lotes[p.id];
    if (p.retirado) return `<article class="pitem prret"><div class="pi-main">${fotoLado(p) || icoLado(p)}<div class="pi-txt"><b class="pi-nome">${esc(nomeBonito(p.name))}</b><small class="pi-sub">Qtd ${esc(p.quantity)} · venceria ${fmtCurto(p.expiry)}${p.retPor ? " · " + esc(p.retPor) : ""}</small></div><div class="pi-badge"><b>RETIRADO</b><span>${p.retEm ? new Date(Number(p.retEm)).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—"}</span></div></div><div class="pi-act"><button class="secondary" data-volta="${esc(p.id)}">${ico("voltar")}Voltar para a loja</button>${PERFIL === "Admin" && ehRenato() ? `<button class="secondary" data-edit="${esc(p.id)}">Editar</button>` : ""}</div></article>`;
    const pr = prioDe(p), g = pr || "ok", lim = limit(cat || CATSET); let hd = "";
    if (agr && cat && !q && !tierF && !nvF && !fmAtivo() && g !== lastG) { lastG = g; const GN = { v: ico("s-v") + "Vencidos", h: ico("s-h") + "Vence hoje", a: ico("s-a") + "1 a " + visCfg().red + " dia" + (visCfg().red > 1 ? "s" : "") + " · agir já", y: ico("s-y") + "De " + (visCfg().red + 1) + " a " + lim + " dias", ok: ico("s-ok") + "Dentro do prazo" }; hd = `<div class="pgh g${g}${recOn && gRec.has(g) ? " rec" : ""}" data-g="${g}" role="button" tabindex="0" aria-expanded="${!(recOn && gRec.has(g))}"><span>${GN[g]}</span><i>${gcnt[g]}</i><em class="pgc" aria-hidden="true"></em>${prevHtml(g)}</div>`; }
    const big = dl === null ? "—" : dl < 0 ? "VENCIDO" : dl === 0 ? "HOJE" : dl === 1 ? "AMANHÃ" : String(dl), small = dl === null ? "sem validade" : dl < 0 ? (-dl) + "d" : dl <= 1 ? "" : "dias";
    const tl = lancMs(p), novo = tl > 0 && Date.now() - tl < NOVO_MS;   // lançado há menos de 30 min
    return hd + `<article class="pitem${pr ? " pr" + pr : " prok"}${pr && daysLeft(p.expiry) >= 1 && daysLeft(p.expiry) <= 3 ? " pd" + daysLeft(p.expiry) : ""}${novo ? " pnovo" : ""}${openId === p.id ? " open" : ""}" data-id="${esc(p.id)}" data-lt="${tl}"><div class="pi-main"><div class="pi-toprow">${(() => { const ts = notasDe(p.id).sort(ntOrdem); const SL = [/rebaixa/, /ja na promocao/, /area/, /camara/, /manual/, /conferir/], usados = new Set(), slots = SL.map((r, i) => { const x = ts.find(t => !usados.has(t) && r.test(norm(t.t))); if (x) usados.add(x); return x ? ntTag(x) : `<span class="pi-tag pi-slot s${i}" aria-hidden="true"></span>`; }), extras = ts.filter(t => !usados.has(t)).map(x => ntTag(x)); return `<span class="pi-tags" role="note" title="Notas">${slots.join("")}${extras.join("")}</span>`; })()}${p.expiry ? `<span class="pi-dt" title="Vence em ${esc(fmtCurto(p.expiry))}"><i aria-hidden="true">📅</i>${esc(fmtCurto(p.expiry))}</span>` : ""}</div>${leadNota(p)}<div class="pi-txt"><b class="pi-nome"><span class="pi-nt">${esc(nomeBonito(p.name))}</span></b><small class="pi-sub"><span class="pi-qt" title="Quantidade" aria-label="Quantidade ${esc(p.quantity)}"><b>${esc(p.quantity)}</b>${/^\d+([.,]\d+)?$/.test(String(p.quantity).trim()) ? "<i>un</i>" : ""}</span>${(() => { const ts = notasDe(p.id).sort(ntOrdem); return ts.length ? `<span class="pi-ctags">${ts.map(x => ntTag(x)).join("")}</span>` : ""; })()}${lo ? `<span class="pi-lotes" aria-label="Lote ${lo.i} de ${lo.n}"><b>${lo.i}/${lo.n}</b><span class="plb">${Array.from({ length: lo.n }, (_, j) => j < lo.i ? '<i class="on"></i>' : "<i></i>").join("")}</span></span>` : ""}${novo ? '<i class="pi-novo">NOVO</i>' : ""}${p.expiry && (openId === p.id || dl === null) ? " · vence " + fmtCurto(p.expiry) : ""}${semAdmin(p.por) ? `<span class="pi-op" title="Lançado por ${esc(semAdmin(p.por))}">${porHtml(p.por)}</span>` : ""}</small><small class="pi-sub2">${p.expiry ? `<span class="pi-vc">vence ${esc(fmtCurto(p.expiry))}${(()=>{const pa=notasDe(p.id).find(x=>/ja na promocao/.test(norm(x.t)));return pa&&/^\d{4}-\d\d-\d\d$/.test(pa.ate||"")?` · promo até ${esc(fmtCurto(pa.ate))}`:pa?" · promo":""})()}</span>` : ""}${p.codigo_doacao || p.codigo_balanca ? `<span class="pi-cintw">${p.codigo_doacao ? `<span class="pi-cint" title="Código interno" aria-label="Código interno ${esc(p.codigo_doacao)}"><i>INT</i>${esc(p.codigo_doacao)}</span>` : ""}${p.codigo_balanca ? `<span class="pi-cint pi-cbal" title="Código da balança" aria-label="Código da balança ${esc(p.codigo_balanca)}"><i>BAL</i>${esc(p.codigo_balanca)}</span>` : ""}</span>` : ""}</small></div><div class="pi-badge${dl === null ? " sv" : ""}"${dl !== null && dl < 0 ? ' data-venc="1"' : ""}><b>${big}</b>${small ? `<span>${small}</span>` : ""}</div></div><div class="pi-act"><div class="pi-foto" data-id="${esc(p.id)}"></div><button type="button" class="pi-novolote" data-novolote="${esc(p.id)}">＋ Novo lote deste produto</button><input type="file" accept="image/*" capture="environment" hidden data-fin="${esc(p.id)}"><input type="file" accept="image/*" hidden data-fin="${esc(p.id)}">${(() => { const ls = notasDe(p.id), ed = ntEd && ntEd.id === p.id ? ntEd : null, tem = t => ls.some(x => norm(x.t) === norm(t)), fav = NT_FAV.map(norm), outras = ls.filter(x => !fav.includes(norm(x.t)));
  // v645: só ícones (os mais usados) + «＋»; o nome da etiqueta marcada aparece numa linha discreta abaixo
  const mais = ntMaisId === p.id || ntNovo === p.id || !!ed || ntPicker().slice(6).some(tem);
  return `<div class="nt-ic${mais ? " mais" : ""}" role="group" aria-label="Etiquetas deste produto">${ntPicker().map((t, ix) => { const k = ntTipo(t), on = tem(t); return `<button type="button" class="nt-i tp-${k.c}${on ? " on" : ""}${ix >= 6 ? " nt-x" : ""}" data-ntf="${esc(t)}" aria-pressed="${on}" aria-label="${esc(t)}" title="${esc(t)}"><i aria-hidden="true">${k.i}</i><span>${NT_CURTO[norm(t)] || esc(t)}</span></button>`; }).join("")}<button type="button" class="nt-i nt-more${mais ? " opn" : ""}" data-ntmore="${esc(p.id)}" aria-expanded="${mais}" aria-label="Mais etiquetas" title="Mais"><i aria-hidden="true">${mais ? "−" : "⋯"}</i><span>Mais</span></button><button type="button" class="nt-i nt-plus nt-x${ntNovo === p.id ? " on" : ""}" data-ntmais="${esc(p.id)}" aria-label="Escrever outra etiqueta" title="Outra etiqueta"><i aria-hidden="true">＋</i><span>Outra</span></button></div>`
  + (ntNovo === p.id ? `<div class="nt-addrow"><input type="text" class="nt-novo" maxlength="60" data-nota="${esc(p.id)}" value="" placeholder="Escreva a etiqueta" autocomplete="off" autocapitalize="sentences" enterkeyhint="done"><button type="button" class="nt-okadd" data-ntaddok="${esc(p.id)}">OK</button></div>` : "")
  + (outras.length ? `<div class="nt-lista" aria-label="Outras etiquetas">${outras.map(x => ntTag(x, true)).join("")}</div>` : "")
  + (ed ? `<div class="nt-ed"><input type="text" maxlength="60" data-ntedt value="${esc(ed.v)}" aria-label="Texto da nota" enterkeyhint="done"><div class="nt-cores" role="group" aria-label="Cor da nota">${NT_CORES.map(([c, n]) => `<button type="button" class="nt-cor tp-${c}" data-ntcor="${c}" aria-label="${n}"></button>`).join("")}</div><button type="button" class="nt-ok" data-ntok="1">Pronto</button></div>` : ""); })()}<small class="pi-cod">Cód.: ${p.barcode ? esc(p.barcode) : p.codigo_balanca ? "PLU " + pluH(p.codigo_balanca, p.name) : "—"} · ${p.codigo_doacao ? `<button type="button" class="pi-int" data-intadd="${esc(p.id)}" aria-label="Código interno ${esc(p.codigo_doacao)}. Toque para mudar">INTERNO <b>${esc(p.codigo_doacao)}</b></button>` : `<button type="button" class="pi-int vz" data-intadd="${esc(p.id)}">＋ Cód. interno</button>`} · ${esc(p.category)}</small>${tl > 0 ? `<small class="pi-lanc" title="Quando este lote foi lançado">lançado em ${new Date(tl).toLocaleDateString("pt-BR")} às ${new Date(tl).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}${p.por ? " · " + esc(p.por) : ""}</small>` : ""}${intNovo === p.id ? `<div class="nt-addrow int-row"><input type="text" class="int-in" maxlength="12" autocomplete="off" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" placeholder="Código interno" value="${esc(p.codigo_doacao || "")}" aria-label="Código interno"><button type="button" class="nt-okadd" data-intok="${esc(p.id)}">OK</button></div>` : ""}<div class="actions"><button class="secondary" data-edit="${esc(p.id)}">Editar</button><button class="primary" data-ret="${esc(p.id)}">Retirar</button></div></div></article>`;
  }).join("") : (carregando && !products.length ? SKEL : calFiltra ? '<p class="muted">Nada vence neste dia.</p>' : cat === "FLV" && !q && !st ? EMPTY_FLV : '<p class="muted">Nenhum produto encontrado. Use "Bipar código" ou "Cadastro manual".</p>');
  { const Ls = $("list");
    // v622: o 1º desenho espera as fotos salvas no aparelho; antes disso fica o esqueleto (sem quadrado vazio depois)
    if (!fotosConhecidas()) { if (!Ls.dataset.pre && (Ls._h !== null || Ls.innerHTML !== SKEL)) { Ls.innerHTML = SKEL; Ls._h = null; } }
    else if (Ls.dataset.pre && listaHtml === SKEL) { /* v819: dados ainda chegando: mantém a lista guardada na tela */ }
    else if (Ls._h !== listaHtml) { Ls.innerHTML = listaHtml; Ls._h = listaHtml; delete Ls.dataset.pre; } }
  snapSalva(listaHtml, rows.length, !!(calFiltra || q || st || etSel || tierF || retView || openId || nvF || acaoF || fmAtivo() || qtSel >= 0 || cat !== CATSET));   // v608: HTML igual ao que já está na tela = não mexe
  fmBarra();
  $("list").dataset.visao = visaoDe();
  $("list").dataset.rec = recOn ? [...gRec].join(" ") : "";   // com busca/filtro ligado não há títulos de grupo: nada fica escondido
  $("acaoBar").classList.toggle("hidden", !acaoF);
  { const nb = $("novoBar"), bt = $("novoBtn"); if (nb) nb.classList.toggle("hidden", !nvF);   // botão «🆕 Últimos lançados» (com quantos entraram nos últimos 30 min) · faixa quando o filtro está ligado
    if (bt) { const n30 = base.filter(p => { const t = lancMs(p); return t > 0 && Date.now() - t < NOVO_MS; }).length; bt.classList.toggle("hidden", nvF || retView); bt.innerHTML = ico("his") + "Últimos lançados" + (n30 ? ` <i>${n30}</i>` : ""); } }
  { try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } catch (e) {} }   // v693: sem sirene de vibração e sem número no ícone
  { const n = rows.length, lt = $("listTotal"); lt.classList.toggle("hidden", !n); lt.textContent = retView ? `${n} ${n === 1 ? "item retirado" : "itens retirados"}` : `${n} ${n === 1 ? "item" : "itens"} na lista`; }
  if (typeof renderPesaveis === "function") renderPesaveis();
  if (openId) fotoCarrega(openId);
  fotosTodas();
  novoEfeito();
  selPinta();
  entradaLista(rows.length ? SETOR + "|" + (retView ? "r" : "v") + "|" + (typeof cat !== "undefined" ? cat : "") : "");
}
// os cartões sobem um a um — só quando a lista aparece pela 1ª vez ou o setor/visão muda (não a cada atualização da nuvem)
let entradaChave = "", entradaT = 0;
function entradaLista(chave) {
  if (!chave || chave === entradaChave) return; if (entradaChave === "" && !document.querySelector("#list .pitem")) return;
  const sp = document.getElementById("splash"); if (sp && sp.isConnected && getComputedStyle(sp).display !== "none" && Number(getComputedStyle(sp).opacity) > 0.05) { clearTimeout(entradaT); entradaT = setTimeout(() => entradaLista(chave), 150); return; }   // espera a tela de abertura sumir
  entradaChave = chave;
  const cs = document.querySelectorAll("#list .pitem"); const n = Math.min(cs.length, 14);
  for (let i = 0; i < n; i++) { cs[i].style.setProperty("--i", i); cs[i].classList.add("ent"); }
  setTimeout(() => cs.forEach(c => { c.classList.remove("ent"); c.style.removeProperty("--i"); }), 900);
}

// ---------- código de barras EAN-13 (SVG) ----------
function ean13Svg(code, q = 0) {   // q: margem branca (em módulos) dos dois lados — leitores de caixa pedem ~10
  if (!/^\d{13}$/.test(code || "")) return "";
  const dig = code.split("").map(Number); if ((10 - dig.slice(0, 12).reduce((a, n, i) => a + n * (i % 2 ? 3 : 1), 0) % 10) % 10 !== dig[12]) return "";
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"],
    R = L.map(c => c.split("").map(x => x === "0" ? "1" : "0").join("")), G = R.map(c => c.split("").reverse().join("")),   // G = R espelhado
    par = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][dig[0]];
  let b = "101"; for (let k = 0; k < 6; k++) b += (par[k] === "L" ? L : G)[dig[k + 1]]; b += "01010"; for (let k = 0; k < 6; k++) b += R[dig[k + 7]]; b += "101";
  let x = "", k = 0; while (k < b.length) { if (b[k] === "1") { let n = 1; while (b[k + n] === "1") n++; x += `<rect x="${k}" y="0" width="${n}" height="40"/>`; k += n; } else k++; }
  return `<svg viewBox="${-q} 0 ${95 + 2 * q} 40" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges">${q ? `<rect x="${-q}" y="0" width="${95 + 2 * q}" height="40" fill="#fff"/>` : ""}<g fill="#000">${x}</g></svg>`;
}
// v962: largura em pixels INTEIROS do aparelho por módulo (barra nítida, sem borrão) — usado no código gerado para o caixa
function ean13Fit(svg, cssW, q = 10) { if (!svg) return; const dpr = window.devicePixelRatio || 1, mods = 95 + 2 * q, mpx = Math.max(1, Math.floor(cssW * dpr / mods)); svg.style.width = (mpx * mods / dpr) + "px"; svg.style.maxWidth = "none"; svg.dataset.mpx = mpx; }

// ---------- modal e formulário ----------
function show(title, scan) {
  $("modalTitle").textContent = title; $("modal").classList.remove("hidden");
  $("modal").classList.toggle("scanning", !!scan); $("scannerArea").classList.toggle("hidden", !scan); $("productForm").classList.toggle("hidden", !!scan);
}
// ----- fotos de produto: recurso removido. Limpeza única das que já estavam salvas (cadastros ficam) -----
const FOTO_LIMPA = "validamais-fotos-limpas";
let fotosLimpando = false;
function limparFotosLocal() { try { localStorage.removeItem("validamais-fotos"); } catch (e) {} }
limparFotosLocal();   // cópia de fotos guardada neste aparelho
function limparFotosNuvem() {   // coleção "fotos" + campo foto dentro dos cadastros; conclui 1 vez por aparelho
  if (!db || fotosLimpando || store.get(FOTO_LIMPA, false)) return; fotosLimpando = true;
  const legados = products.filter(p => typeof p.foto === "string" && p.foto !== "");
  let falhou = false, lido = false;
  Promise.all(legados.map(p => V.updateDoc(V.doc(db, "products", p.id), { foto: V.deleteField() }).catch(e => { falhou = true; console.warn("foto do cadastro", e); })))
    .then(() => new Promise(res => { let fim = false, un = null;
      const encerra = () => { if (fim) return; fim = true; try { un && un(); } catch (e) {} res(); };
      un = V.onSnapshot(V.collection(db, "fotos"), snap => {
        if (snap.metadata.fromCache) return;   // só vale a resposta da nuvem (o cache pode estar vazio)
        lido = true;
        Promise.all(snap.docs.map(d => V.deleteDoc(V.doc(db, "fotos", d.id)).catch(e => { falhou = true; console.warn("foto", e); }))).then(encerra);
      }, () => { lido = true; encerra(); });   // sem permissão de leitura: o app nunca enxergou essas fotos
      setTimeout(encerra, 15000); }))
    .then(() => {
      if (falhou) toast("Não consegui apagar todas as fotos da nuvem. Confira as regras do Firestore (coleção «fotos»).");
      else if (lido) store.set(FOTO_LIMPA, true);   // sem internet: tenta de novo na próxima abertura
      fotosLimpando = false; });
}
// foto no cadastro de produto novo (Perecíveis): escolhida aqui, gravada junto com o produto (pelo nome)
let fnFile = null, fnUrl = "";
function fnPaint() {
  const box = $("fnBox"); if (!box) return; if (fnUrl) { try { URL.revokeObjectURL(fnUrl); } catch (e) {} fnUrl = ""; }
  if (fnFile) { fnUrl = URL.createObjectURL(fnFile); box.innerHTML = `<img class="pf-img" src="${fnUrl}" alt="Foto escolhida"><button type="button" class="secondary pf-btn" data-fnc="1">${ico("cam")}Trocar</button><button type="button" class="secondary pf-btn" data-fng="1">${ico("img")}Outra imagem</button><button type="button" class="secondary pf-btn" data-fnx="1">✕ Tirar</button>`; }
  else box.innerHTML = `<button type="button" class="secondary pf-btn" data-fnc="1">${ico("cam")}Tirar foto</button><button type="button" class="secondary pf-btn" data-fng="1">${ico("img")}Escolher imagem</button>`;
}
function fnVis() {   // só para produto novo que ainda não tem foto cadastrada com esse nome
  const el = $("fotoNovo"); if (!el) return; const nome = $("name").value.trim(), ja = nome && fotoCache[fotoK(nome)];
  el.classList.toggle("hidden", !(!$("docId").value && !ja)); }
function fnLimpa() { fnFile = null; fnPaint(); fnVis(); }
var semValObrig = false;   // v585: «Cadastrar pesável» não exige validade
function resetForm() { semValObrig = false; formBip = false; { const xb = $("excluirProd"); if (xb) xb.classList.add("hidden"); } { const fe = $("fotoEd"); if (fe) fe.classList.add("hidden"); } fnFile = null; fnPaint();
  $("productForm").reset(); $("docId").value = ""; $("quantity").value = 1; delete $("quantity").dataset.mexeu;
  $("category").value = CATSET; $("saveNext").classList.remove("hidden"); $("saveLote").classList.remove("hidden"); toggleCodes();
  $("productForm").classList.remove("lote"); $("loteInfo").classList.add("hidden"); $("loteEdit").classList.add("hidden");
}
function toggleCodes() {
  fnVis();
  const flv = $("category").value === "FLV" || semValObrig; $("expiry").required = !flv; $("expLabel").textContent = flv ? "Data de validade (opcional)" : "Data de validade *"; $("semCodigo").classList.toggle("hidden", !!$("barcode").value.trim() && !["FLV", "Padaria"].includes($("category").value)); }
let scanBusy = Promise.resolve();
async function liberaCamera(s) {
  if (s) { try { await s.stop(); } catch {} try { s.clear(); } catch {} }
  // garantia: solta a câmera mesmo se stop() falhar (senão ela segue ligada e deixa o app lento)
  try { document.querySelectorAll("#reader video").forEach(v => { const m = v.srcObject; if (m && m.getTracks) m.getTracks().forEach(k => { try { k.stop(); } catch {} }); v.srcObject = null; v.remove(); }); } catch {}
  try { const r = $("reader"); if (r && !scanner) r.innerHTML = ""; } catch {}
}
function stopScanner() {                                  // volta na hora; a câmera é solta em segundo plano
  const s = scanner; scanner = null;
  $("torchBtn").classList.add("hidden");
  scanBusy = scanBusy.then(() => liberaCamera(s)).catch(() => {});
  return scanBusy;
}
function closeModal() { stopScanner(); const ov=$("invDupOverlay"); if(ov){ ov.classList.remove("on"); ov.innerHTML=""; } $("modal").classList.add("hidden"); resetForm(); const pm = document.getElementById("plM"); if (pm) pm.style.display = ""; $("modal").classList.remove("plscan"); }   // v823: volta a mostrar a ficha da planta escondida durante o bipe
function openForm(code = "") { resetForm(); show("Cadastrar produto"); $("barcode").value = code; fillKnown(code); $("name").focus(); }
function achaEan(code) { return products.find(p => p.barcode === code) || rawAllAtivos().find(p => p.barcode === code && setSet(p) === (SETOR === PER ? PER : "FLV")); }   // inclui os itens escondidos nesta visão (ex.: KÓRIN x FLV)
function fillKnown(code) {
  const k = code && achaEan(code);
  if (k && !$("docId").value) { if (!$("name").value) $("name").value = k.name || ""; if (k.category) $("category").value = k.category;
    $("cBalanca").value = k.codigo_balanca || ""; $("cDoacao").value = k.codigo_doacao || ""; }
  toggleCodes();
}
function edit(id) {
  const p = products.find(x => x.id === id); if (!p) return;
  resetForm(); show("Editar produto"); $("saveNext").classList.add("hidden"); $("saveLote").classList.add("hidden");
  $("docId").value = id; $("barcode").value = p.barcode || ""; $("name").value = p.name || "";
  { const xb = $("excluirProd"); if (xb) xb.classList.toggle("hidden", !(ehRenato() && p.category === PER)); }   // v1034: só o Admin exclui o produto (Pesáveis)
  $("category").value = p.category || ""; $("quantity").value = p.quantity; delete $("quantity").dataset.mexeu; $("expiry").value = p.expiry || "";
  $("cBalanca").value = p.codigo_balanca || ""; $("cDoacao").value = p.codigo_doacao || ""; toggleCodes();
  { const fe = $("fotoEd"), per = true; fe.classList.toggle("hidden", !per); $("fotoEdBox").dataset.id = per ? id : ""; $("fotoEdBox").innerHTML = ""; $("fotoEdCam").dataset.fin = id; $("fotoEdGal").dataset.fin = id; if (per) fotoCarrega(id); }
}
// v1034 — Admin: excluir o produto de vez (todos os cadastros/lotes iguais), com confirmação e «Desfazer»
$("excluirProd").onclick = async () => {
  const id = $("docId").value, p = products.find(x => x.id === id); if (!p || !ehRenato()) return;
  const k = x => [norm(x.name || ""), x.codigo_balanca || "", x.codigo_doacao || "", x.barcode || ""].join("|");
  const todos = products.filter(x => x.category === p.category && k(x) === k(p));
  if (!confirm("Excluir «" + p.name + "» de vez?\n\nApaga " + todos.length + " cadastro" + (todos.length > 1 ? "s" : "") + " (todos os lotes). Não aparece mais para ninguém.")) return;
  const campos = ["barcode", "name", "category", "expiry", "quantity", "por", "codigo_balanca", "codigo_doacao"];
  const copias = todos.map(x => { const c = {}; campos.forEach(f => { if (x[f] !== undefined) c[f] = x[f]; }); return c; });
  try {
    if (db) await Promise.all(todos.map(x => V.deleteDoc(V.doc(db, "products", x.id)))); else { const ids = new Set(todos.map(x => x.id)); products = products.filter(x => !ids.has(x.id)); persist(); render(); }
  } catch (e) { console.error(e); return toast("Não foi possível excluir."); }
  logAtv("excluiu", p.name + " (produto inteiro)");
  $("cancelForm").click(); try { renderPesaveis(); } catch (e) {}
  toast("«" + p.name + "» excluído.", "Desfazer", () => { copias.forEach(c => { if (db) { const ts = V.serverTimestamp(); V.addDoc(V.collection(db, "products"), { ...c, createdAt: ts, updatedAt: ts }).catch(console.error); } else { products.push({ ...c, id: uid() }); } }); if (!db) { persist(); render(); } toast("Produto restaurado."); });
};
// ----- nomes parecidos / duplicados -----
const nameKey = n => norm(n || "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w && !/^(kg|un|und|unid|unidade|unidades|g|gr|grs|kilo|quilo)$/.test(w)).map(w => w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w).sort().join(" ");
function lev(a, b) { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3; let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
function similarKeys(a, b) { if (!a || !b) return false; if (a === b) return true; const L = Math.min(a.length, b.length); return L >= 8 && lev(a, b) <= (L >= 14 ? 2 : 1); }
function similarNames(name, ignoreName = "") {   // nomes já cadastrados parecidos (mas não idênticos) com este
  const k = nameKey(name), me = norm(name), out = new Map();
  products.forEach(p => { const nm = (p.name || "").trim(), nn = norm(nm); if (!nm || nn === me || nn === norm(ignoreName)) return; if (similarKeys(k, nameKey(nm))) out.set(nn, nm); });
  return [...out.values()];
}
// v968: «Está tudo certo» — grupos de nomes parecidos que o Admin marcou como produtos diferentes; lista compartilhada em sh_cfg/dup-ok
const DUPOK_K = "validamais-dup-ok";
let dupOk = store.get(DUPOK_K, []), dupOkOuve = false, dupOkCb = null;
const dupKey = a => a.map(x => norm(x.nome)).sort().join("|");
function dupOkSalva() { store.set(DUPOK_K, dupOk); if (db) V.setDoc(V.doc(db, "sh_cfg", "dup-ok"), { l: dupOk, em: Date.now(), por: myName().slice(0, 40) }).catch(e => { console.warn(e); toast("Não consegui salvar na nuvem (" + ((e && e.code) || "erro") + ")."); }); }
function dupOkInicia() { if (dupOkOuve || !db) return; dupOkOuve = true; try { V.onSnapshot(V.doc(db, "sh_cfg", "dup-ok"), sn => { if (sn.exists() && Array.isArray(sn.data().l)) { dupOk = sn.data().l; store.set(DUPOK_K, dupOk); if (dupOkCb) dupOkCb(); } }, e => console.warn("dup-ok", e)); } catch (e) { console.warn(e); } }
function dupGroups(todos) {   // grupos de nomes parecidos entre si
  const cnt = new Map(); products.forEach(p => { const nm = (p.name || "").trim(); if (!nm) return; const nn = norm(nm), o = cnt.get(nn) || { nome: nm, n: 0, ean: new Set(), plu: new Set(), doa: new Set(), lots: [] }; o.n++; if (p.barcode) o.ean.add(p.barcode); if (p.codigo_balanca) o.plu.add(p.codigo_balanca); if (p.codigo_doacao) o.doa.add(p.codigo_doacao); if (p.expiry) o.lots.push({ q: p.quantity, e: p.expiry, ret: !!p.retirado }); cnt.set(nn, o); });
  const items = [...cnt.values()], par = items.map((_, i) => i), find = i => par[i] === i ? i : (par[i] = find(par[i]));
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (similarKeys(nameKey(items[i].nome), nameKey(items[j].nome))) par[find(j)] = find(i);
  const g = new Map(); items.forEach((it, i) => { const r = find(i); (g.get(r) || g.set(r, []).get(r)).push(it); });
  const tem = a => a.some(x => (x.lots || []).some(l => !l.ret)), prox = a => a.flatMap(x => (x.lots || []).filter(l => !l.ret).map(l => String(l.e))).sort()[0] || "";
  return [...g.values()].filter(a => a.length > 1 && (todos || !dupOk.includes(dupKey(a)))).sort((A, B) => (tem(B) - tem(A)) || (tem(A) ? prox(A).localeCompare(prox(B)) : String(A[0].nome).localeCompare(String(B[0].nome), "pt")));   // com validade na loja primeiro (o que vence antes no topo)
}
const dupTem = a => a.some(x => (x.lots || []).some(l => !l.ret));
function dupInfo(x) {   // EAN, códigos e o que há na loja (lotes com quantidade e validade), para decidir qual nome é o certo
  const cods = [x.ean && x.ean.size ? "EAN " + [...x.ean].join(" / ") : "sem EAN", x.plu && x.plu.size ? "PLU " + [...x.plu].join(" / ") : "", x.doa && x.doa.size ? "Cód. " + [...x.doa].join(" / ") : ""].filter(Boolean).join(" · ");
  const ls = (x.lots || []).filter(l => !l.ret).sort((a, b) => String(a.e).localeCompare(String(b.e))), ret = (x.lots || []).length - ls.length;
  const loja = ls.length ? "Na loja: " + ls.slice(0, 4).map(l => `${esc(l.q)} un · vence ${fmt(l.e)}`).join(" | ") + (ls.length > 4 ? ` | +${ls.length - 4}` : "") : "Na loja: nenhum lote com validade";
  return `<small class="dupi">${esc(cods)}</small><small class="dupi">${loja}${ret ? ` · ${ret} retirado(s)` : ""}</small>`;
}
async function dupUnir(gi, ni, paint) { const g = dupGroups()[gi]; if (!g || !g[ni]) return; return dupUnirCore(g, g[ni], paint); }
async function dupUnirCore(g, alvo, paint, setor) {   // une o grupo num só cadastro: nome do escolhido + EAN/PLU/código completos (os que faltam vêm dos outros)
  const pega = k => { const own = [...alvo[k]]; if (own.length) return own[0]; for (const o of g) if (o[k].size) return [...o[k]][0]; return ""; };
  const ean = pega("ean"), plu = pega("plu"), doa = pega("doa"), set = new Set(g.map(x => norm(x.nome))), pool = setor || (SETOR === PER ? PER : "FLV");   // setor: quando a chamada vem de outro setor (Saúde do app)
  const ok = await askConfirm({ icon: "🔗", title: "Unir cadastros?", text: "«" + alvo.nome + "»", sub: `Este nome fica e o outro some: todos passam a ser «${alvo.nome}» com ${ean ? "EAN " + ean : "sem EAN"}${plu ? " · PLU " + plu : ""}${doa ? " · Cód. " + doa : ""}. As validades e quantidades que estão na loja (dos dois) continuam, agora neste nome.`, ok: "Unir", cancel: "Cancelar" });
  if (!ok) return; let n = 0;
  rawAllAtivos().forEach(p => { if (!set.has(norm(p.name || "")) || pool !== "*" && setSet(p) !== pool) return; fotoMove(p.name, alvo.nome); const d = { name: alvo.nome }; if (ean) d.barcode = ean; if (plu) d.codigo_balanca = plu; if (doa) d.codigo_doacao = doa;
    if (Object.keys(d).every(k => (p[k] || "") === d[k])) return; n++;
    if (db) V.updateDoc(V.doc(db, "products", p.id), { ...d, updatedAt: V.serverTimestamp() }).catch(err => console.error(err)); else Object.assign(p, d); });
  persist(); if (!db) render(); toast(`${n} cadastro(s) unidos em «${alvo.nome}».`); if (paint) paint();
}
function dupReview() {
  const bg = document.createElement("div"); bg.className = "askbg";
  let q = "";
  const aplica = () => { const nq = norm(q); let v = 0; const tot = bg.querySelectorAll(".dupg").length;
    bg.querySelectorAll(".dupg").forEach(g => { const ok = !nq || g.dataset.s.includes(nq); g.hidden = !ok; if (ok) v++; });
    bg.querySelectorAll(".duph").forEach(h => { let n = h.nextElementSibling, alg = false; while (n && !n.classList.contains("duph") && !n.classList.contains("arow")) { if (n.classList.contains("dupg") && !n.hidden) alg = true; n = n.nextElementSibling; } h.hidden = !alg; });
    const c = bg.querySelector("#dupCount"); if (c) c.textContent = nq ? `${v} de ${tot} grupos` : `${tot} ${tot === 1 ? "grupo" : "grupos"}`;
    const e = bg.querySelector("#dupVazio"); if (e) e.hidden = !(nq && !v); };
  const paint = () => { const gs = dupGroups(); bg.dataset.g = JSON.stringify(gs.map(a => a.map(x => x.nome)));
    const nTem = gs.filter(dupTem).length; let h1 = false, h2 = false;
    const grp = (a, gi) => { const ini = !dupTem(a) ? (h2 ? "" : (h2 = true, `<div class="duph">Sem lote na loja (${gs.length - nTem})</div>`)) : (h1 ? "" : (h1 = true, `<div class="duph">${ico("caixa")}Com validade na loja (${nTem})</div>`));
      const sk = norm(a.map(x => x.nome + " " + [...x.ean, ...x.plu, ...x.doa].join(" ")).join(" "));
      return ini + `<div class="dupg" data-s="${esc(sk)}">${a.map((x, ni) => `<div class="dupr"><span><b>${esc(x.nome)}</b> <small>${x.n} cadastro(s)</small>${dupInfo(x)}</span><span style="display:flex;flex-direction:column;gap:6px"><button type="button" data-g="${gi}" data-n="${ni}">Usar este</button><button type="button" class="secondary" data-u="1" data-g="${gi}" data-n="${ni}">Unir neste</button></span></div>`).join("")}<div class="dupr" style="justify-content:center"><button type="button" class="secondary" data-ok="${gi}">✓ Está tudo certo (são produtos diferentes)</button></div></div>`; };
    bg.innerHTML = `<div class="ask" style="max-height:86dvh;overflow:auto;text-align:left"><div class="dupbar"><div style="display:flex;align-items:center;gap:10px;justify-content:space-between"><h3 style="margin:0">${ico("bus")}Cadastros parecidos</h3><b id="dupCount" class="dupc"></b></div>` +
      (gs.length ? `<input type="search" id="dupQ" placeholder="Buscar nome ou código…" autocomplete="off" value="${esc(q)}"><p class="note" style="margin:6px 0 0">Escolha o nome certo de cada grupo. Os outros serão renomeados.</p>` : "") + `</div>` +
      (gs.length ? gs.map(grp).join("") + `<p id="dupVazio" class="note" style="text-align:center" hidden>Nenhum grupo com esse nome ou código.</p>`
        : `<p style="text-align:center"><b>Nenhum nome parecido encontrado ✓</b></p>`) +
      `${dupOk.length ? `<p class="note" style="text-align:center"><button type="button" class="secondary" data-okreset="1">Mostrar de novo os ${dupOk.length} marcado(s) como certos</button></p>` : ""}<div class="arow"><button type="button" class="ok" data-x="1">Fechar</button></div></div>`; aplica(); };
  bg.oninput = e => { if (e.target.id === "dupQ") { q = e.target.value; aplica(); } };
  dupOkInicia(); dupOkCb = () => { if (bg.isConnected) paint(); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) { dupOkCb = null; return bg.remove(); }
    const ok = e.target.closest("[data-ok]"); if (ok) { const a = dupGroups()[+ok.dataset.ok]; if (a) { dupOk.push(dupKey(a)); dupOkSalva(); toast("Marcado como certo."); paint(); } return; }
    if (e.target.closest("[data-okreset]")) { dupOk = []; dupOkSalva(); return paint(); }
    const b = e.target.closest("[data-g]"); if (!b) return;
    if (b.dataset.u) return dupUnir(+b.dataset.g, +b.dataset.n, paint);
    const gs = JSON.parse(bg.dataset.g), alvo = gs[b.dataset.g][b.dataset.n], set = new Set(gs[b.dataset.g].map(norm)); let n = 0;
    products.forEach(p => { if (set.has(norm(p.name || "")) && (p.name || "").trim() !== alvo) { n++;
      fotoMove(p.name, alvo);
      if (db) V.updateDoc(V.doc(db, "products", p.id), { name: alvo, updatedAt: V.serverTimestamp() }).catch(err => console.error(err)); else p.name = alvo; } });
    persist(); if (!db) render(); toast(`${n} cadastro(s) renomeado(s) para «${alvo}».`); paint(); };
  paint(); document.body.appendChild(bg);
}
window.dupReview = dupReview;
// ---------- histórico de atividade (Admin vê quem entrou e o que fez; gravado na coleção "acessos", que as regras já aceitam) ----------
const ATK = "validamais-atv";
const ACS_NOMES = { Loja: "Validades (Loja)", Doacao: "Doação", Pesaveis: "Pesáveis", Etiquetas: "Etiquetas", Inventario: "Inventário", Cadastros: "Cadastros" };
function logAcesso(nome) {   // «acessou X»: no máximo 1× a cada 5 min por tela neste aparelho (para não encher o histórico)
  try { const m = store.get("validamais-acs", {}) || {}, agora = Date.now(); if (agora - (m[nome] || 0) < 5 * 60 * 1000) return; m[nome] = agora; store.set("validamais-acs", m); logAtv("acessou", nome); } catch (e) { /* sem registro */ } }
// v522: PLU com o último dígito em vermelho (ajuda a conferir a digitação na balança)
const pluH = (v, nome) => { if (SETOR === FIS) return esc(pluBase(v, nome)); const t = String(v == null ? "" : v); return t ? esc(t.slice(0, -1)) + `<span class="plu-u">${esc(t.slice(-1))}</span>` : ""; };   // Fiscal: sem o último dígito e sem vermelho (queijo minas frescal completo); FLV e Perecíveis: completo, último dígito em vermelho
function logAtv(a, txt, extra) {
  try { const rec = { tipo: "atv", t: Date.now(), quem: myName().slice(0, 40), perfil: PERFIL || "", setor: SETOR || "", dev: myId, a, txt: String(txt || "").slice(0, a === "versao" ? 420 : 140), ...(extra || {}) };
    if (db) V.addDoc(V.collection(db, "acessos"), rec).catch(e => console.warn("atividade:", e && (e.code || e.message)));
    else { const l = store.get(ATK, []); l.unshift(rec); store.set(ATK, l.slice(0, 300)); } } catch (e) { console.warn(e); }
}
// quem lançou: «Ronaldo»; quando outra pessoa só altera o lote, vira «Ronaldo (Renato ajustou)». O sufixo «(Admin)» do nome não aparece.
const semAdmin = n => String(n || "").replace(/\s*\(\s*admin\s*\)\s*/gi, " ").replace(/\s+/g, " ").trim();
const porBase = por => semAdmin(String(por || "").replace(/\s*\([^()]*\sajustou\)\s*$/i, ""));   // só quem lançou
function porAjustado(antigo) {
  const orig = porBase(antigo), eu = semAdmin(myName()); if (!orig) return eu.slice(0, 40); if (norm(orig) === norm(eu)) return orig.slice(0, 40);
  return `${orig.slice(0, 16)} (${eu.slice(0, 12)} ajustou)`;
}
function porHtml(por) {   // «Ronaldo <i>(Renato ajustou)</i>»
  const t = semAdmin(por), m = /^(.*?)\s*\(([^()]*\sajustou)\)$/i.exec(t); if (!t) return "—";
  return m ? `${esc(m[1])} <i>(${esc(m[2])})</i>` : esc(t);
}
// v505: nome sem gramagem/peso (ex.: «Danone grego light») — confunde versões do mesmo produto
// v511: nomes que o Admin marcou como «ok» (não precisam de gramagem): somem da lista e do aviso; compartilhado via sh_cfg/nomes_ok
const NOK_K = "validamais-nomes-ok"; let nomesOk = new Set(store.get(NOK_K, []));
const nomeOk = n => nomesOk.has(norm(n || ""));
function nomesOkSalva() { const l = [...nomesOk].slice(0, 2000); store.set(NOK_K, l); if (db) V.setDoc(V.doc(db, "sh_cfg", "nomes_ok"), { l, em: Date.now() }).catch(e => { console.warn(e); toast("Não consegui salvar na nuvem."); }); }
const GRAM_RE = /\d+(?:[.,]\d+)?\s*(?:g|gr|grs|kg|mg|ml|l|lt|litros?|un|und|unid|unids|unidades?|fatias?|pcs?|p[cç]s?|sach[eê]s?)(?![a-zà-ú])|\b\d+\s*x\s*\d+/i;
const POR_KG_RE = /(^|[^a-zà-ú])(kg|quilo|quilos|fracionad[oa]s?|granel|pes[aá]vel)(?![a-zà-ú])/i;   // vendido por peso: não precisa de gramagem
const nomeSemGramagem = n => !GRAM_RE.test(String(n || "")) && !POR_KG_RE.test(String(n || "")) && !nomeOk(n);
// v632: código repetido — bloqueia e avisa na hora (ao bipar, digitar ou salvar)
const COD_CAMPOS = [["barcode", "EAN", "barcode"], ["codigo_balanca", "PLU", "cBalanca"], ["codigo_doacao", "Código interno", "cDoacao"]];
function codDono(f, v, nome, id, dados) {
  v = String(v || "").trim(); if (v.length < 4 || (f === "barcode" && isScale(v)) || !String(nome || "").trim()) return null;
  const orig = id ? (products.find(x => x.id === id) || {}) : {};
  if (id && orig[f] === v && norm(orig.name || "") === norm(nome || "")) return null;   // item antigo que não mudou: não trava
  return rawAllAtivos().find(x => x.id !== id && String(x[f] || "").trim() === v && norm(x.name || "") !== norm(nome || "") && setSet(x) === setSet(dados)) || null;
}
async function codAviso(f, nomeCod, dono, tirar) {
  const v = String(dono[f] || "").trim();
  const r = await askConfirm({ icon: "⛔", title: "Este código já está cadastrado", text: `${nomeCod} ${v} é de «${dono.name}»`, sub: "Não pode haver dois produtos com o mesmo código. Use o produto que já existe" + (tirar ? " ou tire o código deste cadastro." : " ou corrija o código."), ok: `Usar «${nomeBonito(dono.name)}»`, cancel: tirar ? "Tirar o código" : "Corrigir o código" });
  return r === true;
}
let codChecando = false;
async function codConfere(origem) {   // chamado quando o código ou o nome mudam no formulário
  if (codChecando || $("productForm").classList.contains("lote")) return; codChecando = true;
  try { const id = $("docId").value, dados = { category: $("category").value, name: $("name").value };
    for (const [f, nomeCod, campo] of COD_CAMPOS) {
      const dono = codDono(f, $(campo).value, $("name").value, id, dados); if (!dono) continue;
      if (await codAviso(f, nomeCod, dono, origem === "nome")) { $("name").value = String(dono.name).slice(0, 120); COD_CAMPOS.forEach(([g, , c2]) => { if (!$(c2).value && dono[g]) $(c2).value = dono[g]; }); toggleCodes(); }
      else { $(campo).value = ""; toggleCodes(); try { $(campo).focus(); } catch (e) {} toast("Código repetido: não foi aceito."); }
      break; }
  } finally { codChecando = false; } }
async function save(next) {
  if (SETOR === FIS) { toast("No Fiscal não se lançam validades."); return; }   // v979
  const id = $("docId").value, q = Number(String($("quantity").value).replace(",", "."));
  const data = { barcode: $("barcode").value.trim().slice(0, 32), name: $("name").value.trim().slice(0, 120),
    category: $("category").value, expiry: $("expiry").value, quantity: q, por: id ? porAjustado(((products.find(x => x.id === id) || {}).por)) : semAdmin(myName()).slice(0, 40), codigo_balanca: $("cBalanca").value.trim().slice(0, 12), codigo_doacao: $("cDoacao").value.trim().slice(0, 12) };
  if (!data.name || !CATS.includes(data.category) || (!data.expiry && data.category !== "FLV" && !semValObrig) || !(q > 0)) { toast(data.category === "FLV" || semValObrig ? "Preencha nome, categoria e quantidade." : "Preencha nome, categoria, validade e quantidade."); return; }
  // v488: aviso quando a validade está muito longe (provável erro de digitação no ano ou no mês); só se a data foi mexida
  if (data.expiry) { const antes = id ? ((products.find(x => x.id === id) || {}).expiry || "") : "", hj0 = new Date(); hj0.setHours(0, 0, 0, 0); const alvo0 = new Date(data.expiry + "T00:00:00"), dias0 = Math.round((alvo0 - hj0) / 86400000), lim0 = data.category === "FLV" ? 60 : 180;
    if (data.expiry !== antes && dias0 > lim0) { const meses0 = Math.round(dias0 / 30), ok0 = await askConfirm({ icon: "📅", title: "Validade muito longe", text: `A data ${alvo0.toLocaleDateString("pt-BR")} fica a ${meses0 >= 2 ? meses0 + " meses" : dias0 + " dias"} daqui. Está certa?`, sub: "Confira o dia, o mês e o ano antes de salvar.", ok: "Está certa, salvar", cancel: "Corrigir a data" }); if (!ok0) { try { $("expiry").focus(); } catch (e) {} return; } } }
  // v505: Perecíveis — nome novo ou alterado sem gramagem: pergunta se quer detalhar (não bloqueia)
  if (data.category === PER && !data.codigo_balanca && nomeSemGramagem(data.name) && !$("productForm").classList.contains("lote")) { const nomeAntes = id ? ((products.find(x => x.id === id) || {}).name || "") : "";
    if (norm(nomeAntes) !== norm(data.name)) { const ok1 = await askConfirm({ icon: "✏️", title: "Falta detalhar o produto", text: `«${data.name}» está sem a gramagem.`, sub: "Coloque o peso e o tipo para não misturar versões. Ex.: Danone grego light 400g · Queijo prato 150g · Yorgus BDJ 500g.", ok: "Salvar assim mesmo", cancel: "Detalhar o nome" }); if (!ok1) { try { $("name").focus(); } catch (e) {} return; } } }
  if (!id) {   // produto novo: bipar primeiro; digitar só quando não há código
    const conhecido = (data.barcode && products.some(x => x.barcode === data.barcode)) || products.some(x => norm(x.name || "") === norm(data.name));
    if (data.barcode.length === 13 && !isScale(data.barcode) && !eanOk(data.barcode) && !formBip) { if (!(await askConfirm({ icon: "⚠️", title: "Código de barras inválido", text: data.barcode, sub: "Algum número está errado (erro de digitação). Bipe o produto ou corrija.", ok: "Salvar mesmo assim", cancel: "Corrigir" }))) return $("barcode").focus(); }
    else if (!conhecido && !formBip) {
      const r = await askConfirm({ icon: "📷", title: "Bipe o produto primeiro", text: `«${data.name}»`, sub: data.barcode ? "Você digitou o código. Bipar evita erro de digitação e cadastro repetido." : "Bipar evita erro de digitação e cadastro repetido. Se o produto não tem código de barras, siga como manual.", ok: "Bipar agora", alt: "Cadastrar manual", cancel: "Voltar" });
      if (r === true) return openScan("form");
      if (r !== "alt") return;
    }
  }
  {   // v632: um código (EAN / PLU / doação) pertence a UM produto só: não dá mais para «manter os dois»
    for (const [f, nomeCod] of COD_CAMPOS) {
      const dono = codDono(f, data[f], data.name, id, data); if (!dono) continue;
      if (!(await codAviso(f, nomeCod, dono))) return;
      data.name = String(dono.name).slice(0, 120); $("name").value = data.name; COD_CAMPOS.forEach(([g]) => { if (!data[g] && dono[g]) data[g] = dono[g]; }); break;
    }
  }
  const antes = id ? ((products.find(x => x.id === id) || {}).name || "") : "";
  if (id && antes && fotoK(antes) !== fotoK(data.name)) fotoMove(antes, data.name);
  if (!id || norm(antes) !== norm(data.name)) {
    const sim = similarNames(data.name, antes);
    if (sim.length) {
      const r = await askConfirm({ icon: "🔍", title: "Já existe um nome parecido", text: `«${data.name}»`, sub: `Já cadastrado: ${sim.slice(0, 3).map(s => "«" + s + "»").join(" · ")}`, ok: "Manter o meu", cancel: "Usar o existente" });
      if (r === null) return;
      if (r === false) { data.name = sim[0].slice(0, 120); $("name").value = data.name; }
    }
  }
  if (!id) meuNovo = Date.now();   // lote novo lançado aqui: o efeito leva o item até a tela
  store.set(LC, data.category); logAtv(id ? "editou" : "cadastrou", `${data.name} · vence ${fmt(data.expiry)} · qtd ${data.quantity}`);
  if (db) {
    const ts = V.serverTimestamp();
    const p = id ? V.updateDoc(V.doc(db, "products", id), { ...data, updatedAt: ts })
                 : V.addDoc(V.collection(db, "products"), { ...data, createdAt: ts, updatedAt: ts });
    p.catch(e => { console.error(e); toast(data.category === PER ? "Erro ao salvar. O Firebase precisa aceitar a categoria «Perecíveis» nas regras." : "Erro ao salvar na nuvem. Confira as regras do Firestore."); });
  } else {
    if (id) products = products.map(x => x.id === id ? { ...x, ...data, updatedAt: Date.now() } : x); else products.push({ ...data, id: uid(), createdAt: Date.now(), updatedAt: Date.now() });
    persist(); render();
  }
  const ffoto = !id ? fnFile : null; fnFile = null;
  if (ffoto) fotoGravaNome(data.name, ffoto).then(ok => { if (ok) { fotoIcones(); toast("Produto e foto salvos."); } else toast("Produto salvo, mas a foto não foi salva."); });
  closeModal(); toast("Produto salvo."); if (id) { const nm = norm(data.name || ""); vmOk(() => [...document.querySelectorAll("#list article.product, #list article.pitem")].find(a => norm((a.querySelector("h3, .pi-nome") || {}).textContent || "") === nm)); } if (next === "lote") setTimeout(() => loteNovo(data), 250); else if (next) openScan();
}
let retView = false;
const RLK = "validamais-retlocal"; let retLoc = store.get(RLK, {});
// dados que a nuvem recusou ficam marcados só neste aparelho
function retOverlay() { products.forEach(p => { if (p.retirado == null && retLoc[p.id]) { p.retirado = true; p.retEm = retLoc[p.id].em; p.retPor = retLoc[p.id].por; } }); }
// efeito ao retirar: o cartão desliza para fora e a lista fecha o espaço (some em ~0,4 s)
function efeitoSai(id) {
  const el = [...document.querySelectorAll("#list .pitem")].find(x => x.dataset.id === id);
  if (!el || el.classList.contains("tvoff") || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  try {   // v502: a foto se solta do card, gira e voa para fora da tela
    const im = el.querySelector(".ico-lado .ico-img, .pi-lead .ico-img"), r = im && im.getBoundingClientRect();
    if (im && r.width && el.animate) {
      const fl = im.cloneNode(true); fl.className = "foto-voa"; fl.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      document.body.appendChild(fl); im.style.visibility = "hidden";
      const dx = window.innerWidth - r.left + 40, dy = -Math.min(r.top, 220) - 40;
      fl.animate([{ transform: "translate(0,0) scale(1) rotate(0)", opacity: 1 }, { transform: "translate(" + dx * .35 + "px," + (dy * .15 - 14) + "px) scale(1.15) rotate(8deg)", opacity: 1, offset: .3 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.35) rotate(40deg)", opacity: 0 }], { duration: 620, easing: "cubic-bezier(.3,.1,.4,1)", fill: "forwards" }).onfinish = () => fl.remove();
      setTimeout(() => fl.remove(), 900);
    } } catch (e) {}
  el.style.maxHeight = el.offsetHeight + "px"; void el.offsetHeight; el.classList.add("saindo");
  try { if (fxOn() && navigator.vibrate) navigator.vibrate([14, 30, 14]); } catch (e) {}   // toque curto: «saiu»
  return new Promise(r => setTimeout(r, 560));
}
const MOTIVOS = ["Vencido", "Quebra/estragou", "Vendido em oferta", "Vendido"], ENGANO = ["Lançado por engano"];   // "engano" só apaga o lote da lista, sem registro
async function retirar(id, sai, semPerguntar, opc = {}) {
  const p = products.find(x => x.id === id); if (!p) return;
  if (sai && !semPerguntar) { const ok = await askConfirm({ icon: "📦", title: "Retirar produto", text: p.name + " · vence " + fmt(p.expiry), subtitle: "Por que está saindo?", motivos: MOTIVOS.concat(ENGANO), motivo: (daysLeft(p.expiry) !== null && daysLeft(p.expiry) <= 0) ? "Vencido" : "Vendido", okMap: { [ENGANO[0]]: "Remover" }, ok: "Retirar", cancel: "Cancelar" }); if (ok !== true) return; if (opc.antes) opc.antes(); if (window.vmMotivo === ENGANO[0]) return remover(id); }
  if (sai) await efeitoSai(id);
  { const mot = sai ? (semPerguntar ? (opc.motivo || "Outro") : (window.vmMotivo || "Outro")) : ""; logAtv(sai ? "retirou" : "devolveu", `${p.name} · vence ${fmt(p.expiry)}${mot ? " · " + mot : ""}`, sai ? { motivo: mot, qtd: Number(p.quantity) || 0, prod: String(p.name || "").slice(0, 80), cat: p.category || "", dl: daysLeft(p.expiry) ?? 99 } : null); }
  const em = Date.now(), por = myName(), campos = sai ? { retirado: true, retEm: em, retPor: por } : { retirado: false };
  const salvarLocal = () => { if (sai) retLoc[id] = { em, por }; else delete retLoc[id]; store.set(RLK, retLoc); Object.assign(p, campos); render(); };
  const fim = (nuvem, motivo) => opc.quieto && nuvem ? undefined : toast((sai ? "✓ " + p.name + " retirado da loja" : p.name + " voltou para a loja") + (nuvem ? "." : " (só neste aparelho: a nuvem recusou" + (motivo ? " — " + motivo : "") + ")."), sai ? "Desfazer" : undefined, sai ? () => retirar(id, false, true) : undefined);   /* v748: ao desfazer, o aviso «voltou para a loja» não oferece «Desfazer» de novo */
  if (db && !(!sai && retLoc[id])) {
    try { await V.updateDoc(V.doc(db, "products", id), { ...campos, updatedAt: V.serverTimestamp() }); if (!sai) { delete retLoc[id]; store.set(RLK, retLoc); } fim(true); }
    catch (e) { console.error(e); salvarLocal(); fim(false, e && (e.code || e.message)); }
  } else { salvarLocal(); fim(true); }
}
let retSyncRodou = 0;
async function retSync(manual) {   // manda para a nuvem as retiradas que ficaram só neste aparelho (quando a nuvem passar a aceitar)
  const ids = Object.keys(retLoc); if (!db || !ids.length || (!manual && Date.now() - retSyncRodou < 60000)) return { ok: 0, falha: 0 }; retSyncRodou = Date.now();
  let ok = 0, falha = 0;
  for (const id of ids) { const r = retLoc[id], p = rawAll.find(x => x.id === id);
    if (!p) { delete retLoc[id]; continue; }   // produto não existe mais
    try { await V.updateDoc(V.doc(db, "products", id), { retirado: true, retEm: r.em, retPor: r.por, updatedAt: V.serverTimestamp() }); delete retLoc[id]; ok++; } catch (e) { falha++; } }
  store.set(RLK, retLoc); if (ok) { toast(ok + " retirada(s) enviada(s) para todos os aparelhos."); } return { ok, falha };
}
async function remover(id) {   // tira só o lote da lista, sem registrar como retirado; o cadastro (nome e códigos) é preservado
  const p = products.find(x => x.id === id); if (!p) return; logAtv("removeu", `${p.name} (só da lista)`);
  const outros = rawAllAtivos().filter(x => x.id !== id && sameProd(x, p) && setSet(x) === setSet(p)), campos = ["barcode", "name", "category", "expiry", "quantity", "por", "codigo_balanca", "codigo_doacao"];
  const copia = {}; campos.forEach(k => { if (p[k] !== undefined) copia[k] = p[k]; });
  const falha = e => { console.error(e); toast("Não foi possível remover."); };
  if (outros.length) {   // há outro registro do produto: este lote pode sair de vez
    if (db) { try { await V.deleteDoc(V.doc(db, "products", id)); } catch (e) { return falha(e); } } else { products = products.filter(x => x.id !== id); persist(); render(); }
    toast(`${p.name} removido da lista.`, "Desfazer", () => { if (db) { const ts = V.serverTimestamp(); V.addDoc(V.collection(db, "products"), { ...copia, createdAt: ts, updatedAt: ts }).catch(falha); } else { products.push({ ...copia, id: uid() }); persist(); render(); } toast("Lote restaurado."); });
  } else {   // é o único registro: guarda o cadastro e só apaga a validade
    const exp = p.expiry; const set = ex => { if (db) return V.updateDoc(V.doc(db, "products", id), { expiry: ex, updatedAt: V.serverTimestamp() }); p.expiry = ex; persist(); render(); };
    try { await set(""); } catch (e) { return falha(e); }
    toast(`${p.name} removido da lista (o cadastro continua).`, "Desfazer", () => { Promise.resolve(set(exp)).then(() => toast("Lote restaurado.")).catch(falha); });
  }
}
const TIERK = "validamais-tiers-aberto", tiersAberto = () => store.get(TIERK, false);
$("tiers").onclick = e => { if (e.target.closest("#tiersBar")) { store.set(TIERK, !tiersAberto()); render(); return; } const b = e.target.closest("[data-t]"); if (!b) return; tierF = tierF === b.dataset.t ? "" : b.dataset.t; render(); };
$("verRet").onclick = $("verRetTop").onclick = () => { retView = !retView; render(); window.scrollTo(0, 0); };

// ---------- scanner ----------
// toque com resposta: os botões afundam (CSS). A vibração a cada toque saiu na v288.
const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(50); } catch {} }; // pulso tátil de 50 ms
let actx, alarmed = false, sector = "";
const audio = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch {} };
function tone(f, t, d) { if (!actx) return; const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; g.gain.value = .25; o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + d); }
function beep() { audio(); tone(1000, 0, .09); }
// sinal sonoro + vibração por resultado: ok (produto conhecido) = 1 bip curto · novo (precisa cadastrar) = 2 bips subindo · erro = tom grave longo
function sinal(k) {
  audio(); const v = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch {} };
  if (k === "erro") { tone(260, 0, .3); v([220]); }
  else if (k === "novo") { tone(780, 0, .08); tone(1180, .11, .13); v([40, 70, 40]); }
  else { tone(1000, 0, .09); v(60); }
}
function alarm() { /* sem som nem vibração: o aviso de vencimento agora é só a aba piscando */ }
function loteLista(id, fora = new Set()) {   // toque no selo "1/3": lista todos os lotes deste produto
  const p0 = products.find(x => String(x.id) === String(id)); if (!p0) return;
  const ls = lotesDe(p0).filter(x => !fora.has(x.id)), bg = document.createElement("div"); bg.className = "askbg";
  // v874: foto grande no balão, nome em destaque e mais dados de cada lote
  const linha = (p, i) => { const d = daysLeft(p.expiry), cor = d === null ? "ok" : d < 0 ? "v" : d <= 3 ? "a" : d <= 7 ? "y" : "ok";
    const selo = d === null ? "—" : d < 0 ? "VENC." : d === 0 ? "HOJE" : `<b>${d}</b>${d === 1 ? "dia" : "dias"}`, t = lancMs(p), por = semAdmin(p.por);
    const lanc = [t ? new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "", por].filter(Boolean).join(" · "), tags = notasDe(p.id).sort(ntOrdem);
    return `<div class="lcw"><button type="button" class="lc ${cor}${p.id === p0.id ? " me" : ""}" data-lt="${esc(p.id)}" aria-label="Abrir lote ${i + 1}"><span class="lc-selo">${selo}</span><span class="lc-mid"><b>Lote ${i + 1}</b><span>${p.expiry ? "vence " + fmtCurto(p.expiry) : "sem validade"}</span>${lanc ? `<small>lançado ${esc(lanc)}</small>` : ""}${tags.length ? `<span class="lc-tags">${tags.map(x => `<i>${esc(x.t)}</i>`).join("")}</span>` : ""}</span><span class="lc-qt"><b>${esc(p.quantity)}</b><small>un.</small></span><i class="lc-go" aria-hidden="true">›</i></button><button type="button" class="lc-ret" data-ltret="${esc(p.id)}" aria-label="Retirar lote ${i + 1}">${ico("lixo")}<small>Retirar</small></button><div class="lcq ltq" data-lid="${esc(p.id)}"><input type="text" inputmode="numeric" maxlength="5" value="${esc(p.quantity)}" aria-label="Quantidade do lote ${i + 1}"><button type="button" class="lcok" data-lqok="1">OK</button></div></div>`; };
  const d0 = ls.concat(p0).map(fotoDe).find(Boolean) || "", foto = d0 ? silPronto(d0) : "";
  const total = Math.round(ls.reduce((n, p) => n + (Number(p.quantity) || 0), 0) * 1000) / 1000;
  bg.innerHTML = `<div class="ask lotesbox" role="dialog" aria-modal="true">${foto ? `<div class="lc-foto"><img src="${foto}" alt=""></div>` : ""}<h3>${esc(p0.name)}</h3><p class="asub">${ls.length} ${ls.length === 1 ? "lote" : "lotes"} · <b>${String(total).replace(".", ",")} un.</b> na loja</p><div class="ltl">${ls.map(linha).join("")}</div><div class="arow"><button type="button" data-a="1">Fechar</button><button type="button" class="ok" data-novo="1">＋ Novo lote</button></div></div>`;
  const qAtual = (w, n) => { const lc = w.closest(".lcw"), q = lc && lc.querySelector(".lc-qt b"); if (q) q.textContent = n; const tot = [...bg.querySelectorAll(".lcq input")].reduce((t, i) => t + (Number(String(i.value).replace(",", ".")) || 0), 0), as = bg.querySelector(".asub b"); if (as) as.textContent = String(Math.round(tot * 1000) / 1000).replace(".", ",") + " un."; };   // v983
  bg.addEventListener("click", e => { const b = e.target.closest("[data-lqd]"); if (!b) return; e.stopPropagation(); const w = b.closest(".lcq"), inp = w.querySelector("input"), n = Math.max(1, (Number(String(inp.value).replace(",", ".")) || 1) + Number(b.dataset.lqd)); if (loteQtd(w.dataset.lid, n)) { inp.value = n; qAtual(w, n); } }, true);
  // v998: toque na quantidade abre o teclado numérico direto (campo + OK)
  { bg.addEventListener("click", e => {
      const ok = e.target.closest("[data-lqok]"); if (ok) { e.stopPropagation(); const w = ok.closest(".lcw"), i = w.querySelector(".lcq input"); if (document.activeElement === i) i.blur(); w.classList.remove("open"); return; }
      const q = e.target.closest(".lc-qt"); if (q && q.closest(".lcw")) { e.stopPropagation(); e.preventDefault(); const w = q.closest(".lcw"); bg.querySelectorAll(".lcw.open").forEach(x => { if (x !== w) x.classList.remove("open"); }); w.classList.add("open"); const i = w.querySelector(".lcq input"); try { i.focus(); i.select(); } catch (e2) {} } }, true);
    bg.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.closest(".lcq input")) { e.preventDefault(); e.target.blur(); e.target.closest(".lcw").classList.remove("open"); } }); }
  bg.addEventListener("change", e => { const inp = e.target.closest(".lcq input"); if (!inp) return; const w = inp.closest(".lcq"), p1 = products.find(x => String(x.id) === String(w.dataset.lid)); if (loteQtd(w.dataset.lid, inp.value)) qAtual(w, Number(String(inp.value).replace(",", "."))); else { inp.value = p1 ? p1.quantity : 1; toast("Digite uma quantidade de 1 em diante."); } });
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-a]")) { bg.remove(); return; }
    if (e.target.closest(".lcq")) return;
    if (e.target.closest("[data-novo]")) { bg.remove(); loteNovo(p0); return; }   // v586: novo lote direto da lista de lotes, sem bipar
    const r = e.target.closest("[data-ltret]"); if (r) { const rid = r.dataset.ltret;   // v875: retirar direto da janela; ela volta com os lotes que sobraram
      retirar(rid, true, false, { antes: () => { bg.remove(); fora.add(rid); const resta = ls.find(x => !fora.has(x.id)); if (resta) loteLista(resta.id, fora); } }); return; }
    const l = e.target.closest("[data-lt]"); if (!l) return; bg.remove(); loteAbre(l.dataset.lt); };
  document.body.appendChild(bg);
}
function loteAbre(id) {   // v875: toque no lote: abre o cartão dele na lista, mesmo com filtro, busca ou grupo recolhido
  const p = products.find(x => x.id === id); if (!p) return; selSai();
  if (curTab !== "Loja") { try { document.getElementById("tbLoja").click(); } catch (x) {} }
  $("search").value = ""; $("statusFilter").value = ""; tierF = ""; etSel = ""; acaoF = ""; fmF = {}; novoF = false; retView = false; qtSel = -1; calDia = "";
  { const cf = $("categoryFilter"); if (cf.value && cf.value !== p.category) cf.value = [...cf.options].some(o => o.value === p.category) ? p.category : ""; }
  openId = id; render();
  const acha = () => $("list").querySelector('.pitem[data-id="' + CSS.escape(id) + '"]'), it = acha(); if (!it) return;
  const g = (/ pr(v|h|a|y)\b/.exec(it.className) || [0, "ok"])[1]; if (gRec.has(g)) { gRec.delete(g); render(); }
  setTimeout(() => { const el = acha(); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 120);
  // v1000: pisca 3 vezes com uma camada própria por cima do cartão (não depende do CSS do cartão); começa depois da rolagem e procura o cartão de novo (a lista pode redesenhar)
  setTimeout(() => { const el = acha(); if (!el) return; el.querySelectorAll(":scope > .pisca-ov").forEach(x => x.remove()); const ov = document.createElement("i"); ov.className = "pisca-ov"; ov.setAttribute("aria-hidden", "true"); if (getComputedStyle(el).position === "static") el.style.position = "relative"; el.appendChild(ov); setTimeout(() => ov.remove(), 2500); }, 750);
}
// v875: modo compacto — marcar vários produtos e retirar da loja de uma vez
function selSai() { if (!selOn) return; selOn = false; selIds.clear(); selPinta(); }
function selPinta() {
  const bar = $("selBar"); if (!bar) return;
  const pode = visaoDe() === "compacto" && !retView && SETOR !== "FLV" && curTab === "Loja";
  if (!pode) { selOn = false; selIds.clear(); }
  [...selIds].forEach(id => { const p = products.find(x => x.id === id); if (!p || p.retirado) selIds.delete(id); });
  $("list").classList.toggle("selecionando", selOn); bar.classList.toggle("hidden", !selOn);
  document.querySelectorAll("#list .pitem").forEach(el => el.classList.toggle("selx", selIds.has(el.dataset.id)));
  $("selN").textContent = selIds.size ? selIds.size + (selIds.size === 1 ? " selecionado" : " selecionados") : "Toque nos produtos"; $("selRet").disabled = !selIds.size;
}
async function selRetirar() {
  const l = products.filter(p => selIds.has(p.id) && !p.retirado); if (!l.length) return;
  const ok = await askConfirm({ icon: "📦", title: "Retirar " + l.length + (l.length === 1 ? " produto" : " produtos"), text: l.slice(0, 4).map(p => p.name).join(" · ") + (l.length > 4 ? " e mais " + (l.length - 4) : ""), subtitle: "Por que estão saindo?", motivos: MOTIVOS, motivo: l.every(p => daysLeft(p.expiry) !== null && daysLeft(p.expiry) <= 0) ? "Vencido" : "Vendido", ok: "Retirar", cancel: "Cancelar" });
  if (ok !== true) return; const motivo = window.vmMotivo || "Outro", ids = l.map(p => p.id); selSai();
  ids.forEach(id => retirar(id, true, true, { motivo, quieto: true }));   // sem esperar a nuvem: cada um é enviado em paralelo
  toast("✓ " + ids.length + (ids.length === 1 ? " produto retirado" : " produtos retirados") + " da loja.", "Desfazer", () => { ids.forEach(id => retirar(id, false, true, { quieto: true })); toast("Voltaram para a loja."); });
}
document.addEventListener("click", e => { if (!selOn) return; const c = e.target.closest && e.target.closest("#list .pitem"); if (!c) return; e.preventDefault(); e.stopPropagation(); const id = c.dataset.id; if (!selIds.delete(id)) selIds.add(id); selPinta(); }, true);
// v876: compacto — segurar o cartão (0,45 s) já liga a seleção e marca o produto (segurar a FOTO continua ampliando)
(function selSegurar() {
  let t = null, engole = false, x0 = 0, y0 = 0; const para = () => { clearTimeout(t); t = null; };
  const alvo = e => { if (visaoDe() !== "compacto" || !e.target.closest) return null; if (e.target.closest(".ico-foto,input,textarea,select,button,.pi-act,.pi-foto")) return null; const c = e.target.closest("#list .pitem"); return c && !c.classList.contains("open") && !c.classList.contains("prret") && !c.classList.contains("saindo") ? c : null; };
  document.addEventListener("pointerdown", e => { engole = false; para(); if (selOn || (e.pointerType === "mouse" && e.button !== 0) || retView) return; const c = alvo(e); if (!c) return; x0 = e.clientX; y0 = e.clientY; const id = c.dataset.id;
    t = setTimeout(() => { t = null; if (curTab !== "Loja" || SETOR === "FLV") return; engole = true; selOn = true; selIds.add(id); try { navigator.vibrate && navigator.vibrate(25); } catch (x) {} if (openId) { openId = ""; render(); } selPinta(); }, 450); }, true);
  document.addEventListener("pointermove", e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) para(); }, true);
  ["pointerup", "pointercancel", "scroll"].forEach(n => document.addEventListener(n, para, true));
  window.addEventListener("click", e => { if (!engole) return; engole = false; e.preventDefault(); e.stopPropagation(); }, true);   // o clique que sobra ao soltar o dedo não desmarca
  document.addEventListener("contextmenu", e => { if (selOn && e.target.closest && e.target.closest("#list")) e.preventDefault(); else if (alvo(e)) e.preventDefault(); });
})();
$("selNao").onclick = selSai; $("selRet").onclick = selRetirar;
// v881: calendário da semana
function calIso(n) { const d = new Date(today()); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function calPinta(ativo, sel, cat) {
  const bar = $("calBar"); if (!bar) return; bar.classList.toggle("hidden", !ativo); if (!ativo) return;
  const n = {}; let venc = 0; products.forEach(p => { if (p.retirado || (cat && p.category !== cat)) return; const d = daysLeft(p.expiry); if (d === null) return; if (d < 0) venc++; n[p.expiry] = (n[p.expiry] || 0) + 1; });
  const dias = [0, 1, 2, 3, 4, 5, 6].map(i => calIso(calSem * 7 + i)), dt = s => new Date(s + "T00:00:00");
  const mes = dt(dias.includes(sel) ? sel : dias[0]).toLocaleDateString("pt-BR", { month: "long" });
  const h = `<div class="cal-top"><b>${mes[0].toUpperCase() + mes.slice(1)}</b><button type="button" data-calsem="-1" aria-label="Semana anterior"${calSem ? "" : " disabled"}>‹</button><button type="button" data-calsem="1" aria-label="Próxima semana">›</button></div><div class="cal-dias">${dias.map(s => `<button type="button" data-cal="${s}" class="${s === sel ? "on" : ""}" aria-pressed="${s === sel}"><small>${dt(s).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</small><b>${dt(s).getDate()}</b><i>${n[s] || 0}</i></button>`).join("")}</div><div class="cal-mais"><button type="button" data-cal="v" class="v${sel === "v" ? " on" : ""}">Vencidos · ${venc}</button><button type="button" data-cal="" class="${sel === "" ? "on" : ""}">Ver tudo</button></div>`;
  if (bar._h !== h) { bar.innerHTML = h; bar._h = h; }
}
$("calBar").onclick = e => { const b = e.target.closest("button"); if (!b) return; openId = "";
  if (b.dataset.calsem) { calSem = Math.max(0, calSem + Number(b.dataset.calsem)); calDia = calIso(calSem * 7); } else { calDia = b.dataset.cal === calIso(0) ? null : b.dataset.cal; }
  render(); };
window.addEventListener("vm-estilo", () => { calDia = null; calSem = 0; render(); });
function loteNovo(k) {   // v586: abre o cadastro de um novo lote deste produto sem precisar bipar (mesmo caminho de «escolher pelo nome»)
  if (!k) return; stopScanner(); resetForm(); formBip = true; show(`Novo lote de «${k.name}»`);
  $("barcode").value = k.barcode || ""; $("name").value = k.name || ""; $("category").value = k.category || CATSET;
  $("cBalanca").value = k.codigo_balanca || ""; $("cDoacao").value = k.codigo_doacao || ""; toggleCodes(); loteMode(k); $("expiry").focus();
}
function lotesDe(k) {   // validades que já estão na loja deste produto (o que vence primeiro é o Lote 1)
  if (!k) return [];
  const mesmo = p => k.barcode ? p.barcode === k.barcode : norm(p.name || "") === norm(k.name || "");
  return products.filter(p => !p.retirado && mesmo(p)).sort((a, b) => (a.expiry || "9999").localeCompare(b.expiry || "9999"));
}
// v503: foto do produto na caixa de lote (Perecíveis); se ainda não chegou da nuvem, pinta quando chegar
const loteFoto = k => { if (!iconesOn() || !k || !k.name || (k.category && k.category !== PER && SETOR === PER)) return ""; const d = fotoDe(k); return `<span class="lfoto" data-n="${esc(k.name)}">${d ? `<img src="${d}" alt="" decoding="async">` : ""}</span>`; };
function lotePinta(k, n = 0) {
  const el = document.querySelector("#loteInfo .lfoto"); if (!el || !k) return; const d = fotoDe(k);
  if (d) { el.innerHTML = `<img src="${d}" alt="" decoding="async">`; return; }
  if (n === 0) { const ref = products.find(x => x.id && norm(x.name || "") === norm(k.name || "")); if (ref) fotoCarrega(ref.id); }
  if (n < 6) setTimeout(() => lotePinta(k, n + 1), 600);
}
function loteQtd(id, n) {   // v982: altera a quantidade de um lote já lançado direto da tela de «Novo lote»
  const p = products.find(x => String(x.id) === String(id)); n = Math.round(Number(String(n).replace(",", ".")) * 1000) / 1000; if (!p || !isFinite(n) || n < 1) return false; if (n === Number(p.quantity)) return true;
  const antes = p.quantity; logAtv("editou", `${p.name} · lote ${fmtCurto(p.expiry)} · qtd ${antes} → ${n}`);
  if (db) V.updateDoc(V.doc(db, "products", p.id), { quantity: n, updatedAt: V.serverTimestamp() }).catch(e => { console.error(e); toast("Não consegui salvar a quantidade (" + ((e && e.code) || "erro") + ")."); });
  else { p.quantity = n; persist(); render(); }
  p.quantity = n; toast("Quantidade do lote: " + n + " un."); return true; }
{ const li = document.getElementById("loteInfo"); if (li) {
  li.addEventListener("click", e => { const b = e.target.closest("[data-lqd]"); if (!b) return; const w = b.closest(".ltq"), inp = w.querySelector("input"), n = Math.max(1, (Number(String(inp.value).replace(",", ".")) || 1) + Number(b.dataset.lqd)); if (loteQtd(w.dataset.lid, n)) inp.value = n; });
  li.addEventListener("change", e => { const inp = e.target.closest(".ltq input"); if (!inp) return; const w = inp.closest(".ltq"), p0 = products.find(x => String(x.id) === String(w.dataset.lid)); if (!loteQtd(w.dataset.lid, inp.value)) { inp.value = p0 ? p0.quantity : 1; toast("Digite uma quantidade de 1 em diante."); } });
} }
function loteMode(k) {          // produto já cadastrado: só pede validade e quantidade deste lote
  if (!k || !k.name) return;
  $("productForm").classList.add("lote");
  const ls = lotesDe(k), cod = k.barcode ? " · cód. " + k.barcode : "";
  if (ls.length) {   // avisa na hora: já existe validade deste produto na loja
    const linha = (p, i) => { const d = daysLeft(p.expiry), cor = d === null ? "ok" : d < 0 ? "v" : d <= 3 ? "a" : d <= 7 ? "y" : "ok";
      return `<div class="lt ${cor}"><b>Lote ${i + 1}/${ls.length}</b><span>${p.expiry ? "vence " + fmtCurto(p.expiry) : "sem validade"}${d === null ? "" : d < 0 ? " · vencido" : d === 0 ? " · hoje" : " · " + d + (d === 1 ? " dia" : " dias")}</span><em class="ltq" data-lid="${esc(p.id)}"><button type="button" data-lqd="-10" aria-label="Menos 10">−10</button><button type="button" data-lqd="-5" aria-label="Menos 5">−5</button><button type="button" data-lqd="-1" aria-label="Menos 1">−</button><input type="text" inputmode="numeric" maxlength="5" value="${esc(p.quantity)}" aria-label="Quantidade do lote ${i + 1}"><button type="button" data-lqd="1" aria-label="Mais 1">＋</button><button type="button" data-lqd="5" aria-label="Mais 5">＋5</button><button type="button" data-lqd="10" aria-label="Mais 10">＋10</button><span>un.</span></em></div>`; };
    $("loteInfo").innerHTML = `<div class="lhead">${loteFoto(k)}<div class="lhtx"><span class="ltt">⚠️ Já tem validade deste produto na loja (${ls.length} ${ls.length === 1 ? "lote" : "lotes"})</span><span class="ltn">${esc(k.name)}${esc(cod)}</span></div></div><div class="ltl">${ls.map(linha).join("")}<div class="lt novo"><b>Lote ${ls.length + 1}/${ls.length + 1}</b><span>este que você vai lançar agora</span></div></div>`;
    $("loteInfo").classList.add("lotebox");
    try { sinal("ok"); } catch (e) {} try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (e) {}
    toast(`⚠️ Já há ${ls.length} ${ls.length === 1 ? "lote" : "lotes"} deste produto na loja. Este será o Lote ${ls.length + 1}.`);
  } else { $("loteInfo").classList.remove("lotebox"); $("loteInfo").innerHTML = `<div class="lhead">${loteFoto(k)}<div class="lhtx">Produto já cadastrado: ${esc(k.name)}${esc(cod)}. Informe só a validade e a quantidade deste lote.</div></div>`; }
  lotePinta(k);
  $("loteInfo").classList.remove("hidden"); $("loteEdit").classList.remove("hidden");
}
$("loteEdit").onclick = () => { $("productForm").classList.remove("lote"); $("loteInfo").classList.add("hidden"); $("loteEdit").classList.add("hidden"); };
// Etiquetas de gôndola trazem o EAN-13 + o preço (6 dígitos) no mesmo código de barras (ex.: 7898205078770 000798 = R$ 7,98). Só vale o EAN: os 13 primeiros dígitos.
const eanOk = d => { let t = 0; for (let i = 0; i < 12; i++) t += Number(d[i]) * (i % 2 ? 3 : 1); return (10 - t % 10) % 10 === Number(d[12]); };
const limpaCodigo = c => { c = String(c == null ? "" : c).trim(); if (!/^\d{15,30}$/.test(c)) return c; const e = c.slice(0, 13); return eanOk(e) || c.length >= 20 ? e : c; };   // v953: código longo da etiqueta (EAN + preço/lote…): fica só o EAN de 13 dígitos do começo
let bipT = 0;
function bipBanner(nome, sub) {   // v867: nome do produto bipado, bem grande, por alguns segundos
  if (!nome) return;
  let b = document.getElementById("bipNome");
  if (!b) { b = document.createElement("div"); b.id = "bipNome"; b.setAttribute("role", "status"); b.onclick = () => b.classList.remove("on"); document.body.appendChild(b); }
  b.innerHTML = `<small>${esc(sub || "Produto lido")}</small><b>${esc(nome)}</b>`;
  b.classList.remove("on"); void b.offsetWidth; b.classList.add("on");
  clearTimeout(bipT); bipT = setTimeout(() => b.classList.remove("on"), 3500);
}
async function onCode(code, fromManual) {
  code = limpaCodigo(code);
  if (SETOR === FIS && !["etiqueta", "cadastro"].includes(scanMode)) scanMode = "cadastro";   // v979: Fiscal nunca cria lote
  try { const r = $("reader"); r.classList.add("lido"); setTimeout(() => r.classList.remove("lido"), 450); } catch {}   /* v729: pisca verde ao ler */
  if (scanMode === "doacao") return donationScan(code);
  if (scanMode === "etiqueta") return labelScan(code, SETOR === FIS ? etqFrame() : "");   // v955: no Fiscal guarda o quadro da câmera (a etiqueta) antes de o leitor parar
  if (scanMode === "cadastro") return cadScan(code);
  if (scanMode === "inv") return invScan(code, fromManual);
  if (scanMode === "planta" || scanMode === "plantabusca") return plCode(code);   // v823: código de barras das plantas
  sinal((isScale(code) ? products.some(p => pluIgual(p, Number(parseScale(code).item))) : products.some(p => p.barcode === code)) ? "ok" : "novo");
  if (scanMode === "form") return formCode(code);
  stopScanner(); resetForm(); formBip = true;
  if (isScale(code)) {                                   // etiqueta de balança: o código de balança identifica o produto
    const plu = String(Number(parseScale(code).item)), k = products.find(p => pluIgual(p, Number(plu)));
    if (k) bipBanner(k.name, "Novo lote de"); logScan(code, k); show(k ? `Novo lote de «${k.name}»` : "Produto novo: cadastre agora");
    $("barcode").value = (k && k.barcode) || ""; $("name").value = (k && k.name) || ""; $("category").value = (k && k.category) || CATSET;
    $("cBalanca").value = plu; $("cDoacao").value = (k && k.codigo_doacao) || ""; toggleCodes(); loteMode(k); (k ? $("expiry") : $("name")).focus(); return;
  }
  const known = products.find(p => p.barcode === code); if (known) bipBanner(known.name, "Novo lote de"); logScan(code, known);
  show(known ? `Novo lote de «${known.name}» (já há ${products.filter(p => p.barcode === code).length} validade(s))` : "Produto novo: cadastre agora");
  $("barcode").value = code; fillKnown(code); loteMode(known); (known ? $("expiry") : $("name")).focus();
}
let scanMode = "loja";
function formCode(code) {   // «Bipar agora» dentro do formulário: o código lido entra no formulário que já estava aberto
  if (isScale(code) || products.some(p => p.barcode === code)) { scanMode = "loja"; return onCode(code); }   // já cadastrado: segue o caminho normal (novo lote)
  stopScanner(); show("Produto novo: cadastre agora"); formBip = true; $("barcode").value = code; fillKnown(code); ($("name").value ? $("expiry") : $("name")).focus();
}
function manualCodeGo() {            // código digitado: segue o mesmo caminho da leitura pela câmera
  const v = $("manualCode").value.replace(/\D/g, "");
  if (!/^\d{6,14}$/.test(v)) { toast("Digite o código de barras só com números (6 a 14 dígitos)."); return $("manualCode").focus(); }
  if (v.length === 13 && !isScale(v) && !eanOk(v)) { sinal("erro"); toast("Código inválido: algum número está errado. Confira e digite de novo, ou bipe com a câmera."); return $("manualCode").focus(); }
  $("manualCode").value = ""; $("manualCode").blur(); onCode(v, true);
  if (invContOn && scanMode === "inv" && !$("modal").classList.contains("hidden")) setTimeout(() => { if (invContOn && scanMode === "inv" && !$("modal").classList.contains("hidden") && !$("invF")) { const m = $("manualCode"); if (m) m.focus(); } }, 40);
}
$("manualGo").onclick = manualCodeGo;
// achar pelo nome (discreto, abaixo do código): TODOS os cadastros do setor (com ou sem EAN, mesmo os retirados); toca e segue como se tivesse bipado
let nmLista = [];
function nmBusca() {
  const q = norm($("nmBusca").value.trim()), box = $("nmRes"); if (q.length < 2) { box.classList.add("hidden"); box.innerHTML = ""; nmLista = []; return; }
  const tk = q.split(/\s+/);
  nmLista = cadGroups().filter(g => { const n = norm(g.name || ""); return tk.every(x => n.includes(x)); })
    .sort((a, b) => norm(a.name).indexOf(tk[0]) - norm(b.name).indexOf(tk[0]) || String(a.name).length - String(b.name).length);
  box.innerHTML = nmLista.length ? `<em class="nmn">${nmLista.length} ${nmLista.length === 1 ? "cadastro" : "cadastros"}</em>` + nmLista.map((g, i) => { const ret = g.l.every(x => x.retirado), cod = g.barcode ? "…" + String(g.barcode).slice(-4) : (g.plu ? "PLU " + g.plu : "sem código");
    return `<button type="button" data-i="${i}"><span>${esc(nomeBonito(g.name))}</span><small>${ret ? "retirado · " : ""}${esc(cod)}</small></button>`; }).join("") : "<em>Nenhum cadastro com esse nome.</em>";
  box.classList.remove("hidden");
}
function nmEscolhe(g) {
  const k = g.l.find(x => !x.retirado) || g.l[0];
  if (scanMode === "loja") {   // abre o lote deste cadastro exato (vale também para os sem EAN e para EAN repetido com nomes diferentes)
    sinal("ok"); stopScanner(); resetForm(); formBip = true; logScan(k.barcode || "", k); show(`Novo lote de «${k.name}»`);
    $("barcode").value = k.barcode || ""; $("name").value = k.name || ""; $("category").value = k.category || CATSET;
    $("cBalanca").value = k.codigo_balanca || ""; $("cDoacao").value = k.codigo_doacao || ""; toggleCodes(); loteMode(k); $("expiry").focus(); return;
  }
  if (k.barcode) return onCode(k.barcode);
  toast("Este cadastro não tem código de barras. Abra-o pelo cadastro ou pelo lote.");
}
$("nmBusca").oninput = nmBusca;
$("nmRes").onclick = e => { const b = e.target.closest("button[data-i]"); if (!b) return; const g = nmLista[Number(b.dataset.i)]; if (!g) return; $("nmBusca").value = ""; nmBusca(); $("nmBusca").blur(); nmEscolhe(g); };
$("manualCode").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); manualCodeGo(); } };
// v772: câmera «aquecida» no instante em que o dedo toca o botão do leitor (antes do clique terminar) — o leitor abre quase na hora
let camWarm = null, camWarmTm = 0;
function warmCam() { try { if (scanner || camWarm || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return; camWarm = "x";
  navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
    .then(st => { if (camWarm === "x") { camWarm = st; camWarmTm = setTimeout(soltaWarm, 5000); } else st.getTracks().forEach(k => k.stop()); }).catch(() => { camWarm = null; }); } catch (e) { camWarm = null; } }
function soltaWarm() { clearTimeout(camWarmTm); const st = camWarm; camWarm = null; try { if (st && st.getTracks) st.getTracks().forEach(k => { try { k.stop(); } catch {} }); } catch {} }
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("#fab, #dBarScan, #cBipar, #rAdd, #eScan, #pesBipar")) warmCam(); }, true);

document.addEventListener("click", e => {
  const sc = e.target.closest && e.target.closest("[data-scan-col]");
  if (!sc) return;
  invCol = sc.dataset.scanCol;
  const sa = $("invScanArea"); if (sa) { sa.querySelectorAll("[data-scan-col]").forEach(b=>b.classList.toggle("on", b.dataset.scanCol===invCol)); sa.style.background = invCol === "e" ? "rgba(138,90,18,.18)" : "rgba(31,106,69,.18)"; sa.style.borderRadius = "10px"; sa.style.padding = "6px 8px"; }
});
async function openScan(mode = "loja") {
  { const ov=$("invDupOverlay"); if(ov){ ov.classList.remove("on"); ov.innerHTML=""; } }
  scanMode = ["doacao", "etiqueta", "cadastro", "form", "planta", "plantabusca", "inv"].includes(mode) ? mode : "loja";
  if (scanMode === "inv") invCol = "l"; // padrão Loja; Estoque é ajuste rápido quando aparecer
  { let b = $("invVoltaScan"); if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "invVoltaScan"; b.className = "primary big"; b.textContent = "← Voltar ao inventário"; b.style.cssText = "width:100%;margin:46px 0 10px"; b.onclick = closeModal; $("scannerArea").prepend(b); } b.classList.toggle("hidden", scanMode !== "inv"); }
  { const nb = $("nmBox"); if (nb) nb.classList.toggle("hidden", scanMode === "inv"); const mr = $("manualRow"); if (mr) mr.style.display = scanMode === "inv" ? "none" : ""; let dm = $("invDig"); if (!dm && mr) { dm = document.createElement("button"); dm.type = "button"; dm.id = "invDig"; dm.className = "secondary"; dm.style.cssText = "width:100%;margin:4px 0 8px"; dm.textContent = "Digitar código manualmente"; dm.onclick = () => { const r = $("manualRow"); if (r) r.style.display = r.style.display === "none" ? "" : "none"; const mc = $("manualCode"); if (mc && $("manualRow").style.display !== "none") mc.focus(); }; mr.insertAdjacentElement("beforebegin", dm); } if (dm) dm.classList.toggle("hidden", scanMode !== "inv"); const sa = $("invScanArea"); if (sa) { sa.classList.toggle("hidden", scanMode !== "inv"); sa.querySelectorAll("[data-scan-col]").forEach(b => b.classList.toggle("on", b.dataset.scanCol === invCol)); sa.style.background = invCol === "e" ? "rgba(138,90,18,.18)" : "rgba(31,106,69,.18)"; sa.style.borderRadius = "10px"; sa.style.padding = "6px 8px"; } }
  if (scanMode !== "form") resetForm(); show({ doacao: "Bipar itens da doação", etiqueta: "Bipar para etiqueta", cadastro: "Bipar para o cadastro", form: "Bipar o produto", planta: "Bipar a planta", plantabusca: "Bipar para achar a planta", inv: "Bipar para contar" }[scanMode] || "Ler código de barras", true);
  $("scanManual").textContent = scanMode === "loja" ? "Digitar código" : scanMode === "form" ? "Voltar ao formulário" : "Cancelar";
  ["retryScan", "torchBtn"].forEach(i => $(i).classList.add("hidden"));
  $("scanMsg").textContent = scanMode === "inv" ? "Aponte para a etiqueta. A leitura é contínua." : "Centralize o código de barras na moldura. Se não ler, digite o código abaixo."; $("manualCode").value = ""; $("nmBusca").value = ""; nmBusca(); invContaPaint();
  await stopScanner();
  const F = V.Html5QrcodeSupportedFormats, s = new V.Html5Qrcode("reader", { verbose: false,
    formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.ITF],
    experimentalFeatures: { useBarCodeDetectorIfSupported: true } });   /* v729: usa o leitor nativo do aparelho (bem mais rápido) quando existe */
  scanner = s;
  try {
    await s.start({ facingMode: "environment" }, {
      fps: scanMode === "doacao" ? 15 : 24,   /* v729: mais quadros por segundo */
      qrbox: (w, h) => ({ width: Math.floor(w * .85), height: Math.floor(Math.min(w, h) * .4) }),
      videoConstraints: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 }, advanced: [{ focusMode: "continuous" }] }
    }, onCode, () => {}); soltaWarm();
    if (scanner !== s) { scanBusy = scanBusy.then(() => liberaCamera(s)).catch(() => {}); return; }  // modal fechado durante a abertura
    try { const t = s.getRunningTrackCameraCapabilities().torchFeature();
      if (t.isSupported()) { let on = false; $("torchBtn").classList.remove("hidden");
        $("torchBtn").onclick = async () => { on = !on; try { await t.apply(on); } catch { on = !on; } }; } } catch {}
  } catch (e) {
    console.error(e); scanner = null; soltaWarm();
    $("scanMsg").textContent = "Não foi possível abrir a câmera. Permita o acesso à câmera nas configurações do navegador (cadeado ao lado do endereço) e tente novamente, ou digite o código.";
    $("retryScan").classList.remove("hidden");
  }
}

// ---------- exportação ----------
function exportRows() {
  const s = $("exportScope").value, c = $("exportCategory").value; let r = products.filter(p => !p.retirado);
  if (s === "products") {                 // um registro por produto, com todos os códigos (mesmo formato da importação)
    const m = new Map();
    products.forEach(p => { const k = p.barcode || norm(p.name || ""); if (!k) return; const o = m.get(k) || { n: "", b: "", d: "", e: "", c: "" };
      o.n = o.n || p.name || ""; o.b = o.b || p.codigo_balanca || ""; o.d = o.d || p.codigo_doacao || ""; o.e = o.e || p.barcode || ""; o.c = o.c || p.category || ""; m.set(k, o); });
    if (!m.size) { toast("Nenhum produto cadastrado."); return null; }
    return [...m.values()].sort((a, b) => a.n.localeCompare(b.n, "pt-BR", { sensitivity: "base" }))
      .map(o => ({ "Nome": o.n, "Código de balança": String(o.b), "Código interno": String(o.d), "EAN": o.e, "Categoria": o.c }));
  }
  if (s === "soon" || s === "expired") r = r.filter(p => status(p) === s);
  if (s === "category") { if (!c) { toast("Escolha a categoria para exportar."); return null; } r = r.filter(p => p.category === c); }
  if (!r.length) { toast("Nenhum produto neste filtro."); return null; }
  return r.sort((a, b) => (a.expiry || "9999").localeCompare(b.expiry || "9999")).map(p => ({
    "Produto": p.name, "Categoria": p.category, "Código de barras": p.barcode || "", "Validade": fmt(p.expiry),
    "Quantidade": String(p.quantity).replace(".", ","), "Status": stLabel(p) }));
}
function csvCell(k, v) {
  v = String(v ?? "");
  if ((k === "Código de barras" || k === "EAN") && /^\d+$/.test(v)) return `="${v}"`;      // evita notação científica no Excel
  if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;                                // evita injeção de fórmula
  return '"' + v.replace(/"/g, '""') + '"';
}
function csvContent(rows) {
  const keys = Object.keys(rows[0]);
  return "\ufeff" + [keys.map(k => `"${k}"`).join(";"), ...rows.map(r => keys.map(k => csvCell(k, r[k])).join(";"))].join("\r\n");
}
function download(blob, name) {
  const u = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
}
function makePdf(rows) {
  const pdf = new V.jsPDF();
  if (rows[0] && "Nome" in rows[0]) {
    pdf.setFontSize(16); pdf.text("Produtos cadastrados", 14, 16);
    pdf.setFontSize(9); pdf.text(`${LOJA} · Gerado em ${new Date().toLocaleString("pt-BR")} · ${rows.length} produto(s)`, 14, 22);
    V.autoTable(pdf, { startY: 27, styles: { fontSize: 8 }, headStyles: { fillColor: [22, 101, 52] },
      head: [["Nome", "Balança", "Cód. interno", "EAN", "Categoria"]], body: rows.map(r => [r["Nome"], r["Código de balança"], r["Código interno"], r["EAN"], r["Categoria"]]),
      didDrawPage: () => { pdf.setFontSize(8); pdf.text(`Página ${pdf.internal.getCurrentPageInfo().pageNumber}`, 196, 290, { align: "right" }); } });
    return pdf.output("blob");
  }
  pdf.setFontSize(16); pdf.text("Relatório de validade", 14, 16);
  pdf.setFontSize(9); pdf.text(`${LOJA} · Gerado em ${new Date().toLocaleString("pt-BR")} · ${rows.length} produto(s)`, 14, 22);
  const col = t => t === "Vencido" ? [185, 28, 28] : t === "A vencer" ? [161, 98, 7] : [22, 101, 52];
  V.autoTable(pdf, { startY: 27, styles: { fontSize: 8 }, headStyles: { fillColor: [22, 101, 52] },
    head: [["Produto", "Categoria", "Código", "Validade", "Qtd", "Status"]],
    body: rows.map(r => [r["Produto"], r["Categoria"], r["Código de barras"], r["Validade"], r["Quantidade"], r["Status"]]),
    didParseCell: h => { if (h.section === "body" && h.column.index === 5) { h.cell.styles.textColor = col(h.cell.raw); h.cell.styles.fontStyle = "bold"; } },
    didDrawPage: () => { pdf.setFontSize(8); pdf.text(`Página ${pdf.internal.getCurrentPageInfo().pageNumber}`, 196, 290, { align: "right" }); } });
  return pdf.output("blob");
}
const stamp = () => iso(new Date());
const fname = () => ($("exportScope").value === "products" ? "produtos-cadastrados-" : "controle-validade-") + stamp();

// ---------- eventos ----------
fillCategories();
["search"].forEach(i => $(i).oninput = render);
$("categoryFilter").onchange = render; $("statusFilter").onchange = render;
$("list").addEventListener("change", e => { const n = e.target.closest && e.target.closest("[data-nota]"); if (n) notaAdd(n.dataset.nota, n.value); });
$("list").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches && e.target.matches("[data-nota]")) { e.preventDefault(); e.target.blur(); } else if (e.key === "Enter" && e.target.matches && e.target.matches(".int-in")) { e.preventDefault(); const b = e.target.parentElement.querySelector("[data-intok]"); if (b) b.click(); } });
function fotoClique(e) { const pf = e.target.closest(".pi-foto"); if (!pf) return false; const id = pf.dataset.id, q = sel => pf.parentElement.querySelector(sel);
  if (e.target.closest("[data-fz]")) fotoZoom(e.target.closest("[data-fz]").src); else if (e.target.closest("[data-fnet]")) { const pr = products.find(x => x.id === id); if (pr) { window.open("https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(((pr.barcode || "") + " " + (pr.name || "")).trim()), "_blank", "noopener"); toast("Segure a imagem escolhida › Baixar imagem. Depois toque em «Escolher imagem» (ou «Outra imagem»)."); } } else if (e.target.closest("[data-fadd]")) { if (pf.closest("#fotoEd")) { const f = q("[data-fin][capture]"); if (f) f.click(); } else fotoEscolhe(id, true); } else if (e.target.closest("[data-fgal]")) { if (pf.closest("#fotoEd")) { const f = q("[data-fin]:not([capture])"); if (f) f.click(); } else fotoEscolhe(id, false); } else if (e.target.closest("[data-fcorr]")) fotoCorrige(id); else if (e.target.closest("[data-fdel]")) fotoApaga(id); return true; }
const fotoMuda = e => { const f = e.target.closest && e.target.closest("[data-fin]"); if (f && f.files && f.files[0]) { fotoSalva(f.dataset.fin, f.files[0]); f.value = ""; } };
$("list").addEventListener("change", fotoMuda); $("fotoEd").addEventListener("change", fotoMuda); $("fotoEd").addEventListener("click", fotoClique);
{ const cqSet = (w, n) => { const inp = w.querySelector("input"), art = w.closest(".pitem"), q = art && art.querySelector(".pi-qt b"); inp.value = n; if (q) q.textContent = n; };   // v985: quantidade direto no cartão aberto
  $("list").addEventListener("click", e => { const b = e.target.closest("[data-cqd]"); if (!b) { if (e.target.closest(".cq")) e.stopPropagation(); return; } e.stopPropagation(); const w = b.closest(".cq"), inp = w.querySelector("input"), n = Math.max(1, Math.round(Number(String(inp.value).replace(",", ".")) || 1) + Number(b.dataset.cqd)); if (loteQtd(w.dataset.lid, n)) cqSet(w, n); }, true);
  $("list").addEventListener("change", e => { const inp = e.target.closest(".cq input"); if (!inp) return; const w = inp.closest(".cq"), p1 = products.find(x => String(x.id) === String(w.dataset.lid)); if (loteQtd(w.dataset.lid, inp.value)) cqSet(w, Math.round(Number(String(inp.value).replace(",", ".")))); else { inp.value = p1 ? p1.quantity : 1; toast("Digite uma quantidade de 1 em diante."); } }); }
$("list").onclick = e => { const nl = e.target.closest("[data-novolote]"); if (nl) { e.stopPropagation(); loteNovo(products.find(x => String(x.id) === String(nl.dataset.novolote))); return; } const qc = e.target.closest(".pi-qt"); if (qc) { e.stopPropagation(); const ar = qc.closest(".pitem"); if (ar && !ar.classList.contains("prret")) { edit(ar.dataset.id); setTimeout(() => { try { $("quantity").focus(); $("quantity").select(); } catch (x) {} }, 80); } return; } const lc = e.target.closest(".pi-lotes"); if (lc) { e.stopPropagation(); const ar = lc.closest(".pitem"); if (ar) loteLista(ar.dataset.id); return; }
  const nx = e.target.closest("[data-ntx]"); if (nx) { notaSalva(nx.dataset.ntx, ""); return; }
  { const ne = e.target.closest("[data-nted]"); if (ne) { e.stopPropagation(); const ar = ne.closest(".pitem"); if (ar) { ntEd = ntEd && ntEd.id === ar.dataset.id && ntEd.t === ne.dataset.nted ? null : { id: ar.dataset.id, t: ne.dataset.nted, v: ne.dataset.nted }; render(); } return; }
    const ia = e.target.closest("[data-intadd]"); if (ia) { e.stopPropagation(); intNovo = intNovo === ia.dataset.intadd ? null : ia.dataset.intadd; render(); setTimeout(() => { const i = document.querySelector(".pitem.open .int-in"); if (i) { i.focus(); try { i.select(); } catch (x) {} } }, 60); return; }
    const io = e.target.closest("[data-intok]"); if (io) { const i = document.querySelector(".pitem.open .int-in"), v = i ? i.value : "", pr = products.find(x => String(x.id) === String(io.dataset.intok)); try { if (i) i.blur(); } catch (x) {} if (pr && saveCode(pr, "codigo_doacao", v) !== null) { intNovo = null; render(); } return; }
    const nk = e.target.closest("[data-ntaddok]"); if (nk) { const i = document.querySelector(".pitem.open .nt-novo"), v = i ? i.value : ""; try { if (i) i.blur(); } catch (x) {} if (v.trim()) { notaAdd(nk.dataset.ntaddok, v); } else { ntNovo = null; render(); } return; }
    const nmo = e.target.closest("[data-ntmore]"); if (nmo) { ntMaisId = ntMaisId === nmo.dataset.ntmore ? "" : nmo.dataset.ntmore; ntNovo = null; render(); return; }
    const nm = e.target.closest("[data-ntmais]"); if (nm) { ntNovo = nm.dataset.ntmais; render(); setTimeout(() => { const i = document.querySelector(".pitem.open .nt-novo"); if (i) i.focus(); }, 50); return; }
    const nc = e.target.closest("[data-ntcor]"); if (nc && ntEd) { const i = document.querySelector(".pitem.open [data-ntedt]"); if (i) ntEd.v = i.value; notaEdita(ntEd.id, ntEd.t, "", nc.dataset.ntcor); return; }
    if (e.target.closest("[data-ntok]") && ntEd) { const i = document.querySelector(".pitem.open [data-ntedt]"), v = (i ? i.value : ntEd.v).trim(), ed = ntEd; ntEd = null; if (v && norm(v) !== norm(ed.t)) notaEdita(ed.id, ed.t, v); else render(); return; } }
  const nt = e.target.closest("[data-ntdel]"); if (nt) { e.stopPropagation(); const ar = nt.closest(".pitem"); if (ar) notaTira(ar.dataset.id, nt.dataset.ntdel); return; }
  const nd = e.target.closest("[data-ntd]"); if (nd) { const t = nd.dataset.ntd, o = ntOcultas(); if (!o.some(x => norm(x) === norm(t))) o.push(t); store.set(NTH, o); const f = store.get(NTF, {}); Object.keys(f).forEach(k => { if (norm(k) === norm(t)) delete f[k]; }); store.set(NTF, f); render(); return; }
  const ptg = e.target.closest(".pi-tag[data-tagnome]"); if (ptg) { toast(ptg.dataset.tagnome); return; }   // v692: etiqueta da lista é só ícone — tocar mostra o nome
  if (e.target.closest("[data-ntr]")) { store.set(NTH, []); render(); return; }
  { const pa = e.target.closest("[data-promoate]"); if (pa) { e.stopPropagation(); e.preventDefault(); const pid = pa.dataset.promoate, cur = (notasDe(pid).find(x => /ja na promocao/.test(norm(x.t))) || {}).ate || ""; promoAte(pid, cur, v => { const l = notasDe(pid).map(x => /ja na promocao/.test(norm(x.t)) ? { ...x, ate: v || "" } : x); notaGrava(pid, l); toast(v ? "Promoção até " + fmtCurto(v) : "Promoção sem data"); }); return; } }
  if (e.target.closest("[data-nte]")) { ntEdit = !ntEdit; render(); return; } const nf = e.target.closest("[data-ntf]"); if (nf) { const ar = nf.closest(".pitem"); if (ar) { const id = ar.dataset.id; const nmT = nf.dataset.ntf; if (notasDe(id).some(x => norm(x.t) === norm(nmT))) { notaTira(id, nmT); toast(nmT + " · desmarcada"); } else if (/ja na promocao/.test(norm(nmT))) { promoAte(id, "", v => { notaAdd(id, nmT, v ? { ate: v } : {}); toast(nmT + " · marcada" + (v ? " até " + fmtCurto(v) : "")); }); } else { notaAdd(id, nmT); toast(nmT + " · marcada"); } } return; } /* v690: ícone sem letras — o nome aparece ao tocar */ const gh = e.target.closest(".pgh[data-g]"); if (gh) { const g = gh.dataset.g; const abrindo = gRec.has(g), pt = abrindo && e.target.closest(".pgt[data-id]"); abrindo ? gRec.delete(g) : gRec.add(g);
    if (abrindo) ["v", "h", "a", "y", "ok"].forEach(k => { if (k !== g) gRec.add(k); });   // v491: abrir um grupo fecha os outros (um de cada vez)
    $("list").querySelectorAll(".pgh[data-g]").forEach(h => { const f = gRec.has(h.dataset.g); h.classList.toggle("rec", f); h.setAttribute("aria-expanded", !f); });
    $("list").dataset.rec = [...gRec].join(" ");
    if (pt) { openId = pt.dataset.id; render(); requestAnimationFrame(() => { const it = $("list").querySelector('.pitem[data-id="' + CSS.escape(openId) + '"]'); if (it) it.scrollIntoView({ block: "center", behavior: "smooth" }); }); return; }   // v500: toque na foto da prévia abre o grupo já com o card daquele item aberto
    requestAnimationFrame(() => { try { const th = (document.querySelector(".top") || {}).offsetHeight || 0; if (abrindo || gh.getBoundingClientRect().top < th + 4) gh.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (er) {} }); return; } if (e.target.closest(".pi-nota, .nt-addrow, .nt-ed, .nt-nm, .nt-ic, input, textarea")) return;   // v649: tocar no campo de etiqueta (ou na linha do nome) NÃO fecha o cartão — era isso que impedia o Ronaldo de digitar   // v475: toque na foto = comportamento normal do cartão; ampliar só segurando (ver fotoSegurar)
  if (fotoClique(e)) return; const b = e.target.closest("button"); if (!b) { const it = e.target.closest(".pitem"); if (it) { openId = openId === it.dataset.id ? "" : it.dataset.id; document.querySelectorAll("#list .pitem").forEach(x => x.classList.toggle("open", x.dataset.id === openId)); if (openId) fotoCarrega(openId); } return; } if (b.dataset.edit) edit(b.dataset.edit); if (b.dataset.ret) retirar(b.dataset.ret, true); if (b.dataset.volta) retirar(b.dataset.volta, false); };
$("manualOpen").onclick = () => openForm(); $("fab").onclick = () => openScan(SETOR === FIS ? (curTab === "Etiquetas" ? "etiqueta" : "cadastro") : curTab === "Doacao" ? "doacao" : curTab === "Pesaveis" ? "etiqueta" : curTab === "Etiquetas" ? "etiqueta" : curTab === "Cadastros" ? "cadastro" : "loja"); $("retryScan").onclick = () => openScan(scanMode);
$("scanManual").onclick = () => { stopScanner(); if (scanMode === "form") { show("Cadastrar produto"); return; } if (scanMode !== "loja") closeModal(); else openForm(); };
$("closeModal").onclick = closeModal; $("cancelForm").onclick = closeModal;
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("modal").classList.contains("hidden")) closeModal(); });
$("productForm").onsubmit = e => { e.preventDefault(); save(false); };
$("saveNext").onclick = () => { if ($("productForm").reportValidity()) save(true); };
$("saveLote").onclick = () => { if ($("productForm").reportValidity()) save("lote"); };   // v778: salva este lote e já abre outro do mesmo produto
$("backModal").onclick = () => $("closeModal").click();   // v778: seta de voltar
$("fotoNovo").onclick = e => { if (e.target.closest("[data-fnc]")) $("fnCam").click(); else if (e.target.closest("[data-fng]")) $("fnGal").click(); else if (e.target.closest("[data-fnx]")) fnLimpa(); else if (e.target.closest(".pf-img")) fotoZoom(e.target.closest(".pf-img").getAttribute("src")); };
$("fotoNovo").onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; if (!/^image\//.test(f.type)) return toast("Escolha uma imagem."); fnFile = f; fnPaint(); };
$("name").addEventListener("input", fnVis);
$("barcode").oninput = toggleCodes; $("category").onchange = toggleCodes; $("barcode").onchange = () => { fillKnown($("barcode").value.trim()); codConfere("codigo"); }; $("name").addEventListener("change", () => codConfere("nome")); $("cBalanca").addEventListener("change", () => codConfere("codigo")); $("cDoacao").addEventListener("change", () => codConfere("codigo"));
// v849: atalhos de quantidade (10, 20, 30, 40, 50, 100) — o Ronaldo lança quase sempre quantidades redondas
$("qChips").addEventListener("click", e => { const b = e.target.closest("[data-qv]"); if (!b) return; const qi = $("quantity"), at = Number(String(qi.value).replace(",", ".")) || 0, base = String(qi.value) === "1" && !qi.dataset.mexeu ? 0 : at; qi.value = Math.round((base + Number(b.dataset.qv)) * 1000) / 1000; $("quantity").dispatchEvent(new Event("input", { bubbles: true })); });
$("quantity").addEventListener("input", () => { $("quantity").dataset.mexeu = "1"; });
$("qMinus").onclick = () => { $("quantity").dataset.mexeu = "1"; const q = Number(String($("quantity").value).replace(",", ".")) || 1; $("quantity").value = Math.max(1, Math.round(q) - 1); };
[["qPlus5", 5], ["qPlus10", 10]].forEach(([i, n]) => { $(i).onclick = () => { $("quantity").dataset.mexeu = "1"; $("quantity").value = Math.round((Number(String($("quantity").value).replace(",", ".")) || 0) + n); }; });   // v984
$("qPlus").onclick = () => { $("quantity").dataset.mexeu = "1"; $("quantity").value = Math.round(Number(String($("quantity").value).replace(",", ".")) || 0) + 1; };
$("exportScope").onchange = () => $("exportCategory").classList.toggle("hidden", $("exportScope").value !== "category");
$("csvBtn").onclick = () => { const r = exportRows(); if (r) download(new Blob([csvContent(r)], { type: "text/csv;charset=utf-8" }), `${fname()}.csv`); };
$("pdfBtn").onclick = () => { const r = exportRows(); if (!r) return; try { download(makePdf(r), `${fname()}.pdf`); } catch (e) { console.error(e); toast("Não foi possível gerar o PDF."); } };
$("shareBtn").onclick = async () => {
  const r = exportRows(); if (!r) return;
  try {
    const blob = makePdf(r), file = new File([blob], `${fname()}.pdf`, { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ title: $("exportScope").value === "products" ? "Produtos cadastrados" : "Relatório de validade", files: [file] });
    else { download(blob, file.name); toast("Compartilhamento indisponível neste navegador. O PDF foi baixado."); }
  } catch (e) { if (e.name !== "AbortError") { console.error(e); toast("Não foi possível compartilhar."); } }
};

// ---------- dados: Firebase ou local ----------
const setSync = t => $("syncState").textContent = t;
// ---------- sem internet: o app segue funcionando e avisa o que está aguardando envio ----------
const NUVEM_K = "validamais-cache-nuvem"; let pendN = 0, foiOff = !navigator.onLine;
function offBar() {
  let b = $("offBar"); if (!b) { b = document.createElement("div"); b.id = "offBar"; b.setAttribute("role", "status"); document.body.appendChild(b); }
  const off = !navigator.onLine, n = pendN;
  if (off) foiOff = true;
  b.textContent = "";   // v802: sem faixa de aviso (sem internet / enviando) no topo
  b.classList.toggle("on", !!b.textContent);
  if (!off && !n && foiOff) foiOff = false;
}
window.addEventListener("offline", offBar); window.addEventListener("online", () => { setTimeout(offBar, 1500); });
if (cloud && V.initializeApp) {
  try {
    const app = V.initializeApp(fb);
    db = V.initializeFirestore(app, { localCache: V.persistentLocalCache({ tabManager: V.persistentMultipleTabManager() }) });
    fidbCarrega();   // v517: fotos do aparelho aparecem antes da nuvem responder
    carregando = true; if (!$("list").dataset.pre) { $("list").innerHTML = SKEL; $("list")._h = null; }   // v819: com a lista guardada já pintada, não volta ao esqueleto;   // silhuetas até chegar o primeiro dado (no máximo 6 s, para não ficar preso sem internet)
    setTimeout(() => { if (carregando) { carregando = false; render(); } }, 6000);
    // abertura rápida: mostra na hora a última lista guardada neste aparelho; a nuvem substitui em seguida
    try { const c = JSON.parse(localStorage.getItem(NUVEM_K) || "null"); if (c && Array.isArray(c.l) && c.l.length) { separaLixo(c.l); lixoBtn(); carregando = false; render(); setSync("conectando…"); } } catch (e) {}
    V.onSnapshot(V.collection(db, "products"), { includeMetadataChanges: true }, snap => {
      const docsN = snap.docs.map(d => ({ id: d.id, ...d.data() })); pendN = snap.docs.filter(d => d.metadata.hasPendingWrites).length; offBar();
      try { localStorage.setItem(NUVEM_K, JSON.stringify({ t: Date.now(), l: docsN.map(({ foto, ...r }) => r) }, (k, v) => v && typeof v.toMillis === "function" ? v.toMillis() : v)); } catch (e) {}
      separaLixo(docsN); lixoBtn(); window.__hReady = !snap.metadata.fromCache; if (window.__hReady || snap.docs.length) carregando = false;   // há dados no cache (mesmo que nenhum seja deste setor): não segura a tela esperando a nuvem
      render();   // repinta sempre que qualquer aparelho altera algo
      if (window.__hReady) { setTimeout(() => { try { limparFotosNuvem(); } catch (e) { console.warn(e); } }, 2000); retSync(); notifVerifica(); }
      setSync(snap.metadata.hasPendingWrites ? "alterações aguardando envio…" : snap.metadata.fromCache ? (navigator.onLine ? "conectando…" : "offline (dados salvos no aparelho)") : "sincronizado");
    }, err => { console.error(err); carregando = false; render(); setSync("erro de sincronização (confira as regras do Firestore)"); toast("Erro ao ler os dados da nuvem."); });
  } catch (e) { console.error(e); db = null; setSync("falha ao iniciar o Firebase"); }
} else { setTimeout(() => notifVerifica(), 1500); separaLixo(store.get(LK, []).map(({ foto, ...r }) => r)); persist(); setSync("modo local neste aparelho (configure o Firebase para sincronizar)"); render(); }
// v519: tela de abertura: só some quando a lista e as fotos estiverem prontas (no máximo ~5 s)
(function splashAbertura() { const sp = document.getElementById("splash"); if (!sp) return; sp.remove(); return; if (document.documentElement.classList.contains("sem-splash")) { sp.remove(); return; }   /* v742: só mostra na 1ª abertura; ao atualizar a página não repete */
  const t0 = Date.now(); let fechado = false, d = 0, fimEm = 0;
  const fim = () => { if (fechado) return; fechado = true; clearInterval(tm); try { sessionStorage.setItem("vm-aberto", "1"); } catch (e) {} sp.classList.add("sai"); setTimeout(() => sp.remove(), 320); };
  const pct = $("spPct"), fill = $("spFill"), ring = $("spRing"), msg = $("spMsg");
  // v741: a tela de abertura só sai com TUDO pronto (dados, lista e fotos da 1ª tela), mostrando o progresso real de 0 a 100%
  const imgsOk = () => { const im = [...document.querySelectorAll("#list .pitem img")].slice(0, 8); return im.every(i => i.complete && (i.naturalWidth > 0 || !i.currentSrc)); };
  const tm = setInterval(() => { const ms = Date.now() - t0, fotosOk = !db || FIDB.lido || fotosPronto, listaOk = $("list")._h !== null, dadosOk = !carregando, im = listaOk && imgsOk();
    let alvo = 12 + (dadosOk ? 28 : 0) + (listaOk ? 20 : 0) + (fotosOk ? 20 : 0) + (im ? 20 : 0);
    const pronto = dadosOk && listaOk && fotosOk && im && ms > 300;
    if (pronto || ms > 7000) alvo = 100;
    d = Math.min(alvo, d + Math.max(1.5, (alvo - d) * 0.3));   // v819: sobe mais rápido (antes levava ~1,5 s só de animação mesmo com tudo pronto)
    const v = Math.round(d); pct.textContent = v + "%"; fill.style.width = v + "%"; ring.style.setProperty("--p", v);
    msg.textContent = v >= 100 ? "Pronto!" : !dadosOk ? "Carregando produtos…" : !listaOk ? "Montando a lista…" : !fotosOk ? "Carregando fotos…" : !im ? "Quase lá…" : "Finalizando…";
    if (v >= 100) { if (!fimEm) fimEm = Date.now(); if (Date.now() - fimEm > 120) fim(); } }, 40);
  sp.onclick = () => { if (Date.now() - t0 > 4000) fim(); }; })();

// ---------- aparelho, contadores (visitas/online) e histórico de leituras ----------
const myId = store.get("validamais-device", null) || (() => { const i = uid().slice(0, 8); store.set("validamais-device", i); return i; })();
const myName = () => { try { return JSON.parse(localStorage.getItem("validamais-operador")) || ("Aparelho " + myId.slice(0, 4)); } catch { return "Aparelho " + myId.slice(0, 4); } };
const ms = t => t && t.toMillis ? t.toMillis() : (t ? Number(t) : Date.now());
const ONLINE_MS = 5 * 60 * 1000;
let scans = [], unsubScan = null;
function renderScans() {
  $("scanList").innerHTML = scans.length ? scans.map(s => `<p><b>${esc(s.barcode)}</b> · ${s.cadastrado ? esc(s.nome) : "não cadastrado"}<br><span class="muted">${new Date(ms(s.em)).toLocaleString("pt-BR")}</span></p>`).join("") : '<p class="muted">Nenhuma leitura ainda.</p>';
}
function logScan(code, known) {
  const rec = { barcode: String(code).slice(0, 32), nome: ((known && known.name) || "").slice(0, 120), por: myName(), cadastrado: !!known };
  if (db) V.addDoc(V.collection(db, "scans"), { ...rec, em: V.serverTimestamp() }).catch(console.error);
  else { const l = store.get("validamais-scans", []); l.unshift({ ...rec, em: Date.now() }); store.set("validamais-scans", l.slice(0, 200)); }
}
async function pollStats() {          // contagem agregada: 1 leitura por consulta (barato na cota gratuita)
  if (document.visibilityState !== "visible") return;
  try { const col = V.collection(db, "devices");
    const on = await V.getAggregateFromServer(V.query(col, V.where("lastSeen", ">", V.Timestamp.fromMillis(Date.now() - ONLINE_MS))), { n: V.count() });
    chipOnline(Math.max(1, on.data().n));
    const all = await V.getAggregateFromServer(col, { v: V.sum("visitas") });
    $("nOnline").textContent = on.data().n; $("nVisitas").textContent = all.data().v || 0; $("dotO").classList.toggle("on", on.data().n > 0); chipOnline(Math.max(1, on.data().n));
  } catch (e) { console.warn(e); }
}
function chipOnline(n) { const c = $("onChip"); c.classList.remove("hidden"); c.textContent = "● " + n + " online"; c.classList.toggle("on", n > 0); { const f = $("fisOn"); if (f) { f.textContent = c.textContent; f.classList.toggle("on", n > 0); } } document.body.classList.toggle("adm-on", PERFIL === "Admin"); }
$("fisOn").onclick = () => $("onChip").click();
$("onChip").onclick = () => {
  if (!db) return toast("Modo local: só este aparelho está em uso.");
  if (PERFIL !== "Admin") return toast(($("nOnline").textContent || "–") + " online agora");   // v498: só o Admin vê os nomes de quem está online
  const bg = document.createElement("div"); bg.className = "askbg"; document.body.appendChild(bg);
  const pinta = lista => { bg.innerHTML = `<div class="ask" style="text-align:left;max-height:80dvh;overflow:auto"><div class="ai" style="text-align:center">🟢</div><h3 style="text-align:center">${lista ? lista.length + " online agora" : "Verificando…"}</h3>` +
    (lista ? (lista.length ? lista.map(d => `<div class="dupr"><span><b>${esc(d.nome || "Aparelho")}</b>${d.id === myId ? " <small>(você)</small>" : ""}</span><small>${d.min < 1 ? "agora" : "há " + d.min + " min"} · ${esc(d.ua || "")}</small></div>`).join("") : '<p style="text-align:center">Ninguém online.</p>') : "") +
    `<p style="text-align:center;font-size:12px">Online = ativo nos últimos 5 minutos.</p><div class="arow"><button type="button" class="ok" data-x="1">Fechar</button></div></div>`; };
  pinta(null); bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) { try { un && un(); } catch (x) {} bg.remove(); } };
  let un = null; try {
    un = V.onSnapshot(V.query(V.collection(db, "devices"), V.where("lastSeen", ">", V.Timestamp.fromMillis(Date.now() - ONLINE_MS))), s => {
      const l = s.docs.map(d => ({ id: d.id, ...d.data() })).map(d => ({ ...d, min: Math.floor((Date.now() - ms(d.lastSeen)) / 60000) })).sort((a, b) => a.min - b.min);
      pinta(l); }, () => { bg.remove(); toast("Não foi possível ver quem está online."); });
  } catch (e) { bg.remove(); toast("Não foi possível ver quem está online."); }
};
function startPresence() {
  const ref = V.doc(db, "devices", myId), ua = navigator.userAgent;
  const first = store.get("validamais-first", null) || (() => { const f = new Date().toISOString(); store.set("validamais-first", f); return f; })();
  const beat = () => { if (document.visibilityState === "visible") V.setDoc(ref, { nome: myName(), lastSeen: V.serverTimestamp() }, { merge: true }).catch(() => {}); };
  V.setDoc(ref, { nome: myName(), firstSeen: first, lastSeen: V.serverTimestamp(), visitas: V.increment(1), ua: /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : "Computador" }, { merge: true })
    .catch(console.error).finally(() => setTimeout(pollStats, 1500));
  setInterval(beat, 120000); setInterval(pollStats, 60000); document.addEventListener("visibilitychange", beat);
}
function localStats() { const v = store.get("validamais-visitas", 0) + 1; store.set("validamais-visitas", v); $("nVisitas").textContent = v; $("nOnline").textContent = 1; $("dotO").classList.add("on"); chipOnline(1); }
$("scansBox").ontoggle = () => {
  if ($("scansBox").open) { if (db) { if (!unsubScan) unsubScan = V.onSnapshot(V.query(V.collection(db, "scans"), V.orderBy("em", "desc"), V.limit(30)), s => { scans = s.docs.map(d => d.data()); renderScans(); }); }
    else { scans = store.get("validamais-scans", []).slice(0, 30); renderScans(); } }
  else if (unsubScan) { unsubScan(); unsubScan = null; }
};

// ---------- setor, menu lateral e voz ----------
function pintaSetor() {   // botões do setor (agora dentro do menu ⋮) conforme o setor atual
  const fis = SETOR === FIS, bd = $("tbDoacao");   // v930: no Fiscal a 1ª aba inferior vira «Buscar produto» (ícone de lupa)
  if (bd) { const l = bd.querySelector(".tl"), u = bd.querySelector("use");
    if (l) l.textContent = fis ? "Buscar produto" : "Doação";
    if (u) u.setAttribute("href", fis ? "#i-bus" : "#i-doa");
    bd.setAttribute("aria-label", fis ? "Buscar produto" : "Doação"); }
  const ch = $("setorChip"); if (ch) ch.querySelectorAll("[data-s]").forEach(b => { b.hidden = false; b.classList.toggle("on", b.dataset.s === SETOR); b.setAttribute("aria-pressed", b.dataset.s === SETOR); b.onclick = () => { trocaSetor(b.dataset.s); if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } }; });
  const outros = ["FLV", PER].filter(x => x !== SETOR), nome = x => x;
  [["mnSetor", "mnSetorT", outros[0]], ["mnSetor2", "mnSetor2T", outros[1]]].forEach(([b, t, alvo]) => { if ($(b)) { $(t).textContent = "Ir para " + nome(alvo); $(b).onclick = () => { trocaSetor(alvo); if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } }; } }); }
function rotulosSetor() {   // v925: um só nome em todos os setores
  ["label[for=cDoacao]", "label[for=cDon]"].forEach(q => { const e = document.querySelector(q); if (!e) return; const n = [...e.childNodes].find(c => c.nodeType === 3); if (n) n.textContent = "Código interno"; else e.textContent = "Código interno"; }); }
pintaSetor();
{ const cf = $("categoryFilter"); store.set(LC, CATSET); if (cf.value !== CATSET) { cf.value = CATSET; render(); } }   // v622: se o 1º desenho já usou o setor, não repinta a lista
{ const sf = $("statusFilter"), stt = document.querySelectorAll("#tabLoja .stats .stat");
  stt[0].onclick = () => { sf.value = ""; render(); }; stt[1].onclick = () => { sf.value = sf.value === "soon" ? "" : "soon"; render(); }; stt[2].onclick = () => { sf.value = sf.value === "expired" ? "" : "expired"; render(); }; }
$("phClose").onclick = () => $("phModal").classList.add("hidden"); $("phBusca").oninput = phDraw;
$("phList").onclick = e => { const b = e.target.closest("[data-phr]"); if (b) phRestore(Number(b.dataset.phr)); };
$("outAlert").onclick = () => { $("categoryFilter").value = ""; render(); window.scrollTo(0, 0); };
$("verTodos").onclick = () => { $("categoryFilter").value = $("categoryFilter").value ? "" : CATSET; render(); };
document.addEventListener("pointerdown", () => {   // libera o som do alerta no primeiro toque (sem redesenhar a lista, senão o primeiro toque num botão se perde)
  audio(); try { const cat = $("categoryFilter").value; if (!alarmed && actx && products.some(p => !p.retirado && daysLeft(p.expiry) === 0 && (!cat || p.category === cat))) { alarmed = true; alarm(); } } catch (e) { console.warn(e); } }, { once: true });
rotulosSetor();
const side = o => { $("side").classList.toggle("open", o); $("sideBg").classList.toggle("hidden", !o); };
$("sideBg").onclick = () => side(false); $("sideClose").onclick = () => side(false);
$("micBtn").onclick = () => {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return toast("Ditado por voz não é suportado neste navegador.");
  const r = new R(); r.lang = "pt-BR"; r.interimResults = false;
  r.onresult = e => { const t = e.results[0][0].transcript.trim(); $("name").value = (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 120); };
  r.onerror = e => toast(e.error === "not-allowed" ? "Permita o microfone para ditar." : "Não entendi, tente de novo.");
  r.onend = () => $("micBtn").classList.remove("on"); $("micBtn").classList.add("on"); toast("Fale o nome do produto…"); try { r.start(); } catch {} };
document.addEventListener("keydown", e => { if (e.key === "Escape") side(false); });

// ---------- códigos internos editáveis (balança / doação) ----------
const sameProd = (a, b) => (b.barcode && a.barcode === b.barcode) || (!b.barcode && !a.barcode && norm(a.name) === norm(b.name));
const newRec = (p, field, v, ts) => ({ name: p.name, barcode: p.barcode || "", category: p.category || CATSET, expiry: "", quantity: 1, por: myName(), codigo_balanca: "", codigo_doacao: "", [field]: v, ...(ts ? { createdAt: ts, updatedAt: ts } : {}) });
function saveCode(p, field, raw) {                 // grava o código em todos os lotes do produto (ou cria um item FLV sem validade)
  const v = String(raw || "").trim().toUpperCase(), re = field === "codigo_balanca" ? /^\d{1,6}$/ : /^[A-Z0-9]{1,12}$/;
  if (v && !re.test(v)) { toast(field === "codigo_balanca" ? "O código de balança deve ter só números (até 6)." : "Use só letras e números (até 12)."); return null; }
  const dup = v && products.find(x => x[field] === v && !sameProd(x, p)); if (dup) { toast(`Esse código já pertence a «${dup.name}».`); return null; }
  const mine = products.filter(x => sameProd(x, p)), fail = e => { console.error(e); toast("Erro ao salvar na nuvem."); };
  if (db) { const ts = V.serverTimestamp();
    if (mine.length) mine.forEach(x => V.updateDoc(V.doc(db, "products", x.id), { [field]: v, updatedAt: ts }).catch(fail));
    else V.addDoc(V.collection(db, "products"), newRec(p, field, v, ts)).catch(fail);
  } else { if (mine.length) mine.forEach(x => { x[field] = v; }); else products.push({ ...newRec(p, field, v), id: uid() }); persist(); render(); }
  toast(v ? "Código salvo." : "Código removido."); return v;
}

// ---------- cadastro rápido ao bipar produto não cadastrado (vale para qualquer usuário) ----------
let nrResolve = null, qtResolve = null; const adopted = new Set();
let qtProd = null, qtCode = "", qtOrig = "";
function askQty(nome, prod, code) {                  // devolve { q, cod } (quantidade e código interno), ou null se cancelar
  return new Promise(res => {
    if (qtResolve) return res(null);
    qtResolve = res; qtProd = prod || null; qtCode = code || ""; qtOrig = (prod && prod.codigo_doacao) || "";
    const it = don.itens.find(i => i.key === norm(nome) + "|un");
    $("qtNome").textContent = nome; $("qtCod").value = qtOrig;
    $("qtInfo").textContent = it ? `Já coletado: ${fq(it.qtd)} un em ${it.lanc} lançamento${it.lanc > 1 ? "s" : ""}.` : "Ainda não coletado nesta doação.";
    $("qtQtd").value = "1"; $("qtModal").classList.remove("hidden"); setTimeout(() => $("qtQtd").focus(), 80);   // o foco abre o teclado numérico
  });
}
function qtDone(v) { $("qtModal").classList.add("hidden"); const r = qtResolve; qtResolve = null; if (r) r(v); }
$("qtOk").onclick = () => {
  const q = Math.round(Number($("qtQtd").value)); if (!(q > 0)) return toast("Digite a quantidade.");
  const cod = $("qtCod").value.replace(/\s+/g, "").toUpperCase();
  if (cod !== qtOrig) { const v = saveCode(qtProd || { name: $("qtNome").textContent, barcode: qtCode }, "codigo_doacao", cod); if (v === null) return; }   // grava no cadastro compartilhado
  qtDone({ q, cod });
};
$("qtCancel").onclick = $("qtClose").onclick = () => qtDone(null);
$("qtMenos").onclick = () => { $("qtQtd").value = Math.max(1, (Number($("qtQtd").value) || 1) - 1); };
$("qtMais").onclick = () => { $("qtQtd").value = (Number($("qtQtd").value) || 0) + 1; };
document.addEventListener("keydown", e => { if (e.key === "Escape" && qtResolve) qtDone(null); });
function askNewProduct(code, scale, item, withDon) {          // abre a janela e devolve {nome} ou null se cancelar
  return new Promise(res => {
    if (nrResolve) return res(null);
    nrResolve = res;
    $("nrCod").textContent = (scale ? `Etiqueta de balança, item ${item}` : `Código de barras ${code}`) + " ainda não está cadastrado. Informe o nome para cadastrar.";
    $("nrNome").value = ""; $("nrDon").value = ""; $("nrDonBox").classList.toggle("hidden", !withDon); $("nrModal").classList.remove("hidden"); setTimeout(() => $("nrNome").focus(), 60);
  });
}
function nrDone(v) { $("nrModal").classList.add("hidden"); const r = nrResolve; nrResolve = null; if (r) r(v); }
$("nrClose").onclick = $("nrCancel").onclick = () => nrDone(null);
$("nrSave").onclick = () => { const nome = $("nrNome").value.replace(/\s+/g, " ").trim().slice(0, 120);
  if (!nome) { toast("Digite o nome do produto."); return $("nrNome").focus(); }
  const don = $("nrDon").value.replace(/\s+/g, "").toUpperCase();
  if (don) {
    if (!/^[A-Z0-9]{1,12}$/.test(don)) { toast("Código interno: só letras e números (até 12)."); return $("nrDon").focus(); }
    const dup = products.find(x => String(x.codigo_doacao || "").toUpperCase() === don && norm(x.name || "") !== norm(nome));
    if (dup) { toast(`Esse código já pertence a «${dup.name}».`); return $("nrDon").focus(); } }
  nrDone({ nome, don }); };
$("nrNome").onkeydown = e => { if (e.key === "Enter") $("nrSave").click(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && nrResolve) nrDone(null); });
function registerProduct({ name, category = CATSET, barcode = "", codigo_balanca = "", codigo_doacao = "" }) {   // grava no cadastro compartilhado
  const fail = e => { console.error(e); toast("Não salvou no cadastro compartilhado (confira as regras do Firebase). Por isso o app pede o cadastro de novo."); }, f = {}, field = barcode ? "barcode" : "codigo_balanca";
  if (barcode) f.barcode = barcode; if (codigo_balanca) f.codigo_balanca = codigo_balanca; if (codigo_doacao) f.codigo_doacao = codigo_doacao;
  const free = products.filter(x => norm(x.name || "") === norm(name) && !x[field]);   // mesmo nome ainda sem esse código: só acrescenta o código
  if (free.length) {
    if (db) { const ts = V.serverTimestamp(); free.forEach(x => V.updateDoc(V.doc(db, "products", x.id), { ...f, updatedAt: ts }).catch(fail)); }
    else { free.forEach(x => Object.assign(x, f)); persist(); render(); }
    toast("Código acrescentado a «" + name + "»."); return { ...free[0], ...f };
  }
  const rec = { name, barcode, category, expiry: "", quantity: 1, por: myName(), codigo_balanca, codigo_doacao };
  if (db) { const ts = V.serverTimestamp(); V.addDoc(V.collection(db, "products"), { ...rec, createdAt: ts, updatedAt: ts }).catch(fail); }
  else { products.push({ ...rec, id: uid(), updatedAt: Date.now() }); persist(); render(); }
  toast("«" + name + "» cadastrado."); return rec;
}

// ---------- Doação: lançar por EAN digitado (botão +) ----------
function eanFind(v) {
  if (isScale(v)) { const it = Number(parseScale(v).item); return products.find(p => pluIgual(p, it)); }
  return achaEan(v);
}
function eanPreview() {                              // assim que o código é digitado, mostra o produto e o código interno
  const v = $("eanCode").value.replace(/\D/g, ""), box = $("eanPrev");
  if (v.length < 6) { box.classList.add("hidden"); return; }
  const p = eanFind(v); box.classList.remove("hidden"); box.classList.toggle("none", !p);
  box.innerHTML = p ? `<div><small>PRODUTO</small><span>${esc(p.name)}</span></div><div class="r"><small>CÓDIGO INTERNO</small><b>${esc(p.codigo_doacao || "—")}</b></div>`
                    : '<div><small>NÃO CADASTRADO</small><span>Será cadastrado a seguir</span></div>';
}
const eanClose = () => $("eanModal").classList.add("hidden");
$("dEan").onclick = () => {
  $("eanCode").value = ""; eanPreview(); $("eanModal").classList.remove("hidden"); setTimeout(() => $("eanCode").focus(), 80);
};
$("eanClose").onclick = $("eanCancel").onclick = eanClose;
$("eanCode").oninput = eanPreview;
function eanGo() {
  const v = limpaCodigo($("eanCode").value.replace(/\D/g, ""));
  if (!/^\d{6,14}$/.test(v)) { toast("Digite o código de barras só com números (6 a 14 dígitos)."); return $("eanCode").focus(); }
  eanClose(); lastScan = { c: "", t: 0 }; donationScan(v);        // mesmo caminho da leitura pela câmera: cadastro (se novo) e quantidade
}
$("eanGo").onclick = eanGo;
$("eanCode").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); eanGo(); } };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("eanModal").classList.contains("hidden")) eanClose(); });

// ---------- aba Doação ----------
const UK = "validamais-dunid", HK = "validamais-doacoes", NK = "validamais-dnomes";
const flvLike = () => SETOR === "FLV" || SETOR === FIS;   // v947: o Fiscal tem a própria lista de etiquetas (independente do FLV), só com o mesmo visual/modelo
const chaveSetor = b => SETOR === "FLV" ? b : b + "-" + (SETOR === PER ? "per" : SETOR === FIS ? "fis" : "kor");
let DK = chaveSetor("validamais-doacao");
let don = store.get(DK, null) || { itens: [], inicio: new Date().toISOString() }, dSel = "", dVal = "", curRom = null, histList = [], unsubHist = null, lastScan = { c: "", t: 0 };
function norm(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
function pkey(p) { return p.barcode || norm(p.name); }
function tamOf(p) { if (flvLike()) return "P"; return (p && store.get(TK, {})[pkey(p)]) || "M"; }   // FLV: etiqueta nova sempre começa em P (serrilhado), sem lembrar o último tamanho; M e G só segurando o item
function dayOf(p) { const t = p.updatedAt, v = t && t.toMillis ? t.toMillis() : (t ? Number(t) : Date.now()); return new Date(v).toLocaleDateString("pt-BR"); }
const fq = q => (Math.round(q * 1000) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const sumU = u => don.itens.filter(i => i.unidade === u).reduce((a, i) => a + i.qtd, 0);
const dataBR = d => new Date(d + "T00:00:00").toLocaleDateString("pt-BR");
const FERR = ["Etiquetas", "Inventario", "Cadastros"], FK = "validamais-ferr";
function tab(t) {
  if (t !== curTab && ACS_NOMES[t]) logAcesso(ACS_NOMES[t]);
  curTab = t; if (t !== "Loja") selSai();
  document.body.classList.toggle("tab-pes", t === "Pesaveis");
  dicaLupa(t === "Pesaveis");   // v1026: bolha de busca só nos Pesáveis
  ["Loja", "Doacao", "Pesaveis", "Etiquetas", "Inventario", "Cadastros"].forEach(n => { const p = $("tab" + n); if (p) p.classList.toggle("hidden", n !== t); const nb = $("nav" + n); if (nb) nb.classList.toggle("active", n === t); });
  [["Loja", t === "Loja"], ["Doacao", t === "Doacao"], ["Pesaveis", t === "Pesaveis"], ["Etiquetas", t === "Etiquetas"], ["Cadastros", t === "Cadastros"]].forEach(([n, on]) => { const b = $("tb" + n); if (b) b.classList.toggle("active", on); });
  // v930: no Fiscal as duas abas inferiores representam «Buscar produto»/«Cadastros» da mesma tela;
  //       a aba acesa segue fisTodos (tab() roda depois do cadPaint e precisa reafirmar o estado).
  if (SETOR === FIS && t === "Cadastros") { const bd = $("tbDoacao"), bc = $("tbCadastros");
    if (bd) bd.classList.toggle("active", !fisTodos);
    if (bc) bc.classList.toggle("active", !!fisTodos); }
  const tAnt = document.body.dataset.tab; document.body.dataset.tab = t; document.body.dataset.grp = t;
  if (t === "Doacao" && typeof dView === "function") dView("lista");
  if (t === "Pesaveis" && typeof renderPesaveis === "function") renderPesaveis();
  if (t === "Etiquetas") renderLabels();
  // v487: ao abrir Pesáveis a busca NÃO recebe foco (o teclado só abre quando a pessoa toca na busca)
}
function dCodTxt(i) {   // kg: código interno · un: código de barras (ou, sem ele, o interno); nunca o de balança
  const pr = products.find(x => norm(x.name || "") === norm(i.nome)) || {};
  return i.unidade === "un"
    ? ((pr.barcode || i.bar) ? "Cód. barras: " + esc(pr.barcode || i.bar) : pr.codigo_doacao ? "Cód. interno: " + esc(pr.codigo_doacao) : "")
    : ((pr.codigo_doacao || (i.cod && !products.some(x => norm(x.name || "") === norm(i.nome) && x.codigo_balanca === i.cod))) ? "Cód. interno: " + esc(pr.codigo_doacao || i.cod) : "");   // o PLU já aparece embaixo
}
const burnTxt = (t, off) => [...String(t)].map((c, k) => c === " " ? " " : `<span class="bc" style="animation-delay:${off + k * 38}ms">${esc(c)}</span>`).join("");
function dPluTxt(i) {   // PLU (código da balança) do cadastro, com o último dígito em vermelho
  const pr = products.find(x => x.codigo_balanca && norm(x.name || "") === norm(i.nome));
  return pr ? "PLU " + pluH(pr.codigo_balanca, pr.name) : "sem PLU";
}
function dTaraTxt(i) {   // quais TARAs foram descontadas neste item, ex.: «TARA -2kg ×2 · -4kg»
  const vz = n => n > 1 ? " ×" + n : "", ks = Object.keys(i.tv || {}).sort((a, b) => a - b), antes = (i.cx || 0) - ks.reduce((t, k) => t + i.tv[k], 0), p = [];
  if (ks.length) p.push("TARA " + ks.map(k => "-" + fq(Number(k)) + "kg" + vz(i.tv[k])).join(" · "));
  if (antes > 0) p.push(antes + " com TARA");   // lançados antes desta versão
  if (i.sem) p.push("sem TARA" + vz(i.sem));
  return p.join(" · ");
}
function renderDon() {
  if (typeof dTop6Render === "function") dTop6Render();
  $("dKg").textContent = fq(sumU("kg")); $("dUn").textContent = fq(sumU("un")); $("dKg").parentElement.style.display = sumU("kg") > 0 ? "" : "none"; $("dUn").parentElement.style.display = sumU("un") > 0 ? "" : "none"; $("dItens").textContent = don.itens.length;
  dTempoPinta();
  $("dLista").innerHTML = don.itens.length ? don.itens.map((i, x) => `<div class="ditem${window.dNovo===i.key?" novo":""}${(window.dLastKey&&don.itens.some(z=>z.key===window.dLastKey)?i.key===window.dLastKey:x===don.itens.length-1)?" ult":""}${dSel && norm(i.nome) === norm(dSel) ? " cur" : ""}">${dIco(i.nome)}<div class="dn"><b${window.dBurn===i.key?` class="burn" style="--n:${[...i.nome].length}"`:""}>${window.dBurn===i.key?burnTxt(i.nome,350):esc(i.nome)}</b>${dCodTxt(i) ? `<span class="dcod">${dCodTxt(i)}</span>` : ""}<small>${dPluTxt(i)}${(i.cx || i.sem) ? `<span class="dtara">${dTaraTxt(i)}</span>` : ""}</small></div><div class="dq" data-edit="${x}" role="button" tabindex="0" title="Tocar para corrigir a quantidade"><span class="cnum" data-v="${i.qtd}">${fq(i.qtd)}</span> <span>${esc(i.unidade)}</span></div><button class="cdel" data-drop="${x}" aria-label="Remover ${esc(i.nome)}">✕</button></div>`).reverse().join("") : dVazio();
  { const b = $("dCont"); if (b) { b.classList.toggle("hidden", !don.cont); if (don.cont) $("dContT").textContent = `➕ Continuando a doação de ${dataBR(don.cont.data)}. O que você lançar soma nela.` + (don.pausa && don.pausa.itens.length ? ` Sua lista de hoje (${don.pausa.itens.length} itens) fica guardada.` : ""); } }
  if (window.dBurn) { const k = window.dBurn; setTimeout(() => dFx(k), 380); }
  window.dBurn = ""; renderKey();
}
// v883: «Começar doação» marca o início; ao finalizar mostra quanto durou. Os horários ficam neste aparelho (as regras do banco não aceitam campos novos)
const DTK = "validamais-dtempos";
const dHora = ms => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const dDur = ms => { const m = Math.round(ms / 60000); return m < 1 ? "menos de 1 min" : m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min"; };
const dChave = r => [r.data, r.totalKg, r.totalUn, r.itens.length, (r.itens[0] || {}).nome].join("|");
function dVazio() { return don.comecou ? `<div class="dini"><p>Doação começou às <b>${dHora(don.comecou)}</b>.<br>Toque num produto abaixo.</p><button type="button" class="dini-x" data-dcancela>Cancelar início</button></div>` : '<div class="dini"><button type="button" class="dini-b" data-dcomeca>▶ Começar doação</button></div>'; }
function dTempoPinta() {
  if (don.comecou && !don.itens.length && Date.now() - don.comecou > 12 * 36e5) { delete don.comecou; store.set(DK, don); }   // início esquecido de outro dia
  const t = $("dTempo"); if (!t) return; const on = !!don.comecou && !don.cont && don.itens.length > 0; t.classList.toggle("hidden", !on); if (on) t.textContent = `⏱ Início ${dHora(don.comecou)} · ${dDur(Date.now() - don.comecou)}`;
}
setInterval(() => { try { dTempoPinta(); } catch (e) {} }, 30000);
$("dLista").addEventListener("click", e => {
  if (e.target.closest("[data-dcomeca]")) { don.comecou = Date.now(); store.set("validamais-dcol", false); store.set(DK, don); buzz(); renderDon(); }
  else if (e.target.closest("[data-dcancela]")) { delete don.comecou; store.set(DK, don); renderDon(); }
});
const dBase = n => String(n || "").replace(/\s+(kg|un)$/i, "").trim();
const dFamKey = n => norm(dBase(n).split(/\s+/)[0] || "");
const dTitle = w => w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : "";
// v1113: FLV: 6 grupos fixos, sem verduras por família (a ordem dos testes importa: só a 1ª regra que bater vale)
const DGRUPOS = [
  ["Maçãs", /^(maca|pera|uva|pessego|ameixa|nectarina|caqui|kiwi|morango|mirtilo|amora|framboesa|cereja|figo|roma|lichia|pitaya|physalis)s?\b/],
  ["Cítricos", /^(laranja|limao|limoes|lima|tangerina|mexerica|ponkan|ponca|murcote|bergamota|toranja|grapefruit)s?\b/],
  ["Tropical", /^(banana|abacaxi|manga|mamao|papaya|maracuja|goiaba|abacate|avocado|coco|caju|carambola|acerola|graviola|atemoia|pinha|jaca)s?\b/],
  ["Melões", /^(melao|meloes|melancia)s?\b/],
  ["Legumes", /^(tomate|pimentao|pimentoes|pimenta|pepino|abobrinha|abobora|moranga|chuchu|berinjela|beringela|jilo|quiabo|vagem|ervilha|milho|maxixe)s?\b/],
  ["Raízes", /^(batata|cebola|alho(?![ -]por)|cenoura|beterraba|mandioca|mandioquinha|aipim|macaxeira|inhame|cara|gengibre|rabanete|nabo)s?\b/]];
function dGrupos(rank) {
  const g = DGRUPOS.map(([w]) => ({ k: "g:" + norm(w), w, v: new Map() }));
  const por = (o, d) => { const nk = norm(dBase(o.n)), i = DGRUPOS.findIndex(x => x[1].test(nk)); if (i >= 0 && !g[i].v.has(nk)) g[i].v.set(nk, { n: o.n, c: o.c || "", u: o.u, d }); };
  rank.forEach(o => { if (o.d > 0) por(o, o.d); });
  products.forEach(p => { if (p && p.name && (!p.category || p.category === "FLV")) por({ n: p.name, c: p.codigo_doacao, u: unitOf(p.name) }, -1); });
  const vazio = g.map(f => !f.v.size); rank.forEach(o => { const i = DGRUPOS.findIndex(x => x[1].test(norm(dBase(o.n)))); if (vazio[i]) por(o, o.d); });   // sugestões padrão só onde não há nada cadastrado
  return g.filter(f => f.v.size).map(f => ({ ...f, list: [...f.v.values()].sort((a, b) => b.d - a.d || a.n.localeCompare(b.n, "pt-BR")) }));
}
function dTop6Render(){ const box=$("dTop6"); if(!box) return; let rank=[]; try{ const hd=store.get("validamais-doculto",{}), recs=(db?topDb:store.get(HK,[])).filter(r=>r&&!hd[r._id||(typeof r.em==="number"?String(r.em):"")]), m=new Map();
    recs.forEach(r=>{ const seen=new Set(); (r.itens||[]).forEach(i=>{ const k=norm(i.nome)+"|"+i.unidade, o=m.get(k)||{n:i.nome,u:i.unidade,c:i.cod||"",d:0,q:0}; if(!seen.has(k)){ o.d++; seen.add(k); } o.q+=Number(i.qtd)||0; if(i.cod) o.c=i.cod; m.set(k,o); }); });
    rank=[...m.values()].sort((a,b)=>b.d-a.d||b.q-a.q); }catch(e){}
  if(!rank.length) rank=shortcuts.map(x=>({n:x.n,c:x.c,u:x.u,d:0,q:0}));
  // agrupa por família (primeira palavra): Banana → nanica, prata…
  const fams=new Map(); rank.forEach(o=>{ const k=dFamKey(o.n); if(!k) return; if(!fams.has(k)) fams.set(k,{k,w:dBase(o.n).split(/\s+/)[0],v:new Map()}); const f=fams.get(k), nk=norm(dBase(o.n)); if(!f.v.has(nk)) f.v.set(nk,{n:o.n,c:o.c,u:o.u,d:o.d}); });
  let top=[...fams.values()].slice(0,6);
  top.forEach(f=>{ let cat=""; try{ const p0=products.find(p=>norm(dBase(p.name))===[...f.v.keys()][0]); cat=p0&&p0.category||""; }catch(e){}
    try{ products.forEach(p=>{ if(!p||!p.name||dFamKey(p.name)!==f.k) return; if(cat&&p.category&&p.category!==cat) return; const nk=norm(dBase(p.name)); if(f.v.has(nk)) return; if(f.v.size>=8) return; f.v.set(nk,{n:p.name,c:p.codigo_doacao||"",u:unitOf(p.name),d:-1}); }); }catch(e){}
    f.list=[...f.v.values()].sort((a,b)=>b.d-a.d||a.n.localeCompare(b.n,"pt-BR")); });
  if(SETOR==="FLV") top=dGrupos(rank);
  box._auto=top; const cfg=dBalCfg(); if(cfg) top=cfg.map(c=>({k:norm(c.w),w:c.w,list:c.v.map(o=>({n:o.n,c:o.c||"",u:o.u||"kg",d:0}))}));
  top=top.map(f=>({...f,w:balNome(f.w)}));
  const ed=!!window.dEditBal; box.classList.toggle("vazio",!top.length&&!ed); box._f=top; const op=ed?-1:box._open;
  const colp=!!store.get("validamais-dcol",false)&&!ed&&op<0; $("dDock").classList.toggle("col",colp); $("dBalCol").textContent=colp?"▴ Mostrar":"▾ Recolher"; $("dBalCol").hidden=(ed||op>=0);
  $("dBalEdit").textContent=ed?"✔ Concluir":"✎ Editar"; $("dBalEdit").hidden=(op>=0); $("dBalAuto").hidden=!(ed&&cfg);
  if(op!=null&&op>=0&&top[op]){ const f=top[op];
    $("dT6L").textContent="⭐ "+dTitle(f.w).toUpperCase()+" — QUAL?";
    $("dT6").classList.add("var");
    $("dT6").innerHTML=f.list.map((o,i)=>{ const same=dFamKey(o.n)===f.k, rest=(same?dBase(o.n).split(/\s+/).slice(1).join(" "):dBase(o.n)); return `<button type="button" data-tv="${i}">${balIco(o.n, f.w)}${pkTag(o.n)}${esc(rest?dTitle(rest.split(" ")[0])+(rest.includes(" ")?" "+rest.split(" ").slice(1).join(" ").toLowerCase():""):"Comum")}<small>${uDe(o)}</small></button>`; }).join("")+`<button type="button" class="dback" data-tback="1">← voltar</button>`;
  } else { box._open=-1; { const tg=!ed; $("dT6L").textContent=ed?"✎ TOQUE NUM ATALHO PARA EDITAR":"⭐ ATALHOS "+(colp?"▴":"▾"); $("dT6L").classList.toggle("tg",tg); if(tg){ $("dT6L").setAttribute("role","button"); $("dT6L").tabIndex=0; $("dT6L").setAttribute("aria-label",colp?"Mostrar atalhos":"Recolher atalhos"); } else { $("dT6L").removeAttribute("role"); $("dT6L").removeAttribute("tabindex"); $("dT6L").removeAttribute("aria-label"); } } $("dT6").classList.remove("var");
    $("dT6").innerHTML=top.map((f,i)=>`<button type="button" class="${ed?"ed":""}" data-t6="${i}">${balIcoTop(f.w, f.list)}${esc(dTitle(f.w))}<small>${f.list.length>1?f.list.length+" tipos"+(ed?"":" ›"):(f.list[0]?f.list[0].u:"")}</small></button>`).join("")+(ed&&top.length<9?'<button type="button" class="dnew" data-tnew="1">＋ Novo</button>':""); } }
function dPickVar(o){ const box=$("dTop6"); box._open=-1; buzz(); const p=products.find(x=>norm(dBase(x.name))===norm(dBase(o.n)))||prodFor(o.n); selectProd(p?p.name:o.n,o.c||"",uDe(o)); }
$("dT6").onclick=e=>{ const box=$("dTop6"), f=box._f||[];
  if(window.dEditBal){ if(e.target.closest("[data-tnew]")) return dBalOpen(-1); const b=e.target.closest("[data-t6]"); if(b) dBalOpen(Number(b.dataset.t6)); return; }
  if(e.target.closest("[data-tback]")){ box._open=-1; dTop6Render(); return; }
  const v=e.target.closest("[data-tv]"); if(v){ const o=(f[box._open]||{list:[]}).list[Number(v.dataset.tv)]; if(o) dPickVar(o); return; }
  const b=e.target.closest("[data-t6]"); if(!b) return; const fam=f[Number(b.dataset.t6)]; if(!fam) return;
  if(fam.list.length>1){ buzz(); box._open=Number(b.dataset.t6); dTop6Render(); } else dPickVar(fam.list[0]); };
// ícone do balão pelo nome (🍅 tomate, 🍋 limão…); sem palavra conhecida, mostra a inicial num círculo
const MAMAO_SVG = '<svg class="bsv" viewBox="4 1 24 29" aria-hidden="true"><path d="M16 3c6 3 10 10 9 17-1 6-5 9-9 9s-8-3-9-9C6 13 10 6 16 3z" fill="#f59a23"/><path d="M16 8c3.5 2.5 6 7 5.5 11.5C21 23 18.5 25 16 25s-5-2-5.5-5.5C10 15 12.5 10.5 16 8z" fill="#ff6b3d"/><g fill="#1c1c1c"><circle cx="14" cy="16" r="1.3"/><circle cx="18" cy="16" r="1.3"/><circle cx="16" cy="19" r="1.3"/><circle cx="14" cy="21.5" r="1.1"/><circle cx="18" cy="21.5" r="1.1"/></g><path d="M16 3c-.6-1.4-.2-2.2.8-2.8" stroke="#4c9a2a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const AMEIXA_SVG = '<svg class="bsv" viewBox="3 2 26 28" aria-hidden="true"><path d="M16 7c-6 0-11 4.5-11 11s5 11 11 11 11-4.5 11-11S22 7 16 7z" fill="#6d2a8f"/><path d="M16 8.5c-.8 4 .8 9 0 19" stroke="#4a1a66" stroke-width="1.2" fill="none"/><ellipse cx="11.5" cy="14" rx="2.6" ry="4" fill="#fff" opacity=".25" transform="rotate(20 11.5 14)"/><path d="M16 7c0-2 1-3.5 2.5-4" stroke="#8a5a2b" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M18.5 4.5c2-1.3 4.2-.9 5 .3-1.6 1.3-3.8 1.3-5-.3z" fill="#4c9a2a"/></svg>', ROMA_SVG = '<svg class="bsv" viewBox="4 1 24 29" aria-hidden="true"><circle cx="16" cy="18" r="11" fill="#c4202e"/><polygon points="11,8.5 12,3.5 14.3,6.5 16,3 17.7,6.5 20,3.5 21,8.5" fill="#8f1420"/><ellipse cx="11" cy="16" rx="2.4" ry="4" fill="#fff" opacity=".22" transform="rotate(20 11 16)"/></svg>', GOIABA_SVG = '<svg class="bsv" viewBox="3 2 26 28" aria-hidden="true"><path d="M16 7c-6 0-11 4.5-11 11s5 11 11 11 11-4.5 11-11S22 7 16 7z" fill="#d96a73"/><ellipse cx="16" cy="19" rx="6" ry="7" fill="#f9d2d4" opacity=".7"/><ellipse cx="11.5" cy="14" rx="2.4" ry="3.6" fill="#fff" opacity=".3" transform="rotate(20 11.5 14)"/><path d="M16 7c0-2 1-3 2.5-3.6" stroke="#6b4a2b" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M18.5 4.2c2-1.2 4.2-.8 5 .4-1.6 1.2-3.8 1.2-5-.4z" fill="#3f8f2a"/></svg>';
const PIM_VERM = '<svg class="bsv" viewBox="4 1 24 29" aria-hidden="true"><path d="M16 8c-3-2-9-1-10 5-1 7 2 14 7 15 2 .5 3-1 3-1s1 1.5 3 1c5-1 8-8 7-15-1-6-7-7-10-5z" fill="#d4262c"/><path d="M16 8c-2 4-2 14 0 19M12 9c-3 5-2 13 1 18M20 9c3 5 2 13-1 18" stroke="#8f1420" stroke-width=".9" fill="none" opacity=".6"/><path d="M16 8V4" stroke="#3f8f2a" stroke-width="2.4" stroke-linecap="round"/><path d="M13 5.5c1-1.4 5-1.4 6 0" stroke="#3f8f2a" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>', PIM_AMAR = '<svg class="bsv" viewBox="4 1 24 29" aria-hidden="true"><path d="M16 8c-3-2-9-1-10 5-1 7 2 14 7 15 2 .5 3-1 3-1s1 1.5 3 1c5-1 8-8 7-15-1-6-7-7-10-5z" fill="#f6c21c"/><path d="M16 8c-2 4-2 14 0 19M12 9c-3 5-2 13 1 18M20 9c3 5 2 13-1 18" stroke="#b38600" stroke-width=".9" fill="none" opacity=".6"/><path d="M16 8V4" stroke="#3f8f2a" stroke-width="2.4" stroke-linecap="round"/><path d="M13 5.5c1-1.4 5-1.4 6 0" stroke="#3f8f2a" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>', PIM_LARA = '<svg class="bsv" viewBox="4 1 24 29" aria-hidden="true"><path d="M16 8c-3-2-9-1-10 5-1 7 2 14 7 15 2 .5 3-1 3-1s1 1.5 3 1c5-1 8-8 7-15-1-6-7-7-10-5z" fill="#f28a1e"/><path d="M16 8c-2 4-2 14 0 19M12 9c-3 5-2 13 1 18M20 9c3 5 2 13-1 18" stroke="#a85a00" stroke-width=".9" fill="none" opacity=".6"/><path d="M16 8V4" stroke="#3f8f2a" stroke-width="2.4" stroke-linecap="round"/><path d="M13 5.5c1-1.4 5-1.4 6 0" stroke="#3f8f2a" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>', ABOBRINHA_SVG = '<svg class="bsv" viewBox="2 2 28 28" aria-hidden="true"><g transform="rotate(-35 16 16)"><rect x="9" y="3" width="14" height="26" rx="7" fill="#3f8a3a"/><path d="M13 6v20M16 5v22M19 6v20" stroke="#8fcf6a" stroke-width="1" opacity=".55"/><rect x="13.5" y="1" width="5" height="4" rx="1.5" fill="#2b6a2a"/></g></svg>';
const CHUCHU_SVG = '<svg class="bsv" viewBox="3 2 26 28" aria-hidden="true"><path d="M16 4c5.5 0 10.5 5 10.5 12 0 5.5-4 10.5-10.5 12-6.5-1.500-10.500-6.500-10.500-12C5.500 9 10.500 4 16 4z" fill="#b9dc8a"/><path d="M16 5c-1.500 7-1.500 15 0 22" stroke="#7fae54" stroke-width="1.300" fill="none"/><path d="M11 10c-1.500 4-1 9 1 13M21 10c1.500 4 1 9-1 13" stroke="#8fbf62" stroke-width=".9" fill="none" opacity=".7"/><ellipse cx="11.500" cy="12" rx="2" ry="3.500" fill="#fff" opacity=".3" transform="rotate(15 11.500 12)"/><path d="M16 4V2" stroke="#6b8f3a" stroke-width="2" stroke-linecap="round"/></svg>';
const CEBOLA_ROXA = '<svg class="bsv" viewBox="3 1 26 29" aria-hidden="true"><path d="M16 3c1 3 1.5 4 4 6 4 2.5 7 6 7 10.5C27 25 22 29 16 29S5 25 5 19.5C5 15 8 11.5 12 9c2.5-2 3-3 4-6z" fill="#8e3b8f"/><path d="M16 6c-3 5-4 14 0 22M12 10c-3 4-3 12 1 17M20 10c3 4 3 12-1 17" stroke="#d9a3d9" stroke-width=".9" fill="none" opacity=".7"/><path d="M16 3.5c-.3-1 .2-1.800 1-2.300" stroke="#8a6a3a" stroke-width="1.500" fill="none" stroke-linecap="round"/></svg>', BATATA_ROXA = '<svg class="bsv" viewBox="3 2 26 28" aria-hidden="true"><g transform="rotate(-35 16 16)"><path d="M16 2c5 1 7.500 6 7.500 13S21 28 16 30c-5-2-7.500-8-7.500-15S11 3 16 2z" fill="#7a3d86"/><path d="M13 7c-1 5-1 12 1 19M19 8c1 4 1 11-1 18" stroke="#b980c4" stroke-width=".9" fill="none" opacity=".7"/><ellipse cx="13.500" cy="11" rx="1.500" ry="3" fill="#fff" opacity=".25"/></g></svg>', BETERRABA_SVG = '<svg class="bsv" viewBox="3 1 26 30" aria-hidden="true"><path d="M16 9C14.500 5.500 12.500 4 10.500 3.500M16 9c1-3.500 3-5.500 6-6" stroke="#3f8f2a" stroke-width="2.200" fill="none" stroke-linecap="round"/><circle cx="16" cy="17.500" r="9.500" fill="#9c1f4f"/><path d="M16 26.500c0 1.800.8 3 2 3.800" stroke="#7a1840" stroke-width="1.800" fill="none" stroke-linecap="round"/><ellipse cx="11.500" cy="14.500" rx="2.200" ry="3.800" fill="#fff" opacity=".25" transform="rotate(20 11.500 14.500)"/></svg>';
const MARACUJA_SVG = '<svg class="bsv" viewBox="3 3 26 26" aria-hidden="true"><circle cx="16" cy="16" r="12.500" fill="#5b2a6a"/><circle cx="16" cy="16" r="10.700" fill="#f1e3b0"/><circle cx="16" cy="16" r="8.200" fill="#f6b21c"/><g fill="#2a1a10"><circle cx="13" cy="13.500" r="1.200"/><circle cx="17.500" cy="12.500" r="1.200"/><circle cx="19.500" cy="16.500" r="1.200"/><circle cx="16" cy="19.500" r="1.200"/><circle cx="12.500" cy="18" r="1.200"/><circle cx="16" cy="15.800" r="1.100"/></g></svg>';
const PIMENTOES_FAN = '<svg class="bsv wide" viewBox="0 0 48 40" aria-hidden="true"><g transform="translate(24 39) rotate(-34) scale(.98) translate(-16 -29)"><path d="M16 8c-3-2-9-1-10 5-1 7 2 14 7 15 2 .5 3-1 3-1s1 1.5 3 1c5-1 8-8 7-15-1-6-7-7-10-5z" fill="#58a83a"/><path d="M16 8c-2 4-2 14 0 19M12 9c-3 5-2 13 1 18M20 9c3 5 2 13-1 18" stroke="#2f6f1f" stroke-width=".9" fill="none" opacity=".6"/><path d="M16 8V4" stroke="#2f6f1f" stroke-width="2.4" stroke-linecap="round"/><path d="M13 5.5c1-1.4 5-1.4 6 0" stroke="#2f6f1f" stroke-width="1.8" fill="none" stroke-linecap="round"/></g><g transform="translate(24 39) rotate(34) scale(.98) translate(-16 -29)"><path d="M16 8c-3-2-9-1-10 5-1 7 2 14 7 15 2 .5 3-1 3-1s1 1.5 3 1c5-1 8-8 7-15-1-6-7-7-10-5z" fill="#f6c21c"/><path d="M16 8c-2 4-2 14 0 19M12 9c-3 5-2 13 1 18M20 9c3 5 2 13-1 18" stroke="#b38600" stroke-width=".9" fill="none" opacity=".6"/><path d="M16 8V4" stroke="#2f6f1f" stroke-width="2.4" stroke-linecap="round"/><path d="M13 5.5c1-1.4 5-1.4 6 0" stroke="#2f6f1f" stroke-width="1.8" fill="none" stroke-linecap="round"/></g><g transform="translate(24 39) rotate(0) scale(.98) translate(-16 -29)"><path d="M16 8c-3-2-9-1-10 5-1 7 2 14 7 15 2 .5 3-1 3-1s1 1.5 3 1c5-1 8-8 7-15-1-6-7-7-10-5z" fill="#d4262c"/><path d="M16 8c-2 4-2 14 0 19M12 9c-3 5-2 13 1 18M20 9c3 5 2 13-1 18" stroke="#8f1420" stroke-width=".9" fill="none" opacity=".6"/><path d="M16 8V4" stroke="#2f6f1f" stroke-width="2.4" stroke-linecap="round"/><path d="M13 5.5c1-1.4 5-1.4 6 0" stroke="#2f6f1f" stroke-width="1.8" fill="none" stroke-linecap="round"/></g></svg>';
const BICO = [[/maracuja/,MARACUJA_SVG],[/taiti|tahiti|\blima\b/,"🍋‍🟩"],[/cebola.*roxa|roxa.*cebola/,CEBOLA_ROXA],[/batata.*roxa/,BATATA_ROXA],[/batata doce/,"🍠"],[/beterraba/,BETERRABA_SVG],[/chuchu/,CHUCHU_SVG],[/pimentao.*vermelh/,PIM_VERM],[/pimentao.*amarel/,PIM_AMAR],[/pimentao.*laranja/,PIM_LARA],[/abobrinha|abob (italiana|brasileira|verde)/,ABOBRINHA_SVG],[/gran+y? ?smith|maca verde/,"🍏"],[/\broma\b/,ROMA_SVG],[/ameixa/,AMEIXA_SVG],[/goiaba/,GOIABA_SVG],[/tomate/,"🍅"],[/maca/,"🍎"],[/limao|lima\b/,"🍋"],[/banana/,"🍌"],[/melancia/,"🍉"],[/melao/,"🍈"],[/uva/,"🍇"],[/laranja|tangerina|mexerica|ponkan/,"🍊"],[/morang/,"🍓"],[/abacaxi/,"🍍"],[/mamao|papaya/,MAMAO_SVG],[/manga/,"🥭"],[/pera\b/,"🍐"],[/pessego|nectarina|damasco/,"🍑"],[/cereja/,"🍒"],[/kiwi/,"🥝"],[/coco/,"🥥"],[/abacate/,"🥑"],[/legume|batata|inhame|mandioca|aipim/,"🥔"],[/cenoura/,"🥕"],[/milho/,"🌽"],[/pepino|abobrinha|chuchu/,"🥒"],[/brocol|couve flor/,"🥦"],[/alho/,"🧄"],[/cebola/,"🧅"],[/berinjela/,"🍆"],[/pimentao/,"🫑"],[/pimenta/,"🌶️"],[/cogumelo|champignon/,"🍄"],[/abobora/,"🎃"],[/beterraba/,"🟣"],[/tropical/,"🌴"],[/verdura|folha|alface|couve|rucula|espinafre|repolho|agriao|salsa|cheiro|erva|coentro|cebolinha|hortela/,"🥬"]];
// pacote fechado (ex.: «Tahiti 1kg», «pct 500g», «bandeja»): selo no canto do balão
function pkTag(n) { const s = String(n || ""), m = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|g)\b/i);
  if (m) return `<span class="pk">📦 ${m[1].replace(".", ",")}${m[2].toLowerCase()}</span>`;
  return /\b(pacote|pct|bandeja|saco|caixa|embalad[oa]s?|unid(ade)?s?)\b/i.test(s) ? '<span class="pk">📦</span>' : ""; }
// v882: desenhos das bancas (pelo nome do balão) e troca única dos nomes antigos
const BQ_SLOTS = { tropical: [/banana/, /abacaxi/, /manga/], melao: [/melao/, /melancia/, /melao/], meloes: [/melao/, /melancia/, /melao/], exoticos: [/kiwi/, /pitaya|pera|uva/, /coco/], tomate: [/tomate/, /tomate/, /tomate/], tomates: [/tomate/, /tomate/, /tomate/], legumes: [/tomate/, /pimentao|abobrinha|abobora|berinjela/, /pepino|chuchu/], raizes: [/batata/, /cenoura|beterraba|mandioca/, /cebola/], citricos: [/laranja/, /limao|limoes/, /lima\b|tangerina|mexerica|ponkan/], macas: [/maca/, /pera/, /uva/], verduras: [/alface/, /couve|brocolis/, /repolho|cheiro|rucula/] };
function bqFoto(ph) { const s = silPronto(ph); return { src: s, cl: s !== ph ? " sil" : (silPend.has(ph) ? " silw" : "") }; }   // v989: foto recortada (sem fundo/círculo); enquanto o recorte não fica pronto fica invisível e silPatch() troca depois
function bqFotos(w, itens) {   // v988: fotos que já existem de cada item do atalho, no lugar dos emojis (esquerda, centro, direita); vazio = fica o emoji
  const sl = BQ_SLOTS[norm(String(w || "")).trim()]; if (!sl || !Array.isArray(itens)) return [null, null, null];
  const com = itens.map(o => ({ n: norm(String(o.n || "")), f: balFoto(o.n) })).filter(o => o.f), usado = new Set(), out = [null, null, null];
  sl.forEach((re, i) => { const o = com.find(x => re.test(x.n) && !usado.has(x.f)); if (o) { usado.add(o.f); out[i] = o.f; } });
  out.forEach((v, i) => { if (!v) { const o = com.find(x => !usado.has(x.f)); if (o) { usado.add(o.f); out[i] = o.f; } } });
  return out; }
function balBanca(w, itens) { const ft = bqFotos(w, itens), e = (a, b, c) => { const m = [a, b, c].map((x, i) => ft[i] ? (() => { const q = bqFoto(ft[i]); return `<i class="bqf${i === 1 ? " bqc" : ""}${q.cl}"><img class="bi-img" src="${q.src}" alt="" decoding="async"></i>`; })() : `<i>${x}</i>`); return `<span class="bi bq">${m[0]}${m[2]}${m[1]}</span>`; }, pitaya = '<svg width="1em" height="1em" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5l3 5 6-3-2 7 5 3-5 2c0 7-3 10-7 10s-7-3-7-10l-5-2 5-3-2-7 6 3z" fill="#e0297e"/><path d="M6 7l3 7M26 7l-3 7M16 5v7M4 17l6 1M28 17l-6 1" stroke="#7cbf4a" stroke-width="2" stroke-linecap="round"/></svg>';
  switch (norm(String(w || "")).trim()) { case "macas": return e("🍎", "🍐", "🍇"); case "verduras": return e("🥬", "🥦", "🥬"); case "tropical": return e("🍌", "🍍", "🥭"); case "melao": case "meloes": return e("🍈", "🍉", "🍈"); case "exoticos": return e("🥝", pitaya, "🥥"); case "tomate": case "tomates": return e("🍅", "🍅", "🍅"); case "legumes": return e("🍅", "🫑", "🥒"); case "raizes": return e("🥔", "🥕", "🧅"); case "citricos": return e("🍊", "🍋", "🍋‍🟩"); }
  return ""; }
// v884: os nomes antigos viram os das bancas direto na tela e no editor, sem depender da nuvem
function balNome(w) { const N = { "banana": "Tropical", "bananas": "Tropical", "pera": "Exóticos", "pera willians": "Exóticos", "pera williams": "Exóticos", "cebola": "Raízes", "limao": "Cítricos", "limoes": "Cítricos", "limao taiti": "Cítricos" };
  return N[norm(String(w || "")).replace(/\s+/g, " ")] || w; }
function balIcoTop(w, itens) { const q = balBanca(w, itens); if (q) return q; if (balFoto(w)) return balIco(w); return norm(String(w || "")) === "tomate" ? `<span class="bi">🍅</span>` : balIco(w); }   // balão Tomate: ícone de tomate
function balIco(w, fb, soft) { const ph = balFoto(w) || (fb ? balFoto(fb) : ""); if (ph) { const s = silPronto(ph), sl = s !== ph, sw = !sl && silEspera(ph); return `<span class="bi bf${sl ? " sil" : ""}${sw ? " silw" : ""}"><img class="bi-img" src="${s}" alt="" decoding="async"></span>`; }
  const n = norm(String(w || "")); for (const [re, e] of BICO) if (re.test(n)) return `<span class="bi">${e}</span>`;
  if (fb) return balIco(fb);
  if (soft) return "";
  const q = balBanca(w); if (q) return q;
  return `<span class="bi bl">${esc((String(w || "?").trim().charAt(0) || "?").toUpperCase())}</span>`; }
// atalhos (balões) da aba de baixo: o que o Admin deixa aqui vale para todos os aparelhos (sh_cfg/atalhos)
function dBalSave(c) { if (c && SETOR === "FLV") c = c.map(b => ({ ...b, g: 7 })); store.set("validamais-dbal", c || null); if (db) V.setDoc(V.doc(db, "sh_cfg", "atalhos"), { l: c || [], em: Date.now() }).catch(e => { console.warn(e); toast("Atalhos salvos só neste aparelho (a nuvem recusou)."); }); }
function dBalCfg(){ const v=store.get("validamais-dbal",null); return Array.isArray(v)&&v.length&&(SETOR!=="FLV"||v.some(b=>b.g===7))?v.map(b=>({...b,w:balNome(b.w)})):null; }
function dBalEnsure(){ let c=dBalCfg(); if(c) return c; const a=$("dTop6")._auto||[]; c=a.map(f=>({g:7,w:dTitle(f.w),v:f.list.map(o=>({n:o.n,c:o.c||"",u:o.u||"kg"}))})); store.set("validamais-dbal",c); return c; }
let dbIdx=-1, dbDraft=null;
function dBalOpen(i){ const c=dBalEnsure(); dbIdx=i; dbDraft=i>=0?JSON.parse(JSON.stringify(c[i])):{w:"",v:[]};
  $("dbTit").textContent=i>=0?"Editar balão":"Novo balão"; $("dbNome").value=dbDraft.w; $("dbBusca").value=""; $("dbSug").innerHTML=""; $("dbExcluir").style.display=i>=0?"":"none"; dbRender(); dbMvUpd(); $("dBalModal").classList.remove("hidden"); }
function dbRender(){ $("dbTipos").innerHTML=dbDraft.v.length?dbDraft.v.map((o,x)=>`<span class="ch">${esc(dBase(o.n))}<button type="button" data-dx="${x}" aria-label="Remover">✕</button></span>`).join(""):'<small style="color:var(--mut)">Nenhum tipo ainda. Busque abaixo para adicionar.</small>'; }
function dbSug(){ const q=norm($("dbBusca").value.trim()); if(!q){ $("dbSug").innerHTML=""; return; } const seen=new Set(), out=[];
  for(const p of products){ if(!p||!p.name) continue; const nk=norm(dBase(p.name)); if(seen.has(nk)||!nk.includes(q)) continue; if(dbDraft.v.some(o=>norm(dBase(o.n))===nk)) continue; seen.add(nk); out.push(p); if(out.length>=6) break; }
  $("dbSug").innerHTML=out.map((p,x)=>`<button type="button" data-sx="${esc(p.name)}">${esc(dBase(p.name))}</button>`).join("")+`<button type="button" data-sfree="1">＋ Adicionar "${esc($("dbBusca").value.trim())}"</button>`; }
$("dbBusca").oninput=dbSug;
$("dbSug").onclick=e=>{ const b=e.target.closest("button"); if(!b) return; let n;
  if(b.dataset.sx) n=b.dataset.sx; else if(b.dataset.sfree) n=$("dbBusca").value.trim().toUpperCase(); if(!n) return;
  const p=products.find(x=>x.name===n); dbDraft.v.push({n,c:(p&&p.codigo_doacao)||"",u:unitOf(n)});
  if(!$("dbNome").value.trim()) $("dbNome").value=dTitle(dBase(n).split(/\s+/)[0]);
  $("dbBusca").value=""; $("dbSug").innerHTML=""; dbRender(); };
$("dbTipos").onclick=e=>{ const b=e.target.closest("[data-dx]"); if(!b) return; dbDraft.v.splice(Number(b.dataset.dx),1); dbRender(); };
function dbMvUpd(){ const c=dBalCfg()||[]; $("dbMv").style.display=dbIdx>=0?"":"none"; $("dbEsq").disabled=!(dbIdx>0); $("dbDir").disabled=!(dbIdx>=0&&dbIdx<c.length-1); }
function dbMove(d){ const c=dBalEnsure(), j=dbIdx+d; if(dbIdx<0||j<0||j>=c.length) return; [c[dbIdx],c[j]]=[c[j],c[dbIdx]]; dBalSave(c); dbIdx=j; dbMvUpd(); dTop6Render(); }
$("dbEsq").onclick=()=>dbMove(-1); $("dbDir").onclick=()=>dbMove(1);
function dbClose(){ $("dBalModal").classList.add("hidden"); }
$("dbX").onclick=dbClose;
$("dbSalvar").onclick=()=>{ const w=$("dbNome").value.trim().slice(0,24); if(!w) return toast("Dê um nome ao balão."); if(!dbDraft.v.length) return toast("Adicione pelo menos um tipo."); dbDraft.w=w;
  const c=dBalEnsure(); if(dbIdx>=0) c[dbIdx]=dbDraft; else c.push(dbDraft); dBalSave(c.slice(0,9)); dbClose(); dTop6Render(); };
$("dbExcluir").onclick=()=>{ const c=dBalEnsure(); if(dbIdx<0) return; const rem=c.splice(dbIdx,1)[0]; dBalSave(c.length?c:null); dbClose(); dTop6Render(); toast(`Balão "${rem.w}" excluído.`); };
$("dBalCol").onclick=()=>{ store.set("validamais-dcol",!store.get("validamais-dcol",false)); dTop6Render(); };
$("dT6L").onclick=()=>{ if(window.dEditBal||$("dTop6")._open>=0) return; $("dBalCol").onclick(); };   // tocar no título recolhe/mostra os atalhos
$("dT6L").onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); $("dT6L").onclick(); } };
$("dBalEdit").onclick=()=>{ window.dEditBal=!window.dEditBal; $("dTop6")._open=-1; dTop6Render(); };
$("dBalAuto").onclick=()=>{ if(!confirm("Voltar aos atalhos automáticos? Os seus atalhos serão apagados.")) return; dBalSave(null); dTop6Render(); };
function dFinOpen(){ if(!don.itens.length) return toast("Nada lançado ainda."); const nomes=[...don.itens].map(i=>esc(i.nome.replace(/\s+(kg|un)$/i,""))).join(" · ");
  $("dFinBody").innerHTML=`<div class="ft"><span>Itens</span><b>${don.itens.length}</b></div><div class="ft"><span>Total</span><b>${[sumU("kg")>0?fq(sumU("kg"))+" kg":"",sumU("un")>0?fq(sumU("un"))+" un":""].filter(Boolean).join(" + ")}</b></div>${don.comecou && !don.cont ? `<div class="ft"><span>Início</span><b>${dHora(don.comecou)}</b></div><div class="ft"><span>Duração</span><b>${dDur(Date.now() - don.comecou)}</b></div>` : ""}<div class="ft" style="font-weight:600;font-size:13px">${nomes}</div>`;
  $("dFinSheet").classList.remove("hidden"); }
function dFinClose(){ $("dFinSheet").classList.add("hidden"); }
$("dStrip").onclick=dFinOpen; $("dStrip").onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); dFinOpen(); } };
$("dFinX").onclick=dFinClose;
$("dFinOk").onclick=()=>{ dFinClose(); $("dFinalizar").click(); };
$("dFinLimpar").onclick=()=>{ dFinClose(); $("dLimpar").click(); };
function dView(v){ const e=$("donaEntrada"); if(!e) return; e.dataset.dview=v; if(v==="pick"){ if(window.npClose) window.npClose(); window.scrollTo({top:0}); } }
$("dAddItem").onclick=()=>{ dView("pick"); setTimeout(()=>{ try{ $("dBusca").focus({preventScroll:true}); }catch(e){} },60); };
$("dBarScan").onclick=()=>$("fab").click();
$("dVoltar").onclick=()=>dView("lista");
$("dTrocar").onclick=()=>{ dSel=""; dCodSel=""; $("dPeso").value=""; if(window.npClose) window.npClose(); renderDon(); };
["dScan","dEan"].forEach(id=>$(id).addEventListener("click",()=>dView("lista"),true));

// ---------- efeito ao lançar: chuva da própria fruta + contador + anel de luz ----------
const DFX_EMO = [[/tomate/,"🍅"],[/banana/,"🍌"],[/lim[aã]o/,"🍋"],[/manga/,"🥭"],[/pimentao|pimenta/,"🫑"],[/pepino/,"🥒"],[/cebola/,"🧅"],[/batata/,"🥔"],[/berinjela/,"🍆"],[/mam[aã]o/,"🍈"],[/abacaxi/,"🍍"],[/uva/,"🍇"],[/laranja|tangerina|mexerica|ponkan/,"🍊"],[/ma[cç]a/,"🍎"],[/pera/,"🍐"],[/morango/,"🍓"],[/melancia/,"🍉"],[/melao/,"🍈"],[/abacate/,"🥑"],[/cenoura/,"🥕"],[/milho/,"🌽"],[/alho/,"🧄"],[/alface|couve|rucula|agriao|repolho|brocolis|espinafre|cheiro|salsa|coentro/,"🥬"],[/abobora|moranga|jilo|chuchu|vagem|quiabo|abobrinha/,"🥒"],[/coco/,"🥥"],[/kiwi/,"🥝"],[/pessego|nectarina|ameixa/,"🍑"],[/cereja/,"🍒"]];
function dFxEmoji(nome){ const n = norm(nome || ""); for (const [r, e] of DFX_EMO) if (r.test(n)) return e; return "✨"; }
function dFx(key) {
  try {
    const row = document.querySelector(".ditem.novo"); if (!row) return;
    const it = don.itens.find(i => i.key === key), num = row.querySelector(".cnum"); if (!it || !num) return;
    try { if (navigator.vibrate) navigator.vibrate([18, 40, 18, 40, 30]); } catch (_) {}
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // número sobe de zero até o valor e dá um "pop"
    const v = Number(num.dataset.v), t0 = performance.now(), D = 750;
    if (isFinite(v) && v > 0) {
      const step = now => { const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); num.textContent = p >= 1 ? fq(v) : fq(Math.round(v * e * 10) / 10); if (p < 1 && num.isConnected) requestAnimationFrame(step); };
      num.classList.add("pop"); requestAnimationFrame(step);
    }
    // origem das partículas: o número, dentro da própria linha (acompanha a rolagem)
    const rr = row.getBoundingClientRect(), nr = num.getBoundingClientRect();
    const ox = nr.left - rr.left + nr.width / 2, oy = nr.top - rr.top + nr.height / 2;
    const ring = document.createElement("div"); ring.className = "dfx ring"; ring.style.cssText = `left:${ox - 14}px;top:${oy - 14}px;width:28px;height:28px`;
    row.appendChild(ring); ring.animate([{ transform: "scale(.4)", opacity: .95 }, { transform: "scale(5.5)", opacity: 0 }], { duration: 700, easing: "ease-out" }).onfinish = () => ring.remove();
    const emo = dFxEmoji(it.nome), N = 16;
    for (let k = 0; k < N; k++) {
      const s = document.createElement("div"); s.className = "dfx"; s.textContent = k % 4 === 3 ? "✨" : emo;
      const sz = 16 + Math.random() * 14; s.style.cssText = `left:${ox - sz / 2}px;top:${oy - sz / 2}px;font-size:${sz}px`; row.appendChild(s);
      const ang = (-Math.PI / 2) + (Math.random() - .5) * Math.PI * 1.5, dist = 70 + Math.random() * 120, dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist, fall = 90 + Math.random() * 90, rot = (Math.random() - .5) * 540;
      s.animate([{ transform: "translate(0,0) scale(.3) rotate(0)", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(1.1) rotate(${rot * .5}deg)`, opacity: 1, offset: .45 }, { transform: `translate(${dx * 1.15}px,${dy + fall}px) scale(.8) rotate(${rot}deg)`, opacity: 0 }], { duration: 1050 + Math.random() * 450, easing: "cubic-bezier(.2,.7,.4,1)", delay: Math.random() * 120 }).onfinish = () => s.remove();
    }
  } catch (e) { console.error(e); }
}
const dIco = n => { const h = balIco(n, null, true); return h ? `<span class="di">${h}</span>` : ""; };   // ícone da fruta na linha lançada
function dNovoMark(key){ window.dNovo=key; window.dBurn=key; window.dLastKey=key; clearTimeout(window.dNovoT); window.dNovoT=setTimeout(()=>{ window.dNovo=""; const n=document.querySelector(".ditem.novo"); if(n) n.classList.remove("novo"); },2600); setTimeout(()=>{ const n=document.querySelector(".ditem.novo"); if(n && !romAberta()) n.scrollIntoView({block:"center",behavior:"smooth"}); },450); }
function addDon(nome, unidade, qtd, cod = "", bar = "", meta = null) {
  if (romAberta()) return addToRom(nome, unidade, qtd, cod, bar);
  qtd = Math.round(qtd * 1000) / 1000; if (!(qtd > 0)) return 0; buzz();
  const key = norm(nome) + "|" + unidade; let it = don.itens.find(i => i.key === key);
  if (it) { it.qtd = Math.round((it.qtd + qtd) * 1000) / 1000; it.lanc++; } else { it = { key, nome: nome.trim().slice(0, 60), unidade, qtd, lanc: 1 }; don.itens.push(it); if (!don.comecou && !don.cont) don.comecou = Date.now(); }
  if (bar && !it.bar) it.bar = bar;
  if (meta) { if (meta.sem) it.sem = (it.sem || 0) + 1; else if (meta.tara) { it.cx = (it.cx || 0) + 1; it.tv = it.tv || {}; it.tv[meta.tara] = (it.tv[meta.tara] || 0) + 1; it.tara = Math.round(((it.tara || 0) + meta.tara) * 1000) / 1000; } }
  const pr = products.find(x => norm(x.name) === norm(nome)); it.cod =it.cod || cod || (pr && (pr.codigo_doacao || pr.barcode || pr.codigo_balanca)) || "";
  dNovoMark(it.key); store.set(DK, don); renderDon(); return it.qtd;
}
const isScale = c => /^2\d{12}$/.test(c) || /^2\d{11}$/.test(c) || /^02\d{11}$/.test(c);   // EAN-13 de balança, ou UPC-A de 12 dígitos (etiqueta PRIX), às vezes lido com um 0 na frente
function parseScale(code) {
  if (/^02\d{11}$/.test(code)) code = code.slice(1);
  if (/^2\d{11}$/.test(code)) {                    // UPC-A (PRIX): 2 + item (5) + valor (5) + dígito verificador. O valor é o PREÇO total em centavos
    const v = Number(code.slice(6, 11)), peso = (C.balanca || {}).upcValor === "peso";
    return { item: code.slice(1, 6).padStart(6, "0"), kg: peso ? v / 1000 : 0, total: peso ? 0 : v / 100 };
  }
  const b = C.balanca || {}, cd = b.codigoDigitos ?? 6, vd = b.valorDigitos ?? 5, div = b.divisor ?? 1000;
  return { item: code.slice(1, 1 + cd), kg: Number(code.slice(1 + cd, 1 + cd + vd)) / div, total: 0 };
}
window.vmScale = { is: isScale, parse: parseScale };

// ---------- etiqueta PRIX: peso a partir do preço total ----------
const PKK = "validamais-precokg", brl = v => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let pkResolve = null, pkTotal = 0, pkNome = "";
const precoKg = n => Number((store.get(PKK, {})[norm(n)] || {}).p) || 0;
window.vmPk = { get: n => precoKg(n), set: (n, p) => { const m = store.get(PKK, {}); m[norm(n)] = { p: Math.round(p * 100) / 100, em: Date.now() }; store.set(PKK, m); } };
function askPeso(nome, total) {                        // devolve { kg, nota } ou null se cancelar
  const pk = precoKg(nome);
  if (pk > 0) { const kg = Math.round(total / pk * 1000) / 1000; if (kg > 0) return Promise.resolve({ kg, nota: ` (R$ ${brl(total)} ÷ R$ ${brl(pk)}/kg)` }); }
  return new Promise(res => {
    pkResolve = res; pkTotal = total; pkNome = nome;
    $("pkNome").textContent = nome; $("pkInfo").textContent = `Etiqueta com total de R$ ${brl(total)}. Digite o peso que está na etiqueta (PESO). O app guarda o preço do kg e, nas próximas, calcula o peso sozinho.`;
    $("pkPeso").value = ""; $("pkModal").classList.remove("hidden"); setTimeout(() => $("pkPeso").focus(), 80);
  });
}
function pkDone(ok) {
  const res = pkResolve; if (!res) return;
  if (ok) { const kg = Number(String($("pkPeso").value).replace(",", ".")); if (!(kg > 0) || kg > 999) return toast("Digite o peso em kg, como está na etiqueta.");
    const p = Math.round(pkTotal / kg * 100) / 100, m = store.get(PKK, {}); m[norm(pkNome)] = { p, em: Date.now() }; store.set(PKK, m);
    pkResolve = null; $("pkModal").classList.add("hidden"); if (window.npClose) window.npClose(); res({ kg: Math.round(kg * 1000) / 1000, nota: ` (preço do kg guardado: R$ ${brl(p)})` }); }
  else { pkResolve = null; $("pkModal").classList.add("hidden"); if (window.npClose) window.npClose(); res(null); }
}
$("pkOk").onclick = () => pkDone(true); $("pkCancel").onclick = $("pkClose").onclick = () => pkDone(false);
async function donationScan(code) {          // pausa a leitura enquanto processa (a câmera contínua pesava o aparelho)
  const s = scanner; let pausou = false;
  try { if (s && !(Date.now() - lastScan.t < 2500 && code === lastScan.c)) { s.pause(false); pausou = true; } } catch {}
  try { return await donationScanRun(code); }
  finally { if (pausou) { setTimeout(() => { try { if (scanner === s) s.resume(); } catch {} }, 350); } }
}
async function donationScanRun(code) {
  const now = Date.now(); if (code === lastScan.c && now - lastScan.t < 2500) return;   // ignora leitura repetida do mesmo código
  lastScan = { c: code, t: now };
  if (nrResolve || qtResolve || pkResolve) return;   // há um cadastro ou uma pergunta aberta
  const names = store.get(NK, {}); let key, unidade, qtd, regd = null, donCod = "", precoTot = 0, notaPeso = "";
  if (isScale(code)) { const s = parseScale(code); key = "B" + s.item; unidade = "kg"; qtd = s.kg; precoTot = s.total || 0;
    if (!(qtd > 0) && !(precoTot > 0)) { sinal("erro"); toast("Etiqueta de balança sem peso legível. Ajuste a configuração 'balanca' no config.js."); return; } }
  else { key = code; unidade = "un"; qtd = 1; }
  let nome = (unidade === "un" && (products.find(p => p.barcode === code) || {}).name) || (unidade === "kg" && (products.find(p => pluIgual(p, Number(key.slice(1)))) || {}).name) || names[key];
  sinal(nome ? "ok" : "novo");
  if (nome && products.length && !adopted.has(key)) { adopted.add(key);       // nome que só existia neste aparelho passa para o cadastro compartilhado
    const inBase = unidade === "kg" ? products.some(p => pluIgual(p, Number(key.slice(1)))) : products.some(p => p.barcode === code);
    if (!inBase) registerProduct({ name: nome, barcode: unidade === "kg" ? "" : code, codigo_balanca: unidade === "kg" ? String(Number(key.slice(1))) : "" }); }
  if (!nome) { const sc = unidade === "kg", plu = sc ? String(Number(key.slice(1))) : "", r = await askNewProduct(code, sc, plu, true);
    if (!r) { lastScan.t = Date.now(); return; }
    regd = registerProduct({ name: r.nome, barcode: sc ? "" : code, codigo_balanca: plu, codigo_doacao: r.don || "" });
    nome = r.nome; names[key] = nome; store.set(NK, names); }
  const scaleLbl = isScale(code); if (unidade === "kg" && unitOf(nome) === "un") { unidade = "un"; qtd = 1; precoTot = 0; }
  if (precoTot > 0) {                                  // etiqueta PRIX traz o preço total: peso = total ÷ preço do kg
    const r = await askPeso(nome, precoTot); if (!r) { lastScan.t = Date.now(); return; } qtd = r.kg; notaPeso = r.nota; }
  if (unidade === "un" && !scaleLbl) {
    const prod = regd || products.find(p => p.barcode === code) || products.find(p => norm(p.name || "") === norm(nome));
    const r = await askQty(nome, prod, code); if (!r) { lastScan.t = Date.now(); return; } qtd = r.q; donCod = r.cod; }   // item por unidade: informa a quantidade em vez de bipar várias vezes
  const romAbertaAntes = romAberta();
  // item bipado por código de barras: no relatório e na lista fica o código de balança (PLU) do cadastro; sem PLU, mantém o código antigo
  const prodPlu = (!scaleLbl && unidade === "un") ? (regd || products.find(p => p.barcode === code) || products.find(p => norm(p.name || "") === norm(nome)) || {}) : {};
  const plu = prodPlu.codigo_balanca ? String(Number(prodPlu.codigo_balanca)) : "";
  addDon(nome, unidade, qtd, (!scaleLbl && unidade === "un") ? (plu || donCod || code) : "", (!scaleLbl && unidade === "un") ? code : "");
  lastScan.t = Date.now();
}
// pesagem manual
// ---------- TARA: padrão 2 kg, dá para pesar sem TARA ----------
var taraOn;   // undefined ou true = com caixa; false = sem caixa (volta a "com caixa" após cada lançamento)
function taraKg() { var v = Number((store.get("validamais-tara", {}) || {}).kg); return isFinite(v) && v >= 0 && v < 50 ? v : 2; }
// v664: botões de TARA fixos: 2, 4 e 6 kg (a pedido do Renato); o lápis continua para outro valor
const TARA_USO_K = "validamais-tara-uso";
function taraTop() { return [2, 4, 6]; }
function taraUsa(v) { const u = store.get(TARA_USO_K, {}) || {}, k = String(Math.round(v * 1000) / 1000); u[k] = (Number(u[k]) || 0) + 1; store.set(TARA_USO_K, u); }
function taraRefresh() {
  var row = $("dTara"); if (!row) return;
  var tem = dUnit === "kg"; row.classList.toggle("hidden", !tem); if (!tem) return;   // v661: com a TARA desligada (0) a linha continua aparecendo, para dar para ligar de novo
  var off = taraKg() <= 0, on = !off && taraOn !== false, b = $("tCx"); b.disabled = off;
  b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
  b.textContent = "TARA";   // v665: só o rótulo «TARA» + os três balões; tocar no balão já ligado = pesar sem TARA
  var op = $("tOpc"); if (op) op.innerHTML = taraTop().map(function (v) { return '<button type="button" class="tpc' + (v === taraKg() && on ? " on" : "") + '" data-tara="' + v + '" aria-pressed="' + (v === taraKg() && on) + '" aria-label="TARA de ' + fq(v) + ' kg">' + fq(v) + ' kg</button>'; }).join("");
  var raw = Number(String($("dPeso").value || "").replace(",", ".")), el = $("dLiq"), bad = false, t = "";
  if (off) t = "TARA desligada · toque num valor para ligar";
  else if (raw > 0) { if (on) { var l = raw - taraKg(); bad = l <= 0; t = "Balança " + fq(raw) + " → líquido " + (bad ? "—" : fq(l) + " kg"); } else t = "Sem desconto: " + fq(raw) + " kg"; }
  else t = on ? "Digite o peso da balança" : "Sem TARA · toque no valor para voltar";
  el.textContent = t; el.classList.toggle("bad", bad);
}
window.taraRefresh = taraRefresh;
$("tCx").onclick = () => { taraOn = taraOn === false; taraRefresh(); };
$("tOpc").onclick = e => { const b = e.target.closest("[data-tara]"); if (!b) return; const v = Number(b.dataset.tara); if (!(v > 0 && v < 50)) return; if (v === taraKg() && taraOn !== false) { taraOn = false; taraRefresh(); toast("Sem TARA neste lançamento"); return; } store.set("validamais-tara", { kg: v }); taraOn = true; taraRefresh(); toast("TARA: " + fq(v) + " kg"); };
$("tEdit").onclick = () => {
  const r = prompt("Peso da TARA (caixa vazia), em kg (0 desliga):", String(taraKg()).replace(".", ","));
  if (r === null) return; const n = Number(String(r).replace(",", ".").trim());
  if (!(n >= 0 && n < 50)) return toast("Valor inválido.");
  store.set("validamais-tara", { kg: Math.round(n * 1000) / 1000 }); taraRefresh(); toast(n > 0 ? "TARA: " + fq(n) + " kg" : "TARA desligada.");
};
function renderKey() {
  $("dNome").textContent = dSel || "Pesquise o produto"; $("dNow").classList.toggle("vazio", !dSel);
  const it = dSel && don.itens.find(i => i.key === norm(dSel) + "|" + dUnit);
  const plus = lastAdd && lastAdd.k === norm(dSel) + "|" + dUnit && Date.now() - lastAdd.t < 2500 ? `<i class="plus">+${fq(lastAdd.q)}</i>` : "";
  $("dSelInfo").innerHTML = !dSel ? "" : it ? `<b>${plus}${fq(it.qtd)} ${esc(it.unidade)}</b>${it.lanc} lançamento${it.lanc > 1 ? "s" : ""}` : `<b>0 ${dUnit}</b>ainda não lançado`;
  taraRefresh();
}
const DEFN = ["Mamão", "Banana", "Tomate", "Pão Francês", "Laranja", "Batata", "Cebola", "Maçã", "Cenoura", "Alface"];
function dSuggest() {
  const raw = $("dBusca").value.trim(), q = norm(raw); if (!q) { $("dSug").innerHTML = ""; return; }
  const byCode = products.filter(p => p.codigo_doacao && String(p.codigo_doacao).toLowerCase() === q).map(p => p.name);
  const names = [...new Set([...products.map(p => p.name), ...(C.doacaoAtalhos || DEFN)])].filter(n => norm(n).includes(q) && !byCode.includes(n)).slice(0, 6);
  const list = [...new Set([...byCode, ...names])], exact = list.some(n => norm(n) === q);
  $("dSug").innerHTML = list.map(n => `<button type="button" data-sel="${esc(n)}">${balIco(n, null, true)}${esc(n)}</button>`).join("") +
    (exact ? "" : `<button type="button" data-sel="${esc(raw.slice(0, 60))}">＋ Usar «${esc(raw.slice(0, 60))}» como novo produto</button>`);
}
$("dBusca").oninput = dSuggest;
$("dBusca").onkeydown = e => { if (e.key === "Enter") { const b = $("dSug").querySelector("[data-sel]"); if (b) b.click(); } };
$("dSug").onclick = e => { const b = e.target.closest("[data-sel]"); if (b) selectProd(b.dataset.sel); };
const ehUn = n => /^abacaxi|\bunid(ade)?s?\b|\bun\b/.test(norm(n));   // nome que já diz «unidade» é vendido por unidade
const unitOf = n => store.get(UK, {})[norm(n)] || (ehUn(n) ? "un" : "kg");
const uDe = o => store.get(UK, {})[norm(o.n)] || (ehUn(o.n) ? "un" : o.u);
function setUnit(u, save) { dUnit = u; $("uKg").classList.toggle("sel", u === "kg"); $("uUn").classList.toggle("sel", u === "un");
  $("dPeso").placeholder = u === "un" ? "unidades (ex.: 3)" : "kg (ex.: 2,5)"; $("dPeso").toggleAttribute("data-np-int", u === "un");
  if (save && dSel) { const m = store.get(UK, {}); m[norm(dSel)] = u; store.set(UK, m); } renderKey(); }
let dUnit = "kg", lastAdd = null, addTimer = null; $("uKg").onclick = () => setUnit("kg", true); $("uUn").onclick = () => setUnit("un", true);
// atalhos padrão: só servem de sugestão para os balões enquanto ainda não há histórico de doações
const QK = "validamais-atalhos";
const QDEF = () => ["Chuchu", "Batata", "Abacaxi", "Banana", "Tomate", "Cebola", "Cenoura", "Mamão", "Laranja", "Maçã", "Limão", "Alface", "Pepino", "Pimentão", "Abobrinha", "Melão"].map(n => ({ n, c: "", u: /^abacaxi/i.test(n) ? "un" : "kg" }));
const shortcuts = (() => { const v = store.get(QK, null); return Array.isArray(v) && v.length ? v : QDEF(); })()
  .sort((a, b) => a.n.localeCompare(b.n, "pt-BR", { sensitivity: "base" }));
let dCodSel = "";
const prodFor = l => { const q = norm(l); return products.find(p => norm(p.name || "").startsWith(q)) || products.find(p => norm(p.name || "").includes(q)); };
function selectProd(n, code, unit) { dView("lista"); dSel = n; dCodSel = code || ""; setUnit(unit || unitOf(n), false); $("dCod").value = code || (products.find(x => norm(x.name) === norm(n)) || {}).codigo_doacao || ""; $("dBusca").value = ""; $("dSug").innerHTML = ""; renderDon(); $("dPeso").focus({ preventScroll: true }); }
$("dCodSave").onclick = () => { if (!dSel) return toast("Pesquise o produto primeiro."); const pr = products.find(x => norm(x.name) === norm(dSel)) || { name: dSel };
  const v = saveCode(pr, "codigo_doacao", $("dCod").value); if (v !== null) $("dCod").value = v; };
// aviso de quantidade fora do normal: aprende o usual de cada produto (por lançamento)
const DSTAT = "valida_dstat";
const dStatKey = (n, u) => norm(n) + "|" + u;
function dStatLearn(n, u, q) { const s = store.get(DSTAT, {}), k = dStatKey(n, u), o = s[k] || { n: 0, sum: 0, max: 0 };
  o.n++; o.sum += q; o.max = Math.max(o.max, q); s[k] = o; store.set(DSTAT, s); }
// diálogo no tema do app (substitui o confirm() do navegador)
function askConfirm({ icon = "⚠️", title, big, bigUnit, text, sub, ok = "Confirmar", cancel = "Cancelar", alt = "", motivos = null, motivo = "", okMap = null, subtitle = "" }) {   // alt: terceira opção (devolve "alt")
  return new Promise(res => {
    if (window.npClose) window.npClose();
    const bg = document.createElement("div"); bg.className = "askbg";
    bg.innerHTML = `<div class="ask" role="alertdialog" aria-modal="true"><div class="ai">${icon}</div><h3>${esc(title)}</h3>` +
      (big ? `<div class="big">${esc(big)} <small>${esc(bigUnit || "")}</small></div>` : "") +
      (text ? `<p><b>${esc(text)}</b></p>` : "") + (subtitle ? `<p class="asub">${esc(subtitle)}</p>` : "") + (motivos ? `<div class="amot" role="radiogroup" aria-label="Motivo">${motivos.map(m => `<button type="button" data-m="${esc(m)}" class="${m === motivo ? "on" : ""}">${esc(m)}</button>`).join("")}</div>` : "") + (sub ? `<p>${esc(sub)}</p>` : "") +
      `<div class="arow"><button type="button" data-a="0">${esc(cancel)}</button><button type="button" class="ok" data-a="1">${esc(ok)}</button></div>` + (alt ? `<button type="button" class="askalt" data-a="2">${esc(alt)}</button>` : "") + `</div>`;
    window.vmMotivo = motivo; const done = v => { bg.remove(); res(v); };
    bg.onclick = e => { const mb = e.target.closest("[data-m]"); if (mb) { window.vmMotivo = mb.dataset.m; bg.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === mb)); if (okMap) bg.querySelector(".ok").textContent = okMap[mb.dataset.m] || ok; return; } const b = e.target.closest("[data-a]"); if (b) done(b.dataset.a === "2" ? "alt" : b.dataset.a === "1"); else if (e.target === bg) done(null); };
    document.body.appendChild(bg); bg.querySelector(".ok").focus({ preventScroll: true });
  });
}
async function dOddOk(n, u, q) {
  const o = store.get(DSTAT, {})[dStatKey(n, u)], piso = u === "un" ? 24 : 10;   // abaixo do piso nunca avisa
  let lim = u === "un" ? 100 : 30;                                                 // sem histórico: teto fixo
  if (o && o.n >= 3) lim = Math.max(piso, (o.sum / o.n) * 3, o.max * 1.5);
  if (q <= lim) return true;
  return askConfirm({ title: "Quantidade acima do normal", big: fq(q), bigUnit: u, text: n,
    sub: o && o.n >= 3 ? `O usual é cerca de ${fq(o.sum / o.n)} ${u} por lançamento.` : "Confira se não faltou uma vírgula.",
    ok: "Está certo", cancel: "Corrigir" });
}
async function dPesoAdd() { let q = Number(($("dPeso").value || "").replace(",", "."));
  if (!dSel) return toast("Pesquise o produto."); if (!(q > 0)) return toast(dUnit === "un" ? "Digite a quantidade." : "Digite o peso em kg.");
  if (dUnit === "un") q = Math.round(q); if (!(q > 0)) return toast("Digite a quantidade.");
  let meta = null;
  if (dUnit === "kg" && taraKg() > 0) {
    const t = taraKg(); meta = { bruto: q, tara: 0, sem: false };
    if (taraOn === false) meta.sem = true;
    else if (q <= t) {
      const r = await askConfirm({ icon: "📦", title: "Menor que a TARA", big: fq(q), bigUnit: "kg", text: dSel, sub: `A TARA é de ${fq(t)} kg. Este peso é sem TARA?`, ok: "Sim, sem TARA", cancel: "Corrigir" });
      if (!r) return; meta.sem = true;
    } else { meta.tara = t; taraUsa(t); q = Math.round((q - t) * 1000) / 1000; }
  }
  if (!(await dOddOk(dSel, dUnit, q))) return;
  dStatLearn(dSel, dUnit, q);
  addDon(dSel, dUnit, q, dCodSel, "", meta);
  taraOn = true;   // sem aviso preto: a lista já mostra o item, o +peso e o total
  $("dPeso").value = ""; $("dPeso").blur(); if (window.npClose) window.npClose();
  dSel = ""; dCodSel = ""; $("dCod").value = ""; renderKey(); window.scrollTo({ top: 0, behavior: "smooth" }); }
$("dAdd").onclick = dPesoAdd; $("dPeso").onkeydown = e => { if (e.key === "Enter") dPesoAdd(); };
// editar a quantidade de um item já coletado (toque no "5 kg")
let dEditing = -1;
function dEditOpen(q) {
  const x = Number(q.dataset.edit), it = don.itens[x]; if (!it || q.classList.contains("editing")) return;
  if (dEditing >= 0) { dEditing = -1; renderDon(); q = $("dLista").querySelector(`[data-edit="${x}"]`); if (!q) return; }
  dEditing = x; q.classList.add("editing");
  q.innerHTML = `<input class="dedit" type="text" readonly inputmode="none" data-np${it.unidade === "un" ? " data-np-int" : ""} data-np-submit="#dEditOk" data-np-label="Salvar" value="${fq(it.qtd)}" aria-label="Quantidade de ${esc(it.nome)}"> <span>${esc(it.unidade)}</span>`;
  q.querySelector("input").focus({ preventScroll: true });
}
async function dEditSave() {
  const inp = $("dLista").querySelector(".dedit"), it = don.itens[dEditing]; dEditing = -1;
  if (inp && it) {
    const v = Math.round(parseFloat(String(inp.value).replace(",", ".")) * 1000) / 1000;
    if (v > 0 && v !== it.qtd && (await dOddOk(it.nome, it.unidade, v))) { it.qtd = v; store.set(DK, don); toast("Quantidade corrigida."); }
  }
  if (window.npClose) window.npClose(); renderDon();
}
$("dEditOk").onclick = dEditSave;
document.addEventListener("pointerdown", e => { if (dEditing >= 0 && !e.target.closest(".dq, #np")) { dEditing = -1; renderDon(); } }, true);
$("dLista").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-edit]")) { e.preventDefault(); dEditOpen(e.target); } });
$("dLista").onclick = e => { const q = e.target.closest("[data-edit]"); if (q) return dEditOpen(q); const b = e.target.closest("[data-drop]"); if (!b) return; const x = Number(b.dataset.drop), it = don.itens.splice(x, 1)[0];
  store.set(DK, don); renderDon();
  toast(`${it.nome} removido.`, "Desfazer", () => { if (!don.itens.some(z => z.key === it.key)) { don.itens.splice(Math.min(x, don.itens.length), 0, it); store.set(DK, don); renderDon(); toast(`${it.nome} voltou para a lista.`); } else toast("Esse produto já foi lançado de novo."); }); };
$("dLimpar").onclick = () => { if (don.cont) return contCancela(); if (don.itens.length && confirm("Apagar toda a lista da doação atual?")) { const antes = don; don = { itens: [], inicio: new Date().toISOString() }; store.set(DK, don); renderDon();
  toast("Lista da doação apagada.", "Desfazer", () => { if (!don.itens.length) { don = antes; store.set(DK, don); renderDon(); toast("Lista restaurada."); } else toast("Já existem itens novos na lista; não dá mais para restaurar."); }); } };
// romaneio
function romTop(d) {    // top 3 das 2 últimas semanas (14 dias) até a data desta doação (inclui ela mesma); por peso (kg), senão por quantidade
  const hd = store.get("validamais-doculto", {}), fim = d.data, ini = new Date(new Date(fim + "T12:00:00").getTime() - 13 * 864e5).toISOString().slice(0, 10);
  const kid = r => r._id || (typeof r.em === "number" ? String(r.em) : "");
  let recs = (db ? topDb : store.get(HK, [])).filter(r => r && r.data >= ini && r.data <= fim && !hd[kid(r)]);
  if (!recs.some(r => (d._id && r._id === d._id) || (d.em && r.em === d.em) || r === d)) recs = recs.concat([d]);   // a doação que está sendo enviada sempre conta
  const m = new Map(); recs.forEach(r => (r.itens || []).forEach(i => { const k = norm(String(i.nome).replace(/\s+(kg|un)$/i, "")) + "|" + i.unidade, o = m.get(k) || { nome: String(i.nome).replace(/\s+(kg|un)$/i, ""), unidade: i.unidade, qtd: 0 }; o.qtd += Number(i.qtd) || 0; m.set(k, o); }));
  const all = [...m.values()].filter(o => o.qtd > 0), kg = all.filter(o => o.unidade === "kg"), base = kg.length ? kg : all;
  return base.sort((a, b) => b.qtd - a.qtd).slice(0, 3).map((o, x) => ({ pos: x + 1, nome: o.nome, q: `${fq(o.qtd)} ${o.unidade}` }));
}
function romText(d) {   // texto para o WhatsApp + link da tela de conferência (toque risca o item)
  return ["DOAÇÃO FLV", `Data: ${dataBR(d.data)}`, `Loja: ${LOJA}`, "------------------------",
    ...d.itens.map(i => `[ ] ${i.cod || "-"} | ${i.nome} | ${fq(i.qtd)} ${i.unidade}`), "------------------------",
    `TOTAL: ${totTxt(d.totalKg, d.totalUn, d.itens.length)}`, "",
    "🏆 TOP 3 MAIS DOADOS · 2 SEMANAS", ...romTop(d).map(t => `${t.pos}º ${t.nome} — ${t.q}`), "",
    "👉 Toque no link para conferir e riscar os itens:", confUrl(d)].join("\n");
}
const romTitulo = d => `DOAÇÃO DE ${new Date(d.data + "T00:00:00").toLocaleDateString("pt-BR", { weekday: "long" }).toUpperCase()} ${dataBR(d.data)}`;
function romPdf(d) {    // PDF com coluna CONFERIDO (caixinhas vazias para marcar)
  const pdf = new V.jsPDF(); pdf.setFontSize(18); pdf.setFont("helvetica", "bold"); pdf.text(romTitulo(d), 14, 16);
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(10); pdf.text(`Loja: ${LOJA}`, 14, 23);
  pdf.setTextColor(22, 101, 52); pdf.textWithLink("Toque aqui para conferir e riscar os itens no celular", 14, 29, { url: confUrl(d) }); pdf.setTextColor(0);
  V.autoTable(pdf, { startY: 34, styles: { fontSize: 10, cellPadding: 2.5 }, headStyles: { fillColor: [22, 101, 52] }, footStyles: { fillColor: [226, 238, 229], textColor: [20, 83, 45] }, columnStyles: { 0: { cellWidth: 26 }, 1: { cellWidth: 12, halign: "center" } },
    head: [["CONFERIDO", "Nº", "CÓDIGO", "NOME", "QUANTIDADES"]], body: d.itens.map((i, x) => ["", String(x + 1), i.cod || "-", i.nome, `${fq(i.qtd)} ${i.unidade}`]),
    foot: [["", "", "TOTAL", totTxt(d.totalKg, d.totalUn, 0).replace(/ · 0 itens$/, ""), `${d.itens.length} itens`]],
    didDrawCell: h => { if (h.section === "body" && h.column.index === 0) { const c = h.cell; pdf.setDrawColor(60); pdf.setLineWidth(.3); pdf.rect(c.x + 9, c.y + c.height / 2 - 2, 4, 4); } } });
  let y = (pdf.lastAutoTable ? pdf.lastAutoTable.finalY : 40) + 10; const top = romTop(d);
  if (top.length) { if (y > 262) { pdf.addPage(); y = 20; } pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.setTextColor(22, 101, 52); pdf.text("TOP 3 MAIS DOADOS · ÚLTIMAS 2 SEMANAS", 14, y); pdf.setTextColor(0); pdf.setFontSize(11);
    top.forEach((t, x) => { pdf.setFont("helvetica", "bold"); pdf.text(`${t.pos}º`, 14, y + 7 + x * 6.5); pdf.setFont("helvetica", "normal"); pdf.text(`${t.nome} — ${t.q}`, 23, y + 7 + x * 6.5); }); }
  return pdf.output("blob");
}
const byName = (a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" }) || (a.unidade || "").localeCompare(b.unidade || "");
function showRomaneio(d) {
  curRom = d; romEdit = null; $("romBar").classList.remove("hidden"); $("donaEntrada").classList.add("hidden"); $("donaRomaneio").classList.remove("hidden");
  $("romHead").innerHTML = `<h3 class="romtitle">DOAÇÃO FLV</h3><p class="note">Data: ${dataBR(d.data)} · Loja: ${esc(LOJA)}${d.editada ? " · editada" : ""}</p>` + (tp => tp ? `<p class="note dtp">⏱ ${dHora(tp.ini)} às ${dHora(tp.fim)} · <b>durou ${dDur(tp.fim - tp.ini)}</b></p>` : "")(store.get(DTK, {})[dChave(d)]);
  $("romBody").innerHTML = `<div class="rwrap"><table class="rom"><thead><tr><th class="rn">Nº</th><th>CÓDIGO</th><th>NOME</th><th>QUANTIDADES</th></tr></thead><tbody>` +
    d.itens.map((i, x) => `<tr><td class="rn">${x + 1}</td><td>${esc(i.cod || "—")}</td><td>${esc(i.nome)}</td><td>${fq(i.qtd)} ${esc(i.unidade)}</td></tr>`).join("") +
    `</tbody></table></div><p class="romtotal">TOTAL: ${totTxt(d.totalKg, d.totalUn, d.itens.length)}</p>` +
    (romTop(d).length ? `<div class="romtop"><b>🏆 TOP 3 MAIS DOADOS · 2 SEMANAS</b>${romTop(d).map(t => `<div>${t.pos}º ${esc(t.nome)} — <b>${esc(t.q)}</b></div>`).join("")}</div>` : "");
}
$("rZap").onclick = async () => { const t = romText(curRom);
  if (navigator.share) { try { await navigator.share({ title: "Romaneio de doação", text: t }); markSent(curRom, true); } catch (e) { if (e.name !== "AbortError") toast("Não foi possível compartilhar."); } }
  else window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank"); };
$("rPdf").onclick = async () => { try { const blob = romPdf(curRom), file = new File([blob], `${romTitulo(curRom).replace(/\//g, "-")}.pdf`, { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ title: "Romaneio de doação", files: [file] }); else download(blob, file.name);
  } catch (e) { if (e.name !== "AbortError") { console.error(e); toast("Não foi possível gerar o PDF."); } } };
$("rConf").onclick = () => { location.hash = confUrl(curRom).split("#")[1]; location.reload(); };
$("rNova").onclick = () => { $("donaRomaneio").classList.add("hidden"); $("donaEntrada").classList.remove("hidden"); };
// ----- editar doação já finalizada: corrigir quantidades, remover e acrescentar itens -----
let romEdit = null; const EDK = "validamais-dedit";
const withEdits = x => { const o = x && x._id && store.get(EDK, {})[x._id]; return o ? { ...x, ...o } : x; };
const parseQ = (v, u) => { let q = Number(String(v).replace(",", ".")); if (!(q > 0)) return 0; q = Math.round(q * 1000) / 1000; return u === "un" ? Math.round(q) : q; };
function romEditPaint() {
  const names = [...new Set(products.map(p => p.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  $("romBody").innerHTML = `<p class="note">Editando a doação de ${dataBR(curRom.data)}. Corrija as quantidades, remova ou acrescente itens.</p><div class="redit">` +
    romEdit.map((i, x) => `<div class="rerow"><div class="ren"><b>${esc(i.nome)}</b>${i.cod ? `<small>${esc(i.cod)}</small>` : ""}</div><input class="req" data-rq="${x}" inputmode="${i.unidade === "un" ? "numeric" : "decimal"}" value="${fq(i.qtd)}" aria-label="Quantidade de ${esc(i.nome)}"><span class="reu">${esc(i.unidade)}</span><button class="cdel" data-rd="${x}" aria-label="Remover ${esc(i.nome)}">✕</button></div>`).join("") +
    `</div><div class="readd"><b>Acrescentar item</b><input id="reNome" list="reList" placeholder="Produto" autocomplete="off"><datalist id="reList">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist>` +
    `<div class="rerow2"><select id="reUn"><option value="kg">kg</option><option value="un">un</option></select><input id="reQtd" inputmode="decimal" placeholder="Quantidade"><button type="button" class="primary" id="reAdd">Adicionar</button></div></div>` +
    `<div class="toolbar" style="margin-top:12px"><button class="secondary big" id="reCancel">Cancelar</button><button class="primary big" id="reSave">Salvar alterações</button></div>`;
}
$("rEdit").onclick = () => { if (!curRom) return; if (!hid(curRom) && !(db && curRom._id)) return toast("Aguarde o salvamento da doação e tente de novo."); romEdit = curRom.itens.map(i => ({ ...i })); $("romBar").classList.add("hidden"); romEditPaint(); };
function romEditEnd() { romEdit = null; $("romBar").classList.remove("hidden"); showRomaneio(curRom); }
$("romBody").addEventListener("input", e => { const t = e.target;
  if (romEdit && t.dataset.rq !== undefined) { const i = romEdit[Number(t.dataset.rq)]; if (i) i.qtd = parseQ(t.value, i.unidade); }
  if (t.id === "reNome") { const p = products.find(x => norm(x.name || "") === norm(t.value)); if (p) $("reUn").value = unitOf(p.name); } });
$("romBody").addEventListener("click", async e => { if (!romEdit) return; const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.rd !== undefined) { romEdit.splice(Number(b.dataset.rd), 1); return romEditPaint(); }
  if (b.id === "reCancel") return romEditEnd();
  if (b.id === "reAdd") { const nome = $("reNome").value.trim(), u = $("reUn").value, q = parseQ($("reQtd").value, u);
    if (!nome) return toast("Digite o produto."); if (!(q > 0)) return toast("Digite a quantidade.");
    let pr = products.find(x => norm(x.name || "") === norm(nome));
    if (!pr && /^[0-9A-Za-z]{3,14}$/.test(nome) && /\d/.test(nome)) {   // digitou um código: acha o produto pelo EAN, código de balança ou de doação
      const c = nome.toUpperCase(), sc = isScale(nome) ? Number(parseScale(nome).item) : null;
      pr = products.find(x => x.barcode === nome || String(x.codigo_doacao || "").toUpperCase() === c || String(x.codigo_balanca || "") === nome || (sc !== null && x.codigo_balanca && Number(x.codigo_balanca) === sc));
      if (!pr) return toast("Código " + nome + " não está cadastrado. Digite o nome do produto.");
      if (u === "kg" && unitOf(pr.name) === "un") $("reUn").value = "un"; }
    const u2 = $("reUn").value, q2 = parseQ($("reQtd").value, u2); if (!(q2 > 0)) return toast("Digite a quantidade.");
    const nm = (pr ? pr.name : nome).slice(0, 60), ex = romEdit.find(i => norm(i.nome) === norm(nm) && i.unidade === u2);
    if (ex) { ex.qtd = Math.round((ex.qtd + q2) * 1000) / 1000; ex.lanc = (ex.lanc || 1) + 1; }
    else romEdit.push({ nome: nm, unidade: u2, qtd: q2, lanc: 1, cod: (pr && (pr.codigo_doacao || pr.barcode || pr.codigo_balanca)) || "" });
    romEditPaint(); return toast(`${nm} acrescentado.`); }
  if (b.id === "reSave") {
    const itens = romEdit.filter(i => i.qtd > 0);
    if (!itens.length) return toast("A doação ficou sem itens. Para apagar tudo, use a lixeira em Doações anteriores.");
    const tot = u => Math.round(itens.filter(i => i.unidade === u).reduce((a, i) => a + i.qtd, 0) * 1000) / 1000;
    const campos = { itens: itens.map(({ nome, unidade, qtd, lanc, cod }) => ({ nome, unidade, qtd, lanc: lanc || 1, cod: cod || "" })), totalKg: tot("kg"), totalUn: tot("un"), editada: true };
    try {
      if (db && curRom._id) await V.updateDoc(V.doc(db, "doacoes", curRom._id), campos);
      else { const l = store.get(HK, []), y = l.find(z => String(z.em) === hid(curRom)); if (y) { Object.assign(y, campos); store.set(HK, l); } }
    } catch (err) {   // o Firebase recusou a alteração (regras só permitem criar): guarda a edição neste aparelho
      console.error(err); const m = store.get(EDK, {}); m[curRom._id] = campos; store.set(EDK, m); Object.assign(curRom, campos);
      toast("Salvo só neste aparelho: o Firebase não permite alterar doações na nuvem."); romEditEnd(); renderTop(); return; }
    Object.assign(curRom, campos); toast("Doação atualizada."); romEditEnd(); if (!db) reloadLocalHist(); renderTop(); } });

// ---------- revisão de códigos: marca "revisar" (guardada neste aparelho) e aviso de código repetido ----------
const RVK = "validamais-revisar", TNOME = { ean: "EAN", plu: "Balança", doa: "Código interno" };
const tNome = t => TNOME[t];   // v925: um só nome em todos os setores
const revOn = n => !!store.get(RVK, {})[norm(n || "")];
function revSet(n, on) { const m = store.get(RVK, {}), k = norm(n || ""); if (!k) return; if (on) m[k] = Date.now(); else delete m[k]; store.set(RVK, m); }
function codMapa() {   // "tipo:código" -> nomes (sem repetir) que usam esse código
  const m = new Map(), add = (t, c, n) => { c = String(c || "").trim(); if (!c) return; if (t === "plu" && /^\d+$/.test(c)) c = String(Number(c)); if (t === "doa") c = c.toUpperCase();
    const k = t + ":" + c; if (!m.has(k)) m.set(k, new Map()); m.get(k).set(norm(n), n); };
  products.forEach(p => { if (!p.name) return; add("ean", p.barcode, p.name); add("plu", p.codigo_balanca, p.name); add("doa", p.codigo_doacao, p.name); });
  return m; }
const codChave = (t, c) => { c = String(c || "").trim(); if (!c) return ""; if (t === "plu" && /^\d+$/.test(c)) c = String(Number(c)); if (t === "doa") c = c.toUpperCase(); return t + ":" + c; };
function repetidosDe(nomes, cods, mapa) {   // nomes: nomes (normalizados) do próprio produto; devolve [{t, c, outros}] dos códigos que outro produto também usa
  const r = [], vistos = new Set(); cods.forEach(([t, c]) => { const k = codChave(t, c); if (!k || vistos.has(k)) return; vistos.add(k);
    const o = [...(mapa.get(k) || new Map())].filter(([nk]) => !nomes.has(nk)).map(([, nm]) => nm); if (o.length) r.push({ t, c: String(c).trim(), outros: o }); });
  return r; }
const dupTxt = l => l.map(d => `${tNome(d.t, SETOR === PER)} ${d.c} também em ${d.outros.slice(0, 3).join(", ")}${d.outros.length > 3 ? " +" + (d.outros.length - 3) : ""}`).join(" · ");
function dupLabel(l, mapa) {   // etiqueta: o código mostrado também é de outro produto (no cadastro ou em outra etiqueta da lista)?
  const t = l.kg ? "plu" : "ean", c = l.orig || l.code; if (!c) return [];
  const r = repetidosDe(new Set([norm(l.nome)]), [[t, c]], mapa || codMapa()), outros = new Set(r.flatMap(x => x.outros));
  labels.forEach(o => { if (o !== l && !l.dup && !o.dup && (o.orig || o.code) === c && norm(o.nome) !== norm(l.nome)) outros.add(o.nome); });
  return outros.size ? [{ t, c, outros: [...outros] }] : []; }
function dupGrupo(x, mapa) {   // cadastro: algum código (EAN, balança, doação) também é de outro produto?
  const nomes = new Set(x.l.map(r => norm(r.name))), cods = []; x.l.forEach(r => cods.push(["ean", r.barcode], ["plu", r.codigo_balanca], ["doa", r.codigo_doacao]));
  const r = repetidosDe(nomes, cods, mapa);
  return r; }
function filtBar(el, ativo, nRev, nDup, nSem = 0) {
  el.hidden = !ativo && !nRev && !nDup && !nSem;
  el.innerHTML = el.hidden ? "" : `${nSem ? `<button type="button" class="fpill${ativo === "sem" ? " on" : ""}" data-f="sem">⚠ Sem código interno <b>${nSem}</b></button>` : ""}<button type="button" class="fpill${ativo === "rev" ? " on" : ""}" data-f="rev">🚩 Revisar <b>${nRev}</b></button><button type="button" class="fpill${ativo === "dup" ? " on" : ""}" data-f="dup">⚠ Repetidos <b>${nDup}</b></button>`; }
// ---------- aba Cadastros: cadastrar e editar produtos digitando (EAN até 13 dígitos) ----------
let simOk = "", cadEdit = null, cFiltro = "", fSet = "";   // fSet: filtro do Fiscal (""/FLV/Perecíveis)
try { indexedDB.deleteDatabase("validamais-fotos-kor"); } catch (e) {}   // recurso de foto removido: apaga o que ficou guardado neste aparelho
   // chave do produto em edição
const cadKey = p => (SETOR === FIS ? (p.category === PER ? "p" : "f") : "") + (p.barcode ? "b" + p.barcode + "|" + norm(p.name || "") : "n" + norm(p.name || ""));   // mesmo EAN com nomes diferentes = produtos diferentes (linhas separadas)
const eanFin = b => { b = String(b || ""); return b.length > 3 ? esc(b.slice(0, -3)) + `<em class="ult">${esc(b.slice(-3))}</em>` : esc(b); };   // KÓRIN: os 3 últimos números em vermelho
const eanZap = b => { b = String(b || ""); return b.length > 3 ? b.slice(0, -3) + "*" + b.slice(-3) + "*" : b; };                                    // no WhatsApp: os 3 últimos em negrito
const eanPdfDraw = (pdf, d, col) => { if (d.section !== "body" || d.column.index !== col) return; const t = String(d.cell.raw || ""); if (t.length < 4 || t === "-") return; const a = t.slice(0, -3), z = t.slice(-3), x = d.cell.x + d.cell.padding("left"), y = d.cell.y + d.cell.height / 2 + 1.2;
  pdf.setFontSize(9.5); pdf.setFont("helvetica", "normal"); pdf.setTextColor(30, 30, 30); pdf.text(a, x, y); const w = pdf.getTextWidth(a); pdf.setFont("helvetica", "bold"); pdf.setTextColor(209, 18, 31); pdf.text(z, x + w, y); pdf.setTextColor(0, 0, 0); pdf.setFont("helvetica", "normal"); };
const eanPdfHide = (d, col) => { if (d.section === "body" && d.column.index === col && String(d.cell.raw || "").length > 3 && d.cell.raw !== "-") d.cell.text = [""]; };
const ultVm = v => { v = String(v || ""); return v.length > 1 ? esc(v.slice(0, -1)) + `<em class="ult">${esc(v.slice(-1))}</em>` : esc(v); };   // último dígito em vermelho (código de balança)
const SET_EMO = { FLV: "🥬", [PER]: "🧀", Mercearia: "🛒", Padaria: "🥖", "Laticínios": "🥛", Bebidas: "🥤", Congelados: "🧊", "Higiene e limpeza": "🧴", Ovos: "🥚", Outros: "📦" }, EMO_NOME = [[/chester|frango|galinha|peru|coxa|sobrecoxa|asa\b|peito de/, "🍗"], [/carne|bife|\bboi\b|bovin|picanha|costela|alcatra|patinho|acem|maminha|file mignon|contra file|fraldinha|moida|hamburguer/, "🥩"], [/linguica|salsicha|bacon|calabresa|presunto|mortadela|apresuntado|salame|\bcopa\b|peito de peru/, "🥓"], [/porco|suin|lombo|pernil|bisteca/, "🐖"], [/peixe|tilapia|salmao|merluza|bacalhau|sardinha|atum|pescada|file de/, "🐟"], [/camarao|lagosta|marisco|polvo|lula/, "🦐"], [/queijo|mussarela|muçarela|mucarela|parmesao|provolone|\bprato\b|ricota|\bminas\b|requeijao|cream cheese|coalho/, "🧀"], [/leite|iogurte|manteiga|margarina|\bnata\b|creme de leite/, "🥛"], [/\bovos?\b/, "🥚"], [/\bpao\b|\bpaes\b|baguete|bisnaga|torrada/, "🍞"], [/bolo|torta|doce|sobremesa|pudim/, "🍰"], [/massa|macarrao|lasanha|nhoque|pastel/, "🍝"], [/pizza/, "🍕"], [/suco|refri|agua|cerveja|vinho|bebida/, "🥤"], [/sorvete|\bgelo\b|congelad/, "🧊"], [/banana/, "🍌"], [/maca\b/, "🍎"], [/laranja|tangerina|mexerica|ponkan/, "🍊"], [/limao/, "🍋"], [/\buvas?\b/, "🍇"], [/melancia/, "🍉"], [/melao/, "🍈"], [/abacaxi/, "🍍"], [/manga/, "🥭"], [/morango/, "🍓"], [/mamao|papaya/, "🥭"], [/abacate/, "🥑"], [/tomate/, "🍅"], [/cenoura/, "🥕"], [/batata/, "🥔"], [/cebola|\balho\b/, "🧅"], [/milho/, "🌽"], [/pimentao|pimenta/, "🫑"], [/alface|couve|rucula|agriao|repolho|espinafre/, "🥬"], [/brocolis/, "🥦"], [/pepino|abobrinha/, "🥒"], [/cogumelo|champignon/, "🍄"]],
  setEmo = (c, nome) => { if (nome) { const n = norm(nome); const m = EMO_NOME.find(([r]) => r.test(n)); if (m) return m[1]; } return SET_EMO[c] || "📦"; };   // v949: emoji pelo nome do produto (ex.: Chester → 🍗), senão o do setor
function cadGroups() { const m = new Map(); products.forEach(p => { if (!p.name) return; const k = cadKey(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
  return [...m.entries()].map(([k, l]) => ({ k, l, p: l[0], name: l[0].name, barcode: l.map(x => x.barcode).find(Boolean) || "", plu: l.map(x => x.codigo_balanca).find(Boolean) || "", don: l.map(x => x.codigo_doacao).find(Boolean) || "" })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")); }
// ---------- v918: busca inteligente do Fiscal ----------
// aceita: final do código (3 últimos números), números no meio, PLU sem o dígito, palavras em qualquer ordem, acento/maiúscula, erro de digitação e grafia parecida (jabuticaba/jabuticaba, chuchu/xuxu…)
const fisFon = w => w.replace(/ph/g, "f").replace(/ch|sh/g, "x").replace(/qu/g, "k").replace(/c(?=[ei])/g, "s").replace(/g(?=[ei])/g, "j").replace(/ss|sc|xc|ç/g, "s").replace(/c/g, "k").replace(/h/g, "").replace(/y/g, "i").replace(/w/g, "v").replace(/z/g, "s").replace(/x/g, "x").replace(/([a-z0-9])\1+/g, "$1").replace(/[aeiou]+$/, m => m[0]);
const fisLev = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return max + 1; let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let mn = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev[j - 2] ? prev[j - 2] + 1 : 1); cur[j] = v; if (v < mn) mn = v; } if (mn > max) return max + 1; prev = cur; }
  return prev[b.length]; };
function fisScoreTok(t, nome, cods) {   // pontos (0 = não casa) de UMA palavra/número da busca
  if (/^\d+$/.test(t)) { let best = 0; cods.forEach(c => { if (!c) return; const sd = c.length > 2 ? c.slice(0, -1) : "";
      let v = c === t ? 100 : sd && sd === t ? 95 : c.endsWith(t) && t.length >= 2 ? 90 : c.startsWith(t) && t.length >= 2 ? 72 : t.length >= 2 && c.includes(t) ? 55 : 0; if (v > best) best = v; });
    if (!best && t.length >= 2 && nome.includes(t)) best = 40; return best; }
  const ws = nome.split(/[^a-z0-9]+/).filter(Boolean); let best = 0, ft = fisFon(t);
  ws.forEach(w => { let v = 0;
    if (w === t) v = 100; else if (w.startsWith(t)) v = 85; else if (t.length >= 3 && w.includes(t)) v = 62;
    else if (t.length >= 3) { const fw = fisFon(w);
      if (fw === ft) v = 75; else if (fw.startsWith(ft) && ft.length >= 3) v = 65;
      else { const mx = t.length >= 7 ? 2 : t.length >= 4 || (t.length === 3 && w[0] === t[0]) ? 1 : 0, d = mx ? Math.min(fisLev(t, w, mx), fisLev(t, w.slice(0, t.length), mx), fisLev(ft, fw, mx)) : 9; if (d <= mx) v = 55 - d * 8; } }
    if (v > best) best = v; });
  return best; }
function fisScore(nome, cods, q) {   // média das palavras; todas precisam casar
  const ts = q.split(/\s+/).filter(Boolean); if (!ts.length) return 1; let tot = 0;
  for (const t of ts) { const v = fisScoreTok(t, nome, cods); if (!v) return 0; tot += v; }
  return tot / ts.length; }
function cadPaint() {
  const q = limpaCodigo(norm($("cBusca").value.trim())), all = cadGroups(), mapa = codMapa();
  all.forEach(x => { x.dup = dupGrupo(x, mapa); x.rev = revOn(x.name); });
  const flv = SETOR === "FLV", fis = SETOR === FIS; filtBar($("cFilt"), cFiltro, all.filter(x => x.rev).length, all.filter(x => x.dup.length).length, flv ? all.filter(x => !x.don).length : 0);
  if (fis) { fisPlLoad(); $("fisSub").textContent = all.length + " produtos · FLV, Perecíveis e Fiscal"; }
  if (fis && q) all.forEach(x => { const c = fisCod(x); x.sc = fisScore(norm(x.name), [c.plu, String(x.don || "").toLowerCase(), c.ean, x.barcode].filter(Boolean), q); });
  let g = all.filter(x => fis ? (!q || x.sc > 0) : !q || norm(x.name).includes(q) || x.barcode.includes(q) || (fis ? x.plu.includes(q) || x.don.toLowerCase().includes(q) : flv ? (x.plu || "").startsWith(q) : x.plu === q) || (!fis && x.don.toLowerCase() === q)).filter(x => !cFiltro || (cFiltro === "rev" ? x.rev : cFiltro === "sem" ? !x.don : x.dup.length)).filter(x => !fis || !fSet || (fSet === PER ? x.p.category === PER : x.p.category !== PER));
  if (fis && (q || fisTodos)) g = g.concat(fisPl.filter(pl => pl && pl.n && (!q || (pl.sc = fisScore(norm([pl.n, pl.e, pl.loc].join(" ")), [], q)) > 0)).map(pl => ({ pl, sc: pl.sc || 0, k: "pl:" + (pl.id || pl.n), name: pl.n, dup: [], l: [], p: {}, barcode: "", plu: "", don: "" }))).sort((a, b) => q ? (b.sc - a.sc) || a.name.localeCompare(b.name, "pt-BR") : a.name.localeCompare(b.name, "pt-BR"));
  lixoBtn(); $("cCount").textContent = all.length + (q ? " · " + g.length + " achados" : "");
  const ini = x => { const c = x.name.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; };
  let ult = "", letras = [];
  const rowT = x => `<div class="cadtb${x.rev ? " rv" : ""}" data-ced="${esc(x.k)}"><span class="n"><b>${x.rev ? "🚩 " : ""}${esc(x.name)}</b>${x.dup.length ? `<button type="button" class="dpres" data-cres="${esc(x.k)}">⚠ código repetido · resolver</button>` : ""}</span><span class="p">${x.plu ? pluH(x.plu, x.name) : "—"}</span><span class="i${x.don ? "" : " m"}">${x.don ? esc(x.don) : "⚠ falta"}</span></div>`;
  const codTxt = x => { if (!x.plu && !x.don) return ""; const v = t => t ? esc(t) : "—"; return `<div class="ccodes"><span><i>Completo</i><b>${v(x.plu ? String(x.plu) : "")}</b></span><span><i>Balança</i><b>${v(x.plu ? pluSem(x.plu, x.name) : "")}</b></span><span><i>Interno</i><b>${v(x.don)}</b></span></div>`; };   // v1040: sempre na sequência Completo · Balança · Interno, sem vermelho
  const row0 = x => `<div class="cadrow${x.rev ? " rv" : ""}"><span class="cfoto ic">${x.p ? icoHtml(x.p) : ""}</span><div class="ci"><b>${esc(x.name)}</b></div>${x.dup.length ? `<button type="button" class="cdupb" data-cres="${esc(x.k)}" aria-label="Resolver código repetido: ${esc(x.name)}" title="${esc(dupTxt(x.dup))}">⚠</button>` : ""}<button type="button" class="crev${x.rev ? " on" : ""}" data-crev="${esc(x.k)}" aria-label="${x.rev ? "Tirar a marca de revisar" : "Marcar para revisar"}: ${esc(x.name)}" aria-pressed="${x.rev ? "true" : "false"}">🚩</button><button class="secondary" data-ced="${esc(x.k)}">Editar</button><button class="cdel" data-cdel="${esc(x.k)}" aria-label="Excluir ${esc(x.name)}">✕</button>${codTxt(x)}</div>`;
  const rowF = x => `<div class="cadrow${x.rev ? " rv" : ""}${x.p.category === FIS ? " own" : ""}">${SETOR === FIS && fotoDe(x.p) ? `<span class="cfoto"><img src="${fotoDe(x.p)}" alt="" decoding="async"></span>` : ""}<div class="ci"${SETOR === FIS ? ` data-cdet="${esc(x.k)}"` : ""}>${SETOR === FIS ? `<div class="fcod"><span class="fch bal${fisCod(x).plu ? "" : " vz"}"><i>CÓD. BALANÇA</i><b>${fisCod(x).plu ? esc(pluBase(fisCod(x).plu, x.name)) : "—"}</b></span>${fisSub(fisCod(x).plu, x.name, x.p.category === PER ? x.don : "")}<span class="fch ean${fisCod(x).ean ? "" : " vz"}"><i>EAN</i><b>${x.barcode ? esc(x.barcode) : "—"}</b></span></div>` : ""}<b${SETOR === FIS ? ' class="fnome"' : ""}>${SETOR === FIS ? setEmo(x.p.category, x.name) + " " : ""}${esc(x.name)}</b><small${SETOR === FIS ? " hidden" : ""}>EAN ${x.barcode ? esc(x.barcode) : "—"} · PLU ${x.plu ? esc(x.plu) : "—"} · Interno ${x.don ? esc(x.don) : "—"}</small>${PERFIL === "Admin" ? `<small class="porx">👤 ${esc(x.l.map(l => l.por).find(Boolean) || "autor não registrado")} · ${dayOf(x.l[0])}</small>` : ""}${x.dup.length ? `<small class="duptxt">⚠ ${esc(dupTxt(x.dup))}</small><button type="button" class="dpres" data-cres="${esc(x.k)}">Resolver código repetido</button>` : ""}</div><button type="button" class="crev${x.rev ? " on" : ""}" data-crev="${esc(x.k)}" aria-label="${x.rev ? "Tirar a marca de revisar" : "Marcar para revisar"}: ${esc(x.name)}" aria-pressed="${x.rev ? "true" : "false"}">🚩</button><button class="secondary" data-ced="${esc(x.k)}">Editar</button><button class="cdel" data-cdel="${esc(x.k)}" aria-label="Excluir ${esc(x.name)}">✕</button></div>`;
  if (fis && q && !g.length) { $("cLista").innerHTML = `<p class="empty">Nenhum produto encontrado para «${esc($("cBusca").value.trim())}».</p><button type="button" class="primary big" data-cnovo="1" style="width:100%;min-height:54px">＋ Cadastrar este produto</button><button type="button" class="secondary big fpendb" data-fpend="1" style="width:100%;min-height:50px;margin-top:8px">⏳ Deixar pendente (cadastro depois)</button>`; $("cIdx").hidden = true; $("cLista").classList.remove("cadidx"); return; }
  if (fis && !q && !fisTodos) { const pendes = fisPendList(all);
    const pendH = pendes.length ? `<div class="fpend"><b>⏳ Pendentes <span>${pendes.length}</span></b>${pendes.map(t => `<div class="fpr"><span>${esc(t.t)}</span><button type="button" class="secondary" data-fpcad="${esc(t.id)}">Cadastrar</button><button type="button" class="fpx" data-fpdel="${esc(t.id)}" aria-label="Remover pendente">✕</button></div>`).join("")}</div>` : "";
    const uso = store.get(FIS_USO, {}), fix = store.get(FIS_FIX, []), ordem = [...fix, ...Object.keys(uso).filter(k => !fix.includes(k)).sort((a, b) => uso[b] - uso[a])], ch = ordem.map(k => all.find(x => x.k === k)).filter(Boolean).slice(0, 12);
    $("cLista").innerHTML = ch.length ? `<div class="fatal${!fisAtAberto ? " rec" : ""}"><button type="button" class="fath" data-fatog="1" aria-expanded="${!fisAtAberto ? "false" : "true"}">🔥 Mais buscados <span>${ch.length}</span><i>▾</i></button><div class="fatb"><div class="fatc">${ch.map(x => `<span class="fatw"><button type="button" class="fat${fix.includes(x.k) ? " fx" : ""}" data-cdet="${esc(x.k)}">${setEmo(x.p.category, x.name)} ${esc(x.name)}</button><button type="button" class="fatx" data-fatdel="${esc(x.k)}" aria-label="Remover dos mais buscados">✕</button></span>`).join("")}</div><small>Toque no ✕ para tirar da lista.</small></div></div>` : '<p class="empty">Digite o nome ou o código do produto para buscar.</p>'; $("cLista").innerHTML = pendH + $("cLista").innerHTML + fisHomeHtml(all); $("cIdx").hidden = true; $("cLista").classList.remove("cadidx"); return; }
  const rowPl = x => `<div class="cadrow"><div class="ci"><b class="fnome" style="color:inherit">🪴 ${esc(x.name)}</b><small>${esc([x.pl.e, x.pl.loc, x.pl.q ? x.pl.q + (x.pl.q > 1 ? " vasos" : " vaso") : ""].filter(Boolean).join(" · "))}</small></div></div>`;
  const row = x => x.pl ? rowPl(x) : (fis ? rowF : flv ? rowT : row0)(x);
  const rowX = fis ? rowF : flv ? rowT : row0;
  $("cLista").innerHTML = (fis && fisTodos && !q ? `<div class="fatall"><b>Todos os cadastros · ${g.length}</b><button type="button" class="secondary" data-ctodos="0">Fechar</button></div>` : "") + (flv && g.length ? '<div class="cadth"><span>Produto</span><span>PLU</span><span>Interno</span></div>' : "") + (g.length ? g.map(x => { const l = ini(x); let h = ""; if (l !== ult && !(fis && q)) { ult = l; letras.push(l); h = `<div class="cadlt" id="cl-${l === "#" ? "num" : l}">${l}</div>`; } return h + row(x); }).join("") : '<p class="empty">Nenhum produto encontrado.</p>');
  const rail = $("cIdx"); rail.hidden = g.length < 12 || letras.length < 2; $("cLista").classList.toggle("cadidx", !rail.hidden);
  rail.innerHTML = rail.hidden ? "" : letras.map(l => `<button type="button" tabindex="-1" data-l="${l}">${l}</button>`).join("");
  if (fis) { const bd = $("tbDoacao"), bc = $("tbCadastros");   // v930: aba acesa acompanha o modo (busca ou todos)
    if (bd) bd.classList.toggle("active", !fisTodos);
    if (bc) bc.classList.toggle("active", !!fisTodos); }
}
function cadPula(l) { const e = $("cl-" + (l === "#" ? "num" : l)); if (!e) return; const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-h")) || 0;
  window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - h - 4); }
(function () { const r = $("cIdx"); let ativo = false;
  const letraEm = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest && e.closest("#cIdx button") ? e.closest("#cIdx button").dataset.l : null; };
  r.addEventListener("pointerdown", ev => { ativo = true; try { r.setPointerCapture(ev.pointerId) } catch (e) {} const l = letraEm(ev.clientX, ev.clientY); if (l) cadPula(l); ev.preventDefault(); });
  r.addEventListener("pointermove", ev => { if (!ativo) return; const l = letraEm(ev.clientX, ev.clientY); if (l) cadPula(l); });
  const fim = () => { ativo = false; }; r.addEventListener("pointerup", fim); r.addEventListener("pointercancel", fim); })();
// ---------- foto no cadastro: vira a foto do produto (Perecíveis) e lê o rótulo (OCR no próprio aparelho) para sugerir o nome ----------
let cFotoFile = null, ocrW = null, ocrP = null;
const OCR_RUIM = /(validade|val\b|fab|lote|peso|r\$|kg\b|preco|pre[cç]o|cnpj|sif|ingredientes|informa|nutri|conservar|refriger|indústria|industria|brasil|www|\.com)/i;
function ocrCarrega() {
  if (ocrP) return ocrP;
  ocrP = new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "ocr/tesseract.min.js"; sc.onload = ok; sc.onerror = () => no(new Error("ocr")); document.head.appendChild(sc); })
    .then(() => window.Tesseract.createWorker("por", 1, { workerPath: "ocr/worker.min.js", corePath: "ocr/", langPath: "ocr/", gzip: true, workerBlobURL: false, logger: () => {} }))
    .then(w => (ocrW = w)).catch(e => { ocrP = null; throw e; });
  return ocrP;
}
function ocrImg(file, max = 1600) {   // reduz e realça (cinza + contraste) para a leitura
  return new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { URL.revokeObjectURL(u); const f = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * f); c.height = Math.round(im.height * f);
      const x = c.getContext("2d"); x.filter = "grayscale(1) contrast(1.35)"; x.drawImage(im, 0, 0, c.width, c.height); c.toBlob(b => ok(b), "image/jpeg", 0.9); };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; im.src = u; });
}
function ocrNomes(data) {   // linhas candidatas a nome: letras suficientes, sem "validade/lote/peso…", maiores primeiro
  const out = []; ((data && data.lines) || []).forEach(l => {
    let t = String(l.text || "").replace(/[^\p{L}\p{N}%.,'\- ]/gu, " ").replace(/\s+/g, " ").trim(); const letras = (t.match(/\p{L}/gu) || []).length;
    if (t.length < 4 || letras < 4 || letras / t.length < 0.7 || (l.confidence || 0) < 45 || OCR_RUIM.test(t)) return;
    const h = l.bbox ? l.bbox.y1 - l.bbox.y0 : 10; out.push({ t: t.slice(0, 60), s: h * (l.confidence || 50) / 100 }); });
  const seen = new Set(); return out.sort((a, b) => b.s - a.s).filter(o => { const k = norm(o.t); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5).map(o => o.t);
}
function ocrNome(t) { const v = String(t).toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()); return v; }
async function cadFotoLer(file, semOcr) {
  const box = $("cFotoBox"); cFotoFile = file; box.hidden = false;
  let thumb = ""; try { thumb = await fotoReduz(file); } catch (e) {}
  const semLer = semOcr || SETOR === PER;   // v1070: nos Perecíveis o nome é digitado (sem leitura de rótulo); o código de barras da foto continua sendo lido
  const cab = `<img class="pf-img" src="${thumb}" alt="Foto do produto"><div class="cfi"><b id="cFotoSt">${semLer ? "Foto escolhida" : "Lendo o rótulo…"}</b><div id="cFotoOp"></div><small class="muted">${cadEdit ? "Esta será a nova foto do produto. Toque em «Salvar alterações» para guardar." : "Esta foto fica salva no produto."}</small></div>`;
  box.innerHTML = cab;
  const st = t => { const e = $("cFotoSt"); if (e) e.textContent = t; };
  if (semOcr) return;
  try {   // código de barras na mesma foto
    if (V.Html5Qrcode && !$("cEan").value.trim()) { const r = new V.Html5Qrcode("cReadTmp", { verbose: false }); try { const txt = await r.scanFile(file, false); const d = String(txt || "").replace(/\D/g, ""); if (/^\d{8,13}$/.test(d) && !isScale(d)) { $("cEan").value = d; $("cEan").dispatchEvent(new Event("input")); toast("Código de barras lido: " + d); } } catch (e) {} try { r.clear(); } catch (e) {} }
  } catch (e) {}
  if (semLer) return;
  try {
    const w = await ocrCarrega(), img = await ocrImg(file), { data } = await w.recognize(img), nomes = ocrNomes(data);
    if (!nomes.length) { st("Não consegui ler o nome. Digite acima."); return; }
    const op = $("cFotoOp"); if (!op) return;
    if (!$("cNome").value.trim()) { $("cNome").value = ocrNome(nomes[0]); $("cNome").dispatchEvent(new Event("input")); st("Nome lido — confira:"); } else st("Toque para usar como nome:");
    op.innerHTML = nomes.map(n => `<button type="button" data-ocr="${esc(n)}">${esc(ocrNome(n))}</button>`).join("");
  } catch (e) { console.warn(e); st("Leitura do rótulo indisponível agora. Digite o nome."); }
}
$("cFotoBtn").onclick = () => $("cFotoIn").click();
$("cFotoGalBtn").onclick = () => $("cFotoGal").click();
$("cFotoGal").onchange = () => { const f = $("cFotoGal").files && $("cFotoGal").files[0]; if (f) cadFotoLer(f, SETOR === FIS); $("cFotoGal").value = ""; };
$("cFotoNet").onclick = () => { const n = $("cNome").value.trim(), e = $("cEan").value.trim(); if (!n && !e) return toast("Digite o nome do produto primeiro."); fotoNetPicker(n, e, f => cadFotoLer(f, true)); };   // v942: fotos da internet escolhidas dentro do app (Open Food Facts + Wikimedia Commons)
async function fotoNetBusca(nome, ean) {
  const out = [], ok = (u, t) => { if (u && !out.some(o => o.u === u)) out.push({ u, t }); };
  const j = async u => { const c = new AbortController(), tm = setTimeout(() => c.abort(), 8000); try { const r = await fetch(u, { signal: c.signal }); return await r.json(); } catch (e) { return null; } finally { clearTimeout(tm); } };
  const q = encodeURIComponent(nome || "");
  const [a, b, w] = await Promise.all([
    /^\d{8,14}$/.test(ean) ? j("https://world.openfoodfacts.org/api/v2/product/" + ean + ".json?fields=product_name,image_front_url") : null,
    nome ? j("https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=8&fields=product_name,image_front_url&search_terms=" + q) : null,
    nome ? j("https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=10&gsrsearch=" + encodeURIComponent(nome + " filetype:bitmap") + "&prop=imageinfo&iiprop=url&iiurlwidth=500&format=json&origin=*") : null]);
  if (a && a.product) ok(a.product.image_front_url, a.product.product_name);
  ((b && b.products) || []).forEach(x => ok(x.image_front_url, x.product_name));
  Object.values((w && w.query && w.query.pages) || {}).forEach(x => { const i = x.imageinfo && x.imageinfo[0]; if (i) ok(i.thumburl || i.url, "Wikimedia"); });
  return out.slice(0, 12);
}
function fotoNetPicker(nome, ean, onPick) {
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "fnetModal";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Foto da internet"><div class="sheethead"><h2>Foto da internet</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note" id="fnSt">Buscando fotos de «${esc(nome || ean)}»…</p><div class="fngrid" id="fnGrid"></div><div class="toolbar" style="margin-top:10px"><button type="button" class="secondary" data-fng>Abrir busca do Google</button></div></section>`;
  document.body.appendChild(bg);
  bg.onclick = async ev => {
    if (ev.target === bg || ev.target.closest("[data-x]")) { bg.remove(); return; }
    if (ev.target.closest("[data-fng]")) { window.open("https://www.google.com/search?tbm=isch&q=" + encodeURIComponent((ean + " " + nome).trim()), "_blank", "noopener"); toast("Segure a imagem › Baixar. Depois toque em «Galeria»."); return; }
    const it = ev.target.closest("[data-fnu]"); if (!it) return;
    $("fnSt").textContent = "Baixando a foto…";
    try { const r = await fetch(it.dataset.fnu), bl = await r.blob(); if (!/^image\//.test(bl.type)) throw 0; bg.remove(); onPick(new File([bl], "foto-internet.jpg", { type: bl.type })); }
    catch (e) { $("fnSt").textContent = "Não consegui baixar essa foto. Tente outra."; } };
  fotoNetBusca(nome, ean).then(l => { const st = $("fnSt"), g = $("fnGrid"); if (!st || !g) return; if (!l.length) { st.textContent = "Nenhuma foto encontrada. Use «Abrir busca do Google»."; return; }
    st.textContent = "Toque na foto para usar:"; g.innerHTML = l.map(o => `<button type="button" class="fnit" data-fnu="${esc(o.u)}" title="${esc(o.t || "")}"><img src="${esc(o.u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.fnit').remove()"></button>`).join(""); });
}
$("cFotoIn").onchange = () => { const f = $("cFotoIn").files && $("cFotoIn").files[0]; if (f) cadFotoLer(f, SETOR === FIS); $("cFotoIn").value = ""; };
$("cFotoBox").onclick = e => { const im = e.target.closest("img.pf-img"); if (im && im.getAttribute("src")) return fotoZoom(im.getAttribute("src")); const b = e.target.closest("[data-ocr]"); if (b) { $("cNome").value = ocrNome(b.dataset.ocr); $("cNome").dispatchEvent(new Event("input")); } };
document.addEventListener("click", e => { const im = e.target.closest(".shrow.shfoto img.shimg"); if (im && im.getAttribute("src")) fotoZoom(im.getAttribute("src")); });   // v1072: foto «sem recorte» amplia ao tocar
const CAD_FOTO_TXT = "📷 Foto do produto (lê o nome do rótulo)";
function cadFotoZera() { cFotoFile = null; const b = $("cFotoBox"); if (b) { b.hidden = true; b.innerHTML = ""; } const bt = $("cFotoBtn"); if (bt) bt.textContent = SETOR === FIS ? "📷 Tirar foto" : SETOR === PER ? "📷 Foto do produto" : CAD_FOTO_TXT; }
function cFormMostra(v) { $("cForm").classList.toggle("aberto", v); if (SETOR === FIS) { $("cForm").classList.toggle("fisopen", v); if (v) $("cMais").open = true; } }   // v954: no Fiscal o PLU fica sempre visível (sem caixa vazia)   // v903 (FLV): o formulário só aparece ao tocar em «＋ Novo» ou ao editar
$("cNovo").onclick = () => { cFormMostra(true); $("cMais").open = true; $("cCancela").hidden = false; $("cNome").focus(); window.scrollTo(0, 0); };
$("cRevBtn").onclick = () => { const x = cadGroups().find(y => y.k === cadEdit); if (!x) return; const on = !revOn(x.name); revSet(x.name, on); $("cRevBtn").textContent = on ? "🚩 Tirar marca de revisar" : "🚩 Marcar para revisar"; cadPaint(); toast(on ? "Marcado para revisar." : "Marca de revisão removida."); };
$("cExcluir").onclick = () => { const x = cadGroups().find(y => y.k === cadEdit); if (x) cadExcluir(x); };
// v1037 — Cadastros: o formulário «Novo cadastro» fica recolhido (só um botão) e abre ao tocar; edição e leitura de código abrem sozinhas
function cadForm(abrir) { const f = $("cForm"), t = $("cTitulo"); if (!f || !t) return; f.classList.toggle("cmin", !abrir); t.setAttribute("aria-expanded", abrir ? "true" : "false"); if (abrir) setTimeout(() => { try { if (!$("cNome").value) $("cNome").focus(); } catch (e) {} }, 60); }
document.addEventListener("click", e => { const t = e.target.closest("#cTitulo"); if (t && $("cForm").classList.contains("cmin")) cadForm(true); else if (t && !cadEdit) cadForm(false); });
function cadReset() { cadFotoZera(); cadEdit = null; cadForm(false); if ($("cEanAv")) { $("cEanAv").hidden = true; $("cEanAv").innerHTML = ""; } ["cNome", "cEan", "cPlu", "cDon"].forEach(i => $(i).value = ""); $("cTitulo").textContent = "Novo cadastro"; $("cSalvar").textContent = "Cadastrar"; $("cCancela").hidden = true; $("cEditAcoes").hidden = true; cFormMostra(false); $("cEanN").textContent = "0/13"; simOk = ""; if ($("cSim")) { $("cSim").hidden = true; $("cSim").innerHTML = ""; } }
function cadSimList() {   // cadastros com nome igual ou parecido ao que está sendo digitado
  const nm = $("cNome").value.trim().replace(/\s+/g, " "); if (nm.length < 3) return [];
  const own = cadEdit ? (cadGroups().find(y => y.k === cadEdit) || {}).name || "" : "", me = norm(nm), ig = norm(own);
  const ex = [...new Set(products.filter(p => p.name && !p.lixo && norm(p.name) === me && me !== ig).map(p => p.name.trim()))];
  return ex.concat(similarNames(nm, own).filter(n => norm(n) !== ig));
}
function cadSimPaint() {
  const l = cadSimList().slice(0, 4), b = $("cSim"); b.hidden = !l.length; if (!l.length) { b.innerHTML = ""; return; }
  b.innerHTML = `<b>Já existe:</b> ` + l.map(n => `<button type="button" data-sim="${esc(n)}">${esc(n)}</button>`).join("") + `<small>Toque no nome para usar esse cadastro.</small>`;
}
$("cNome").addEventListener("input", () => { simOk = ""; cadSimPaint(); });
$("cSim").onclick = e => { const b = e.target.closest("[data-sim]"); if (!b) return; const x = cadGroups().find(y => norm(y.name) === norm(b.dataset.sim)); if (x) { cadAbrir(x); cadSimPaint(); toast("Cadastro aberto para editar."); } };
function eanPerto(v) {   // EANs já cadastrados que diferem em 1 dígito (ou 2 dígitos trocados de lugar) do digitado
  const out = new Map(); products.forEach(p => { const b = p.barcode; if (!b || b.length !== v.length || b === v || p.lixo) return; let d = 0, pos = []; for (let i = 0; i < v.length; i++) if (v[i] !== b[i]) { d++; pos.push(i); } if (d === 1 || (d === 2 && pos[1] === pos[0] + 1 && v[pos[0]] === b[pos[1]] && v[pos[1]] === b[pos[0]])) out.set(b, p.name); });
  return [...out];
}
function cadEanAviso() {
  const v = $("cEan").value.trim(), av = $("cEanAv"); let h = "";
  if (v.length >= 6) {
    const dono = products.find(p => p.barcode === v && !p.lixo), meu = cadEdit ? (cadGroups().find(y => y.k === cadEdit) || {}) : {};
    if (dono && norm(dono.name) !== norm(meu.name || "")) h += `<b>Este código já é de «${esc(dono.name)}».</b> <button type="button" data-ceanuse="${esc(dono.name)}">Abrir esse cadastro</button>`;
    if (v.length === 13 && !isScale(v) && !eanOk(v)) { h += `<b>Código inválido:</b> algum número está errado (erro de digitação). Confira ou toque em Bipar.`; eanPerto(v).slice(0, 3).forEach(([b, n]) => { h += ` <button type="button" data-ceanfix="${b}">Será ${b} (${esc(n)})?</button>`; }); }
    else if (!dono && v.length >= 8) eanPerto(v).slice(0, 2).forEach(([b, n]) => { h += `<b>Parecido com o código de «${esc(n)}»</b> (${b}). <button type="button" data-ceanfix="${b}">Usar ${b}</button>`; });
  }
  av.hidden = !h; av.innerHTML = h;
}
$("cEanAv").onclick = e => { const f = e.target.closest("[data-ceanfix]"), u = e.target.closest("[data-ceanuse]");
  if (f) { $("cEan").value = f.dataset.ceanfix; $("cEan").dispatchEvent(new Event("input")); const d = products.find(p => p.barcode === f.dataset.ceanfix); if (d) { const x = cadGroups().find(y => norm(y.name) === norm(d.name)); if (x) { cadAbrir(x); cadEanAviso(); } } }
  else if (u) { const x = cadGroups().find(y => norm(y.name) === norm(u.dataset.ceanuse)); if (x) { cadAbrir(x); cadEanAviso(); toast("Cadastro aberto para editar."); } } };
$("cEan").oninput = () => { const v = $("cEan").value.replace(/\D/g, "").slice(0, 13); $("cEan").value = v; $("cEanN").textContent = v.length + "/13"; cadEanAviso(); };
const cMaisAuto = () => { const d = $("cMais"); if (d && ($("cPlu").value || $("cDon").value)) d.open = true; };   // v674: «Mais códigos» abre sozinho quando há PLU/interno
$("cPlu").oninput = () => { $("cPlu").value = $("cPlu").value.replace(/\D/g, "").slice(0, 6); };
$("cDon").oninput = () => { $("cDon").value = $("cDon").value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12); };
$("cBusca").oninput = cadPaint; $("cCancela").onclick = () => { const pos = cadPos; cadPos = null; cadReset(); cadVoltaPos(pos); };
// v1008: busca sempre à vista (fica no topo ao rolar) com ✕ para limpar e começar outra; tocar no campo seleciona o texto para trocar na hora
{ const i = $("cBusca"), w = document.createElement("div"); w.className = "cbwrap"; i.parentNode.insertBefore(w, i); w.appendChild(i);
  const x = document.createElement("button"); x.type = "button"; x.id = "cBuscaX"; x.className = "cbx hidden"; x.setAttribute("aria-label", "Limpar a busca e pesquisar outro"); x.textContent = "✕"; w.appendChild(x);
  const mostra = () => x.classList.toggle("hidden", !i.value);
  i.addEventListener("input", mostra); i.addEventListener("focus", () => { setTimeout(() => { try { i.select(); } catch (e) {} }, 0); });
  x.onclick = () => { i.value = ""; mostra(); cadPaint(); window.scrollTo({ top: 0, behavior: "smooth" }); try { i.focus(); } catch (e) {} };
  new MutationObserver(mostra).observe(i, { attributes: true, attributeFilter: ["value"] }); setInterval(mostra, 700); }
$("cSalvar").onclick = async () => {
  const name = $("cNome").value.trim().replace(/\s+/g, " "), ean = $("cEan").value.trim(), plu = $("cPlu").value.trim(), don = $("cDon").value.trim().toUpperCase();
  if (!name) { toast("Digite o nome do produto."); return $("cNome").focus(); }
  if (ean && !/^\d{6,13}$/.test(ean)) { toast("O código de barras deve ter de 6 a 13 números."); return $("cEan").focus(); }
  const mine = cadEdit ? products.filter(x => x.name && cadKey(x) === cadEdit) : [];
  const outros = products.filter(x => !mine.includes(x));
  let d;
  if (ean.length === 13 && !isScale(ean) && !eanOk(ean)) { cadEanAviso(); if (!(await askConfirm({ icon: "⚠️", title: "Código de barras inválido", text: ean, sub: "Algum número está errado (erro de digitação). Confira ou bipe o produto.", ok: "Salvar mesmo assim", cancel: "Corrigir" }))) return $("cEan").focus(); }
  if (ean && (d = outros.find(x => x.barcode === ean))) return toast(`Esse código de barras já pertence a «${d.name}».`);
  if (plu && (d = outros.find(x => x.codigo_balanca && Number(x.codigo_balanca) === Number(plu)))) return toast(`Esse código de balança já pertence a «${d.name}».`);
  if (don && (d = outros.find(x => String(x.codigo_doacao || "").toUpperCase() === don))) return toast(`Esse código interno já pertence a «${d.name}».`);
  if (!ean && !mine.length && outros.some(x => norm(x.name || "") === norm(name) && !x.barcode)) return toast("Já existe um produto com esse nome.");
  if (!cadEdit && simOk !== norm(name)) { const sl = cadSimList(); if (sl.length) { simOk = norm(name); cadSimPaint(); return toast("Já existe «" + sl[0] + "». Toque no nome para usar, ou em Cadastrar de novo para criar mesmo assim."); } }
  const f = { name, barcode: ean, codigo_balanca: plu, codigo_doacao: don }, fail = e => { console.error(e); toast("Erro ao salvar na nuvem (confira as regras do Firebase)."); };
  if (mine.length) {
    if (mine[0].name && fotoK(mine[0].name) !== fotoK(name)) fotoMove(mine[0].name, name);   // v516: a foto acompanha o nome novo também na tela de Cadastros
    if (db) { const ts = V.serverTimestamp(); mine.forEach(x => V.updateDoc(V.doc(db, "products", x.id), { ...f, updatedAt: ts }).catch(fail)); }
    else { mine.forEach(x => Object.assign(x, f)); persist(); render(); }
    toast("Cadastro atualizado.");
  } else {
    const rec = { ...f, category: SETOR === FIS ? FIS : CATSET, expiry: "", quantity: 1, por: myName() };
    if (db) { const ts = V.serverTimestamp(); V.addDoc(V.collection(db, "products"), { ...rec, createdAt: ts, updatedAt: ts }).catch(fail); }
    else { products.push({ ...rec, id: uid(), updatedAt: Date.now() }); persist(); render(); }
    toast("«" + name + "» cadastrado.");
  }
  if (cFotoFile) fotoGravaNome(name, cFotoFile).then(ok => ok && toast("Foto salva no produto."));
  const pos = cadPos, nk = mine.length ? cadKey({ ...mine[0], ...f }) : null; cadPos = null;
  cadReset(); $("cForm").classList.remove("fisopen", "perSel"); setTimeout(cadPaint, db ? 600 : 0); if (nk != null) cadVoltaPos(pos, nk);
};
{
  const pf = () => { $("cSetorF").innerHTML = [["", "Todos"], ["FLV", "🥬 FLV"], [PER, "🧀 Perecíveis"]].map(([k, t]) => `<button type="button" data-fs="${esc(k)}" class="${k === fSet ? "on" : ""}">${t}</button>`).join(""); };
  pf(); $("cSetorF").onclick = e => { const b = e.target.closest("[data-fs]"); if (!b) return; fSet = b.dataset.fs; pf(); cadPaint(); };
  $("cFisNovo").onclick = () => { $("cMais").open = true; $("cForm").classList.toggle("fisopen"); if ($("cForm").classList.contains("fisopen")) { $("cNome").focus(); $("cForm").scrollIntoView({ block: "start" }); } }; }
$("cFilt").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; cFiltro = cFiltro === b.dataset.f ? "" : b.dataset.f; cadPaint(); };
function fisSub(plu, nome, don) {   // v1022 — Fiscal: código completo (com o último dígito, sem cor) e interno, pequenos, abaixo do código de balança
  const cheio = String(plu || ""), compl = cheio && cheio !== pluBase(cheio, nome) ? cheio : "";
  if (!compl && !don) return "";
  return `<span class="fsub">${compl ? `<span>Completo <b>${esc(compl)}</b></span>` : ""}${don ? `<span>Interno <b>${esc(don)}</b></span>` : ""}</span>`;
}
const fisCod = x => { const curto = /^\d{1,7}$/.test(x.barcode || ""); return { plu: x.plu || (curto ? x.barcode : ""), ean: curto ? "" : x.barcode }; };   // v909: PLU guardado no campo EAN (curto) também conta como cód. de balança
let fisAtAberto = false;   // v938: «Mais buscados» sempre abre recolhido
const FIS_PEND = "validamais-fis-pend";
function fisPendList(all) { let l = store.get(FIS_PEND, []); if (!Array.isArray(l)) l = []; const nn = l.filter(t => !all.some(x => norm(x.name) === norm(t.t))); if (nn.length !== l.length) { store.set(FIS_PEND, nn); } return nn; }
const FIS_USO = "validamais-fis-uso", FIS_FIX = "validamais-fis-fix";
// v961: etiqueta de balança PRIX (UPC-A de 12 dígitos): 2 + item (5) + TOTAL em centavos (5) + dígito verificador — conferido numa etiqueta real (R$ 7,09 → 2 00307 00709 6)
let fisPrixFull = "";
function fisCodTela(c, nome) {   // v962: tela branca, código no maior tamanho possível e tela acesa — para o leitor do caixa
  if (!c) return; const ov = document.createElement("div"); ov.id = "fcTela";
  ov.innerHTML = `<div class="fcts"></div><div class="fctn">${esc(nome || "")}</div><div class="fctc">${c[0]} ${c.slice(1, 6)} ${c.slice(6, 11)} ${c[11]}</div><div class="fcth">Toque para fechar</div>`;
  ov.querySelector(".fcts").innerHTML = ean13Svg("0" + c, 10); document.body.appendChild(ov); ean13Fit(ov.querySelector("svg"), window.innerWidth);
  let wl = null; try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(w => { wl = w; }).catch(() => {}); } catch (e) {}
  ov.onclick = () => { try { wl && wl.release(); } catch (e) {} ov.remove(); }; }
const fisPrixOk = plu => /^\d{1,5}$/.test(String(plu || "")) && Number(plu) > 0;
function fisPrix(plu0, txt, nome) { const plu = pluBase(plu0, nome);
  const v = parseFloat(String(txt || "").replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")), c = Math.round(v * 100);
  if (!isFinite(v) || c < 1 || c > 99999) return { err: "Digite o total da etiqueta (de R$ 0,01 até R$ 999,99)." };
  const d = "2" + String(Number(plu)).padStart(5, "0") + String(c).padStart(5, "0");
  const dv = (10 - ((d.split("").reduce((t, n, i) => t + n * (i % 2 ? 1 : 3), 0)) % 10)) % 10;
  return { code: d + dv, total: c / 100, plu: Number(plu) }; }
function cadCodigos(x, li) {   // v915 — Fiscal: cartão do produto (foto, códigos, código de barras sob demanda, editar)
  { const u = store.get(FIS_USO, {}); u[x.k] = (u[x.k] || 0) + 1; store.set(FIS_USO, u); }
  try { const vv = store.get("validamais-fis-vistos", []).filter(n => n !== x.name); vv.unshift(x.name); store.set("validamais-fis-vistos", vv.slice(0, 4)); } catch (e) {}   // v1014: «vistos por último»
  const fc = fisCod(x); let gerado = false, e0 = fc.ean;   // produto de peso sem EAN: código da balança = 2 + PLU (6 díg.) + 00000 (sem peso) + dígito verificador
  if (!e0 && /^\d{1,6}$/.test(fc.plu || "")) { const b12 = "2" + String(fc.plu).padStart(6, "0") + "00000"; e0 = b12 + ((10 - b12.split("").reduce((t, n, i) => t + n * (i % 2 ? 3 : 1), 0) % 10) % 10); gerado = true; }
  const e13 = /^\d{12}$/.test(e0) ? "0" + e0 : e0, svg = /^\d{13}$/.test(e13) ? ean13Svg(e13) : "", cat = x.p.category;
  const foto = () => fotoVal(fotoK(x.name)) || "";
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "codModal";
  const chip = (cl, t, v) => `<span class="fch ${cl}${v ? "" : " vz"}"><i>${t}</i><b>${v || "—"}</b></span>`;
  bg.innerHTML = `<section class="sheet fcard" role="dialog" aria-modal="true" aria-label="Produto"><div class="sheethead"><h2>${setEmo(cat, x.name)} ${esc(x.name)}</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note">${esc(cat === PER ? "Perecíveis" : cat === FIS ? "Cadastrado pelo Fiscal" : cat)}</p>
    <div class="fcfoto" id="fcFoto"></div>
    <div class="fcod">${chip("bal", "CÓD. BALANÇA", fc.plu ? esc(pluBase(fc.plu, x.name)) : "")}${fisSub(fc.plu, x.name, x.don)}${chip("ean", "EAN", fc.ean ? esc(fc.ean) : "")}</div>
    <div class="fcbtns"><button type="button" class="secondary" data-fbar>▥ Abrir código de barras</button><button type="button" class="secondary" data-fed>✏️ Editar</button></div>
    ${SETOR === FIS ? '<button type="button" class="secondary ocbtn" data-fprob>⚠ Relatar problema</button>' : ""}
    ${li != null && labels[li] ? `<button type="button" class="secondary" data-fet style="width:100%;margin:0 0 8px;min-height:48px;font-weight:700">${labels[li].fo ? "🏷 Ver foto da etiqueta" : "📷 Tirar foto da etiqueta"}</button>` : ""}
    ${fisPrixOk(fc.plu) ? `<div class="fcprec"><label for="fcPrc">Etiqueta de balança: preço e peso</label><div class="fcdois"><div><small>Preço R$/kg</small><input id="fcPrc" inputmode="decimal" autocomplete="off" placeholder="Ex.: 15,90"></div><div><small>Peso (kg)</small><input id="fcPeso" inputmode="decimal" autocomplete="off" placeholder="Ex.: 0,450"></div></div><label for="fcTot" class="fctl">Total R$ (calculado, pode corrigir)</label><div class="stepper"><input id="fcTot" inputmode="decimal" autocomplete="off" placeholder="Ex.: 7,09"><button type="button" class="secondary" data-fgerar>Gerar etiqueta</button></div><div id="fcGer" hidden></div></div>` : ""}
    <div id="fcBar" hidden>${e0 ? `<div class="codbar">${svg ? `<div class="codsvg">${svg}</div>` : ""}<b class="codnum">${esc(e0)}</b>${gerado ? "<small>Código gerado do cód. de balança (sem peso). Se o caixa pedir o peso, use a etiqueta da balança.</small>" : ""}${svg ? "" : "<small>Sem desenho (não é EAN-13): digite no caixa.</small>"}</div>` : '<p class="note">Sem código de barras nem cód. de balança para gerar.</p>'}</div></section>`;
  const pintaFoto = () => { const d = foto(); bg.querySelector("#fcFoto").innerHTML = d ? `<img src="${d}" alt="Foto do produto">` : ""; }; pintaFoto();
  const bp = document.createElement("button"); bp.type = "button"; bp.className = "secondary fpin"; bp.style.cssText = "width:100%;margin-top:10px;min-height:48px;font-weight:700"; bp.textContent = "← Retornar"; bp.onclick = () => bg.remove();
  bg.querySelector(".sheet").appendChild(bp);
  bg.addEventListener("input", ev2 => { if (!ev2.target.closest("#fcPrc,#fcPeso")) return; const nz = id => parseFloat(String(bg.querySelector(id).value).replace(/[^\d,.]/g, "").replace(",", ".")), pr = nz("#fcPrc"), pe = nz("#fcPeso");
      if (isFinite(pr) && isFinite(pe) && pr > 0 && pe > 0) bg.querySelector("#fcTot").value = (Math.round(pr * pe * 100) / 100).toFixed(2).replace(".", ","); });
  bg.onclick = ev => { if (ev.target === bg || ev.target.closest("[data-x]")) { bg.remove(); return; }
    if (ev.target.closest("[data-fbar]")) { const b = bg.querySelector("#fcBar"); b.hidden = !b.hidden; ev.target.closest("[data-fbar]").textContent = b.hidden ? "▥ Abrir código de barras" : "▥ Esconder código de barras"; if (!b.hidden) b.scrollIntoView({ block: "nearest" }); return; }
    if (ev.target.closest("[data-fgerar]")) { const r = fisPrix(fc.plu, bg.querySelector("#fcTot").value, x.name), out = bg.querySelector("#fcGer"); out.hidden = false;
      if (r.err) { out.innerHTML = `<p class="note">${esc(r.err)}</p>`; return; }
      const c = r.code; fisPrixFull = c;
      out.innerHTML = `<div class="codbar"><div class="codsvg" style="display:flex;justify-content:center">${ean13Svg("0" + c, 10)}</div><b class="codnum">${c[0]} ${c.slice(1, 6)} ${c.slice(6, 11)} ${c[11]}</b><small>${(() => { const nz = id => parseFloat(String(bg.querySelector(id).value).replace(/[^\d,.]/g, "").replace(",", ".")), pr = nz("#fcPrc"), pe = nz("#fcPeso"); return isFinite(pr) && isFinite(pe) && pr > 0 && pe > 0 ? `${pe.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} kg × R$ ${brl(pr)}/kg = ` : ""; })()}Total R$ ${brl(r.total)} · item ${r.plu}. Se o caixa não ler, digite: <b>${c}</b></small></div><button type="button" class="secondary" data-ffull style="width:100%;min-height:52px;font-weight:800;margin-top:8px">🔆 Tela cheia para o caixa</button>`;
      ean13Fit(out.querySelector("svg"), out.querySelector(".codsvg").clientWidth || 300); out.scrollIntoView({ block: "nearest" }); return; }
    if (ev.target.closest("[data-ffull]")) { fisCodTela(fisPrixFull, x.name); return; }
    if (ev.target.closest("[data-fprob]")) { ocReportar(x); return; }   // v959: relatar problema ao Admin
    if (ev.target.closest("[data-fet]")) { etqFotoVer(li); return; }   // v958: foto da etiqueta tirada no bip
    if (ev.target.closest("[data-fed]")) { bg.remove(); if (curTab !== "Cadastros") { go("Cadastros"); setTimeout(() => cadAbrir(x), 60); } else cadAbrir(x); return; }   // v957: vindo da aba Etiquetas, troca para Cadastros antes de editar
    const im = ev.target.closest("#fcFoto img"); if (im) fotoZoom(im.src, x.name); };
  document.body.appendChild(bg); }
let fisTodos = false, fisPl = [], fisPlOk = false;
function fisPlLoad() { if (fisPlOk) return; fisPlOk = true; fisPl = store.get(PL_K, []) || [];
  // v929: V não exporta getDoc — ler o documento com onSnapshot (que o vendor expõe) e encerrar na 1ª resposta.
  //       Sem isso, a troca para Fiscal lançava TypeError no meio de cadPaint() e a aba antiga ficava na tela.
  if (!db) return;
  let un = null, fim = false; const pronto = () => { if (fim) return; fim = true; try { un && un(); } catch (e) {} };
  try { un = V.onSnapshot(V.doc(db, "sh_cfg", "plantas"), sn => { pronto();
    if (sn.exists() && Array.isArray(sn.data().l)) { fisPl = sn.data().l; if (SETOR === FIS) cadPaint(); }
  }, pronto); if (fim) pronto(); } catch (e) { pronto(); } }
$("mnCad").addEventListener("click", () => { if (SETOR !== FIS) return; fisTodos = true; $("cBusca").value = ""; cadPaint(); window.scrollTo(0, 0); });
// v930: abas inferiores do Fiscal — «Buscar produto» foca a busca; «Cadastros» mostra todos os cadastros
document.addEventListener("click", e => {
  if (SETOR !== FIS || !e.target || !e.target.closest) return;
  if (e.target.closest("#tbDoacao")) {   // nav.js liga este botão à Doação: barra o clique e abre a busca do Fiscal
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    fisTodos = false; $("cBusca").value = ""; $("navCadastros").click();
    setTimeout(() => { try { $("cBusca").focus(); } catch (x) {} }, 60); window.scrollTo(0, 0); return;
  }
}, true);
$("cLista").onclick = e => { { const fx = e.target.closest("[data-fatdel]"); if (fx) { const k = fx.dataset.fatdel, u = store.get(FIS_USO, {}); delete u[k]; store.set(FIS_USO, u); store.set(FIS_FIX, store.get(FIS_FIX, []).filter(y => y !== k)); cadPaint(); return; } const pb = e.target.closest("[data-fpend]"); if (pb) { const t = $("cBusca").value.trim(); if (t) { const l = store.get(FIS_PEND, []); if (!l.some(x => norm(x.t) === norm(t))) l.unshift({ id: uid(), t, em: Date.now() }); store.set(FIS_PEND, l.slice(0, 50)); toast("Deixado pendente ✓"); $("cBusca").value = ""; cadPaint(); } return; }
  const fd = e.target.closest("[data-fpdel]"); if (fd) { store.set(FIS_PEND, store.get(FIS_PEND, []).filter(x => x.id !== fd.dataset.fpdel)); cadPaint(); return; }
  const fc = e.target.closest("[data-fpcad]"); if (fc) { const it = store.get(FIS_PEND, []).find(x => x.id === fc.dataset.fpcad); if (it) { $("cBusca").value = it.t; const b = document.createElement("button"); b.dataset.cnovo = "1"; $("cLista").appendChild(b); b.click(); b.remove(); } return; } }
  { const tg = e.target.closest("[data-fatog]"); if (tg) { const col = fisAtAberto; fisAtAberto = !fisAtAberto; const f = tg.closest(".fatal"); f.classList.toggle("rec", col); tg.setAttribute("aria-expanded", col ? "false" : "true"); return; } } if (e.target.closest("[data-ctodos]")) { fisTodos = false; cadPaint(); window.scrollTo(0, 0); return; } if (e.target.closest("[data-cnovo]")) { const t = $("cBusca").value.trim(); cadReset(); cFormMostra(true); $("cMais").open = true; if (/^\d{1,7}$/.test(t)) $("cPlu").value = t; else $("cNome").value = t.replace(/(^|\s)\p{L}/gu, m => m.toUpperCase()); $("cCancela").hidden = false; window.scrollTo(0, 0); setTimeout(() => (/^\d{1,7}$/.test(t) ? $("cNome") : $("cPlu")).focus(), 50); return; } const dt = e.target.closest("[data-cdet]"); if (dt && SETOR === FIS) { const x = cadGroups().find(y => y.k === dt.dataset.cdet); if (x) cadCodigos(x); return; }
  const b = e.target.closest("[data-ced],[data-cdel],[data-crev],[data-cres]"); if (!b) return;
  if (b.dataset.cres !== undefined) { const x = cadGroups().find(y => y.k === b.dataset.cres); if (x) dupResolver(x); return; }
  if (b.dataset.crev !== undefined) { const x = cadGroups().find(y => y.k === b.dataset.crev); if (!x) return; const on = !revOn(x.name); revSet(x.name, on); cadPaint(); toast(on ? "Marcado para revisar." : "Marca de revisão removida."); return; }
  if (b.dataset.ced !== undefined) { const x = cadGroups().find(y => y.k === b.dataset.ced); if (x) cadAbrir(x); return; }
  const x = cadGroups().find(y => y.k === b.dataset.cdel); if (x) cadExcluir(x); };
// v1075: depois de salvar (ou cancelar) a edição, a lista volta para onde estava
let cadPos = null;
const cadLinha = k => { const el = [...$("cLista").querySelectorAll("[data-ced],[data-cdet]")].find(n => n.dataset.ced === k || n.dataset.cdet === k); return el ? el.closest(".cadrow,.cadtb") || el : null; };
function cadGuardaPos(k) { const el = cadLinha(k); cadPos = el && el.getBoundingClientRect().height ? { k, top: el.getBoundingClientRect().top, y: window.scrollY } : null; }
function cadVoltaPos(pos, k) { if (!pos) return; const ir = () => { const el = cadLinha(k || pos.k); if (el) window.scrollBy(0, el.getBoundingClientRect().top - pos.top); else window.scrollTo(0, pos.y); }; requestAnimationFrame(ir); setTimeout(ir, 700); }
function cadAbrir(x) { cadGuardaPos(x.k); cadEdit = x.k;
  cFormMostra(true); $("cNome").value = x.name; $("cEan").value = x.barcode; $("cPlu").value = x.plu; $("cDon").value = x.don; cMaisAuto(); $("cEanN").textContent = x.barcode.length + "/13";
  cadForm(true); $("cTitulo").textContent = "Editando cadastro"; $("cSalvar").textContent = "Salvar alterações"; $("cCancela").hidden = false; $("cEditAcoes").hidden = false; $("cRevBtn").textContent = revOn(x.name) ? "🚩 Tirar marca de revisar" : "🚩 Marcar para revisar";
  { cFotoFile = null; const d = fotoCache[fotoK(x.name)] || "", box = $("cFotoBox"); box.hidden = !d; box.innerHTML = d ? `<img class="pf-img" src="${d}" alt="Foto atual do produto"><div class="cfi"><b>Foto atual do produto</b><small class="muted">Para trocar, toque em «Trocar foto» e depois em «Salvar alterações».</small></div>` : ""; $("cFotoBtn").textContent = d ? (SETOR === FIS ? "📷 Trocar foto" : "📷 Trocar foto do produto") : (SETOR === FIS ? "📷 Tirar foto" : CAD_FOTO_TXT); }   // mostra a foto que o produto já tem e deixa trocar
  window.scrollTo(0, 0); }
function cadApagar(x) {   // manda o cadastro e todos os lotes para a lixeira (3 dias) e tira a marca de revisar
  const agora = Date.now();
  x.l.forEach(p => { if (db) V.updateDoc(V.doc(db, "products", p.id), { lixo: agora, updatedAt: V.serverTimestamp() }).catch(() => {
    // as regras da nuvem não aceitam o campo "lixo": guarda uma cópia neste aparelho e apaga na nuvem
    const { id, ...dados } = p; const cp = { ...dados, id, lixo: agora }; delete cp.updatedAt; delete cp.createdAt;
    lixoLocalGravar(lixoLocalLer().concat([cp]));
    V.deleteDoc(V.doc(db, "products", id)).catch(() => toast("Não foi possível excluir."));
  }); });
  if (!db) { x.l.forEach(p => { p.lixo = agora; }); lixeira = lixeira.concat(x.l); products = products.filter(p => !x.l.includes(p)); persist(); render(); lixoBtn(); }
  if (!products.some(p => p.name && norm(p.name) === norm(x.name) && !x.l.includes(p))) revSet(x.name, false);
  if (cadEdit === x.k) cadReset(); }
function lixoBtn() { const b = $("cLixo"); if (!b) return; b.hidden = !lixeira.length; b.textContent = "🗑 Lixeira (" + lixoGrupos().length + ")"; }
function lixoGrupos() {
  const m = new Map(); lixeira.forEach(p => { const k = norm(p.name || "") + "|" + (p.barcode || ""); const g = m.get(k) || { k, name: p.name || "(sem nome)", barcode: p.barcode || "", l: [], t: 0 }; g.l.push(p); g.t = Math.max(g.t, Number(p.lixo) || 0); m.set(k, g); });
  return [...m.values()].sort((a, b) => b.t - a.t);
}
function lixoRestaurar(g) {
  if (db) g.l.forEach(p => {
    if (p.loc) { const { id, lixo, loc, ...d } = p; const ts = V.serverTimestamp(); V.addDoc(V.collection(db, "products"), { ...d, createdAt: ts, updatedAt: ts }).then(() => lixoLocalGravar(lixoLocalLer().filter(q => q.id !== id))).catch(() => toast("Não foi possível restaurar.")); }
    else V.updateDoc(V.doc(db, "products", p.id), { lixo: V.deleteField(), updatedAt: V.serverTimestamp() }).catch(() => toast("Não foi possível restaurar.")); });
  else { g.l.forEach(p => { delete p.lixo; }); lixeira = lixeira.filter(p => !g.l.includes(p)); products = products.concat(g.l); persist(); render(); }
}
function lixoApagar(g) {
  if (db) g.l.forEach(p => { if (p.loc) lixoLocalGravar(lixoLocalLer().filter(q => q.id !== p.id)); else V.deleteDoc(V.doc(db, "products", p.id)).catch(() => toast("Não foi possível excluir.")); });
  else { lixeira = lixeira.filter(p => !g.l.includes(p)); persist(); }
}
function lixoAbrir() {
  if (!lixeira.length) { toast("A lixeira está vazia."); return; }
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "lixoModal";
  const desenha = () => { const gs = lixoGrupos();
    bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Lixeira"><div class="sheethead"><h2>🗑 Lixeira</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
      <p class="note">Cadastros excluídos ficam aqui por <b>3 dias</b>. Depois somem de vez.</p>
      ${gs.map((g, i) => { const dias = Math.max(1, Math.ceil((g.t + LIXO_MS - Date.now()) / 864e5));
        return `<div class="dprow"><b>${esc(g.name)}</b><small>${g.barcode ? "EAN " + esc(g.barcode) + " · " : ""}${g.l.length > 1 ? g.l.length + " lotes · " : ""}some em ${dias} dia${dias > 1 ? "s" : ""}</small>
        <div class="dpbtns"><button type="button" class="primary" data-rest="${i}">Restaurar</button><button type="button" class="secondary" data-del="${i}">Excluir de vez</button></div></div>`; }).join("") || '<p class="note">Lixeira vazia.</p>'}</section>`; return gs; };
  let gs = desenha(); document.body.appendChild(bg);
  const fecha = () => { bg.remove(); setTimeout(() => { lixoBtn(); cadPaint(); }, db ? 600 : 0); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) return fecha();
    const b = e.target.closest("[data-rest],[data-del]"); if (!b) return; const g = gs[Number(b.dataset.rest ?? b.dataset.del)]; if (!g) return;
    if (b.dataset.rest !== undefined) { lixoRestaurar(g); toast("«" + g.name + "» restaurado."); }
    else { if (!confirm(`Excluir «${g.name}» de vez?\n\nIsto não pode ser desfeito.`)) return; lixoApagar(g); toast("Excluído de vez."); }
    lixeira = lixeira.filter(p => !g.l.includes(p)); gs = desenha(); if (!gs.length) fecha(); }; }
function cadExcluir(x) {
  if (!confirm(`Excluir «${x.name}»${x.l.length > 1 ? " e seus " + x.l.length + " lotes" : ""}?\n\nFica 3 dias na lixeira, onde dá para restaurar.`)) return false;
  cadApagar(x); toast("Cadastro enviado para a lixeira."); setTimeout(cadPaint, db ? 600 : 0); return true; }
// código repetido: mostra todos os produtos que usam o código e deixa escolher onde ele fica
const CAMPO = { ean: "barcode", plu: "codigo_balanca", doa: "codigo_doacao" };
function dupResolver(x) {
  const mapa = codMapa(), dups = dupGrupo(x, mapa); if (!dups.length) { toast("Esse código não está mais repetido."); return; }
  const d = dups[0], campo = CAMPO[d.t], chave = codChave(d.t, d.c), nomes = new Set([x.name, ...d.outros].map(norm));
  const itens = cadGroups().filter(g => nomes.has(norm(g.name)) && g.l.some(r => codChave(d.t, r[campo]) === chave));
  if (itens.length < 2) { toast("Esse código não está mais repetido."); return; }
  const linha = g => `<div class="dprow" data-g="${esc(g.k)}"><b>${esc(g.name)}</b><small>EAN ${g.barcode ? (d.t === "ean" ? `<mark>${esc(g.barcode)}</mark>` : esc(g.barcode)) : "—"} · PLU ${g.plu ? (d.t === "plu" ? `<mark>${pluH(g.plu, g.name)}</mark>` : pluH(g.plu, g.name)) : "—"} · Interno ${g.don ? (d.t === "doa" ? `<mark>${esc(g.don)}</mark>` : esc(g.don)) : "—"}</small>
    <div class="dpbtns"><button type="button" class="primary" data-keep="${esc(g.k)}">Manter este e excluir os outros</button><button type="button" class="secondary" data-edit="${esc(g.k)}">Editar</button><button type="button" class="secondary" data-del="${esc(g.k)}">Excluir</button></div></div>`;
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "dupModal";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Código repetido"><div class="sheethead"><h2>${tNome(d.t, SETOR === PER)} ${esc(d.c)} repetido</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note">Este código está em ${itens.length} produtos. Escolha qual cadastro fica: <b>os outros são excluídos</b> (com os lotes deles).${dups.length > 1 ? ` Este produto tem mais ${dups.length - 1} código(s) repetido(s).` : ""}</p>${itens.map(linha).join("")}</section>`;
  document.body.appendChild(bg);
  const fecha = () => { bg.remove(); setTimeout(cadPaint, db ? 600 : 0); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) return fecha();
    const k = (e.target.closest("[data-keep],[data-edit],[data-del]") || {}).dataset; if (!k) return;
    const find = id => itens.find(g => g.k === id);
    if (k.keep !== undefined) { const fica = find(k.keep), fora = itens.filter(g => g !== fica);
      if (!confirm(`Manter «${fica.name}» e EXCLUIR ${fora.length > 1 ? "estes " + fora.length + " cadastros" : "este cadastro"}?\n\n${fora.map(g => "• " + g.name + (g.l.length > 1 ? " (" + g.l.length + " lotes)" : "")).join("\n")}\n\nFicam 3 dias na lixeira, onde dá para restaurar.`)) return;
      fora.forEach(cadApagar); toast(fora.length > 1 ? fora.length + " cadastros excluídos. Ficou «" + fica.name + "»." : "Cadastro excluído. Ficou «" + fica.name + "»."); return fecha(); }
    if (k.edit !== undefined) { const g = find(k.edit); bg.remove(); cadAbrir(g); return; }
    if (k.del !== undefined) { const g = find(k.del); if (cadExcluir(g)) bg.remove(); } }; }
$("navCadastros").addEventListener("click", cadPaint);
if ($("cLixo")) $("cLixo").onclick = lixoAbrir;
// ---------- Cadastros: preencher o código lendo com a câmera ----------
async function cadScan(code) {
  stopScanner(); closeModal();
  cadForm(true);
  const d = String(code).replace(/\D/g, "");
  sinal(!d || (!isScale(d) && d.length > 13) || (!isScale(d) && !cadEdit && products.some(p => p.barcode === d)) ? "erro" : "ok");
  if (!d) return toast("Esse código não é só de números. Digite-o no campo.");
  if (isScale(d) && SETOR === FIS) {   // v1012 — Fiscal: etiqueta de balança abre o produto pelo código (PLU)
    const it = Number(parseScale(d).item);
    const ja = products.find(p => pluIgual(p, it));
    if (ja) { toast("Etiqueta de balança: abri «" + ja.name + "»."); $("cBusca").value = ""; cadPaint(); const b = document.querySelector('[data-ced="' + cadKey(ja).replace(/"/g, '\\"') + '"]'); if (b) b.click(); return; }
    $("cBusca").value = String(it); cadPaint();
    return toast("Não achei o código de balança " + it + " nos cadastros.");
  }
  if (isScale(d)) { $("cPlu").value = String(Number(parseScale(d).item)).slice(0, 6); cMaisAuto(); toast("Etiqueta de balança: preenchi o código de balança (PLU)."); }
  else if (d.length > 13) return toast("Código com mais de 13 dígitos. Digite manualmente o que for válido.");
  else {
    const ja = achaEan(d);
    if (ja && !cadEdit) { toast("«" + ja.name + "» já tem esse código. Abri para editar."); $("cBusca").value = ""; cadPaint(); const b = document.querySelector('[data-ced="' + (cadKey(ja)).replace(/"/g, '\\"') + '"]'); if (b) b.click(); return; }
    $("cEan").value = d; $("cEan").dispatchEvent(new Event("input", { bubbles: true })); toast("Código lido: " + d);
  }
  if (!$("cNome").value.trim()) $("cNome").focus();
}
$("cBipar").onclick = () => openScan("cadastro");


// ---------- doação já lançada: itens bipados entram nela, sem criar outra ----------
const romAberta = () => curRom && !romEdit && !$("donaRomaneio").classList.contains("hidden") && document.body.dataset.tab === "Doacao";
function addToRom(nome, unidade, qtd, cod, bar) {
  qtd = Math.round(qtd * 1000) / 1000; if (!(qtd > 0)) return 0; buzz();
  const nm = nome.trim().slice(0, 60), pr = products.find(x => norm(x.name || "") === norm(nm)), itens = curRom.itens.map(i => ({ ...i }));
  let it = itens.find(i => norm(i.nome) === norm(nm) && i.unidade === unidade);
  if (it) { it.qtd = Math.round((it.qtd + qtd) * 1000) / 1000; it.lanc = (it.lanc || 1) + 1; if (!it.cod) it.cod = cod || ""; }
  else { it = { nome: nm, unidade, qtd, lanc: 1, cod: cod || (pr && (pr.codigo_doacao || pr.barcode || pr.codigo_balanca)) || "" }; itens.push(it); }
  const tot = u => Math.round(itens.filter(i => i.unidade === u).reduce((a, i) => a + i.qtd, 0) * 1000) / 1000;
  const campos = { itens: itens.map(({ nome, unidade, qtd, lanc, cod }) => ({ nome, unidade, qtd, lanc: lanc || 1, cod: cod || "" })), totalKg: tot("kg"), totalUn: tot("un"), editada: true };
  const fim = () => { Object.assign(curRom, campos); showRomaneio(curRom); if (!db) reloadLocalHist(); renderTop(); };
  const local = () => { const m = store.get(EDK, {}); if (curRom._id) { m[curRom._id] = campos; store.set(EDK, m); } };
  if (db && curRom._id) V.updateDoc(V.doc(db, "doacoes", curRom._id), campos).catch(err => { console.error(err); local(); toast("Salvo só neste aparelho: o Firebase não permite alterar doações na nuvem."); });
  else { const l = store.get(HK, []), y = l.find(z => String(z.em) === hid(curRom)); if (y) { Object.assign(y, campos); store.set(HK, l); } }
  fim(); toast(`${nm}: +${fq(qtd)} ${unidade} na doação de ${dataBR(curRom.data)} (total ${fq(it.qtd)} ${unidade})`); return it.qtd;
}
$("rAdd").onclick = () => openScan("doacao");
// ---------- continuar uma doação anterior: abre o lançamento na tela normal de doação e, ao finalizar, atualiza o mesmo lançamento ----------
function romContinuar() {
  if (!curRom) return; if (!hid(curRom) && !(db && curRom._id)) return toast("Aguarde o salvamento da doação e tente de novo.");
  if (don.cont) return toast("Já há uma doação anterior em continuação. Finalize ou cancele primeiro.");
  const pausa = don.itens.length || don.comecou ? { itens: don.itens, inicio: don.inicio, comecou: don.comecou } : null;
  don = { itens: curRom.itens.map(i => ({ key: norm(i.nome) + "|" + i.unidade, nome: i.nome, unidade: i.unidade, qtd: i.qtd, lanc: i.lanc || 1, cod: i.cod || "" })), inicio: new Date().toISOString(), cont: { id: hid(curRom), _id: curRom._id || "", data: curRom.data }, pausa };
  store.set(DK, don); $("donaRomaneio").classList.add("hidden"); $("donaEntrada").classList.remove("hidden"); try { if (typeof dView === "function") dView("lista"); } catch (e) {}
  renderDon(); window.scrollTo(0, 0); toast(`Doação de ${dataBR(curRom.data)} aberta: pode acrescentar itens.`);
}
function contCancela() {
  if (!don.cont || !confirm(`Cancelar a continuação da doação de ${dataBR(don.cont.data)}? O que você acrescentou agora será descartado (a doação original fica como estava).`)) return;
  const p = don.pausa; don = p ? { itens: p.itens, inicio: p.inicio, comecou: p.comecou } : { itens: [], inicio: new Date().toISOString() }; store.set(DK, don); renderDon(); toast("Continuação cancelada.");
}
function finalizaCont() {
  logAtv("doação", `continuou uma doação anterior (+ itens)`);
  const c = don.cont, itens = don.itens.map(({ nome, unidade, qtd, lanc, cod }) => ({ nome, unidade, qtd, lanc: lanc || 1, cod: cod || "" }));   // ordem de lançamento
  const tot = u => Math.round(itens.filter(i => i.unidade === u).reduce((a, i) => a + i.qtd, 0) * 1000) / 1000, campos = { itens, totalKg: tot("kg"), totalUn: tot("un"), editada: true };
  const ant = (curRom && hid(curRom) === c.id ? curRom : null) || histList.find(x => hid(x) === c.id) || {}, rec = { ...ant, data: c.data, ...campos, _id: c._id || ant._id };
  const local = () => { const m = store.get(EDK, {}); if (c._id) { m[c._id] = campos; store.set(EDK, m); } };
  if (db && c._id) V.updateDoc(V.doc(db, "doacoes", c._id), campos).catch(err => { console.error(err); local(); toast("Salvo só neste aparelho: o Firebase não permitiu alterar a doação na nuvem."); });
  else { const l = store.get(HK, []), y = l.find(z => String(z.em) === c.id); if (y) { Object.assign(y, campos); store.set(HK, l); } }
  const p = don.pausa; don = p ? { itens: p.itens, inicio: p.inicio, comecou: p.comecou } : { itens: [], inicio: new Date().toISOString() }; store.set(DK, don);
  renderDon(); showRomaneio(rec); if (!db) reloadLocalHist(); renderTop(); toast(`Doação de ${dataBR(c.data)} atualizada.`);
}
$("rCont").onclick = romContinuar; $("dContX").onclick = contCancela;
function finalizeDon() {
  if (don.cont) return finalizaCont();
  const tp = don.comecou ? { ini: don.comecou, fim: Date.now() } : null;
  logAtv("doação", `${don.itens.length} item(ns) lançado(s)` + (tp ? ` · durou ${dDur(tp.fim - tp.ini)} (${dHora(tp.ini)} às ${dHora(tp.fim)})` : ""));
  const rec = { data: iso(new Date()), por: myName().slice(0, 40), totalKg: Math.round(sumU("kg") * 1000) / 1000, totalUn: Math.round(sumU("un") * 1000) / 1000,
    itens: don.itens.map(({ nome, unidade, qtd, lanc, cod }) => ({ nome, unidade, qtd, lanc, cod: cod || "" })) };   // ordem de lançamento (romaneio)
  if (db) V.addDoc(V.collection(db, "doacoes"), { ...rec, em: V.serverTimestamp() }).then(r => { rec._id = r.id; }).catch(e => { console.error(e); toast("Erro ao salvar na nuvem (confira as regras). O romaneio foi gerado."); });
  else { const hh = store.get(HK, []), em = Date.now(); rec.em = em; hh.unshift({ ...rec }); store.set(HK, hh.slice(0, 50)); }
  if (tp) { const m = store.get(DTK, {}), k = Object.keys(m); if (k.length > 60) delete m[k[0]]; m[dChave(rec)] = tp; store.set(DTK, m); }
  don = { itens: [], inicio: new Date().toISOString() }; store.set(DK, don); renderDon(); showRomaneio(rec); renderTop();
  setTimeout(doaFesta, 150);
}
// confete dourado ao finalizar a doação: um jato curto sai do TOTAL do romaneio e o total dá um pequeno pulo (some com "reduzir movimento")
function doaFesta() {
  try {
    const alvo = document.querySelector("#romBody .romtotal"); if (!alvo || !alvo.animate || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const r = alvo.getBoundingClientRect(), ox = Math.min(innerWidth - 20, Math.max(20, r.left + r.width / 2)), oy = Math.min(innerHeight - 90, Math.max(90, r.top + r.height / 2));
    const cores = ["#f3d87a", "#e5c158", "#c9a227", "#fff6cf", "#b8860b"], box = document.createElement("div");
    box.setAttribute("aria-hidden", "true"); Object.assign(box.style, { position: "fixed", left: "0", top: "0", width: "0", height: "0", zIndex: 130, pointerEvents: "none" });
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 34; i++) {
      const p = document.createElement("i"), ang = rnd(-165, -15) * Math.PI / 180, dist = rnd(140, 320), dur = rnd(1000, 1600), g = rnd(110, 200), w = rnd(5, 9), redondo = Math.random() < .3;
      Object.assign(p.style, { position: "absolute", left: ox + "px", top: oy + "px", width: w + "px", height: (redondo ? w : w * rnd(1.4, 2.2)) + "px", background: cores[i % cores.length], borderRadius: redondo ? "50%" : "2px", opacity: "0" });
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist, giro = rnd(-540, 540), fr = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8; fr.push({ offset: t, opacity: t < .08 ? t / .08 : t > .7 ? Math.max(0, 1 - (t - .7) / .3) : 1,
        transform: `translate(${(dx * t).toFixed(1)}px,${(dy * Math.sqrt(t) * (1 - t * .15) + g * t * t).toFixed(1)}px) rotate(${(giro * t).toFixed(0)}deg)` }); }
      p.animate(fr, { duration: dur, delay: rnd(0, 120), easing: "cubic-bezier(.2,.7,.4,1)", fill: "both" }); box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 1900);
    alvo.animate([{ transform: "scale(1)", textShadow: "0 0 0 rgba(229,193,88,0)" }, { transform: "scale(1.14)", textShadow: "0 0 18px rgba(229,193,88,.9)", offset: .35 }, { transform: "scale(1)", textShadow: "0 0 0 rgba(229,193,88,0)" }], { duration: 560, delay: 120, easing: "cubic-bezier(.3,1.4,.5,1)" });
  } catch (_) {}
}
$("dFinalizar").onclick = () => { if (!don.itens.length) return toast("A lista está vazia."); finalizeDon(); };
const ENV = "validamais-denv", hid = x => x._id || (x.em && typeof x.em === "number" ? String(x.em) : ""), isSent = x => !!(x.enviada || store.get(ENV, {})[hid(x)]);
const HLIM = 20, reloadLocalHist = () => renderHist(store.get(HK, []).slice(0, HLIM));
function markSent(x, val) { const id = hid(x); if (!id) return; x.enviada = val;
  const m = store.get(ENV, {}); if (val) m[id] = 1; else delete m[id]; store.set(ENV, m);
  if (db && x._id) V.updateDoc(V.doc(db, "doacoes", x._id), { enviada: val }).catch(e => console.error(e));
  else { const l = store.get(HK, []), it = l.find(y => String(y.em) === id); if (it) { it.enviada = val; store.set(HK, l); } } }
const HID = "validamais-doculto";
function renderHist(l) { const hd = store.get(HID, {}); l = l.filter(x => !hd[hid(x)]); histList = l;
  $("dHist").innerHTML = l.length ? l.map((x, i) => { const tot = totTxt(x.totalKg, x.totalUn, x.itens ? x.itens.length : 0), sent = isSent(x);
    return `<div class="hrow"><div class="hi"><b>${dataBR(x.data)}</b>${sent ? ' <span class="hbadge">✓ Enviada</span>' : ""}<br><small class="muted">${tot}</small></div><button class="secondary" data-hist="${i}">Abrir</button><button class="${sent ? "primary" : "secondary"}" data-sent="${i}" aria-label="${sent ? "Desmarcar enviada" : "Marcar como enviada"}">✓</button><button class="cdel" data-del="${i}" aria-label="Excluir doação">🗑</button></div>`; }).join("") : '<p class="muted">Nenhuma doação finalizada.</p>'; }
$("dHist").onclick = e => { const b = e.target.closest("[data-hist],[data-sent],[data-del]"); if (!b) return;
  if (b.dataset.hist !== undefined) return showRomaneio(histList[Number(b.dataset.hist)]);
  const x = histList[Number(b.dataset.sent ?? b.dataset.del)]; if (!x) return;
  if (b.dataset.sent !== undefined) { markSent(x, !isSent(x)); if (!db) reloadLocalHist(); else renderHist(histList); toast(isSent(x) ? "Marcada como enviada." : "Marca de enviada removida."); return; }
  if (!confirm(`Excluir a doação de ${dataBR(x.data)}?`)) return;
  const id = hid(x), hd = store.get(HID, {}); hd[id] = 1; store.set(HID, hd);          // some já neste aparelho, mesmo que a nuvem recuse
  store.set(HK, store.get(HK, []).filter(y => String(y.em) !== id)); renderHist(histList); renderTop();
  if (db && x._id) V.deleteDoc(V.doc(db, "doacoes", x._id)).then(() => toast("Doação excluída.")).catch(err => { console.error(err); toast("Removida só deste aparelho: o Firebase não permite apagar na nuvem (veja as regras)."); });
  else toast("Doação excluída."); };
$("histBox").ontoggle = () => {
  if ($("histBox").open) { if (db) { if (!unsubHist) unsubHist = V.onSnapshot(V.query(V.collection(db, "doacoes"), V.orderBy("em", "desc"), V.limit(HLIM)), s => renderHist(s.docs.map(d => withEdits({ ...d.data(), _id: d.id })))); } else reloadLocalHist(); }
  else if (unsubHist) { unsubHist(); unsubHist = null; } };
const go = t => { tab(t); side(false); };
$("navHist").onclick = () => { go("Doacao"); try { if (typeof dView === "function") dView("lista"); } catch (e) {} document.body.classList.add("histOn"); const hb = $("histBox"); hb.open = true; hb.ontoggle && hb.ontoggle(); setTimeout(() => $("histSec").scrollIntoView({ block: "start", behavior: "smooth" }), 120); };
 $("tbPesaveis").onclick = () => go("Pesaveis");
 $("navLoja").onclick = () => go("Loja"); $("navDoacao").onclick = () => go("Doacao"); $("navEtiquetas").onclick = () => go("Etiquetas"); $("navInventario").onclick = () => go("Inventario"); $("navCadastros").onclick = () => go("Cadastros"); $("dScan").onclick = () => openScan("doacao");
// ----- top 3 mais doados -----
let topDb = [];
// recalcula os balões «Mais doados» (o painel antigo de top 3 foi removido)
function renderTop() { try { dTop6Render(); } catch (e) {} }
if (db) V.onSnapshot(V.query(V.collection(db, "doacoes"), V.orderBy("em", "desc"), V.limit(40)), s => { topDb = s.docs.map(d => withEdits({ ...d.data(), _id: d.id })); renderTop(); }, console.error);
renderDon(); renderKey(); renderTop();
// ---------- Saúde do app: confere os cadastros e testa se a nuvem aceita cada setor ----------
// ---------- lista do sistema (código do item / descrição, inventário 01/12/2026) ----------
// formato: código|descrição. 269 itens das folhas 2 a 6.
const LISTA_INT = "133187|BANANA NANICA KG\n129641|PESSEGO NACIONAL KG\n127221|AMEIXA IMPORTADA KG\n129608|AMEIXA NACIONAL KG\n127216|PESSEGO NAC 1KG\n134276|ROMA FRESCA KG\n133186|AVOCADO KG\n133184|KIWI KG\n129703|KIWI GOLD KG\n128148|CAJU 350G BANDEJA\n132849|PITAYA KG\n133582|COCO VERDE UNIDA UNIDADE\n130375|MARACUJA AZEDO KG\n133185|ABACATE KG\n133181|MAMAO FORMOSA KG\n133174|MANGA TOMMY GRAN KG\n133182|MAMAO PAPAYA KG\n133225|MANGA PALMER KG\n133190|COCO SECO KG\n130828|HASTE PQN PALMITO PUPUNHA IN NATURA\n130829|HASTE DE PALMITO PUPUNHA IN NATURA\n130825|SPAGUETTI DE PALMITO PUPUNHA IN NATURA\n130826|TOLETE DE PALMITO PUPUNHA IN NATURA\n132323|MANDIOCA 800G\n132348|RUCULA HIGIENIZADA UND\n135571|CENOURA KG\n132853|MELAO AMARELO KG\n133178|MELAO PELE DE SAPO KG\n128164|MELAO MATISSE KG\n133177|MELAO ORANGE KG\n132855|MELAO DOCE REDINHA KG\n143056|CENOURA BABY NAC UNIDADE\n132856|MELAO GALIA KG\n132852|MELANCIA BABY KG\n130978|MELANCIA UNIDADE\n133935|TOMATE ITALIANO KG\n132882|PCT TOMATE KG\n133354|TOMATE GRANEL KG\n147612|MILHO VERDE 900G\n148326|ENT ETIQUETA BALANCA UNIDADE\n151266|ALHO KG\n151248|PERA WILLIAMS KG\n151244|MACA FUJI KG\n151210|NECTARINA NACIONAL KG\n151213|PESSEGO IMP KG\n151215|CEREJA KG\n151238|MELANCIA AMARELA KG\n153581|MORANGO BDJ 1.0KG\n156437|MANDIOQUINHA BENASSI BD 500G\n156436|KIWI BD 600G\n125572|BETERRABA KG\n134000|ABACAXI PEROLA UNIDADE\n133351|BATATA ESPECIAL KG KG\n130598|BATATA P FRITAR UNID\n130613|BATATA P ASSAR UNID\n132518|COGUMELO SHIMEJI BRANCO 200G\n132506|COG SHIITAKE 200 G\n132512|CHAMPION PARIS UNID\n132505|COG SHIMEJI PRETO 200 G\n132513|COGUMELO SHITAKE FATIADO 200G\n132517|COGUMELO PORTO BELO 200G\n134662|HORTELA SITIO HIROMI MACO\n134657|RUCULA HIDROP SITIO MACO\n134962|SALSA E CEBOLINHA PI 70G\n132492|SALSA SITIO HIROMI UNIDADE\n123804|REPOLHO VERDE KG\n132496|COUVE FLOR BAND. UNIDADE\n132494|COENTRO UNIDADE\n134641|ALFACE LISA HIDROP S UNID\n134642|ALFACE LISA HIG 170G 170G\n132487|ALFACE CRESPA UNIDADE\n132488|ALFACE AMERICANA BDJ 300GR\n132501|ALECRIM UNIDADE\n132502|MANJERICAO UNIDADE\n134638|AGRIAO HIDROP SITIO MACO\n134963|SALSA PIC HIG 70G SI 70G\n132498|ESPINAFRE UNIDADE\n132495|COUVE MANTEIGA UNIDADE\n134652|BICOLOR HIDROP SITIO UNID\n134668|RABANETE BDJ 400G SI 400G\n134667|TRIO 1 RUC AGR CRE UNID\n134639|ALFACE CRESPA HIDROP UNID\n134646|ALFACE ROXA HIDROP S UNID\n132497|ESCAROLA UNIDADE\n132500|ALHO PORO UNIDADE\n123815|BROCOLIS NINJA BDJ SANTA MONICA\n134640|ALFACE CRESPA ROXA S UNID\n134643|ALFACE MIMOSA HIDROP UNID\n134657|COENTRO E CEBOLINHA MACO\n132503|BROCOLIS NINJA BAND. UNIDADE\n132486|ALFACE LISA UNIDADE\n133172|PERA PORTUGUESA KG\n132857|PERA PACKANS KG\n133852|PERA D ANJOU KG\n129548|MORANGO MORANGO BDJ 250 GR\n133353|BANANA MACA KG\n127895|MACA FUJI IMPORTADA\n133387|MACA RED IMP KG\n138132|MACA FUJI DISNEY PCT 1.0KG\n133352|VAGEM MACARRAO KG\n142269|MACA TURMA DA MONICA 1KG\n133173|MACA GRANSMITH KG\n133332|CEBOLA KG KG\n132977|CEBOLA ROXA KG\n136020|CEBOLA ROXA 1KG FUGITA\n133189|BANANA PRATA KG\n132850|BANANA TERRA KG\n253454|UVA BRANCA IMP KG\n255045|PERA FORELLE 1KG IMP\n255062|ALFACE ALL GREEN 180G NEWGREEN\n255063|ALFACE SELECAO 180G NEWGREEN\n255064|ALFACEPREMIUM 150G NEWGREEN\n255065|ALFACE AMERICANA 200G NEWGREEN\n255066|ALFACE DA ESTACAO 180G NEWGREEN\n255067|RUCULA 140G NEWGREEN\n255103|CEBOLA ROXA BENASSI SP 1 KG\n256273|COCO AUTENTICOCO IN NATURA 450G\n259728|BOBINA PICOTADA 34X45 C/500\n259859|OVO BRANCO GRD 20 UND BULNEZ\n261428|COUVE MANTEIGA ORG UN MM\n261435|PIMENTAO VERMELHO ORG 400G MM\n261432|MACA ORG 400G MM\n261433|PEPINO JAPONES ORG 400G MM\n261446|TOMATE SALADA ORG 500G MM\n261429|LIMAO TAHITI ORG 500G MM\n261396|ALFACE CRESPA VERDE ORG 180G MM\n261397|BANANA PRATA ORG 600G MM\n261398|BATATA DOCE ROSADA ORG 600G MM\n261399|BATATA ORG 600G MM\n261423|ABOBORA JAPONESA ORG 600G MM\n261424|BERINJELA ORG 600G MM\n261425|BROCOLIS NINJA ORG UN MM\n261427|CENOURA ORG 600G MM\n261434|PIMENTAO VERDE ORG 400G MM\n261436|REPOLHO VERDE ORG 500G MM\n261395|ALFACE AMERICANA ORG 250G MM\n262094|ESPINAFRE HIGI POTE 140G\n262096|RUCULA HIGI POTE 140G\n262098|MIX TROPICAL HIGI POTE 160G\n262100|ABOBORA CRUA HIGI BAG VACUO 400G\n262102|ALFACE MIMOSA VERDE BABY POTE\n262091|ALFACE AMERICANA C/CEN HIGI 150G\n262092|ALFACE CRESPA VERDE HIGI POTE 140G\n262104|ALFACE FRISEE VERDE BABY POTE\n262111|MIX LISA HIGI POTE 140G\n262090|AGRIAO HIGI POTE 140G\n262093|COUVE MANTEIGA HIGI POTE 180G\n262084|MIX FOLHAS HIGI POTE 140G\n262099|KIT YAKISSSOBA HIGI BAG 350G\n262101|MANDIOCA CRUA HIGI BAG VACUO 500G\n262103|ALFACE LISA VERDE BABY POTE\n263362|TOMATE RAMA KANO 450G\n263355|MINI TOMATE KANO 180G\n133845|ABOBORA PESCOCO KG\n133101|ABOBORA MORANGA KG\n133355|ABOBORA JAPONESA KG\n128011|OVO BCO GDE 1 DU MEMBERS MARK\n128154|OVO CAIPIRA BDJ 20 UN G LIVRE OLG\n128015|OVO CODORNA 30 UN\n128132|OVO GRANDE VERM 18UN KORIN OLG\n127852|UVA NIAGARA 500G BDJ 500G\n127859|CARAMBOLA 500G BDJ 500G\n133207|UVA NIAGARA KG\n128512|UVA VERM S/ SEMENTE UNIDADE\n128514|UVA BRC S/ SEMENTE UNIDADE\n128341|MIRTILO UNIDADE\n128342|FRAMBOESA BDJ\n128256|CEBOLINHA FATIADA 60G\n128273|SALADA CAMPESTRE 200G\n128252|COUVE MANTEIGA 200G\n128270|SEL DE VEGETAIS 300G\n128253|CENOURA RALADA 250G\n128255|REPOLHO FATIADO 250G\n128260|ABOBORA JAPONESA 400G\n128262|ALF AMERIC BOLA 250G\n128249|SALADA TROPICAL 200G\n128251|MIX FOLHAS 200G\n128247|RUCULA FATIADA 150G\n128254|PRIMAVERA MIX 250G\n128272|KIT SOPAO 300G\n128257|CHEIRO VERDE 60G\n128258|SALSA PICADA 60G\n128340|UCHUVAS PHISALLIS UNIDADE\n128343|AMORA UNIDADE\n128248|SALADA RIVIERA 250G\n128250|SALADA VERAO 200G\n128246|ALF AMERIC HIGIE 250G\n128271|KIT YAKISSOBA 300G\n123464|LARANJA POWELL IMPORTADA GNEL\n123202|LARANJA PERA 3KG\n123194|DEKOPON KG\n123170|MIX DE BERRIES 200G\n123474|MEXERICA MURKOT KG\n123113|COUVE FLOR E BROCOLI 200G\n123135|LIMAO PCT 1KG\n123154|LARANJA LIMA PCT 2KG\n123107|LARANJA PERA SC 3 KG PCT 3KG\n123475|LIMAO TAITI KG\n123465|LIMAO SICILIANO KG\n123483|LARANJA BAHIA KG\n123115|LIMAO TAITI 1KG\n123476|LARANJA PERA KG\n123125|MEXERICA PONKAN KG\n125616|BATATA DOCE ROXA KG\n125265|PEPINO COMUM KG\n125565|PIMENTAO VERMELHO KG\n125573|BERINJELA KG\n125612|BETERRABA KG\n125655|ABOBRINHA KG\n125245|MANDIOQUINHA BDJ\n125277|ABOB ITALIANA KG\n125275|CHUCHU KG\n125609|PIMENTAO AMARELO KG\n125626|ABOBRINHA BRASILEIRA KG\n125621|PEPINO JAPONES KG\n125449|PIMENTAO MISTO KG\n125274|PCT BAT DOCE RX KG\n125276|PCT PIMEN VERDE KG\n125574|PCT PEPINO JAPONES KG\n125608|PIMENTAO VERDE KG\n156435|CARAMBOLA BDJ 500G\n159430|CEBOLA PACOTE 1 KG\n159431|BATATA PACOTE 1 KG\n160744|UVA BRANCA SEM SEMENTE 500G\n160745|UVA VERMELHA SEM SEMENTE 500G\n164177|MORANGO BDJ 400G\n164460|GENGIBRE 200G\n164461|INHAME 500G\n164463|PIMENTA AMERICANA 300G\n164465|PIMENTA CAMBUCI 250G\n164466|PIMENTA DE CHEIRO120G NAC\n164467|PIMENTA VERMELHA 120G\n164468|QUIABO 300G\n164469|VAGEM MACARRAO 350G\n165934|ALFACE AMERICANA BDJ 500G\n169831|TOMATE GRAPE 450G MEMBERS MARK M\n193674|ABOBRINHA ITALIANA ORG 600G MEMBER\n225608|MACA GALA IMPORTADA KG\n228013|MACA GALA IMPORTADA KG\n228230|ALHO GRANEL KG PREMIUM\n228575|OVO BRANCO JUMBO C 10 UNID\n229268|UVA VERMELHA SEM SEMENTE KG\n229270|MACA GALA KG\n229273|PERA WILLIAMS\n232861|OVO BCO GDE 5 DUZ MEMBERS MARK\n235223|PERA ASIATICA KG\n235226|MACA PINK LADY KG\n235594|OVO ORG CAIP MEMBERS MARK 20UND O\n235737|LARANJA PERA BENASSI 3KG\n241236|OVO GDE 20UN BCO MEMBER S MARK OL\n241238|OVO GDE 20UN VERM MEMBER S MARK O\n241237|OVO GDE 30UN BCO MEMBER S MARK OL\n241234|OVO GDE 30UN VERM MEMBER S MARK O\n242402|CEBOLINHA PARA CONSERVA TM 1KG\n242424|TOMATE FONTE VERDE KG\n246370|LARANJA LIMA LUCATO 1,5KG\n246866|TOMATE GRAPE 800G MEMBERS MARK M\n249950|MACA 1KG MEMBERS MARK\n250147|MACA GOLDEN KG\n252312|PESSEGO APPC CAXETA 1 KG\n252630|OVOS BCO MEMBERS 5 DZ OLG\n252629|OVOS VERM MEMBERS 5 DZ OLG\n252800|OVO ORG CAIPIRA TOCA C 20 UND OLG\n253060|LARANJA LIMA PCT 1,5KG MEMBERS MAR\n253062|LIMAO TAHITI PCT 1KG MEMBERS MARK\n253059|LARANJA PERA PCT 3KG MEMBERS MAR\n253063|TANGERINA PCT 1KG MEMBERS MARK\n253448|OVO BCO GDE C 20 MEMBERS MARK\n253449|OVO VERM GDE C 20 MEMBERS MARK";
const lkey = s => norm(s || "").replace(/[^a-z0-9]+/g, " ").trim();
const lcompact = s => lkey(s).replace(/\s/g, "").replace(/1\.0/g, "1").replace(/1,/g, "1").replace(/unidade/g, "unid").replace(/kgkg/g, "kg").replace(/gg/g, "g");
const LISTA_ENT = LISTA_INT.split("\n").filter(Boolean).map(l => { const [c, t] = l.split("|"); return { c, t, k: lkey(t), ck: lcompact(t) }; });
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
  const lin = (nome, cod, extra) => `<div class="shrow"><span><b>${esc(nome)}</b>${extra ? `<br><small class="note">${esc(extra)}</small>` : ""}</span><span class="shcod">${esc(cod)}</span></div>`;
  const fecha = () => { bg.remove(); try { repinta && repinta(); } catch (e) {} };
  const tela = (titulo, corpo, bts) => { bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="sheethead"><h2>${esc(titulo)}</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>${corpo}<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${bts}</div></section>`; };
  const secao = (titulo, arr, linha) => arr.length ? `<p class="note"><b>${titulo} (${arr.length})</b></p><div class="shit">${arr.map(linha).join("")}</div>` : "";
  const pack = x => [x.g.name, x.c, x.e.t];
  const mostraLog = (log, topo) => tela("Relatório da lista do sistema", `<p class="note">${topo || ""}Lista do sistema (inventário 01/12/2026, ${LISTA_ENT.length} itens) · ${new Date(log.em).toLocaleString("pt-BR")}</p>
    ${secao("✓ Códigos gravados", log.l || [], x => lin(x[0], x[1], x[2]))}
    ${secao("↻ Códigos corrigidos", log.corr || [], x => lin(x[0], x[1], (x[2] ? x[2] + " · " : "") + "antes " + x[3]))}
    ${secao("= Já estavam certos", log.ja || [], x => lin(x[0], x[1], x[2]))}
    ${secao("Não gravados", log.pula || [], x => `<div class="shrow"><span><b>${esc(x[0])}</b><br><small class="note">${esc(x[1])}</small></span></div>`)}
    ${secao("Faltaram na lista (sem cadastro)", log.faltam || [], x => `<div class="shrow"><span><b>${esc(x[1])}</b><small class="note"> · ${esc(x[0])}</small></span><span class="shcod">${esc(x[0])}</span></div>`)}`, `<button type="button" class="primary" data-x>Fechar</button>`);
  if (repinta === "log") { const lg = store.get(LINT_LOG, null); if (lg) { mostraLog(lg); document.body.appendChild(bg); bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); }; } return; }
  const { ok, trocar, ja, pula, faltam } = listaIntCalc();
  tela("Conferir pela lista do sistema", `<p class="note">Lista do sistema (inventário 01/12/2026): ${LISTA_ENT.length} itens. Confira antes de gravar: o código entra em todos os lotes do produto. O relatório final mostra também o que já estava certo e o que faltou.</p>
    ${secao("Serão gravados", ok, x => lin(x.g.name, x.c, x.e.t))}
    ${secao("Serão corrigidos", trocar, x => lin(x.g.name, x.c, x.e.t + " · antes " + x.antes))}
    ${secao("Já estavam certos", ja, x => lin(x.g.name, x.c, x.e.t))}
    ${secao("Não serão gravados", pula, x => `<div class="shrow"><span><b>${esc(x.e.t)}</b><br><small class="note">${esc(x.m)}</small></span><span class="shcod">${esc(x.e.c)}</span></div>`)}
    ${secao("Faltaram na lista (sem cadastro)", faltam, x => `<div class="shrow"><span><b>${esc(x.t)}</b></span><span class="shcod">${esc(x.c)}</span></div>`)}`,
    ok.length || trocar.length ? `<button type="button" class="primary big" data-go>Gravar ${ok.length + trocar.length} ${ok.length + trocar.length === 1 ? "código" : "códigos"}</button><button type="button" class="secondary" data-x>Cancelar</button>` : `<button type="button" class="primary" data-x>Fechar</button>`);
  document.body.appendChild(bg);
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) { fecha(); return; }
    if (e.target.closest("[data-go]")) {
      const feitos = [], corr = [], falhas = pula.map(x => [x.e.t, x.m]);
      ok.forEach(x => { const r = saveCode(x.g.p, "codigo_doacao", x.c); if (r) feitos.push([x.g.name, x.c, x.e.t]); else falhas.push([x.g.name, "o app recusou o código " + x.c]); });
      trocar.forEach(x => { const r = saveCode(x.g.p, "codigo_doacao", x.c); if (r) corr.push([x.g.name, x.c, x.e.t, x.antes]); else falhas.push([x.g.name, "o app recusou o código " + x.c]); });
      const log = { em: Date.now(), l: feitos, corr, ja: ja.map(pack), pula: falhas, faltam: faltam.map(x => [x.c, x.t]) };
      store.set(LINT_LOG, log);
      mostraLog(log, `${feitos.length} código(s) gravado(s) e ${corr.length} corrigido(s). `);
      toast(feitos.length + corr.length + " códigos da lista gravados.");
    } };
}
// ---------- lista impressa da balança (código do item | PLU com dígito | descrição), folhas de 17/12/2026 ----------
const LISTA_PLU = "133185|970|ABACATE KG\n254769|25867|ABACAXI EM CUBOS KG\n254833|12799|ABACAXI FATIADO KG\n134000|64729|ABACAXI PEROLA UNIDADE\n172709|2295|ABACAXI UNID DESCASCADO\n125277|78412|ABOB ITALIANA KG\n129062|78597|ABOBORA BATA KG\n129067|78634|ABOBORA HALLOWEEN KG\n133355|3070|ABOBORA JAPONESA KG\n133191|3131|ABOBORA MORANGA KG\n133878|7405|ABOBORA PAULISTA KG\n133845|59237|ABOBORA PESCOCO KG\n125626|9072|ABOBRINHA BRASILEIRA KG\n240572|6101|AGUA DE COCO 900ML\n123712|5449|ALCACHOFRA ALCACHOFRA\n228230|4541|ALHO GRANEL KG PREMIUM\n151266|8419|ALHO KG\n127221|758|AMEIXA IMPORTADA KG\n129608|86|AMEIXA NACIONAL KG\n229265|4565|AMEIXA PRETA IMP KG\n136761|7023|ATEMOYA KG\n133186|987|AVOCADO KG\n133353|1076|BANANA MACA KG\n133187|994|BANANA NANICA KG\n123479|78726|BANANA NANICA ORG KG\n167272|147590|BANANA PACOVAN KG\n133189|11501|BANANA PRATA KG\n123480|78719|BANANA PRATA ORG KG\n132850|76609|BANANA TERRA KG\n125615|3339|BATATA DOCE BRANCA KG\n125616|3360|BATATA DOCE ROXA KG\n133351|512|BATATA ESPECIAL KG KG\n125573|5562|BERINJELA KG\n125572|54706|BETERRABA KG\n241765|6231|CACAU KG\n133183|864|CAQUI KG\n133226|7030|CAQUI RAMA FORTE KG\n139433|12447|CASTANHA PORTUGU KG\n130901|78740|CEBOLA GIGANTE KG\n133332|406|CEBOLA KG KG\n132977|3223|CEBOLA ROXA KG\n135571|55703|CENOURA KG\n151215|1182|CEREJA KG\n151216|78665|CEREJA RAINIER KG KG\n260373|11242|MANGA BORBON KG\n241757|6279|MANGA ESPADA KG\n132858|8037|MANGA HADEN KG\n133225|7016|MANGA PALMER KG\n254770|25874|MANGA PICADA KG\n260374|11266|MANGA ROSA KG\n133174|1557|MANGA TOMMY GRAN KG\n130375|3773|MARACUJA AZEDO KG\n135979|6057|MARACUJA DOCE KG\n151238|78580|MELANCIA AMARELA KG\n132852|28363|MELANCIA BABY KG\n254832|12782|MELANCIA BAY FATIADA KG\n254767|25843|MELANCIA PICADA KG\n137338|78566|MELANCIA PINGO DOCE KG\n132853|28646|MELAO AMARELO KG\n257085|10719|MELAO AMARELO ORG MEMBER KG\n132855|8167|MELAO DOCE REDINHA KG\n132856|8174|MELAO GALIA KG\n128164|78658|MELAO MATISSE KG\n254829|12751|MELAO ORANGE FATIADO KG\n133177|2356|MELAO ORANGE KG\n133178|2394|MELAO PELE DE SAPO KG\n254836|12836|MELAO PELE SAPO FATIADO KG\n254775|25836|MELAO PICADO KG\n254831|12775|MELAO REI FATIADO KG\n123474|1380|MEXERICA MURKOT KG\n123125|1342|MEXERICA PONKAN KG\n123470|10306|MEXERICA RIO KG\n254835|12812|MORANGO HIGIENZADO KG\n151214|1892|NECTARINA IMP KG\n151210|28660|NECTARINA NACIONAL KG\n125274|78429|PCT BAT DOCE RX KG\n125574|5784|PCT PEPINO JAPONES KG\n125276|78443|PCT PIMEN VERDE KG\n132882|5487|PCT TOMATE KG\n125265|2868|PEPINO COMUM KG\n229275|4664|PERA ABATE FETEL\n235223|5456|PERA ASIATICA KG\n133852|7160|PERA D ANJOU KG\n229272|4633|PERA FORELLE\n133172|2066|PERA PORTUGUESA KG\n237990|5814|PERA ROCHA PORTUGUESA KG\n229273|4640|PERA WILLIAMS\n151248|1991|PERA WILLIANS KG\n125275|78436|CHUCHU KG\n133190|1236|COCO SECO KG\n254777|25898|COCO SECO PIC KG\n241755|6248|CUPUACU KG\n123104|8730|DEKOPON KG\n260371|11228|FOLHA DE UVA NAC KG\n125618|3810|GENGIBRE GRANEL KG\n133180|1618|GOIABA VERMELHA KG\n260372|11235|GRAPEFRUIT KG\n241756|6262|GRAVIOLA KG\n125623|8396|INHAME KG\n170014|2127|JACA KG\n129703|78856|KIWI GOLD KG\n133184|1830|KIWI KG\n123476|1267|LARANJA PERA KG\n123464|8877|LARANJA POWELL IMPORTADA GNEL\n123465|8891|LIMAO SICILIANO KG\n234137|5098|LIMAO SICILIANO KG\n123475|1502|LIMAO TAITI KG\n151244|7917|MACA FUJI KG\n228013|4534|MACA GALA IMPORTADA KG\n229270|4619|MACA GALA KG\n250147|8495|MACA GOLDEN KG\n229271|4626|MACA GRANNY KG\n229266|4572|MACA GRANNY KG\n133173|642|MACA GRANSMITH KG\n133176|581|MACA NACIONAL KG\n235226|5494|MACA PINK LADY KG\n237507|5739|MACA PINK LADY PCT\n229278|4695|MACA RED GRANEL\n133397|338|MACA RED IMP KG\n254830|12768|MAMAO FORMOSA FATIADO KG\n133181|1687|MAMAO FORMOSA KG\n133182|1731|MAMAO PAPAYA KG\n254774|25829|MAMAO PICADO KG\n151213|2134|PESSEGO IMP KG\n129641|10320|PESSEGO NACIONAL KG\n236941|147194|PESSEGO PARAGUAYO KG\n236972|5678|PESSEGO PARAGUAYO KG\n125609|3568|PIMENTAO AMARELO KG\n125449|44400|PIMENTAO MISTO KG\n125608|3513|PIMENTAO VERDE KG\n125565|28233|PIMENTAO VERMELHO KG\n133179|1632|PINHA KG\n136760|3803|PINHAO GRANEL KG\n260375|11273|PITAYA AMARELA KG\n254834|12805|PITAYA CORTE KG\n132849|10085|PITAYA KG\n254768|25850|POLPA DE MARACUJA KG\n123902|28424|REPOLHO ROXO KG KG\n123904|3766|REPOLHO VERDE KG\n134276|70904|ROMA FRESCA KG\n254772|25805|SALADA DE FRUTAS KG\n254773|25812|SALADA DE PREMIUM KG\n123105|78450|SUCO LARANJA UNIDADE\n123471|28318|TANGERINA S/ SEMENTE KG\n242424|6293|TOMATE FONTE VERDE KG\n133354|2998|TOMATE GRANEL KG\n133935|222|TOMATE ITALIANO KG\n253454|8822|UVA BRANCA IMP KG\n132859|28325|UVA CRINSON KG\n133207|3797|UVA NIAGARA KG\n253456|8815|UVA PRETA IMP KG\n229269|4701|UVA PRETA SEM SEMENTE KG\n229267|4589|UVA RED GLOBE KG\n132862|8556|UVA THOMPSOM KG\n253455|8808|UVA VERMELHA IMP KG\n229268|4596|UVA VERMELHA SEM SEMENTE KG\n254776|25881|UVAS HIGIENIZADA KG\n133352|2608|VAGEM MACARRAO KG\n123466|10054|TANGERINA IMPORT KG".split("\n").map(l => { const [c, p, t] = l.split("|"); return { c, p, t, k: lkey(t), ck: lcompact(t), v: p.slice(0, -1) + "-" + p.slice(-1) }; });
function listaPluCalc() {   // compara os PLU da lista impressa com o cód. de balança dos cadastros (acha o cadastro pelo código interno; se não tiver, pela descrição)
  const grupos = cadGroups(), porC = new Map(), porK = new Map(), porCk = new Map(), push = (m, k, g) => (m.get(k) || m.set(k, []).get(k)).push(g);
  grupos.forEach(g => { const d = String(g.don || "").trim().toUpperCase(); if (d) push(porC, d, g); push(porK, lkey(g.name), g); push(porCk, lcompact(g.name), g); });
  const cntK = new Map(); LISTA_PLU.forEach(e => cntK.set(e.k, (cntK.get(e.k) || 0) + 1));
  const ok = [], trocar = [], ja = [], pula = [], faltam = [], usados = new Set();
  LISTA_PLU.forEach(e => {
    let hits = porC.get(e.c) || [], como = "código interno";
    if (!hits.length && cntK.get(e.k) === 1) { hits = porK.get(e.k) || []; como = "descrição"; if (!hits.length) { const cs = porCk.get(e.ck) || []; if (cs.length === 1) hits = cs; } }
    if (!hits.length) { faltam.push(e); return; }
    if (hits.length > 1) { pula.push({ e, m: "aparece em mais de um cadastro" }); return; }
    const g = hits[0]; if (usados.has(g.k)) { pula.push({ e, m: "o cadastro «" + g.name + "» já foi conferido por outra linha da lista" }); return; } usados.add(g.k);
    const dono = products.find(x => String(x.codigo_balanca || "").trim() === e.p && !sameProd(x, g.p));
    if (dono) { pula.push({ e, m: "o PLU " + e.v + " já é de «" + dono.name + "»" }); return; }
    const atual = String(g.plu || "").replace(/\D/g, ""), item = { e, g, c: e.p, como };
    if (!atual) ok.push(item); else if (atual === e.p) ja.push(item); else trocar.push({ ...item, antes: atual });
  });
  const ord = (a, b) => a.g.name.localeCompare(b.g.name, "pt-BR");
  ok.sort(ord); trocar.sort(ord); ja.sort(ord); faltam.sort((a, b) => a.t.localeCompare(b.t, "pt-BR"));
  return { ok, trocar, ja, pula, faltam };
}
function listaPluAbrir(repinta) {
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "lpluModal";
  const lin = (nome, cod, extra) => `<div class="shrow"><span><b>${esc(nome)}</b>${extra ? `<br><small class="note">${esc(extra)}</small>` : ""}</span><span class="shcod">${cod}</span></div>`;
  const secao = (t, arr, linha) => arr.length ? `<p class="note"><b>${t} (${arr.length})</b></p><div class="shit">${arr.map(linha).join("")}</div>` : "";
  const v = c => { c = String(c); return esc(c.slice(0, -1)) + "-<b style=\"color:#ff5a5f\">" + esc(c.slice(-1)) + "</b>"; };
  const { ok, trocar, ja, pula, faltam } = listaPluCalc(), n = ok.length + trocar.length;
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Conferir PLU"><div class="sheethead"><h2>Conferir PLU pela lista da balança</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note">Lista impressa: ${LISTA_PLU.length} itens. O PLU é gravado com o dígito no fim (97-0 vira 970) e vale para FLV e para o Fiscal. Confira antes de gravar.</p>
    ${secao("Serão gravados (estavam sem PLU)", ok, x => lin(x.g.name, v(x.c), x.e.t))}
    ${secao("Serão corrigidos", trocar, x => lin(x.g.name, v(x.c), "antes " + x.antes))}
    ${secao("Já estavam certos", ja, x => lin(x.g.name, v(x.c)))}
    ${secao("Não serão gravados", pula, x => `<div class="shrow"><span><b>${esc(x.e.t)}</b><br><small class="note">${esc(x.m)}</small></span><span class="shcod">${esc(x.e.v)}</span></div>`)}
    ${secao("Da lista, sem cadastro no app", faltam, x => `<div class="shrow"><span><b>${esc(x.t)}</b></span><span class="shcod">${esc(x.v)}</span></div>`)}
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${n ? `<button type="button" class="primary big" data-go>Gravar ${n} ${n === 1 ? "PLU" : "PLUs"}</button><button type="button" class="secondary" data-x>Cancelar</button>` : `<button type="button" class="primary" data-x>Fechar</button>`}</div></section>`;
  document.body.appendChild(bg);
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) { bg.remove(); return; }
    if (e.target.closest("[data-go]")) { let f = 0, r = 0; [...ok, ...trocar].forEach(x => { if (saveCode(x.g.p, "codigo_balanca", x.c)) { f++; } else r++; }); bg.remove(); toast(f + " PLU gravados" + (r ? " · " + r + " recusados" : "") + "."); try { repinta && repinta(); } catch (e2) {} try { cadPaint(); } catch (e2) {} } };
}
const ST_NOME = "__AUTOTESTE__";
const setSet = p => { const d = setorDe(p); return d === PER ? PER : d === FIS ? FIS : "FLV"; };   // v924: produto cadastrado pelo Fiscal não é do FLV (antes entrava nas listas/duplicados do FLV)
const SCI_OK = "validamais-sem-interno-ok";   // v699: produtos do FLV que o Renato marcou OK (ficam fora da lista «sem código interno»)
// v1128: desenho do código de barras (EAN-13, UPC-A e EAN-8) para a lista «FLV sem preço»; "" se o número não for válido
function pvBarras(cod) {
  let c = String(cod || "").replace(/\s/g, ""); if (!/^(\d{8}|\d{12}|\d{13})$/.test(c)) return "";
  const dv = [...c.slice(0, -1)].reverse().reduce((a, d, i) => a + Number(d) * (i % 2 ? 1 : 3), 0); if ((10 - dv % 10) % 10 !== Number(c.slice(-1))) return "";
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"], R = L.map(x => [...x].map(b => b === "1" ? "0" : "1").join("")), G = R.map(x => [...x].reverse().join(""));
  let bits = "101";
  if (c.length === 8) bits += [...c.slice(0, 4)].map(d => L[d]).join("") + "01010" + [...c.slice(4)].map(d => R[d]).join("") + "101";
  else { const e = c.length === 12 ? "0" + c : c, par = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][e[0]];
    bits += [...e.slice(1, 7)].map((d, i) => (par[i] === "L" ? L : G)[d]).join("") + "01010" + [...e.slice(7)].map(d => R[d]).join("") + "101"; }
  let r = ""; for (let i = 0; i < bits.length; i++) if (bits[i] === "1") { let j = i; while (bits[j] === "1") j++; r += `<rect x="${10 + i}" y="4" width="${j - i}" height="44"/>`; i = j - 1; }
  return `<svg class="pvbc" viewBox="0 0 ${bits.length + 20} 62" role="img" aria-label="Código de barras ${c}"><rect width="100%" height="100%" fill="#fff"/><g fill="#000" shape-rendering="crispEdges">${r}</g><text x="50%" y="59" text-anchor="middle" font-size="10" fill="#000">${c}</text></svg>`;
}
function saudeCalc() {
  const grupos = cadGroups(), sec = [], atual = SETOR === PER ? PER : "FLV";
  const lk = (n, set, ean) => `<button type="button" class="shn" data-sn="${esc(n)}" data-ss="${esc(set)}">${esc(n)}</button>`;
  const semCod = grupos.filter(x => !x.barcode && !x.plu && !x.don);
  sec.push({ t: "Cadastros sem nenhum código", d: "Toque no nome para abrir o cadastro e preencher EAN, balança ou código interno.", n: semCod.length, it: semCod.map(x => lk(x.name, atual)) });
  // FLV sem código interno (código interno): TODOS os produtos do FLV, em qualquer setor, inclusive os que já têm EAN/balança; mostra a lista inteira
  { const fl = new Map(); rawAllAtivos().forEach(p => { if (setSet(p) !== "FLV" || p.retirado) return; const k = norm(p.name), o = fl.get(k) || { n: p.name, don: false, ean: "", plu: "" }; if (String(p.codigo_doacao || "").trim()) o.don = true; if (!o.ean && p.barcode) o.ean = String(p.barcode).trim(); if (!o.plu && p.codigo_balanca) o.plu = String(p.codigo_balanca).trim(); fl.set(k, o); });
    const oks = new Set(store.get(SCI_OK, [])), todosSc = [...fl.values()].filter(o => !o.don).sort((a, b) => a.n.localeCompare(b.n, "pt-BR")), sc = todosSc.filter(o => !oks.has(norm(o.n))), nOk = todosSc.length - sc.length;   // v699: botão OK tira o produto da lista, mesmo sem código
    sec.push({ t: "PLU pela lista da balança", d: "Compara o cód. de balança (PLU) dos cadastros com a lista impressa da balança e corrige o que estiver diferente. Vale para FLV e Fiscal.", n: listaPluCalc().trocar.length, it: [`<button type="button" class="shact pri" data-lplu="1">Conferir PLU pela lista</button>`] });
  sec.push({ t: "FLV sem código interno (todos)", d: "Todos os produtos do FLV que ainda não têm o código interno, inclusive os que já têm EAN ou código de balança. A lista completa aparece abaixo; toque no nome para abrir o cadastro e preencher.", n: sc.length, todos: true, it: [`<button type="button" class="shact pri" data-lint="1">Conferir pela lista do sistema</button>${store.get(LINT_LOG, null) ? ` <button type="button" class="shact" data-lint="log">Ver relatório da lista</button>` : ""}${sc.length ? ` <button type="button" class="shact" data-scok="todos">OK em todos (${sc.length})</button>` : ""}${nOk ? ` <button type="button" class="shact" data-scok="volta">Mostrar de novo os ${nOk} marcados com OK</button>` : ""}`].concat(sc.map(o => `<div class="shrow">${lk(o.n, "FLV")}<small>${o.ean ? ` · <button type="button" class="shcod" data-copia="${esc(o.ean)}" title="Toque para copiar">EAN ${esc(o.ean)} <i>⧉</i></button>` : ""}${o.plu ? " · balança " + esc(o.plu) : ""}${!o.ean && !o.plu ? " · sem EAN" : ""}</small><span class="shin"><input type="text" class="shcodin" data-sci="${esc(norm(o.n))}" maxlength="12" autocapitalize="characters" autocomplete="off" enterkeyhint="done" placeholder="Código interno" aria-label="Código interno de ${esc(o.n)}"><button type="button" class="shact" data-sclista="${esc(norm(o.n))}" data-nome="${esc(o.n)}" title="Escolher na lista do sistema">📋 Lista</button><button type="button" class="shact pri" data-scsalva="${esc(norm(o.n))}">Salvar</button><button type="button" class="shact" data-scok="${esc(norm(o.n))}" title="Não tem código: tirar da lista">OK</button></span></div>`)) }); }
  // códigos repetidos (todos os setores)
  const m = new Map(), lots = rawAllAtivos();
  lots.forEach(p => { const set = setSet(p); [["ean", p.barcode], ["plu", p.codigo_balanca], ["doa", p.codigo_doacao]].forEach(([t, c]) => { const k = codChave(t, c); if (!k) return; const o = m.get(k) || { t, c: String(c).trim(), e: new Map() }; o.e.set(norm(p.name), o.e.get(norm(p.name)) || { n: p.name, set }); m.set(k, o); }); });
  // mesmo nome em setores diferentes = já está unido, não é repetido
  const rep = []; m.forEach(o => { if (o.e.size < 2) return; const ents = [...o.e.values()], cruza = new Set(ents.map(e => e.set)).size > 1;
    rep.push(`<div class="shg"><b>${tNome(o.t, ents.every(e => e.set === PER) ? true : ents.some(e => e.set === PER) ? null : false)} ${esc(o.c)}</b>${cruza ? " <small>(entre setores)</small>" : ""}${ents.map(e => `<div class="shrow">${lk(e.n, e.set)}${cruza ? `<small> · ${esc(e.set)}</small>` : ""}<span class="shbts"><button type="button" class="shact pri" data-a="uni2" data-t="${o.t}" data-c="${esc(o.c)}" data-n="${esc(e.n)}" data-s="${esc(e.set)}">Unir neste</button><button type="button" class="shact" data-a="lim" data-t="${o.t}" data-c="${esc(o.c)}" data-n="${esc(e.n)}" data-s="${esc(e.set)}">Tirar daqui</button><button type="button" class="shact del" data-a="exc" data-t="${o.t}" data-c="${esc(o.c)}" data-n="${esc(e.n)}" data-s="${esc(e.set)}">Excluir cadastro</button></span></div>`).join("")}</div>`); });
  sec.push({ t: "Códigos repetidos", d: "O mesmo código em produtos diferentes (quase sempre é o mesmo produto com dois nomes). «Unir neste» deixa todos com este nome; «Tirar daqui» apaga o código só daquele produto (o cadastro continua); «Excluir cadastro» manda aquele cadastro para a lixeira.", n: rep.length, it: rep });
  // mesmo nome, cadastros separados
  const porNome = new Map(); grupos.forEach(x => { const k = norm(x.name); (porNome.get(k) || porNome.set(k, []).get(k)).push(x); });
  const iguais = [];
  porNome.forEach(l => { if (l.length < 2) return; const nome = l[0].name, eans = new Set(l.map(x => x.barcode).filter(Boolean)), plus = new Set(l.map(x => x.plu).filter(Boolean)), dons = new Set(l.map(x => x.don).filter(Boolean)), podeJuntar = eans.size <= 1 && plus.size <= 1 && dons.size <= 1;
    iguais.push(`<div class="shg"><b>${esc(nome)}</b> <small>${l.length} cadastros</small>${l.map(x => `<div class="shrow"><small>EAN ${x.barcode ? esc(x.barcode) : "—"}${x.plu ? " · PLU " + pluH(x.plu, x.name) : ""}${x.don ? " · cód. " + esc(x.don) : ""}</small><button type="button" class="shact" data-a="ren" data-n="${esc(x.name)}" data-b="${esc(x.barcode)}" data-s="${atual}">Renomear</button></div>`).join("")}${podeJuntar ? `<button type="button" class="shact pri" data-a="jun" data-n="${esc(nome)}" data-s="${atual}">Juntar em um só</button>` : '<small class="note">EANs diferentes: provavelmente são produtos diferentes. Renomeie para diferenciar.</small>'}</div>`); });
  { const lf = products.filter(x => x.category === FIS && x.expiry); if (lf.length) sec.push({ t: "Fiscal: lotes criados por engano", d: "O Fiscal não lança validade. Estes itens têm validade e estão na categoria Fiscal; apague-os (o cadastro de FLV/Perecíveis não é mexido).", n: lf.length, it: [lf.slice(0, 12).map(x => `<div class="shrow">${esc(x.name)} · vence ${esc(fmt(x.expiry))}</div>`).join(""), `<button type="button" class="shact pri" data-fislotes="1">Apagar os ${lf.length} lote(s)</button>`] }); }
  sec.push({ t: "Mesmo nome em cadastros separados", d: "Aparecem como linhas repetidas em Cadastros.", n: iguais.length, it: iguais });
  const par = dupGroups();
  sec.push({ t: "Nomes parecidos", d: "Podem ser o mesmo produto escrito de formas diferentes.", n: par.length, it: par.length ? [par.map(a => a.map(x => esc(x.nome)).join(" ≈ ")).slice(0, 6).join("<br>"), `<button type="button" class="shact pri" data-a="uni">Escolher o nome certo</button>`] : [] });
  if (atual === PER) { const sg = grupos.filter(x => setSet(x.p) === PER && !x.plu && nomeSemGramagem(x.name));   // pesáveis (com código de balança) não entram
    sec.push({ t: "Nomes sem gramagem (Perecíveis)", d: "O nome não tem peso nem quantidade (g, kg, ml, un). Toque no nome para detalhar, ou em «✓ OK» se está certo assim (ele some da lista).", n: sg.length, it: sg.map(x => `<div class="shrow">${lk(x.name, PER)}<span class="shbts"><button type="button" class="shact" data-a="nok" data-n="${esc(x.name)}" aria-label="Está certo assim">✓ OK</button></span></div>`) }); }
  // Perecíveis sem foto (Admin): uma linha por produto (a foto vale para todos os lotes do mesmo nome). Emoji NÃO conta como foto.
  [PER, "FLV"].forEach(SS => { const nomeSS = SS === PER ? "Perecíveis" : "FLV"; const nomes = new Map(), eanDe = {}, pluDe = {}; rawAllAtivos().forEach(p => { if (setSet(p) !== SS || p.retirado) return; const k = fotoK(p.name); if (!nomes.has(k)) nomes.set(k, p.name); if (p.barcode) (eanDe[k] = eanDe[k] || new Set()).add(String(p.barcode).trim()); if (p.codigo_balanca) pluDe[k] = pluDe[k] || String(p.codigo_balanca).trim(); });
    if (!db || fotosPronto) { const rc = fotoCasar(SS); if (rc.length) sec.push({ t: `${nomeSS}: fotos que dá para recuperar (${rc.length})`, d: "Essas fotos ficaram guardadas num nome antigo. Toque em «Recuperar» para ligá-las aos nomes novos (a foto antiga não é apagada).", n: rc.length,
      it: [`<div class="shrow"><div class="shn2"><b>${rc.length} ${rc.length === 1 ? "foto" : "fotos"}</b><small class="note">${rc.slice(0, 3).map(x => esc(x.de) + " → " + esc(x.nome)).join("<br>")}${rc.length > 3 ? "<br>…" : ""}</small></div><span class="shbts"><button type="button" class="shact pri" data-a="recfoto" data-s="${SS}">Recuperar</button></span></div>`] }); }
    { const comFoto = [...nomes.entries()].filter(([k]) => fotoCache[k]); let pend = 0;   // v594: pesáveis (código de balança) também seguem a regra da silhueta e entram nesta lista
      const ruins = [];
      comFoto.forEach(([k, n]) => { const d = fotoCache[k]; silPronto(d, true); if (silPend.has(d)) pend++; else if (silCache.get(d) === false && !nomesOk.has("f:" + norm(n))) ruins.push(n); });
      ruins.sort((x, y) => x.localeCompare(y, "pt-BR"));
      const certos = [...silTrocados.entries()].filter(([k]) => nomes.has(k) && fotoCache[k] && silCache.get(fotoCache[k])).map(([k, v]) => `<div class="shrow shfoto shokrow"><img class="shimg sil" src="${v}" alt=""><div class="shn2"><b>${esc(nomeBonito(nomes.get(k)))}</b><small class="note okt">✓ Deu certo: agora só com o produto</small></div></div>`);
      if (comFoto.length) sec.push({ t: `${nomeSS}: foto sem recorte (${ruins.length}${pend ? ", conferindo mais " + pend : ""})`, d: "O recorte dessas fotos não ficou limpo (sobra fundo branco, fundo colorido ou com sombra, produto branco, foto muito cortada). Vale também para os pesáveis: elas continuam aparecendo quadradas nas Validades e nos Pesáveis. Toque em «✓ OK» se a foto está boa assim (ela some da lista). Para ficarem só com o produto, troque por uma foto com fundo branco liso: toque em «📷 Foto» ou procure uma imagem nova em 🔎.", n: ruins.length, todos: true,
        it: certos.concat(ruins.map(n => { const k = fotoK(n), eans = eanDe[k] ? [...eanDe[k]] : [], busca = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent((eans[0] || "") + " " + n + " fundo branco");
          return `<div class="shrow shfoto"><img class="shimg" src="${esc(fotoCache[k])}" alt=""><div class="shn2"><b>${esc(nomeBonito(n))}</b><small class="note">${pluDe[k] ? `pesável · balança ${esc(pluDe[k])} · ` : ""}foto quadrada (sem recorte)${fotoQuando(k) ? "<br>🔁 " + esc(fotoQuando(k)) : ""}</small></div><span class="shbts"><button type="button" class="shact" data-a="fok" data-n="${esc(n)}" aria-label="Está certo assim">✓ OK</button><a class="shact" href="${esc(busca)}" target="_blank" rel="noopener" aria-label="Procurar imagem com fundo branco">🔎</a><button type="button" class="shact pri" data-foto="${esc(n)}">📷 Foto</button></span></div>`; })) }); }
    if (SS === PER) { const rec = Object.keys(fotoMeta).filter(k => k.startsWith("foto-") && fotoCache[k] && fotoMeta[k].tr && fotoMeta[k].em).sort((a, b) => fotoMeta[b].em - fotoMeta[a].em).slice(0, 30);
      if (rec.length) sec.push({ t: `Fotos trocadas (${rec.length})`, d: "Só as fotos que substituíram outra. Toque na foto para ampliar.", n: 0, todos: true, it: rec.map(k => `<div class="shrow shfoto"><img class="shimg" src="${esc(fotoCache[k])}" alt=""><div class="shn2"><b>${esc(nomeBonito(fotoMeta[k].n || k.slice(5)))}</b><small class="note">🔁 ${esc(fotoQuando(k))}</small></div></div>`) }); }
    const sabe = !db || fotosPronto, nFot = [...nomes.keys()].filter(k => fotoCache[k]).length;
    const sem = sabe ? [...nomes.entries()].filter(([k]) => !fotoCache[k]).map(([, n]) => n).sort((x, y) => x.localeCompare(y, "pt-BR")) : [];
    if (!sabe) sec.push({ t: nomeSS + " sem foto", d: fotosErro ? "Não consegui ler as fotos da nuvem agora. Feche e abra de novo; se continuar, avise." : "Conferindo as fotos na nuvem… a lista aparece sozinha em instantes.", n: 1, it: ["<small class=\"note\">Aguarde um instante…</small>"] });
    else sec.push({ t: `${nomeSS} sem foto (${sem.length} de ${nomes.size})`, d: `De ${nomes.size} produtos ${SS === PER ? "dos Perecíveis" : "do FLV"}, ${nFot} têm foto e ${sem.length} não. Emoji não conta como foto. Toque em «📷 Foto» para tirar ou escolher; a foto vale para todos os lotes do produto.`, n: sem.length, todos: true,
      it: sem.map(n => { const k = fotoK(n), eans = eanDe[k] ? [...eanDe[k]] : [], busca = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent((eans[0] || "") + " " + n);
        const cod = eans.length ? eans.map(e => `<button type="button" class="shcod" data-copia="${esc(e)}" title="Toque para copiar">EAN ${esc(e)} <i>⧉</i></button>`).join("") : (pluDe[k] ? `<span class="shcod sem">sem EAN · balança ${esc(pluDe[k])}</span>` : `<span class="shcod sem">sem código de barras</span>`);
        return `<div class="shrow shfoto"><div class="shn2"><b>${esc(nomeBonito(n))}</b>${cod}</div><span class="shbts"><a class="shact" href="${esc(busca)}" target="_blank" rel="noopener" aria-label="Procurar imagem na internet">🔎</a><button type="button" class="shact pri" data-foto="${esc(n)}">📷 Foto</button></span></div>`; }) }); });
  // v1126: FLV sem preço (Admin): digita aqui mesmo; vale o que aparece nas Etiquetas
  if (PERFIL === "Admin") { const m = new Map(), poe = (n, ean, plu) => { const k = n && pvChave(n); if (!k) return; const o = m.get(k) || m.set(k, { n, ean: "", plu: "" }).get(k); ean = String(ean || "").trim(); plu = String(plu || "").trim(); if (!o.ean && pvBarras(ean)) o.ean = ean; if (!o.plu && plu) o.plu = plu; };
    rawAllAtivos().forEach(p => { if (setSet(p) === "FLV" && !p.retirado) poe(p.name, p.barcode, p.codigo_balanca); });
    (SETOR === "FLV" ? labels : store.get(EK_FLV, []) || []).forEach(l => { const c = String(l.orig || l.code || ""), barra = !!pvBarras(c); poe(l.nome, barra ? c : "", barra ? "" : c); });
    const sp = [...m.values()].filter(o => !(pvDe(o.n) && pvDe(o.n).p > 0)).sort((a, b) => a.n.localeCompare(b.n, "pt-BR"));
    sec.push({ t: "FLV sem preço", d: "Digite o preço de hoje e toque em Salvar. Ele aparece nas Etiquetas, com a data.", n: sp.length, todos: true,
      it: sp.map(({ n, ean, plu }) => `<div class="shrow shpv"><div class="shn2"><b>${esc(nomeBonito(n))}</b>${plu ? `<span class="pvplu">balança ${esc(plu)}</span>` : ""}</div><span class="shbts"><input data-pvi="${esc(n)}" inputmode="decimal" autocomplete="off" placeholder="R$/${unitOf(n) === "un" ? "un" : "kg"}" aria-label="Preço de ${esc(n)}"><button type="button" class="shact pri" data-pvsalva="${esc(n)}">Salvar</button></span>${ean ? pvBarras(ean) : ""}</div>`) }); }
  const fora = {}; products.forEach(p => { if (p.category && !CATS.includes(p.category)) fora[p.category] = (fora[p.category] || 0) + 1; });
  sec.push({ t: "Categoria fora da lista", d: "Produtos com uma categoria que o app não conhece.", n: Object.keys(fora).length, it: Object.keys(fora).map(c => esc(c) + " (" + fora[c] + ")") });
  return sec;
}
function saudeSet(lots, campos) {
  lots.forEach(p => { if (db) V.updateDoc(V.doc(db, "products", p.id), { ...campos, updatedAt: V.serverTimestamp() }).catch(e => { console.error(e); toast("Erro ao salvar na nuvem."); }); Object.assign(p, campos); });
  if (!db) { persist(); render(); }
}
async function saudeAcao(d, repaint) {
  const lotes = () => rawAllAtivos().filter(p => norm(p.name) === norm(d.n) && setSet(p) === d.s);
  if (d.a === "recfoto") { const rc = fotoCasar(d.s); rc.forEach(x => fotoMove(x.de, x.nome)); toast(rc.length + (rc.length === 1 ? " foto recuperada." : " fotos recuperadas.")); repaint && repaint(); return; }
  if (d.a === "fok") { nomesOk.add("f:" + norm(d.n)); nomesOkSalva(); toast("Ok: a foto de «" + d.n + "» fica como está."); repaint && repaint(); return; }
  if (d.a === "nok") { nomesOk.add(norm(d.n)); nomesOkSalva(); toast("Ok: «" + d.n + "» não aparece mais na lista."); repaint && repaint(); return; }
  if (d.a === "uni2") { const ch = codChave(d.t, d.c), campo = CAMPO[d.t], lotes2 = rawAllAtivos().filter(p => codChave(d.t, p[campo]) === ch), mp = new Map();
    lotes2.forEach(p => { const k = norm(p.name), o = mp.get(k) || { nome: p.name, ean: new Set(), plu: new Set(), doa: new Set() }; if (p.barcode) o.ean.add(p.barcode); if (p.codigo_balanca) o.plu.add(p.codigo_balanca); if (p.codigo_doacao) o.doa.add(p.codigo_doacao); mp.set(k, o); });
    const g = [...mp.values()], alvo = g.find(x => norm(x.nome) === norm(d.n)); if (alvo) await dupUnirCore(g, alvo, null, "*"); }
  else if (d.a === "lim") { const campo = CAMPO[d.t], alvo = lotes().filter(p => codChave(d.t, p[campo]) === codChave(d.t, d.c));
    const r = await askConfirm({ icon: "🧹", title: "Tirar o código deste produto?", text: `${tNome(d.t, d.s === PER)} ${d.c}`, sub: `de «${d.n}» (${d.s}). O produto continua cadastrado, só sem esse código.`, ok: "Tirar código", cancel: "Cancelar" });
    if (r !== true) return; saudeSet(alvo, { [campo]: "" }); toast(`Código tirado de «${d.n}».`); }
  else if (d.a === "exc") { const campo = CAMPO[d.t], alvo = lotes().filter(p => codChave(d.t, p[campo]) === codChave(d.t, d.c));
    if (!alvo.length) return;
    const r = await askConfirm({ icon: "🗑", title: "Excluir este cadastro?", text: `«${d.n}» (${d.s})`, sub: `${tNome(d.t, d.s === PER)} ${d.c}. O cadastro e as validades dele vão para a lixeira (dá para restaurar por 3 dias). Os outros cadastros com esse código não mudam.`, ok: "Excluir", cancel: "Cancelar" });
    if (r !== true) return;
    if (db) cadApagar({ k: "__saude__", name: d.n, l: alvo });   // nuvem: marca cada lote com «lixo» (vale para qualquer setor)
    else { const agora = Date.now(); alvo.forEach(p => { p.lixo = agora; }); const todos = [...new Set(products.concat(lixeira, outros))]; separaLixo(todos); persist(); render(); lixoBtn(); }   // local: o cadastro pode ser de outro setor (fica em «outros»), então refaz as listas
    toast(`«${d.n}» foi para a lixeira.`); }
  else if (d.a === "ren") { const alvo = lotes().filter(p => (p.barcode || "") === (d.b || "")); const novo = (prompt("Novo nome para este cadastro:", d.n) || "").trim().slice(0, 120);
    if (!novo || novo === d.n) return; fotoMove(d.n, novo); saudeSet(alvo, { name: novo }); toast(`Renomeado para «${novo}».`); }
  else if (d.a === "jun") { const alvo = lotes(), pick = f => alvo.map(p => p[f]).find(Boolean) || "";
    const r = await askConfirm({ icon: "🔗", title: "Juntar em um só?", text: `«${d.n}»`, sub: "Os cadastros passam a usar os mesmos códigos. Os lotes e validades continuam como estão.", ok: "Juntar", cancel: "Cancelar" });
    if (r !== true) return; saudeSet(alvo, { barcode: pick("barcode"), codigo_balanca: pick("codigo_balanca"), codigo_doacao: pick("codigo_doacao") }); toast("Cadastros juntados."); }
  else if (d.a === "uni") { dupReview(); const mo = new MutationObserver(() => { if (!document.querySelector(".askbg")) { mo.disconnect(); repaint(); } }); mo.observe(document.body, { childList: true }); return; }
  repaint();
}
const rawAllAtivos = () => (db ? rawAll : products.concat(lixeira, outros)).filter(p => p.name && !p.lixo);
function saudeLocal() {   // o que existe só neste aparelho
  const l = [], n = (a) => Array.isArray(a) ? a.length : 0;
  if (Object.keys(retLoc).length) l.push(`Retiradas da loja: ${Object.keys(retLoc).length} (a nuvem recusou o campo «retirado»)`);
  if (n(lixoLocalLer())) l.push(`Lixeira local: ${n(lixoLocalLer())} item(ns) (a nuvem não aceitou o campo «lixo»)`);
  [["validamais-etiquetas-per", "Etiquetas de Perecíveis"]].forEach(([k, t]) => { if (n(store.get(k, []))) l.push(`${t}: ${n(store.get(k, []))} item(ns)`); });
  [["validamais-doacao-per", "Doação de Perecíveis"]].forEach(([k, t]) => { const d = store.get(k, null); if (d && n(d.itens)) l.push(`${t} (rascunho): ${n(d.itens)} item(ns)`); });
  return l;
}
const erroTxt = e => { const c = (e && (e.code || e.message)) || String(e); return /permission-denied/.test(c) ? "recusado pelas regras do Firebase" : /timeout|sem resposta/.test(c) ? "sem resposta da nuvem em 10 s (sem internet?)" : /unavailable|network/.test(c) ? "sem conexão com a nuvem" : c; };
async function autoteste(log) {
  const com = (p, ms = 10000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("sem resposta"), { code: "timeout" })), ms))]);
  const passo = async (nome, fn, soAviso) => { const t = Date.now(); try { const x = await fn(); log(nome, "ok", (x ? x + " · " : "") + (Date.now() - t) + " ms"); return true; } catch (e) { log(nome, soAviso ? "aviso" : "erro", (soAviso ? soAviso + " (" + erroTxt(e) + ")" : erroTxt(e))); return false; } };
  await passo("Guardar e ler dados neste aparelho", () => { store.set("validamais-teste", Date.now()); if (!store.get("validamais-teste", null)) throw new Error("não leu"); try { localStorage.removeItem("validamais-teste"); } catch (e) {} });
  if (!db) { log("Nuvem", "aviso", "o app está em modo local: não há Firebase configurado neste aparelho"); return; }
  const ids = [];
  for (const cat of ["FLV", PER]) {
    let id = null;
    const rec = () => { const ts = V.serverTimestamp(); return { barcode: "", name: ST_NOME + " " + Date.now(), category: cat, expiry: iso(new Date(Date.now() + 3 * 864e5)), quantity: 1, por: "autoteste", codigo_balanca: "", codigo_doacao: "", createdAt: ts, updatedAt: ts }; };
    const ok = await passo(`A nuvem aceita cadastro do setor ${cat === PER ? "Perecíveis" : "FLV"}`, async () => { const r = await com(V.addDoc(V.collection(db, "products"), rec())); id = r.id; ids.push(id); });
    if (!ok || !id) { if (cat === PER) log("→ O que fazer", "info", "as regras do Firebase precisam aceitar a categoria «Perecíveis» (me peça o texto das regras)."); continue; }
    await passo(`Alterar o cadastro de teste (${cat === PER ? "Perecíveis" : "FLV"})`, () => com(V.updateDoc(V.doc(db, "products", id), { name: ST_NOME + " alterado", updatedAt: V.serverTimestamp() })));
    await passo(`Retirar da loja em ${cat === PER ? "Perecíveis" : "FLV"} (aparece para todos)`, () => com(V.updateDoc(V.doc(db, "products", id), { retirado: true, retEm: Date.now(), retPor: "autoteste", updatedAt: V.serverTimestamp() })), "a retirada desse setor fica só neste aparelho");
    await passo(`Lixeira compartilhada em ${cat === PER ? "Perecíveis" : "FLV"}`, () => com(V.updateDoc(V.doc(db, "products", id), { lixo: Date.now(), updatedAt: V.serverTimestamp() })), "a lixeira desse setor fica só neste aparelho");
    await passo(`Apagar o cadastro de teste (${cat === PER ? "Perecíveis" : "FLV"})`, () => com(V.deleteDoc(V.doc(db, "products", id))));
  }
  const eid = "autoteste" + Date.now();
  await passo("Etiquetas compartilhadas (sh_etiquetas)", async () => { await com(V.setDoc(V.doc(db, "sh_etiquetas", eid), { nome: ST_NOME, ord: 1 })); await com(V.deleteDoc(V.doc(db, "sh_etiquetas", eid))); });
  for (const id of ids) { try { await V.deleteDoc(V.doc(db, "products", id)); } catch (e) {} }   // limpeza de segurança
}
// ---------- memória e armazenamento (só no Saúde do app, que é Admin) ----------
let memHtml = "";
const fmtB = n => n >= 1073741824 ? (n / 1073741824).toFixed(2).replace(".", ",") + " GB" : n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
async function memCalc() {
  const bar = (u, t) => { const pc = Math.min(100, Math.max(1, Math.round(u / t * 100))); return `<div class="memb"><i style="width:${pc}%"></i></div><small class="note">${fmtB(u)} usados · ${fmtB(Math.max(0, t - u))} livres de ${fmtB(t)} (${pc}%)</small>`; };
  let h = "";
  try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); if (e.quota) h += `<div class="memi"><b>Armazenamento do app neste aparelho</b>${bar(e.usage || 0, e.quota)}</div>`; } } catch (e) {}
  try { let ls = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls += (k.length + (localStorage.getItem(k) || "").length) * 2; } const NM = { "validamais-plantas-fotos": "Cópia das fotos das plantas", "validamais-fotos-per": "Fotos de produtos (modo local)", "validamais-atv": "Histórico de atividade", "validamais-produtos-v1": "Lista de produtos", "validamais-lixo-local": "Lixeira", "validamais-phlog": "Histórico de alterações", "validamais-phbase": "Base do histórico de alterações", "validamais-doacoes": "Doações" };
    const tam = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); tam.push([k, (k.length + (localStorage.getItem(k) || "").length) * 2]); } tam.sort((a, b) => b[1] - a[1]);
    h += `<div class="memi"><b>Dados guardados no navegador (configurações, rascunhos)</b>${bar(ls, 5242880)}<small class="note">Maiores: ${tam.slice(0, 5).map(([k, n]) => esc(NM[k] || k.replace("validamais-", "")) + " " + fmtB(n)).join(" · ")}</small>${ls > 5242880 * 0.5 ? `<button type="button" class="shact" data-liberar="1" style="margin-top:6px">Liberar espaço</button>` : ""}</div>`; } catch (e) {}
  try { const m = performance.memory; if (m && m.jsHeapSizeLimit) h += `<div class="memi"><b>Memória em uso pelo app agora</b>${bar(m.usedJSHeapSize, m.jsHeapSizeLimit)}</div>`; } catch (e) {}
  try { const j = JSON.stringify(products).length; h += `<div class="memi"><b>Cadastros na nuvem (estimativa)</b>${bar(j * 1.6, 1073741824)}<small class="note">${products.length} produtos. Cota gratuita do Firebase: 1 GB. É uma estimativa pelo tamanho dos dados; o valor exato só aparece no painel do Firebase.</small></div>`; } catch (e) {}
  if (navigator.deviceMemory) h += `<small class="note">Memória (RAM) deste celular: cerca de ${navigator.deviceMemory} GB.</small>`;
  return h || '<small class="note">Este aparelho não informa o uso de memória.</small>';
}
function listaEscolher(nome, aoEscolher) {   // v894: lista do sistema com busca; tocar num item devolve o código
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "lescModal";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Lista do sistema"><div class="sheethead"><h2>📋 Lista do sistema</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><input type="search" id="lescQ" class="shcodin" style="width:100%;box-sizing:border-box;text-transform:none" placeholder="Buscar pelo nome ou código" autocomplete="off"><div id="lescL" class="shit" style="margin-top:10px"></div></section>`;
  document.body.appendChild(bg);
  const q = bg.querySelector("#lescQ"), L = bg.querySelector("#lescL");
  const acha = t => { const ks = lkey(t).split(" ").filter(Boolean); return LISTA_ENT.filter(e => ks.every(k => e.k.includes(k) || e.c.includes(k))); };
  const pinta = () => { const r = acha(q.value); L.innerHTML = r.length ? r.slice(0, 80).map(e => `<div class="shrow"><span><b>${esc(e.t)}</b></span><button type="button" class="shact pri" data-cod="${esc(e.c)}">${esc(e.c)}</button></div>`).join("") + (r.length > 80 ? `<div class="muted">+ ${r.length - 80} (digite mais para filtrar)</div>` : "") : '<p class="muted">Nada encontrado na lista. Apague parte do texto ou volte e toque em OK.</p>'; };
  const base = lkey(nome); q.value = acha(base).length ? base : base.split(" ")[0] || ""; pinta();
  q.oninput = pinta;
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) { bg.remove(); return; } const b = e.target.closest("[data-cod]"); if (b) { aoEscolher(b.dataset.cod); bg.remove(); } };
}
const SH_AB = "validamais-saude-aberto";   // v970: quais cartões da Saúde ficam abertos (os que têm problema abrem sozinhos; os OK ficam recolhidos)
const shChave = t => String(t).replace(/ \(\d[^)]*\)$/, "");   // sem a contagem no título: o cartão continua aberto quando o número muda
const shAberto = (t, padrao) => { const m = store.get(SH_AB, {}) || {}, k = shChave(t); return k in m ? !!m[k] : padrao; };
function saudeAbrir() {
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "saudeModal";
  const cloud = $("syncState") ? $("syncState").textContent : "";
  const paint = () => { const sec = saudeCalc(), probs = sec.filter(s => s.n).length, loc = saudeLocal(), y = bg.querySelector(".sheet") ? bg.querySelector(".sheet").scrollTop : 0, run = bg.querySelector("#shRes") ? bg.querySelector("#shRes").innerHTML : "";
    const dig = [...bg.querySelectorAll("[data-pvi]")].map(i => [i.dataset.pvi, i.value, i === document.activeElement]);
    bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Saúde do app"><div class="sheethead"><h2>🩺 Saúde do app</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note">Setor <b>${esc(SETOR)}</b> · ${cadGroups().length} cadastros · ${db ? "Firebase ligado" : "modo local"}${cloud && db ? " · " + esc(cloud) : ""}</p>
    <div class="shsum ${probs ? "aten" : "ok"}"><span class="shsi">${probs ? "⚠" : "✓"}</span><span>${probs ? probs + (probs === 1 ? " ponto" : " pontos") + " de atenção" : "Nada para corrigir"}<small>${sec.length - probs} em ordem</small></span></div>
    ${(() => { const card = (t, badge, cls, corpo, padrao, resumo) => `<div class="shc ${cls}${shAberto(t, padrao) ? " open" : ""}" data-sht="${esc(t)}"><button type="button" class="shch" data-shtog="1" aria-expanded="${shAberto(t, padrao)}"><span class="shb ${cls}">${badge}</span><b>${esc(t)}</b>${resumo ? `<small>${esc(resumo)}</small>` : ""}<i class="shchev" aria-hidden="true">›</i></button><div class="shbody">${corpo}</div></div>`;
      const corpoDe = s => s.n || s.it.length ? `<small class="note">${esc(s.d)}</small><div class="shit">${s.it.slice(0, s.todos ? 500 : 10).map(h => `<div>${h}</div>`).join("")}${!s.todos && s.it.length > 10 ? `<div class="muted">+ ${s.it.length - 10} outros (resolva estes e abra de novo)</div>` : ""}</div>` : `<small class="note">${esc(s.d)}</small>`;
      const com = sec.filter(s => s.n), sem = sec.filter(s => !s.n);
      return (com.length ? `<div class="shgt">Precisam de atenção (${com.length})</div>` + com.map(s => card(s.t, s.n, "aten", corpoDe(s), !s.todos)).join("") : "") +
        (sem.length ? `<div class="shgt ok">✓ Em ordem (${sem.length})</div>` + sem.map(s => card(s.t, "✓", "ok", corpoDe(s), false)).join("") : ""); })()}
    <div class="shgt">Aparelho e nuvem</div><div class="shc info${shAberto("Guardado só neste aparelho", false) ? " open" : ""}" data-sht="Guardado só neste aparelho"><button type="button" class="shch" data-shtog="1"><span class="shb info">ⓘ</span><b>Guardado só neste aparelho</b><i class="shchev" aria-hidden="true">›</i></button><div class="shbody">${loc.length ? `<div class="shit">${loc.map(t => `<div>${esc(t)}</div>`).join("")}</div><small class="note">Outros celulares não veem isso.</small>` : '<small class="note">Nada. Tudo o que importa está na nuvem.</small>'}</div></div>
    <div class="shc info${shAberto("Memória e armazenamento", false) ? " open" : ""}" data-sht="Memória e armazenamento"><button type="button" class="shch" data-shtog="1"><span class="shb info">ⓘ</span><b>Memória e armazenamento</b><i class="shchev" aria-hidden="true">›</i></button><div class="shbody"><div id="shMem">${memHtml || '<small class="note">Calculando…</small>'}</div></div></div>
    <div class="shc info${shAberto("Autoteste da nuvem", false) ? " open" : ""}" data-sht="Autoteste da nuvem"><button type="button" class="shch" data-shtog="1"><span class="shb info">☁</span><b>Autoteste da nuvem</b><i class="shchev" aria-hidden="true">›</i></button><div class="shbody"><small class="note">Cria um item de teste em cada setor, altera, apaga e diz se o Firebase aceitou. Não deixa nada para trás.</small>
      <button type="button" class="primary big" id="shRun" style="margin-top:10px">Rodar autoteste</button><div id="shRes" class="shit">${run}</div></div></div></section>`;
    dig.forEach(([k, v, foco]) => { const i = [...bg.querySelectorAll("[data-pvi]")].find(x => x.dataset.pvi === k); if (i) { i.value = v; if (foco) i.focus({ preventScroll: true }); } });
    bg.querySelector(".sheet").scrollTop = y; };
  saudeRepinta = () => { if (bg.isConnected) paint(); else saudeRepinta = null; };
  paint(); document.body.appendChild(bg); memCalc().then(h => { memHtml = h; const m = bg.querySelector("#shMem"); if (m) m.innerHTML = h; });
  bg.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches && e.target.matches("[data-pvi]")) { e.preventDefault(); const b = [...bg.querySelectorAll("[data-pvsalva]")].find(x => x.dataset.pvsalva === e.target.dataset.pvi); b && b.click(); } });
  bg.onkeydown = e => { if (e.key === "Enter" && e.target.matches && e.target.matches("[data-sci]")) { e.preventDefault(); const b = [...bg.querySelectorAll("[data-scsalva]")].find(x => x.dataset.scsalva === e.target.dataset.sci); b && b.click(); } };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) { bg.remove(); return; }
    const ps = e.target.closest("[data-pvsalva]"); if (ps) { const n = ps.dataset.pvsalva, i = [...bg.querySelectorAll("[data-pvi]")].find(x => x.dataset.pvi === n), v = pvValor(i && i.value); if (!v) { toast("Digite o preço, por exemplo 8,99."); i && i.focus(); return; } i.value = ""; pvGrava(n, v); toast("Preço salvo."); paint(); return; }
    if (e.target.closest("[data-fislotes]")) { const lf = products.filter(x => x.category === FIS && x.expiry); askConfirm({ icon: "🧹", title: "Apagar lotes do Fiscal?", text: lf.length + " lote(s) com validade na categoria Fiscal.", sub: "Cadastros de FLV e Perecíveis não são mexidos.", ok: "Apagar", cancel: "Cancelar" }).then(ok => { if (!ok) return; logAtv("removeu", lf.length + " lote(s) criados por engano no Fiscal"); if (db) lf.forEach(x => V.deleteDoc(V.doc(db, "products", x.id)).catch(er => console.warn(er))); else { products = products.filter(x => !(x.category === FIS && x.expiry)); persist(); render(); } toast("Lotes apagados."); }); return; }
    if (e.target.closest("[data-liberar]")) { const k = ["validamais-atv"].concat(db ? ["validamais-plantas-fotos", "validamais-fotos-per"] : []); askConfirm({ icon: "🧹", title: "Liberar espaço?", text: "Apaga só cópias de fotos e o histórico de atividade deste aparelho.", sub: db ? "Fotos e dados continuam na nuvem. Cadastros, validades e configurações não são mexidos." : "Sem nuvem: as fotos locais ficam. Só os históricos são apagados.", ok: "Liberar", cancel: "Cancelar" }).then(ok => { if (!ok) return; k.forEach(x => { try { localStorage.removeItem(x); } catch (er) {} }); memCalc().then(h => { memHtml = h; const m = bg.querySelector("#shMem"); if (m) m.innerHTML = h; }); toast("Espaço liberado."); }); return; }
    const tg = e.target.closest("[data-shtog]"); if (tg) { const c = tg.closest(".shc"), ab = c.classList.toggle("open"); tg.setAttribute("aria-expanded", ab); const m = store.get(SH_AB, {}) || {}; m[shChave(c.dataset.sht)] = ab; store.set(SH_AB, m); return; }
    const cp = e.target.closest("[data-copia]"); if (cp) { const v = cp.dataset.copia; const ok = () => toast("Código copiado: " + v), falha = () => { try { const t = document.createElement("textarea"); t.value = v; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); ok(); } catch (x) { toast("Código: " + v); } };
      try { navigator.clipboard.writeText(v).then(ok, falha); } catch (x) { falha(); } return; }
    const ft = e.target.closest("[data-foto]"); if (ft) { bg._fotoNome = ft.dataset.foto; let inp = bg.querySelector("#shFotoIn"); if (!inp) { inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.id = "shFotoIn"; inp.hidden = true; bg.appendChild(inp);
        inp.onchange = async () => { const f = inp.files && inp.files[0], nome = bg._fotoNome; inp.value = ""; if (!f || !nome) return; toast("Salvando a foto…"); const ok = await fotoGravaNome(nome, f); fotoIcones();
          if (!ok) { toast("Não consegui salvar a foto."); paint(); return; }
          const d = fotoCache[fotoK(nome)]; let v = false; try { v = d ? await silRecorta(d) : false; } catch (e) {} if (d) { silCache.set(d, v); silPend.delete(d); }
          if (v) { silTrocados.set(fotoK(nome), v); toast("✓ Deu certo: «" + nomeBonito(nome) + "» agora só com o produto."); } else { silTrocados.delete(fotoK(nome)); toast("Foto salva, mas ainda não deu para recortar o fundo. Tente uma com fundo branco liso."); }
          paint(); try { render(); } catch (e) {} }; }
      inp.click(); return; }
    const ls = e.target.closest("[data-sclista]"); if (ls) { const k = ls.dataset.sclista; listaEscolher(ls.dataset.nome, c => { const inp = [...bg.querySelectorAll("[data-sci]")].find(x => x.dataset.sci === k); if (inp) { inp.value = c; inp.focus(); } }); return; }
    const sv = e.target.closest("[data-scsalva]"); if (sv) { const k = sv.dataset.scsalva, inp = [...bg.querySelectorAll("[data-sci]")].find(x => x.dataset.sci === k), v = ((inp && inp.value) || "").trim().toUpperCase();
      if (!v) { toast("Digite o código ou toque em OK se o produto não tem."); inp && inp.focus(); return; }
      if (!/^[A-Z0-9]{1,12}$/.test(v)) { toast("Use só letras e números (até 12)."); return; }
      const lots = rawAllAtivos().filter(p => setSet(p) === "FLV" && norm(p.name) === k), dup = rawAllAtivos().find(x => String(x.codigo_doacao || "").trim().toUpperCase() === v && norm(x.name) !== k);
      if (dup) { toast(`Esse código já pertence a «${dup.name}».`); return; }
      if (!lots.length) return; saudeSet(lots, { codigo_doacao: v }); toast("Código interno salvo."); paint(); return; }
    const so = e.target.closest("[data-scok]"); if (so) { const k = so.dataset.scok; if (k === "todos") { const ks = [...document.querySelectorAll("[data-scok]")].map(x => x.dataset.scok).filter(x => x !== "volta" && x !== "todos"); askConfirm({ icon: "✓", title: "OK em todos?", text: ks.length + " produtos do FLV saem da lista «sem código interno».", sub: "Dá para mostrar de novo no topo da lista.", ok: "OK em todos", cancel: "Cancelar" }).then(ok => { if (!ok) return; const a = new Set(store.get(SCI_OK, [])); ks.forEach(x => a.add(x)); store.set(SCI_OK, [...a]); toast(ks.length + " tirados da lista."); paint(); }); return; } else if (k === "volta") store.set(SCI_OK, []); else { const a = new Set(store.get(SCI_OK, [])); a.add(k); store.set(SCI_OK, [...a]); toast("Tirado da lista. Dá para mostrar de novo no topo."); } paint(); return; }
    const lp = e.target.closest("[data-lplu]"); if (lp) { listaPluAbrir(paint); return; }
    const li = e.target.closest("[data-lint]"); if (li) { listaIntAbrir(li.dataset.lint === "log" ? "log" : paint); return; }
    const ac = e.target.closest("[data-a]"); if (ac) { saudeAcao({ ...ac.dataset }, paint); return; }
    const n = e.target.closest("[data-sn]"); if (n) { const nome = n.dataset.sn, set = n.dataset.ss; bg.remove(); if (set && set !== (SETOR === PER ? PER : "FLV")) trocaSetor(set); $("navCadastros").click(); $("cBusca").value = nome; cadPaint(); window.scrollTo(0, 0); return; }
    if (e.target.id === "shRun") { const b = e.target, out = $("shRes"); b.disabled = true; b.textContent = "Testando…"; out.innerHTML = "";
      const ic = { ok: "✓", erro: "✗", aviso: "⚠", info: "ⓘ" };
      autoteste((nome, est, extra) => { out.insertAdjacentHTML("beforeend", `<div class="shr ${est}"><b>${ic[est] || ""} ${esc(nome)}</b>${extra ? `<small>${esc(extra)}</small>` : ""}</div>`); })
        .catch(err => out.insertAdjacentHTML("beforeend", `<div class="shr erro"><b>✗ O teste parou</b><small>${esc(erroTxt(err))}</small></div>`))
        .then(() => { b.disabled = false; b.textContent = "Rodar de novo"; out.insertAdjacentHTML("beforeend", `<div class="shr info"><small>Fim do teste. ✓ ok · ⚠ funciona com ressalva · ✗ precisa de ajuste.</small></div>`); }); } };
}

// nuvem: padrão da loja (só o Admin grava); cada aparelho pode ter o seu (fica local)
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "notas"), sn => { notasNuvem = (sn.exists() && sn.data().n) || {}; const f = document.activeElement; if (!(f && f.matches && f.matches("[data-nota]"))) { render(); try { silPatch(); } catch (e) {} } }, e => console.warn("notas", e)); } catch (e) { console.warn(e); } }   // v577: volta a ouvir as notas da nuvem (a v494 removeu junto com a área Flores) — sem isso a promoção não chegava aos outros aparelhos
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "nomes_ok"), sn => { if (sn.exists() && Array.isArray(sn.data().l)) { nomesOk = new Set(sn.data().l); store.set(NOK_K, [...nomesOk]); try { saudeRepinta && saudeRepinta(); } catch (e) {} } }, e => console.warn("nomes_ok", e)); } catch (e) { console.warn(e); } }
// v829: configurações do FLV na nuvem (sh_cfg/flv-cfg): o Admin ajusta (balança, doação e etiquetas dos cartões) e vale para todos do FLV na hora.
// Na 1ª vez, o que o Admin já tem neste aparelho é publicado («copiar as minhas configurações»). Os demais aparelhos do FLV só recebem.
const FLVCFG = { tara: ["validamais-tara", "o"], precokg: ["validamais-precokg", "m"], dunid: ["validamais-dunid", "m"], dnomes: ["validamais-dnomes", "m"], ocultas: ["validamais-notas-ocultas", "l"], etqUni: ["validamais-etq-uni", "m"], pvenda: ["validamais-pvenda", "m"] };
const FLVKEYS = new Set(Object.values(FLVCFG).map(x => x[0]));
let flvTm = 0, flvEm = 0, flvVisto = false;
const flvAdmin = () => PERFIL === "Admin" && SETOR === "FLV";
// v1123: FLV — preço do dia digitado pelo Admin, com a data; letra fina no cartão. p = 0 apaga (os mapas do FLV só juntam)
const PVDK = "validamais-pvenda", pvChave = n => norm(dBase(n)), pvDe = n => (store.get(PVDK, {}) || {})[pvChave(n)];
function pvLinha(n) {
  if (SETOR !== "FLV") return ""; const x = pvDe(n), tem = x && x.p > 0; if (!tem && !flvAdmin()) return "";
  const t = tem ? `R$ ${x.p.toFixed(2).replace(".", ",")}/${unitOf(n) === "un" ? "un" : "kg"} · ${x.d.slice(8, 10)}/${x.d.slice(5, 7)}` : "+ preço";
  return `<span class="pvl${tem ? "" : " vz"}"${flvAdmin() ? ` data-pv="${esc(n)}" role="button" aria-label="Preço de ${esc(n)}: ${esc(t)}"` : ""}>${esc(t)}</span>`;
}
const pvRepinta = () => { try { renderLabels(); } catch (e) {} };
function pvGrava(n, p) { const h = new Date(), d = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`; store.set(PVDK, { ...(store.get(PVDK, {}) || {}), [pvChave(n)]: { p, d } }); if (db && !flvAdmin()) flvPub(false, true); pvRepinta(); }
const pvValor = t => { const x = String(t || "").trim(), v = Math.round(Number(x.includes(",") ? x.replace(/\./g, "").replace(",", ".") : x) * 100) / 100; return v > 0 && v <= 9999 ? v : 0; };
function pvEditar(n) {
  const x = pvDe(n), bg = document.createElement("div"); bg.className = "modal"; bg.id = "pvModal";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Preço do dia"><div class="sheethead"><h2>${esc(nomeBonito(n))}</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <label for="pvIn">Preço de hoje (R$ por ${unitOf(n) === "un" ? "unidade" : "kg"})</label><input id="pvIn" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${x && x.p > 0 ? x.p.toFixed(2).replace(".", ",") : ""}">
    <div class="toolbar" style="margin-top:12px"><button type="button" class="primary big" data-ok>Salvar</button>${x && x.p > 0 ? '<button type="button" class="secondary" data-rm>Apagar preço</button>' : ""}</div></section>`;
  document.body.appendChild(bg); const inp = bg.querySelector("#pvIn"); inp.focus(); inp.select();
  const grava = p => { pvGrava(n, p); bg.remove(); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) return bg.remove(); if (e.target.closest("[data-rm]")) { grava(0); return toast("Preço apagado."); }
    if (e.target.closest("[data-ok]")) { const v = pvValor(inp.value); if (!v) return toast("Digite o preço, por exemplo 8,99."); grava(v); toast("Preço salvo."); } };
  inp.onkeydown = e => { if (e.key === "Enter") bg.querySelector("[data-ok]").click(); };
}
const flvMonta = () => { const o = {}; Object.entries(FLVCFG).forEach(([n, [k]]) => { const v = store.get(k, null); if (v !== null) o[n] = v; }); return o; };
function flvPub(aviso, forca) { clearTimeout(flvTm); flvTm = setTimeout(() => { if (!db || !(flvAdmin() || (forca && PERFIL === "Admin"))) return; flvEm = Date.now();
  V.setDoc(V.doc(db, "sh_cfg", "flv-cfg"), { j: JSON.stringify(flvMonta()), em: flvEm }).then(() => { if (aviso) toast("Suas configurações do FLV foram copiadas para todos do FLV."); }).catch(e => { console.warn("flv-cfg", e); toast("Não consegui enviar as configurações do FLV para a nuvem."); }); }, 800); }
const _flvSet = store.set.bind(store); store.set = (k, v) => { const r = _flvSet(k, v); if (FLVKEYS.has(k) && db && flvAdmin()) flvPub(false); return r; };
function flvAplica(sn) { try {
  if (!sn.exists || !sn.exists()) { if (!flvVisto && flvAdmin()) flvPub(true); flvVisto = true; return; } flvVisto = true;
  if (flvAdmin() || SETOR !== "FLV" || (sn.metadata && sn.metadata.hasPendingWrites)) return;   // o Admin é a fonte; outros setores não recebem
  const d = sn.data() || {}; let c = null; try { c = JSON.parse(d.j); } catch (e) {} if (!c) return;
  let mudou = false;
  Object.entries(FLVCFG).forEach(([n, [k, t]]) => { if (c[n] == null) return; const cur = store.get(k, null), novo = t === "m" ? { ...(cur || {}), ...c[n] } : c[n];   // mapas: o que o Admin definiu vale; o que só existe aqui continua
    if (JSON.stringify(cur) !== JSON.stringify(novo)) { _flvSet(k, novo); mudou = true; } });
  if (mudou) { try { render(); } catch (e) {} try { taraRefresh(); } catch (e) {} try { pvRepinta(); } catch (e) {} }
} catch (e) { console.warn("flv-cfg", e); } }
function flvIniciar() { try { V.onSnapshot(V.doc(db, "sh_cfg", "flv-cfg"), flvAplica, e => console.warn("flv-cfg", e)); } catch (e) { console.warn(e); } }
if (db) flvIniciar();
if (window.__VM_TESTE) window.__t = { ocReportar: x => ocReportar(x), pluBase, fisPrix, labelCode, pluIgual, fotoContorna, mlRemoveFundo, fotoCorrige, fotoCache, fotoK, get products() { return products; }, render: () => render(), setDb: v => { db = v; }, V, flvIniciar, flvAplica, flvAdmin, info: () => [PERFIL, SETOR], est: () => [flvVisto, flvTm, flvEm, !!db] };   // só para testes automáticos
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "visual"), sn => { visCloud = sn.exists() && sn.data().cores ? sn.data() : null; visAplica(); render(); }, e => console.warn("visual", e)); } catch (e) { console.warn(e); } }
// v567: estilo «vidro» (cartões translúcidos, foto saltando); cada aparelho pode desligar em Mudar layout
function vidroOn() { return store.get("validamais-vidro", 1) !== 0; }
function vidroAplica() { document.body.classList.toggle("vidro", vidroOn()); }
vidroAplica();
// v603: selinho «PROMO» no canto da foto (padrão); a estrela continua disponível em Mudar layout
function promoSeloOn() { return store.get("validamais-promo-selo2", 0) === 1; }
function promoAplica() { document.body.classList.toggle("promoselo", promoSeloOn()); }
promoAplica();
function visAbrir() {
  const v0 = visCfg(), admin = PERFIL === "Admin", loc = !!store.get(VK, null);
  let v = JSON.parse(JSON.stringify(v0));
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "visModal";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Mudar layout"><div class="sheethead"><h2>🎨 Mudar layout</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note">${admin ? "Como Admin, o que você salvar vale para <b>todos os aparelhos</b>." : "O que você salvar vale só <b>neste aparelho</b>."}</p>
    <label class="nfrow"><span><b>Fotos nos produtos</b><small>Mostra a foto do produto nos cartões (Perecíveis e FLV). Sem foto, aparece um quadrado com câmera</small></span><input type="checkbox" id="vsIco" ${iconesOn() ? "checked" : ""}></label>
    <label class="nfrow"><span><b>Estilo vidro</b><small>Cartões translúcidos com a foto saltando para fora. Desligue para voltar ao estilo anterior</small></span><input type="checkbox" id="vsVidro" ${vidroOn() ? "checked" : ""}></label>
    <label class="nfrow"><span><b>Selinho PROMO na foto</b><small>Mostra «PROMO» no canto da foto em vez da estrela amarela. Desligue para voltar à estrela</small></span><input type="checkbox" id="vsPromo" ${promoSeloOn() ? "checked" : ""}></label>
    <label>Estilo de visualização</label><div class="vspre" id="vsV"><button type="button" data-v="lista">Lista</button><button type="button" data-v="grade">Grade (fotos grandes)</button><button type="button" data-v="compacto">Compacto</button></div>
    <label>Tamanho da letra da lista</label><div class="vspre" id="vsF"><button type="button" data-f="normal">Normal</button><button type="button" data-f="grande">Grande</button></div>
    <div class="toolbar" style="margin-top:12px"><button class="primary big" type="button" id="vsSalva">Salvar</button><button class="secondary" type="button" id="vsPad">${admin ? "Restaurar padrão" : (loc ? "Usar o padrão da loja" : "Restaurar padrão")}</button></div></section>`;
  document.body.appendChild(bg);
  const q = x => bg.querySelector(x);
  const prev = () => { bg.querySelectorAll("[data-f]").forEach(b => b.classList.toggle("on", b.dataset.f === v.fonte)); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); const f = e.target.closest("[data-f]"); if (f) { v.fonte = f.dataset.f; prev(); } };
  const vsVis = () => bg.querySelectorAll("[data-v]").forEach(b => b.classList.toggle("on", b.dataset.v === visaoDe())); vsVis();
  q("#vsV").onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; store.set(VSK, b.dataset.v); vsVis(); render(); logModo(b.dataset.v); };
  q("#vsIco").onchange = e => { store.set(ICK, e.target.checked); render(); };
  q("#vsVidro").onchange = e => { store.set("validamais-vidro", e.target.checked ? 1 : 0); vidroAplica(); };
  q("#vsPromo").onchange = e => { store.set("validamais-promo-selo2", e.target.checked ? 1 : 0); promoAplica(); };
  q("#vsSalva").onclick = async () => {
    const cfg = visNorm(v);
    if (admin && db) { try { await V.setDoc(V.doc(db, "sh_cfg", "visual"), { ...cfg, em: Date.now() }); localStorage.removeItem(VK); visCloud = cfg; toast("Salvo para todos os aparelhos."); }
      catch (e) { console.error(e); store.set(VK, cfg); toast("Salvo só neste aparelho: a nuvem recusou (" + (e && (e.code || e.message) || "regras") + ")."); } }
    else { store.set(VK, cfg); toast(admin ? "Salvo neste aparelho (modo local)." : "Salvo neste aparelho."); }
    visAplica(); render(); bg.remove(); };
  q("#vsPad").onclick = async () => {
    if (admin && db) { try { await V.setDoc(V.doc(db, "sh_cfg", "visual"), { em: Date.now() }); } catch (e) { console.error(e); } visCloud = null; }
    try { localStorage.removeItem(VK); } catch (e) {} visAplica(); render(); bg.remove(); toast(admin ? "Padrão restaurado." : "Voltou ao padrão da loja."); };
  prev();
}
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "atalhos"), sn => {
  if (sn.exists() && Array.isArray(sn.data().l)) { const l = sn.data().l, at = JSON.stringify(store.get("validamais-dbal", null)), nv = JSON.stringify(l.length ? l : null); if (at !== nv) { store.set("validamais-dbal", l.length ? l : null); try { dTop6Render(); } catch (e) {} } }
  else if (!sn.exists() && PERFIL === "Admin" && dBalCfg()) dBalSave(dBalCfg());   // primeira vez: os atalhos do Admin viram os oficiais
}, e => console.warn("atalhos", e)); } catch (e) { console.warn(e); } }

// ---------- Escala 5x2 (perfis BENASSI e Admin; os dois podem editar e configurar): duas pessoas, tudo configurável (horários, folgas, ciclo, nomes, fotos) ----------
const ESC_K = "validamais-escala", ESC_CK = "validamais-escala-cfg";
const ESC_DEF = { ini: "2026-11-09", dia: 504, int: 60, meta: 2520,
  p: { r: { n: "Renato", full: "", foto: "", ent: 660 }, y: { n: "Yossef", full: "", foto: "", ent: 420 } },
  ciclo: { r: ["FTTFTTT", "TTFFTTT"], y: ["TTFTFTT", "FTTTFTT"] } };   // ciclo = D S T Q Q S S. Renato folga sempre na quarta, Yossef na quinta; domingo alterna: quem folga no domingo já tem sua 2ª folga; quem trabalha no domingo folga também na terça (semana 1: Renato domingo+quarta, Yossef terça+quinta; semana 2: Renato terça+quarta, Yossef domingo+quinta). Ninguém passa de 5 dias seguidos.
const ESC_CICLOS_ANTIGOS = [{ r: ["FTTFTTT", "TTFTFTT"], y: ["TTFFTTT", "FTTTFTT"] }, { r: ["FTFTTTT", "TTFFTTT"], y: ["TTTFFTT", "FTTTFTT"] }, { r: ["FTTFTTT", "TTFFTTT", "FTTFTTT"], y: ["TTFTFTT", "FTTTFTT", "TTFFTTT"] }, { r: ["FTFTTTT", "TFFTTTT"], y: ["TTTTFFT", "FTTTFTT"] }].map(x => JSON.stringify(x));   // padrões antigos: migram sozinhos para o atual (o primeiro é o ciclo trocado que deixava os dois de folga toda semana)
const ESC_FER = {   // feriados: n = nacional, e = estadual (SP), m = municipal (cidade de São Paulo), f = ponto facultativo (2026: nov/dez; 2027: ano inteiro)
  "2026-11-02": { n: "Finados", t: "n" },
  "2026-11-15": { n: "Proclamação da República", t: "n" },
  "2026-11-20": { n: "Consciência Negra", t: "n" },
  "2026-12-25": { n: "Natal", t: "n" },
  "2027-01-01": { n: "Confraternização Universal", t: "n" },
  "2027-01-25": { n: "Aniversário de São Paulo", t: "m" },
  "2027-02-08": { n: "Carnaval (segunda)", t: "f" },
  "2027-02-09": { n: "Carnaval (terça)", t: "f" },
  "2027-02-10": { n: "Quarta-feira de Cinzas (até 14h)", t: "f" },
  "2027-03-26": { n: "Sexta-feira Santa", t: "n" },
  "2027-04-21": { n: "Tiradentes", t: "n" },
  "2027-05-01": { n: "Dia do Trabalho", t: "n" },
  "2027-05-27": { n: "Corpus Christi", t: "f" },
  "2027-07-09": { n: "Revolução Constitucionalista (SP)", t: "e" },
  "2027-09-07": { n: "Independência do Brasil", t: "n" },
  "2027-10-12": { n: "Nossa Senhora Aparecida", t: "n" },
  "2027-11-02": { n: "Finados", t: "n" },
  "2027-11-15": { n: "Proclamação da República", t: "n" },
  "2027-11-20": { n: "Consciência Negra", t: "n" },
  "2027-12-25": { n: "Natal", t: "n" }
};
let escDir = 0, escFull = false, escWake = null, escVista = store.get("validamais-escala-vista", "lista"), escO = store.get(ESC_K, {}) || {}, escCr = store.get(ESC_CK, null), escOk = store.get("validamais-escala-ok", {}) || {}, escMes = (() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; })();
const escCfg = () => { const s = escCr || {}, sp = s.p || {}; return { ini: !s.ini || s.ini === "2026-11-08" ? ESC_DEF.ini : s.ini, dia: s.dia || ESC_DEF.dia, int: s.int ?? ESC_DEF.int, meta: s.meta || ESC_DEF.meta,
  p: { r: { ...ESC_DEF.p.r, ...(sp.r || {}) }, y: { ...ESC_DEF.p.y, ...(sp.y || {}) } }, ciclo: s.ciclo && s.ciclo.r && s.ciclo.r.length && s.ciclo.y && s.ciclo.y.length && !ESC_CICLOS_ANTIGOS.includes(JSON.stringify({ r: s.ciclo.r, y: s.ciclo.y })) ? s.ciclo : ESC_DEF.ciclo }; };
const escP = () => { const c = escCfg(); return ["r", "y"].map(k => ({ k, ...c.p[k] })); };
const escKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const escHm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const escH = m => Math.floor(m / 60) + "h" + (m % 60 ? String(m % 60).padStart(2, "0") : "");
const escSai = (p, c) => p.ent + c.dia + c.int;
const escIniD = c => { const [yy, mm, dd] = c.ini.split("-").map(Number); return new Date(yy, mm - 1, dd); };   // primeiro dia da escala nova (00:00)
const escParcial = (i7, c) => { const [yy, mm, dd] = c.ini.split("-").map(Number), a = new Date(yy, mm - 1, dd, 12), f = new Date(i7.getFullYear(), i7.getMonth(), i7.getDate() + 6, 12); return a.getDay() !== 0 && i7 < a && a <= f; };   // semana em que a escala nova começa no meio
function escBase(pk, d, c) { const [yy, mm, dd] = c.ini.split("-").map(Number), t0 = Date.UTC(yy, mm - 1, dd), du = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); const dom = t0 - new Date(yy, mm - 1, dd).getDay() * 864e5; if (du < dom) return "-";   // os dias antes do início, mas dentro da semana do início (ex.: domingo 08/11), mostram o ciclo sem entrar na conta
  const n = Math.round((du - dom) / 864e5);   // dias desde o domingo da semana 1
  const cl = c.ciclo[pk], w = Math.floor(n / 7), k = ((w % cl.length) + cl.length) % cl.length; return cl[k][((n % 7) + 7) % 7] || "F"; }
function escSt(pk, d, c) { c = c || escCfg(); const b = escBase(pk, d, c); if (b === "-") return "-"; const o = escO[pk] && escO[pk][escKey(d)]; return o || b; }   // antes do início da escala nova nada vale (ajustes antigos nesses dias são ignorados)
function escSalva() {   // grava sempre o ciclo já normalizado: se a nuvem tinha um ciclo antigo/trocado, ele é corrigido aqui também
  if (escCr) { const c = escCfg(), at = JSON.stringify({ r: escCr.ciclo && escCr.ciclo.r, y: escCr.ciclo && escCr.ciclo.y }); if (at !== JSON.stringify(c.ciclo)) escCr = { ...escCr, ciclo: c.ciclo }; }
  store.set(ESC_K, escO); store.set(ESC_CK, escCr); store.set("validamais-escala-ok", escOk); if (db) V.setDoc(V.doc(db, "sh_cfg", "escala"), { o: escO, cfg: escCr || null, ok: escOk, em: Date.now(), por: myName().slice(0, 40) }).catch(e => { console.error(e); toast("Não consegui salvar na nuvem."); }); }
function escToca(pk, key, el) {   // abre uma escolha pequena perto do dia; nada muda com um toque só, só ao tocar numa opção
  const c = escCfg(), P = escP(), p = P.find(x => x.k === pk), d = new Date(key + "T12:00:00"), at = escSt(pk, d, c), base = escBase(pk, d, c); if (base === "-") return toast("Esse dia é da escala antiga (a nova começa em " + escDM(new Date(c.ini + "T12:00:00")) + ").");
  document.querySelectorAll(".etip").forEach(x => x.remove());
  document.querySelectorAll(".etip-alvo").forEach(x => x.classList.remove("etip-alvo"));
  document.querySelectorAll(".etip-dia").forEach(x => x.classList.remove("etip-dia"));
  const nome = { T: "Trabalha", F: "Folga", FE: "Férias" }, temAjuste = !!(escO[pk] && escO[pk][key]), td = el.closest("td"), diaTxt = ESC_DSL[d.getDay()] + ", " + escDM(d);
  const tip = document.createElement("div"); tip.className = "etip"; tip.setAttribute("role", "dialog"); tip.setAttribute("aria-label", esc(p.n) + ", " + diaTxt);
  tip.innerHTML = `<div class="eth"><span class="edot ${p.k}"></span><div class="ei"><b>${diaTxt}</b><small>${esc(p.n)} · ${nome[at]}</small></div><button type="button" class="ex" data-ed="x" aria-label="Fechar">✕</button></div>
    <div class="eopts">${[["T", "💼", "Trabalha"], ["F", "🛌", "Folga"], ["FE", "🏖️", "Férias"]].map(([k, ic, tx]) => `<button type="button" data-ed="${k}" class="${at === k ? "on" : ""}"><i>${ic}</i><span>${tx}</span></button>`).join("")}</div>
    ${temAjuste ? `<button type="button" class="ebase" data-ed="base">↩ Voltar ao padrão (${nome[base] || "—"})</button>` : ""}`;
  document.body.appendChild(tip);
  el.classList.add("etip-alvo"); if (td) td.classList.add("etip-dia");   // marca na própria grade o dia que está sendo alterado
  const r = (td || el).getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, m = 8;   // ancora no dia inteiro, não só no bloco, para não cobrir o outro
  const cx = r.left + r.width / 2;
  tip.style.left = Math.min(Math.max(m, cx - w / 2), innerWidth - w - m) + "px";
  let top = r.bottom + 6, pos = "baixo";
  if (top + h > innerHeight - m) { top = Math.max(m, r.top - h - 6); pos = "cima"; }
  tip.style.top = top + "px"; tip.dataset.pos = pos;
  tip.style.setProperty("--ax", Math.round(Math.min(Math.max(14, cx - parseFloat(tip.style.left)), w - 14)) + "px");   // seta apontando para o bloco
  let preso = true; setTimeout(() => { preso = false; }, 350);   // ignora o "scroll" que o próprio toque pode disparar
  const close = () => { document.removeEventListener("pointerdown", fora, true); removeEventListener("scroll", aoRolar, true); removeEventListener("resize", aoRolar); el.classList.remove("etip-alvo"); if (td) td.classList.remove("etip-dia"); tip.remove(); };
  const fora = e => { if (!tip.contains(e.target)) close(); };
  const aoRolar = () => { if (!preso) close(); };
  setTimeout(() => { document.addEventListener("pointerdown", fora, true); addEventListener("scroll", aoRolar, true); addEventListener("resize", aoRolar); }, 0);
  tip.onclick = e => { const b = e.target.closest("[data-ed]"); if (!b) return; const k = b.dataset.ed; if (k === "x") return close(); if (k === at) return close();
    escO[pk] = escO[pk] || {}; if (k === "base" || k === base) delete escO[pk][key]; else escO[pk][key] = k; escSalva(); close(); escPaint(); };
}
const escAv = (p, px) => p.foto ? `<img class="eav" style="width:${px}px;height:${px}px" src="${p.foto}" alt="${esc(p.n)}">` : `<span class="eav ini ${p.k}" style="width:${px}px;height:${px}px;font-size:${Math.round(px * .5)}px">${esc((p.n || "?")[0].toUpperCase())}</span>`;
const escDM = d => String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
const ESC_DSL = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
function escProblemas(y, m, c) {   // dias em que os dois folgam e semanas que não fecham a carga horária (só dentro da escala nova)
  const P = escP(), dias = [], sem = [], ini = new Date(y, m, 1), fim = new Date(y, m + 1, 0), metaDias = Math.round(c.meta / c.dia); let d = new Date(y, m, 1 - ini.getDay());
  while (d <= fim) { const i7 = new Date(d), nt = { r: 0, y: 0 }; let nova = false;
    for (let i = 0; i < 7; i++) { const ss = P.map(p => escSt(p.k, d, c)); if (ss.some(x => x !== "-")) nova = true;
      const dep = d >= escIniD(c); P.forEach((p, q) => { if (dep && ss[q] === "T") nt[p.k]++; }); if (dep && d.getMonth() === m && ss.every(x => x === "F" || x === "FE")) dias.push(new Date(d)); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
    if (nova && i7 >= new Date(c.ini + "T00:00:00") && !escParcial(i7, c)) P.forEach(p => { if (nt[p.k] * c.dia !== c.meta) sem.push({ i: i7, f: new Date(i7.getFullYear(), i7.getMonth(), i7.getDate() + 6), p, n: nt[p.k], mn: nt[p.k] * c.dia }); }); }
  const seq = [], ide = escIniD(c); let q0 = new Date(Math.max(ide, new Date(y, m, 1 - 14))); const run = { r: 0, y: 0 };
  for (let d2 = q0; d2 <= fim; d2 = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate() + 1)) P.forEach(p => { if (escSt(p.k, d2, c) === "T") { if (++run[p.k] === 6 && d2.getMonth() === m) seq.push({ p, d: new Date(d2) }); } else run[p.k] = 0; });   // 6º dia seguido trabalhando (vale entre semanas)
  return { dias, sem, seq, metaDias };
}
function escAnima(v) {   // deslize curto ao trocar de mês (só o conteúdo do mês; não anima outras trocas)
  const d = escDir; escDir = 0; if (!d || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  const el = v.querySelector(".escFull .etb, .ecard"); if (!el) return; el.classList.add(d > 0 ? "esl-n" : "esl-p"); setTimeout(() => el.classList.remove("esl-n", "esl-p"), 320);
}
function escHojeCards(P, hoje, c) {   // «Hoje» embaixo do calendário: quem trabalha brilha com o horário; quem folga fica apagado, dormindo (zzz) e com a data da volta
  const agoraM = hoje.getHours() * 60 + hoje.getMinutes();
  const volta = p => { for (let i = 1; i <= 14; i++) { const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i, 12); if (escSt(p.k, d, c) === "T") return i === 1 ? "amanhã" : ESC_DSL[d.getDay()].toLowerCase() + " " + escDM(d); } return ""; };
  return P.map(p => {
    const st = escSt(p.k, hoje, c), sai = escSai(p, c), av = escAv(p, 56);
    if (st === "T") { const ja = agoraM >= p.ent && agoraM < sai, fim = agoraM >= sai, txt = ja ? `<span class="hs on">🟢 Trabalhando agora</span>` : fim ? `<span class="hs">Turno encerrado</span>` : `<span class="hs">Ainda não chegou</span>`;
      return `<div class="hc T ${p.k}${ja ? " agora" : ""}"><div class="hav">${av}</div><div class="htx"><b>${esc(p.n)}</b>${txt}<small>${escHm(p.ent)}–${escHm(sai)}</small></div></div>`; }
    if (st === "FE") return `<div class="hc FE ${p.k}"><div class="hav">${av}<i class="hbd">🏖️</i></div><div class="htx"><b>${esc(p.n)}</b><span class="hs">De férias</span></div></div>`;
    if (st === "-") return `<div class="hc N ${p.k}"><div class="hav">${av}</div><div class="htx"><b>${esc(p.n)}</b><span class="hs">Escala antiga</span></div></div>`;
    const vt = volta(p);
    return `<div class="hc F ${p.k}"><div class="hav">${av}<span class="zz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span><i class="hbd">😴</i></div><div class="htx"><b>${esc(p.n)}</b><span class="hs">Folga hoje</span>${vt ? `<small>Volta ${vt}</small>` : ""}</div></div>`;
  }).join("");
}
function escPaint() {
  const v = $("escV"); if (!v) return; const adm = PERFIL === "Admin" || PERFIL === "BENASSI" || escNome(), c = escCfg(), P = escP(), { y, m } = escMes, nomeM = new Date(y, m, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, s => s.toUpperCase());
  const hoje = new Date(), hk = escKey(hoje), ds = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], pr = escProblemas(y, m, c), hrs = `${escH(c.dia)} por dia · ${c.int} min de intervalo · ${escH(c.meta)} por semana`, ferMes = Object.keys(ESC_FER).filter(k => k.startsWith(y + "-" + String(m + 1).padStart(2, "0")));
  const [iy0, im0, id0] = c.ini.split("-").map(Number), iniD = new Date(iy0, im0 - 1, id0), hoje0 = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()), falta = Math.round((iniD - hoje0) / 864e5);
  const aviso = `A escala nova começa em <b>${ESC_DSL[iniD.getDay()].toLowerCase()} ${escDM(iniD)}/${iy0}</b>.`;
  const hj = falta > 0 ? `<div class="enota">${aviso} ${falta === 1 ? "É amanhã." : "Faltam " + falta + " dias."}</div>` : escHojeCards(P, hoje, c);
  const ini = new Date(y, m, 1), fim = new Date(y, m + 1, 0); let d = new Date(y, m, 1 - ini.getDay()), rows = "";
  while (d <= fim) {
    let cels = "", semAntiga = true; const sd0 = new Date(d), tw = {}, fe = {}; P.forEach(q => { tw[q.k] = 0; fe[q.k] = false; });
    for (let i = 0; i < 7; i++) {
      const fora = d.getMonth() !== m, key = escKey(d), ss = P.map(p => escSt(p.k, d, c)), nenhum = d >= iniD && ss.every(x => x === "F" || x === "FE"), fer = ESC_FER[key], fcl = fer ? " fer" + (fer.t === "f" ? " fac" : "") : "", ftit = fer ? ` title="${esc(fer.n)}${fer.t === "f" ? " (facultativo)" : fer.t === "e" ? " (estadual)" : ""}"` : "";
      if (ss.some(x => x !== "-")) semAntiga = false;
      P.forEach((q, qi) => { if (d >= iniD && ss[qi] === "T") tw[q.k]++; if (ss[qi] === "FE") fe[q.k] = true; });
      cels += ss.every(x => x === "-") ? `<td class="ec vz${fora ? " fora" : ""}${key === hk ? " hoje" : ""}${fcl}"${ftit}><i>${d.getDate()}${fer ? `<em class="efhol"></em>` : ""}</i></td>` : `<td class="ec${fora ? " fora" : ""}${key === hk ? " hoje" : ""}${nenhum && !fora ? " vazio" : ""}${fcl}"${ftit}><i>${d.getDate()}${fer ? `<em class="efhol"></em>` : ""}</i>${P.map((p, q) => `<b class="pl ${ss[q] === "-" ? "N" : ss[q]} ${p.k}"${adm ? ` data-ek="${key}" data-ep="${p.k}"` : ""}>${ss[q] === "T" ? esc((p.n[0] || "?").toUpperCase()) : ss[q] === "FE" ? "férias" : ss[q] === "-" ? "–" : "folga"}</b>`).join("")}</td>`;
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
    const parc = escParcial(sd0, c), tot = P.map(q => { if (parc || fe[q.k]) return `<b class="pl sm ht">–</b>`; const mn = tw[q.k] * c.dia, ok = mn === c.meta; return `<b class="pl sm ht ${ok ? "oky" : "no"}" title="${escH(mn)} na semana">${ok ? "✓" : ""}${escH(mn)}</b>`; }).join("");
    if (!semAntiga) rows += `<tr><td class="ec es en"><i>&nbsp;</i>${P.map(p => `<b class="pl sm nm ${p.k}">${esc(p.n)}</b>`).join("")}</td>${cels}<td class="ec es eh7"><i>&nbsp;</i>${tot}</td></tr>`;
  }
  const chip = (p, st, key) => `<span class="lc ${st === "T" ? p.k : st === "FE" ? "FE" : "F " + p.k}"${adm ? ` data-ek="${key}" data-ep="${p.k}"` : ""}>${escAv(p, 24)}<b>${esc(p.n)}</b>${st === "T" ? "trabalha " + escHm(p.ent) + "–" + escHm(escSai(p, c)) : st === "FE" ? "férias" : st === "-" ? "escala antiga" : "FOLGA"}</span>`;
  let lista = ""; { let dd = new Date(y, m, 1 - ini.getDay());
    while (dd <= fim) { const ini7 = new Date(dd), nt = { r: 0, y: 0 }; let linhas = "";
      for (let i = 0; i < 7; i++) { const key = escKey(dd), ss = P.map(p => escSt(p.k, dd, c)), fora = dd.getMonth() !== m, fer = ESC_FER[key], fcl = fer ? " fer" + (fer.t === "f" ? " fac" : "") : "";
        P.forEach((p, q) => { if (ss[q] === "T" && dd >= iniD) nt[p.k]++; });
        if (!ss.every(x => x === "-")) linhas += `<div class="ld${fora ? " fora" : ""}${key === hk ? " hoje" : ""}${(dd >= iniD && ss.every(x => x === "F" || x === "FE")) ? " vazio" : ""}${fcl}"><div class="ldn"><b>${dd.getDate()}${fer ? `<em class="efhol"></em>` : ""}</b><small>${ESC_DSL[i].slice(0, 3)}</small></div><div class="ldc">${P.map((p, q) => chip(p, ss[q], key)).join("")}</div>${fer ? `<div class="ferl${fer.t === "f" ? " fac" : ""}">${fer.t === "f" ? "Facultativo" : fer.t === "e" ? "Feriado estadual" : "Feriado"} · ${esc(fer.n)}</div>` : ""}${(dd >= iniD && ss.every(x => x === "F" || x === "FE")) ? `<div class="lerr">⚠ os dois folgam</div>` : ""}</div>`;
        dd = new Date(dd.getFullYear(), dd.getMonth(), dd.getDate() + 1); }
      if (linhas) { const f7 = new Date(ini7.getFullYear(), ini7.getMonth(), ini7.getDate() + 6), par = escParcial(ini7, c), tt = P.map(p => { const mn = nt[p.k] * c.dia; if (par) return `<span class="ant">${esc(p.n)}: ${nt[p.k]} dias nesta semana (começo da escala nova)</span>`; return `<span class="${mn === c.meta ? "ok" : "ruim"}">${esc(p.n)}: ${nt[p.k]} dias · ${mn === c.meta ? escH(c.meta) + " ✓" : escH(mn) + " ⚠"}</span>`; }).join("");
        lista += `<section class="lw"><h4>Semana de ${par ? escDM(new Date(c.ini + "T12:00:00")) : escDM(ini7)} a ${escDM(f7)}</h4><div class="lwn">${P.map(p => `<span class="${p.k}">${esc(p.n)}</span>`).join("")}</div>${linhas}<div class="lt">${tt}</div></section>`; } } }
  const cab = P.map(p => `<div class="epc ${p.k}">${escAv(p, 38)}<div class="epn"><b>${esc(p.n)}</b>${p.full ? `<em>${esc(p.full)}</em>` : ""}<span>${escHm(p.ent)}–${escHm(escSai(p, c))}</span></div></div>`).join("");
  const okK = y + "-" + String(m + 1).padStart(2, "0"), okSig = [...pr.dias.map(escKey), ...pr.sem.map(x => escKey(x.i) + x.p.k + x.n), ...pr.seq.map(x => x.p.k + escKey(x.d))].join("|"), okFeito = !!okSig && escOk[okK] === okSig;   // «está certo assim»: vale enquanto os avisos do mês forem os mesmos; se a escala mudar e surgir aviso novo, volta a avisar
  const alerta = okFeito ? `<div class="eok">✔ Mês conferido: está certo do jeito que está.${adm ? ` <button type="button" data-eok="desfaz">Voltar a avisar</button>` : ""}</div>` : (pr.dias.length || pr.sem.length || pr.seq.length) ? `<div class="ealert" role="alert"><b>⚠ Para corrigir neste mês</b>${pr.dias.map(dt => `<div class="eal">Os dois folgam em <b>${ESC_DSL[dt.getDay()]} ${escDM(dt)}</b>${adm ? ` <button type="button" data-efix="${escKey(dt)}">Corrigir</button>` : ""}</div>`).join("")}${pr.sem.map(s => `<div class="eal">Semana ${escDM(s.i)} a ${escDM(s.f)}: ${esc(s.p.n)} com ${s.n} dia${s.n === 1 ? "" : "s"} (${escH(s.mn)}), meta ${escH(c.meta)}</div>`).join("")}${pr.seq.map(x => `<div class="eal">${esc(x.p.n)} passa de 5 dias seguidos trabalhando em <b>${ESC_DSL[x.d.getDay()]} ${escDM(x.d)}</b></div>`).join("")}${adm ? `<div class="eal eaok"><button type="button" data-eok="${okK}" data-sig="${esc(okSig)}">✔ Está certo do jeito que está</button></div>` : ""}</div>` : "";
  if (escFull) {   // modo tela cheia: só o calendário, ocupando a tela toda (para o líder olhar sem rolar)
    v.className = "escv escFull";
    v.innerHTML = `<div class="efh"><button type="button" id="escFx" aria-label="Sair da tela cheia">✕</button><div class="efn"><button type="button" data-em="-1" aria-label="Mês anterior">‹</button><b>${nomeM}</b><button type="button" data-em="1" aria-label="Próximo mês">›</button></div></div>
      <div class="efp">${P.map(p => `<span class="${p.k}">${escAv(p, 30)}<b>${esc(p.n)}</b> ${escHm(p.ent)}–${escHm(escSai(p, c))}</span>`).join("")}${pr.dias.length ? `<span class="efal">⚠ os dois folgam: ${pr.dias.map(escDM).join(", ")}</span>` : ""}</div>
      ${rows ? `<table class="etb"><thead><tr><th></th>${ds.map(x => `<th>${x}</th>`).join("")}<th class="ht7">Sem.</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="eaviso">${aviso}<br>Antes disso não há escala 5x2.</p>`}`; escAnima(v); return; }
  v.className = "escv";
  const vista = escVista, abas = `<div class="evs"><button type="button" data-ev="lista" class="${vista === "lista" ? "on" : ""}">📋 Lista</button><button type="button" data-ev="cal" class="${vista === "cal" ? "on" : ""}">🗓️ Calendário</button><button type="button" id="escSh" class="sh" aria-label="Enviar imagem no WhatsApp" title="Enviar">📤</button><button type="button" id="escFs" class="sh" aria-label="Tela cheia" title="Tela cheia">⛶</button></div>`;
  const ferLista = ferMes.length ? `<div class="efer">${ferMes.map(k2 => { const f = ESC_FER[k2], dt = new Date(k2 + "T12:00:00"); return `<span class="${f.t === "f" ? "fac" : ""}"><b>${dt.getDate()}</b> ${esc(f.n)}${f.t === "f" ? " (facultativo)" : ""}</span>`; }).join("")}</div>` : "";   // legenda enxuta: só dia e nome, uma linha
  const leg = `<div class="elg2" aria-hidden="true"><span class="lgt"><i></i>Trabalha</span><span class="lgf"><i></i>Folga</span></div>`;   // v828: legenda: cheio = trabalha, tracejado = folga
  const card = vista === "lista" ? `<section class="ecard"><div class="epcs">${cab}</div>${leg}${abas}${lista || `<p class="eaviso">${aviso}<br>Antes disso não há escala 5x2.</p>`}</section>` : `<section class="ecard"><div class="epcs">${cab}</div>${leg}${abas}
    ${rows ? `<table class="etb"><thead><tr><th></th>${ds.map(x => `<th>${x}</th>`).join("")}<th class="ht7">Sem.</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="eaviso">${aviso}<br>Antes disso não há escala 5x2.</p>`}</section>`;
  const [iy, im, id] = c.ini.split("-").map(Number);
  v.innerHTML = `<div class="eh0"><button type="button" id="escX" class="secondary">${PERFIL === "BENASSI" ? "Trocar perfil" : "Fechar"}</button>${adm ? `<button type="button" id="escCfgB" class="secondary">⚙️ Configurar</button>` : ""}<h2>🗓️ Escala 5x2</h2></div>
    <div class="enav"><button type="button" data-em="-1" aria-label="Mês anterior">‹</button><b>${nomeM}</b><button type="button" data-em="1" aria-label="Próximo mês">›</button></div>
    ${alerta}${ferLista}${card}<div class="ehoje"><small>Hoje, ${hoje.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" })}</small><div class="hcards">${hj}</div></div>
    <p class="muted eleg">${hrs}<br>Colorido = trabalha · cinza = folga · azul = férias · contorno vermelho = os dois folgam${adm ? " · Toque em um dia para mudar" : ""}</p>`;
  escAnima(v);
}
function escFixAbrir(key) {   // corrige um dia em que os dois folgam: escolhe quem trabalha e em qual outro dia da semana essa pessoa folga
  const c = escCfg(), P = escP(), d = new Date(key + "T12:00:00"), ini7 = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay(), 12);
  const bloco = p => { const o = P.find(x => x.k !== p.k); let bt = "";
    for (let i = 0; i < 7; i++) { const dd = new Date(ini7.getFullYear(), ini7.getMonth(), ini7.getDate() + i, 12), k2 = escKey(dd); if (k2 === key) continue;
      if (escSt(p.k, dd, c) === "T" && escSt(o.k, dd, c) === "T") bt += `<button type="button" data-efx="${p.k}|${key}|${k2}">${ESC_DSL[i].slice(0, 3)} ${escDM(dd)}</button>`; }
    return `<div class="efb"><h4>${escAv(p, 28)} ${esc(p.n)} trabalha dia ${escDM(d)} e folga em:</h4><div class="efd">${bt || "<small>Nenhum dia disponível nessa semana.</small>"}</div></div>`; };
  const bg = document.createElement("div"); bg.className = "askbg"; bg.id = "escFix"; bg.style.cssText = "position:fixed;inset:0;z-index:2147483000";
  bg.innerHTML = `<div class="ask perfil"><div class="ai">⚠️</div><h3>${ESC_DSL[d.getDay()]} ${escDM(d)}: os dois folgam</h3><p>Escolha quem passa a trabalhar nesse dia. A folga dele vai para outro dia da mesma semana, para a carga continuar em ${escH(c.meta)}.</p>${P.map(bloco).join("")}<button type="button" class="secondary" data-x style="width:100%;margin-top:8px">Cancelar</button></div>`;
  bg.onclick = e => { const b = e.target.closest("[data-efx]"); if (b) { const [pk, a, z] = b.dataset.efx.split("|"), c2 = escCfg(); escO[pk] = escO[pk] || {};
      [[a, "T"], [z, "F"]].forEach(([kk, st]) => { if (st === escBase(pk, new Date(kk + "T12:00:00"), c2)) delete escO[pk][kk]; else escO[pk][kk] = st; }); escSalva(); bg.remove(); escPaint(); toast("Escala corrigida."); return; }
    if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); };
  document.body.appendChild(bg);
}
function escFoto(file, cb) {   // recorta quadrado (rosto um pouco acima do centro) e reduz para 160 px
  const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { URL.revokeObjectURL(u); const s = Math.min(im.width, im.height), sx = (im.width - s) / 2, sy = Math.max(0, Math.min(im.height - s, (im.height - s) * .35)), cv = document.createElement("canvas"); cv.width = cv.height = 160;
    cv.getContext("2d").drawImage(im, sx, sy, s, s, 0, 0, 160, 160); cb(cv.toDataURL("image/jpeg", .82)); }; im.onerror = () => { URL.revokeObjectURL(u); toast("Não consegui ler essa foto."); }; im.src = u;
}
function escCfgAbrir() {
  const dr = JSON.parse(JSON.stringify(escCfg())), bg = document.createElement("div"); bg.className = "askbg"; bg.id = "escCfg"; bg.style.cssText = "position:fixed;inset:0;z-index:2147483000;overflow:auto";
  const hm = m => escHm(m), pm = t => { const [h, mi] = String(t).split(":").map(Number); return (h || 0) * 60 + (mi || 0); };
  const paint = () => { const P = ["r", "y"].map(k => ({ k, ...dr.p[k] }));
    bg.innerHTML = `<div class="ask perfil ecfg"><h3>⚙️ Configurar escala</h3>
      <div class="cfl"><label>Primeiro dia da escala nova<input type="date" id="cfIni" value="${dr.ini}"></label></div>
      <div class="cfl"><label>Horas por dia<input type="time" id="cfDia" value="${hm(dr.dia)}"></label><label>Intervalo (min)<input type="number" id="cfInt" min="0" max="180" value="${dr.int}"></label><label>Meta semanal (h)<input type="number" id="cfMeta" min="1" max="60" step="0.5" value="${dr.meta / 60}"></label></div>
      ${P.map(p => `<div class="cfp ${p.k}"><div class="cfh">${escAv(p, 56)}<div><button type="button" data-cf="foto|${p.k}">📷 ${p.foto ? "Trocar foto" : "Adicionar foto"}</button>${p.foto ? `<button type="button" data-cf="sfoto|${p.k}">Remover</button>` : ""}</div></div>
        <div class="cfl"><label>Nome<input type="text" data-cfn="${p.k}|n" value="${esc(p.n)}" maxlength="20"></label><label>Entrada<input type="time" data-cfn="${p.k}|ent" value="${hm(p.ent)}"></label></div>
        <label class="cfw">Nome completo<input type="text" data-cfn="${p.k}|full" value="${esc(p.full)}" maxlength="60"></label>
        <small class="muted" id="cfS${p.k}">Saída: ${hm(p.ent + dr.dia + dr.int)}</small>
        <div class="cfc"><b>Ciclo de folgas (D S T Q Q S S)</b>${dr.ciclo[p.k].map((w, wi) => `<div class="cfw7"><span>Sem ${wi + 1}</span>${[...w].map((x, di) => `<button type="button" class="${x === "T" ? "t" : "f"}" data-cf="dia|${p.k}|${wi}|${di}">${["D", "S", "T", "Q", "Q", "S", "S"][di]}<i>${x === "T" ? "T" : "F"}</i></button>`).join("")}</div>`).join("")}
          <div class="cfa"><button type="button" data-cf="mais|${p.k}">+ semana</button><button type="button" data-cf="menos|${p.k}">− semana</button></div></div></div>`).join("")}
      <input type="file" accept="image/*" hidden id="cfFile"><div class="arow" style="margin-top:10px"><button type="button" data-cf="cancela">Cancelar</button><button type="button" class="ok" data-cf="salva">Salvar</button></div>
      <button type="button" class="secondary" data-cf="limpa" style="width:100%;margin-top:6px">Apagar ajustes de dias avulsos (volta ao ciclo)</button><button type="button" class="secondary" data-cf="padrao" style="width:100%;margin-top:6px">Voltar ao padrão</button></div>`; };
  const le = () => { const g = id => bg.querySelector(id); if (!g("#cfIni")) return; dr.ini = g("#cfIni").value || dr.ini; dr.dia = pm(g("#cfDia").value) || dr.dia; dr.int = Number(g("#cfInt").value) || 0; dr.meta = Math.round((Number(g("#cfMeta").value) || 42) * 60);
    bg.querySelectorAll("[data-cfn]").forEach(i => { const [k, f] = i.dataset.cfn.split("|"); dr.p[k][f] = f === "ent" ? pm(i.value) : i.value.trim(); }); };
  let alvo = "";
  bg.onchange = e => { if (e.target.id === "cfFile") { const f = e.target.files && e.target.files[0]; if (f && alvo) escFoto(f, d => { le(); dr.p[alvo].foto = d; paint(); }); return; }
    le(); ["r", "y"].forEach(k => { const t = bg.querySelector("#cfS" + k); if (t) t.textContent = "Saída: " + hm(dr.p[k].ent + dr.dia + dr.int); }); };   // sem repintar: não tira o foco de quem está digitando
  bg.onclick = e => { const b = e.target.closest("[data-cf]"); if (!b) { if (e.target === bg) bg.remove(); return; } const [a, k, wi, di] = b.dataset.cf.split("|"); le();
    if (a === "foto") { alvo = k; bg.querySelector("#cfFile").click(); return; }
    if (a === "sfoto") { dr.p[k].foto = ""; return paint(); }
    if (a === "dia") { const w = dr.ciclo[k][+wi]; dr.ciclo[k][+wi] = w.slice(0, +di) + (w[+di] === "T" ? "F" : "T") + w.slice(+di + 1); return paint(); }
    if (a === "mais") { dr.ciclo[k].push(dr.ciclo[k][dr.ciclo[k].length - 1]); return paint(); }
    if (a === "menos") { if (dr.ciclo[k].length > 1) dr.ciclo[k].pop(); return paint(); }
    if (a === "padrao") { Object.assign(dr, JSON.parse(JSON.stringify({ ...ESC_DEF, p: { r: { ...ESC_DEF.p.r, foto: dr.p.r.foto, full: dr.p.r.full }, y: { ...ESC_DEF.p.y, foto: dr.p.y.foto, full: dr.p.y.full } } }))); return paint(); }
    if (a === "limpa") { askConfirm({ icon: "🧹", title: "Apagar ajustes de dias?", text: "O calendário volta ao ciclo de folgas.", ok: "Apagar", cancel: "Voltar" }).then(ok => { if (ok) { escO = {}; escSalva(); escPaint(); toast("Ajustes apagados."); } }); return; }
    if (a === "cancela") return bg.remove();
    if (a === "salva") { if (!dr.p.r.n || !dr.p.y.n) return toast("Coloque o nome das duas pessoas."); escCr = JSON.parse(JSON.stringify(dr)); escSalva(); bg.remove(); escPaint(); toast("Configuração salva."); } };
  paint(); document.body.appendChild(bg);
}
// ---- imagem do mês para compartilhar (WhatsApp) ----
const escLoadImg = src => new Promise(ok => { if (!src) return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
async function escImagem() {   // imagem na horizontal (1600x900): dados dos dois à esquerda, calendário à direita
  const c = escCfg(), P = escP(), { y, m } = escMes, W = 1600, H = 900, GX = 510, GW = W - GX - 40, CW = GW / 7, ini = new Date(y, m, 1), fim = new Date(y, m + 1, 0), iniD = escIniD(c);
  const semanas = []; { let q = new Date(y, m, 1 - ini.getDay()); while (q <= fim) { const w0 = new Date(q); let any = false; for (let i = 0; i < 7; i++) { if (P.some(p => escSt(p.k, q, c) !== "-")) any = true; q = new Date(q.getFullYear(), q.getMonth(), q.getDate() + 1); } if (any) semanas.push(w0); } }
  const nomeM = new Date(y, m, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, t => t.toUpperCase()), imgs = await Promise.all(P.map(p => escLoadImg(p.foto)));
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"), F = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
  const rr = (x0, y0, w, h, r, fill, stroke) => { g.beginPath(); g.roundRect(x0, y0, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); } };
  const tx = (t, x0, y0, sz, col, wt = 700, al = "left") => { g.font = `${wt} ${sz}px ${F}`; g.fillStyle = col; g.textAlign = al; g.textBaseline = "middle"; g.fillText(t, x0, y0); };
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, W, H); rr(0, 0, W, 14, 0, "#e0a030");
  tx(nomeM, 40, 80, 46, "#1b1b1f", 800); tx("Escala 5x2 · " + P.map(p => p.n).join(" e "), 40, 132, 26, "#6b6b73", 600);
  P.forEach((p, i) => { const x0 = 40, y0 = 175 + i * 210, col = p.k === "r" ? "#e0a030" : "#3fb6c4"; rr(x0, y0, 430, 190, 22, p.k === "r" ? "#fcf3df" : "#e4f5f7", col);
    g.save(); g.beginPath(); g.arc(x0 + 92, y0 + 95, 66, 0, 7); g.clip(); if (imgs[i]) g.drawImage(imgs[i], x0 + 26, y0 + 29, 132, 132); else { g.fillStyle = col; g.fillRect(x0 + 26, y0 + 29, 132, 132); } g.restore();
    if (!imgs[i]) tx((p.n[0] || "?").toUpperCase(), x0 + 92, y0 + 97, 70, "#1b1b1f", 800, "center");
    tx(p.n, x0 + 176, y0 + 52, 44, "#1b1b1f", 800); if (p.full) tx(p.full.length > 20 ? p.full.slice(0, 19) + "…" : p.full, x0 + 176, y0 + 92, 21, "#6b6b73", 600); tx(escHm(p.ent) + "–" + escHm(escSai(p, c)), x0 + 176, y0 + (p.full ? 142 : 115), 40, "#1b1b1f", 800); });
  tx(`${escH(c.dia)} por dia · ${c.int} min de intervalo`, 40, 620, 24, "#4a4a52", 700); tx(`Meta de ${escH(c.meta)} por semana`, 40, 656, 24, "#4a4a52", 700);
  tx("Cor = trabalha · cinza «folga»", 40, 710, 21, "#6b6b73", 600); tx("Linha vermelha = os dois folgam", 40, 740, 21, "#6b6b73", 600); tx("★ feriado · ☆ facultativo", 40, 770, 21, "#6b6b73", 600); tx("Valida+", 40, 850, 22, "#b0aca0", 700);
  const ds = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], Y0 = 60, areaH = H - Y0 - 70, n = Math.max(1, semanas.length), RG = 8, CH = Math.min(170, (areaH - 40 - (n - 1) * RG) / n), PH = Math.min(46, (CH - 50) / 2 - 3);
  ds.forEach((t, i) => tx(t, GX + i * CW + CW / 2, Y0 + 20, 26, "#6b6b73", 800, "center"));
  semanas.forEach((w0, row) => { for (let i = 0; i < 7; i++) { const d = new Date(w0.getFullYear(), w0.getMonth(), w0.getDate() + i), x0 = GX + i * CW + 3, y0 = Y0 + 44 + row * (CH + RG), fora = d.getMonth() !== m, ss = P.map(p => escSt(p.k, d, c)), vazio = d >= iniD && ss.every(v => v === "F" || v === "FE"), fer = ESC_FER[escKey(d)], fac = fer && fer.t === "f";
    g.globalAlpha = fora ? .35 : 1; rr(x0, y0, CW - 6, CH, 14, fer ? (fac ? "#fbf3d8" : "#fbe7e5") : "#f1eee3", vazio && !fora ? "#e5484d" : fer ? (fac ? "#c9a227" : "#d64545") : null); tx(String(d.getDate()), x0 + 14, y0 + 22, 26, "#1b1b1f", 800);
    if (fer) tx(fac ? "☆" : "★", x0 + CW - 22, y0 + 22, 24, fac ? "#b98600" : "#d64545", 800, "center");
    if (!ss.every(v => v === "-")) P.forEach((p, q) => { const yy = y0 + 42 + q * (PH + 5), st = ss[q], tw = st === "T", col = p.k === "r" ? "#e0a030" : "#3fb6c4";
      rr(x0 + 8, yy, CW - 22, PH, 10, st === "-" ? "#e4e1d6" : tw ? col : st === "FE" ? "#cddcff" : "#d3d0c6"); if (!tw && st !== "-") { g.fillStyle = col; g.fillRect(x0 + 8, yy + 4, 6, PH - 8); }
      tx(tw ? (p.n[0] || "?").toUpperCase() : st === "FE" ? "férias" : st === "-" ? "–" : "folga", x0 + 8 + (CW - 22) / 2 + (tw || st === "-" ? 0 : 3), yy + PH / 2 + 1, tw ? 28 : 24, tw ? "#1d1400" : "#4a4a52", 800, "center"); });
    g.globalAlpha = 1; } });
  return cv;
}
async function escTelaCheia(on) {   // modo painel do próprio app (sem a tela cheia do navegador, que mostra um aviso no rodapé); só mantém a tela acesa
  escFull = on; escPaint();
  try { if (on) { if (navigator.wakeLock) escWake = await navigator.wakeLock.request("screen"); } else if (escWake) { await escWake.release(); escWake = null; } } catch (e) { /* sem wake lock: segue normal */ }
}
async function escCompartilha() {
  toast("Gerando a imagem…"); const cv = await escImagem(), { y, m } = escMes, nome = `escala-${y}-${String(m + 1).padStart(2, "0")}.png`;
  cv.toBlob(async b => { if (!b) return toast("Não consegui gerar a imagem."); const f = new File([b], nome, { type: "image/png" });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "Escala 5x2", text: "Escala 5x2 · " + new Date(y, m, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast("Imagem salva. Envie pelo WhatsApp."); }, "image/png");
}
function escAbrir() {
  logAcesso("Escala 5x2");
  let v = $("escV"); if (!v) { v = document.createElement("div"); v.id = "escV"; v.className = "escv"; document.body.appendChild(v);
    v.onclick = e => { const t = e.target.closest("[data-ek]"), mn = e.target.closest("[data-em]"), ev = e.target.closest("[data-ev]"), fx = e.target.closest("[data-efix]"), ok = e.target.closest("[data-eok]");
      if (ok) { const k = ok.dataset.eok === "desfaz" ? (escMes.y + "-" + String(escMes.m + 1).padStart(2, "0")) : ok.dataset.eok; if (ok.dataset.eok === "desfaz") delete escOk[k]; else escOk[k] = ok.dataset.sig; escSalva(); escPaint(); return toast(ok.dataset.eok === "desfaz" ? "Voltou a avisar." : "Combinado: não aviso mais neste mês."); }
      if (ev) { escVista = ev.dataset.ev; store.set("validamais-escala-vista", escVista); return escPaint(); }
      if (fx) return escFixAbrir(fx.dataset.efix);
      if (e.target.closest("#escCfgB")) return escCfgAbrir();
      if (e.target.closest("#escSh")) return escCompartilha();
      if (e.target.closest("#escFs")) return escTelaCheia(true);
      if (e.target.closest("#escFx")) return escTelaCheia(false);
      if (t) return escToca(t.dataset.ep, t.dataset.ek, t);
      if (mn) { escDir = Number(mn.dataset.em) > 0 ? 1 : -1; escMes = new Date(escMes.y, escMes.m + Number(mn.dataset.em), 1); escMes = { y: escMes.getFullYear(), m: escMes.getMonth() }; return escPaint(); }
      if (e.target.closest("#escX")) { if (PERFIL === "BENASSI") perfilEscolher(true); else v.remove(); } }; }
  document.body.classList.add("escOn"); escPaint();
}
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "escala"), sn => { escO = (sn.exists() && sn.data().o) || {}; escCr = (sn.exists() && sn.data().cfg) || null; escOk = (sn.exists() && sn.data().ok) || {}; store.set("validamais-escala-ok", escOk); store.set(ESC_K, escO); store.set(ESC_CK, escCr); escPaint(); }, e => console.warn("escala", e)); } catch (e) { console.warn(e); } }
const escNome = () => /benassi/i.test(myName());   // quem se identificou como BENASSI também enxerga a escala (só leitura)
if (escNome()) document.body.dataset.esc = "1";
$("mnEscala").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } escAbrir(); };
// ---------- Plantas (só para o operador «Renato», menu ⋮ › Plantas): plantas da loja, cuidados de cada espécie e lembrete de rega ----------
// Dados: sh_cfg/plantas {l:[{id,n,e,loc,q,i,u,o,f}]} — n nome/apelido, e espécie, loc local, q vasos, i rega a cada N dias, u última rega (AAAA-MM-DD), o anotação, f=1 se tem foto.
// Fotos: sh_cfg/planta-<id> {pl:1,id,img,em}. O campo é `img` (e NÃO `d`) de propósito: a consulta de fotos dos produtos (fotosTodas) busca `d` ≥ "data:" em sh_cfg.
// Rega: intervalo ajustado pela estação (dez–mar ×0,85; jun–ago ×1,3) conforme o mês da última rega. Aviso diário a partir das 08h (app aberto) e, se o aparelho deixar, com o app fechado (sw.js).
const PL_K = "validamais-plantas", PL_FK = "validamais-plantas-fotos", PL_ONK = "validamais-pl-aviso-on", PL_AVK = "validamais-pl-aviso";
const PL_CAT = [   // [espécie, rega a cada (dias), luz, cuidados resumidos, sinônimos (v614), ficha completa (v614)]
// v614: fichas das 6 espécies pedidas pelo Renato pesquisadas em fontes botânicas (NC State Extension Plant Toolbox, RHS, Wikipedia e IFAS/UF).
// Os dias são pontos de partida para a rotina da loja — o mais certo é olhar a planta e ajustar no cadastro.
  ["Poinsétia (vermelha)", 3, "Meia-sombra, 4 a 5 h de sol se for externa", "Rotina da loja: regar 2 vezes por semana (ex.: sexta). Colocar a água SÓ na terra: molhar por cima queima as brácteas vermelhas. Longe de ar-condicionado.", ["Flor de Natal", "Poinsétia", "Poinsettia", "Euphorbia pulcherrima"], [
    "Rega: quando a superfície do substrato secar (na loja, 2 vezes por semana). Nunca encharque.",
    "Luz: meia-sombra; 4 a 5 horas de sol se estiver do lado de fora. Evite aquecedores, lareira e correntes frias; 18 a 21 °C.",
    "Solo: turfa + matéria orgânica + argila, bem drenado.",
    "Adubo e poda: fertilize na primavera e pinçe no verão. Para colorir as brácteas, 16 horas de escuridão ininterrupta por 6 a 8 semanas desde setembro.",
    "Pragas: cochonilha, ácaro-vermelho, escama, mosca-branca, apodrecimento e botrite.",
    "Atenção: o látex branco irrita pele e olhos, principalmente em alérgicos; a história de que é letal é mito.",
    "Curiosidade: o vermelho são folhas modificadas (brácteas); as flores verdadeiras são amarelas."]],
  ["Pinheiro de Natal", 2, "Luz clara", "Rotina da loja: regar 3 vezes por semana. Água SÓ na terra, para não queimar as folhinhas."],
  ["Planta de balde grande ou pendurada", 2, "", "Rotina da loja: regar 3 vezes por semana (inclui jiboia e samambaia)."],
  ["Samambaia", 2, "Meia-sombra", "Rotina da loja: 3 vezes por semana (as de balde grande ou penduradas). Substrato sempre levemente úmido, sem encharcar. Borrife as folhas e evite sol direto e ar-condicionado."],
  ["Orquídea Phalaenopsis", 7, "Luz clara, sem sol direto", "Rotina da loja: regar só 1 vez por semana, sempre no mesmo dia (ex.: segunda). Se regar mais, ela morre. Deixe a água escorrer bem e não deixe água parada no cachepô."],
  ["Suculenta", 10, "Sol pleno ou luz forte", "Regue só quando o substrato estiver completamente seco. Não molhe as folhas e evite encharcar."],
  ["Cacto", 14, "Sol pleno", "Pouca água: regue só com o substrato seco. No inverno, quase nada."],
  ["Espada-de-são-jorge", 10, "Meia-sombra a sol", "Aguenta esquecimento. Regue com o substrato seco e nunca deixe empoçar água."],
  ["Zamioculcas", 7, "Luz indireta brilhante", "Rotina da loja: regar 1 vez por semana, mas só se a terra estiver bem seca. Nunca deixe água parada: o rizoma apodrece.", ["Zamioculca", "ZZ", "Zamioculcas zamiifolia", "Zamioculca zamiifolia"], [
    "Rega: a cada 15 dias no calor e cerca de 30 no frio, e só com o substrato completamente seco. Nunca deixe os pés molhados.",
    "Luz: indireta brilhante. Tolera luz baixa, mas sol direto queima as folhas.",
    "Solo: orgânico e arenoso, muito bem drenado; os rizomas armazenam água.",
    "Adubo e limpeza: líquido balanceado 1 ou 2 vezes por ano; limpe as folhas com pano úmido.",
    "Pragas: cochonilha e apodrecimento do rizoma, quase sempre por excesso de rega.",
    "Atenção: a seiva tem oxalato de cálcio; é moderadamente tóxica se ingerida por cães e gatos.",
    "Curiosidade: as folhas têm cerca de 91% de água e a planta aguenta meses sem rega em luz baixa."]],
  ["Jiboia", 2, "Meia-sombra", "Rotina da loja: 3 vezes por semana (as de balde grande ou penduradas). Aceita pouca luz; sol direto queima as folhas."],
  ["Costela-de-adão", 7, "Meia-sombra", "Substrato levemente úmido. Limpe as folhas com pano úmido e evite sol direto."],
  ["Lírio-da-paz", 5, "Meia-sombra", "Gosta de substrato úmido. Folhas caídas avisam que está com sede. Sem sol direto."],
  ["Violeta", 5, "Luz clara, sem sol direto", "Regue por baixo (no pratinho) e tire o excesso depois de 15 minutos. Não molhe as folhas."],
  ["Antúrio", 5, "Luz indireta brilhante", "Rotina da loja: regar quando os primeiros 2 cm da terra secarem (2 vezes por semana). Sol indireto, umidade e ar circulando.", ["Anturio", "Anthurium", "Anthurium andraeanum", "Flamingo"], [
    "Rega: quando os primeiros 2,5 cm do substrato secarem; na loja, 2 vezes por semana. Sem encharcar.",
    "Luz: indireta brilhante; sol direto queima as folhas. Prefere 18 a 27 °C e umidade de 60 a 80%.",
    "Solo: úmido, poroso e bem drenado, rico em matéria orgânica e levemente ácido — é epífito.",
    "Adubo e limpeza: líquido semanal na floração; retire flores murchas, limpe as folhas e replante a cada 2 ou 3 anos.",
    "Pragas: pulgões, ácaros, cochonilha e escama; as raízes apodrecem com umidade e ar parado.",
    "Atenção: os cristais de oxalato irritam boca e pele; evite que crianças e pets mastiguem.",
    "Curiosidade: a pétala colorida é uma espata; a flor verdadeira é a espiga amarela."]],
  ["Begônia", 4, "Luz clara", "Substrato levemente úmido; evite molhar flores e folhas."],
  ["Bromélia", 7, "Luz clara", "Mantenha um pouco de água no centro (o copo) e troque de vez em quando; o substrato só levemente úmido."],
  ["Figueira-lira", 7, "Luz clara, sem sol direto", "Regue quando a superfície do substrato secar. Não gosta de mudar de lugar nem de corrente de ar."],
  ["Ficus", 7, "Luz clara", "Regue quando a superfície secar. Perde folhas se mudar de lugar ou se encharcar."],
  ["Rosa-do-deserto", 14, "Sol pleno", "Muito sol e pouca água. Deixe o substrato secar bem entre as regas (na loja, a cada 2 semanas); no frio, espaçe mais.", ["Rosa do deserto", "Adenium", "Adenium obesum"], [
    "Rega: a cada 14 dias, deixando secar entre uma e outra; reduza bastante no inverno. Excesso apodrece as raízes.",
    "Luz: sol pleno (6 horas ou mais); em interior, janela muito clara. Não deixe abaixo de 10 °C no inverno.",
    "Solo: mistura para cactos e suculentas, arenosa, com vaso de muitos furos.",
    "Adubo: na primavera, para estimular a floração.",
    "Pragas: pulgões, cochonilhas, escamas, lagartas de oleandro e manchas foliares.",
    "Atenção: o látex tem glicosídeos cardíacos — irrita a pele e é tóxico se ingerido, inclusive por pets.",
    "Curiosidade: o caule inchado (caudex) guarda água; a seiva já foi usada como veneno de flecha na África."]],
  ["Hortênsia", 3, "Sol da manhã ou meia-sombra", "Gosta de substrato sempre úmido. Murcha rápido sem água."],
  ["Azaleia", 3, "Sol da manhã ou meia-sombra", "Substrato úmido, sem encharcar. Regue na base, sem molhar as flores."],
  ["Kalanchoe", 10, "Sol pleno ou luz forte", "Regue só com o substrato seco e não molhe flores nem folhas."],
  ["Babosa", 14, "Sol pleno", "Regue só com o substrato bem seco. Excesso de água apodrece o caule."],
  ["Dracena", 7, "Meia-sombra", "Regue quando a superfície secar. Pontas marrons podem ser excesso de sol ou de água."],
  ["Maranta", 4, "Meia-sombra", "Substrato levemente úmido e ambiente úmido. Sem sol direto."],
  ["Clívia", 10, "Meia-sombra", "Regue pouco; deixe secar entre as regas."],
  ["Lavanda", 7, "Sol pleno", "Muito sol e substrato bem drenado; deixe secar entre as regas."],
  ["Manjericão", 2, "Sol pleno", "Substrato sempre levemente úmido e sol direto por várias horas. Tire as flores para a folha continuar crescendo."],
  ["Alecrim", 7, "Sol pleno", "Muito sol e substrato seco entre as regas. Cuidado com o excesso de água."],
  ["Palmeira-ráfis", 5, "Meia-sombra", "Substrato levemente úmido e luz clara. Pontas secas indicam ar seco."],
  ["Peperômia", 7, "Luz clara, sem sol direto", "Regue pouco; deixe o substrato secar entre as regas, pois as folhas guardam água."],
  ["Bambu-da-sorte", 7, "Luz clara, sem sol direto", "Mantenha a base na água e troque a água toda semana, de preferência sem cloro (deixada em repouso)."],
  ["Bonsai de jabuticaba", 2, "Sol pleno ou meia-sombra", "Bonsai de frutificação: terra sempre levemente úmida e bem drenada. Regue quando a superfície secar (na loja, a cada 2 dias).", ["Jabuticaba", "Bonsai de Jabuticaba", "Plinia cauliflora", "Myrciaria cauliflora"], [
    "Rega: quando a superfície secar (na loja, a cada 2 dias); mantenha úmido, nunca encharcado, e aumente na seca prolongada.",
    "Luz: sol pleno a meia-sombra.",
    "Solo: rico em matéria orgânica, levemente ácido (pH abaixo de 6) e bem drenado; a raiz compacta favorece vaso e bonsai.",
    "Adubo e poda: as fontes não detalham; como cresce devagar, use adubo orgânico leve e apare só os brotos muito longos.",
    "Pragas e doenças: ferrugem, cancro, declínio e podridão dos frutos.",
    "Atenção: não há toxicidade informada; os frutos são comestíveis.",
    "Curiosidade: os frutos nascem direto no tronco (caulifloria) e a árvore pode dar até 5 ou 6 colheitas por ano."]],
  ["Lírio laranja", 7, "Sol pleno ou meia-sombra", "Bulbo de floração: terra levemente úmida e bem drenada, muita luz. Regue quando a superfície secar; depois da floração, deixe secar cerca de 60 dias.", ["Lirio laranja", "Amarílis", "Amarilis", "Hippeastrum"], [
    "Rega: a cada 7 dias, quando a superfície secar; regas leves até brotar. Após a floração, suspenda cerca de 60 dias (dormência).",
    "Luz: sol pleno ou meia-sombra; em casa, local claro e arejado.",
    "Solo: rico em matéria orgânica, úmido e bem drenado; plante o bulbo com um terço acima da terra.",
    "Adubo e poda: líquido com ferro e magnésio; corte a haste murcha rente ao bulbo, remova só folhas amarelas e replante a cada 3 ou 4 anos.",
    "Pragas: cochonilha, mosca-do-narciso, mancha-vermelha e podridão do bulbo.",
    "Atenção: contém licorina; o bulbo é a parte mais tóxica, com vômitos e diarreia — cuidado com pets.",
    "Curiosidade: o nome vem do grego para cavaleiro-estrela; quanto maior o bulbo, mais flores."]]
];
let plL = store.get(PL_K, []), plFt = store.get(PL_FK, {}), plBusca = "", plNuvem = false, plFotosOuve = false, plPronto = !db;
const plHoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const plData = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const plIso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const plBr = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) : "";
const plFator = d => 1;   // v610: sem ajuste por estação — a loja segue uma rotina fixa por tipo de planta (antes: dez–mar ×0,85; jun–ago ×1,3)
// v614: aceita sinônimos (5º campo de cada linha do catálogo). Os índices 0..3 continuam os mesmos.
const plEspec = n => { const x = norm(n || ""); return PL_CAT.find(c => norm(c[0]) === x || (c[4] || []).some(a => norm(a) === x)); };
const plMesmaEsp = (a, b) => { const x = norm(a), y = norm(b), c = plEspec(a); return x === y || !!c && (norm(c[0]) === y || (c[4] || []).some(z => norm(z) === y)); };
const plNome = p => p.n || p.e || "Planta";
// v619: «vezes por semana» (o número que a instrutora escreve no vaso): 1x = 7 dias · 2x = 3 e 4 dias alternados · 3x = 2, 2 e 3 dias (fecha a semana certinha)
const PL_VZ = { 1: 7, 2: 3, 3: 2 }, PL_VZ_CAT = { 7: 1, 3: 2, 2: 3 };
const plVz = p => PL_VZ[p.z] ? Number(p.z) : 0;
function plGap(p, k) { const h = Array.isArray(p.h) ? p.h : [], n = h.length - 1; if (n < 1 + k || h[n] !== p.u) return 0; const a = plData(h[n - k]), b = plData(h[n - k - 1]); return a && b ? Math.round((a - b) / 864e5) : 0; }
const plInt = p => { const z = plVz(p), u = plData(p.u);
  if (z === 1) return 7; if (z === 2) return plGap(p, 0) === 3 ? 4 : 3; if (z === 3) return plGap(p, 0) === 2 && plGap(p, 1) === 2 ? 3 : 2;
  return Math.max(1, Math.round((Number(p.i) || 7) * (u ? plFator(u) : 1))); };   // dias entre regas (já com a estação)
const plProx = p => { const u = plData(p.u); let r = plHoje(); if (u) { r = new Date(u); r.setDate(r.getDate() + plInt(p)); } const a = plData(p.ad); return a && a > r ? a : r; };   // v615: `ad` = adiada (terra ainda úmida) até esta data
const plDias = p => Math.round((plProx(p) - plHoje()) / 864e5);   // <0 atrasada · 0 hoje · >0 faltam N dias
const plStatus = d => d < 0 ? `Atrasada há ${-d} dia${d < -1 ? "s" : ""}` : d === 0 ? "Regar hoje" : d === 1 ? "Regar amanhã" : `Regar em ${d} dias`;
const plCls = d => d < 0 ? "atr" : d === 0 ? "hj" : "";
// v612: busca da foto da planta na internet — mesmo fluxo do Renato em Perecíveis (v596), com «fundo branco» para o recorte funcionar
function plNetBusca(q) { const s = String(q || "").trim(); if (!s) return toast("Escreva a espécie ou o nome da planta antes de buscar.");
  window.open("https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(s + " fundo branco"), "_blank", "noopener");
  toast("Segure a imagem escolhida › Baixar imagem. Depois toque em «Escolher imagem» (ou «Trocar»)."); }
// v614: o app já traz a ficha de cada espécie; este botão abre a pesquisa atualizada na internet
function plCuidadosNet(q) { const s = String(q || "").trim(); if (!s) return toast("Escolha uma espécie para pesquisar os cuidados.");
  window.open("https://www.google.com/search?q=" + encodeURIComponent(s + " cuidados rega luz solo adubação pragas"), "_blank", "noopener");
  toast("Pesquisa aberta. A ficha que o app já sabe continua no detalhe da planta."); }
const plDevidas = () => plL.map(p => [plDias(p), p]).filter(x => x[0] <= 0).sort((a, b) => a[0] - b[0] || plNome(a[1]).localeCompare(plNome(b[1]), "pt-BR"));
// ---- v615: regador para iniciante (quanto de água, teste do dedo, adiar, histórico) ----
// Campos novos em sh_cfg/plantas.l[] (sem mexer em firestore.rules): v tamanho do vaso (P/M/G), h últimas regas (AAAA-MM-DD, até 12), ad adiada até, c cadastrada em.
const PL_VASOS = { P: "Pequeno", M: "Médio", G: "Grande" };
const PL_POUCA = ["Suculenta", "Cacto", "Espada-de-são-jorge", "Zamioculcas", "Rosa-do-deserto", "Kalanchoe", "Babosa", "Clívia", "Lavanda", "Peperômia", "Alecrim"];   // metade da água
const plCopo = ml => ml <= 50 ? "¼ de copo (50 ml)" : ml <= 100 ? "½ copo (100 ml)" : ml === 200 ? "1 copo (200 ml)" : ml === 400 ? "2 copos (400 ml)" : ml === 1000 ? "1 litro" : ml === 2000 ? "2 litros" : ml + " ml";   // quantidades simples e arredondadas (1 copo = 200 ml)
function plAgua(p) {   // ponto de partida simples; o certo é olhar a planta e a terra
  const sp = plEspec(p.e), nm = sp ? sp[0] : "", v = PL_VASOS[p.v] ? p.v : "M", dedo = "Dedo 2 cm na terra: seca, regue; úmida, toque em «Ainda úmida».";
  if (nm === "Bambu-da-sorte") return { modo: "Mantenha a base na água e troque tudo 1 vez por semana.", ml: 0, teste: "A água precisa cobrir as raízes." };
  if (nm === "Bromélia") return { modo: "Encha o copo do centro e molhe a terra só de leve.", ml: 0, teste: "Troque a água do centro de vez em quando." };
  if (nm === "Violeta") return { modo: "Regue por baixo, no pratinho, e tire o que sobrar depois de 15 minutos. Não molhe as folhas.", ml: v === "P" ? 100 : 200, teste: dedo };
  if (nm === "Planta de balde grande ou pendurada") return { modo: "Regue devagar até escorrer pelo fundo.", ml: v === "G" ? 2000 : v === "P" ? 400 : 1000, teste: dedo };
  if (/Orquídea/.test(nm)) return { modo: "Regue a casca por cima, deixe escorrer e esvazie o pratinho. Sempre no mesmo dia da semana.", ml: v === "P" ? 50 : 100, teste: "Raízes prateadas pedem água; verdes, ainda não." };
  const pouca = PL_POUCA.includes(nm), so = /Poinsétia|Pinheiro/.test(nm), base = v === "P" ? 100 : v === "G" ? 400 : 200;
  return { modo: (so ? "Água SÓ na terra, nunca nas folhas. " : "") + "Regue devagar até começar a escorrer pelo furo e esvazie o pratinho.", ml: pouca ? base / 2 : base, teste: pouca ? "Só regue com a terra bem seca (dedo ou palito saem limpos)." : dedo }; }
// v621: regras de rega passadas pela instrutora da loja (áudio de 25/11/2026). Aparecem no guia do topo e na ficha de cada planta.
const PL_REGRAS = [
  ["Orquídeas", "1 vez por semana. Se molhar mais de uma vez, elas morrem. Exemplo dado: segunda-feira.", /Orqu[ií]dea/i],
  ["Zamioculca", "1 vez por semana.", /Zamioculc/i],
  ["Flor de Natal (poinsétia, a vermelha)", "2 vezes por semana, água SÓ na terra. A folha vermelha é pintada e queima se molhar em cima: uma da loja já está meio queimada por isso. Exemplo dado: sexta-feira.", /Poins[eé]tia|Flor de Natal/i],
  ["Pinheiro de Natal (o «espinhão», árvore de Natal)", "3 vezes por semana, água SÓ na terra para não queimar a folhinha.", /Pinheiro/i],
  ["Plantas de balde grande e penduradas (jiboia, samambaia)", "3 vezes por semana. É raro aparecerem.", /balde|pendurada|Jiboia|Samambaia/i],
  ["Demais plantas", "Água normal, seguindo a rotina indicada. Exemplo dado: quarta-feira.", null]];
const plRegra = p => PL_REGRAS.find(r => r[2] && r[2].test((p.e || "") + " " + (p.n || ""))) || PL_REGRAS[PL_REGRAS.length - 1];
const plAguaTxt = a => a.ml ? plCopo(a.ml) : "";
const plHaDias = s => { const d = plData(s); if (!d) return ""; const n = Math.round((plHoje() - d) / 864e5); return n <= 0 ? "hoje" : n === 1 ? "ontem" : "há " + n + " dias"; };
const plHist = p => Array.isArray(p.h) ? p.h : [];
const plSnap = p => ({ u: p.u || "", h: plHist(p).slice(), ad: p.ad || "" });
const plRep = () => { plPaint(); plBadge(); plAvisaCache(); };
function plMarca(p, iso) { const h = plHist(p).filter(x => x !== iso); h.push(iso); h.sort(); p.h = h.slice(-12); p.u = p.h[p.h.length - 1]; delete p.ad; }
function plRest(id, s) { const q = plL.find(x => x.id === id); if (!q) return; q.u = s.u; q.h = s.h; if (s.ad) q.ad = s.ad; else delete q.ad; plSalva(); plRep(); if ($("plM")) plDetalhe(id); }
let plMig = "";
function plSalva() { store.set(PL_K, plL); if (!db) return;
  V.setDoc(V.doc(db, "sh_cfg", "plantas"), { l: plL, em: Date.now(), por: myName().slice(0, 40), mig: plMig }).catch(e => { console.error(e); toast("Não consegui salvar na nuvem."); }); }
function plInicia() { if (plNuvem || !db) return; plNuvem = true;
  try { V.onSnapshot(V.doc(db, "sh_cfg", "plantas"), sn => { if (sn.exists() && Array.isArray(sn.data().l)) { plL = sn.data().l; plMig = sn.data().mig || ""; store.set(PL_K, plL);
      // v831: uma vez só — última rega de quem já tem registro passa a ser terça 08/12/2026
      if (plMig.indexOf("rega1208") < 0) { plMig = (plMig + " rega1208").trim(); let n = 0; plL.forEach(p => { if (p && p.u) { plMarca(p, "2026-12-08"); n++; } }); plSalva(); if (n) toast("Última rega de " + n + " planta" + (n > 1 ? "s" : "") + " ajustada para 08/12."); } } plPronto = true; plGaranteNovas(); plPaint(); plBadge(); plAvisaCache(); }, e => console.warn("plantas", e)); } catch (e) { console.warn(e); } }
// v614: as seis plantas que o Renato mandou entram sozinhas na primeira abertura; nunca duplica espécie já cadastrada (nem sinônimo)
const PL_NOVAS_K = "validamais-plantas-v614";
const PL_NOVAS = ["Bonsai de jabuticaba", "Zamioculcas", "Lírio laranja", "Antúrio", "Rosa do deserto", "Flor de Natal"];
// v619: uma vez só — Zamioculca passa de 15 para 7 dias (1x por semana) e as plantas que seguem o padrão da loja ganham o selo «vezes por semana»
const PL_AJ_K = "validamais-plantas-v619";
function plAjusta() { if (store.get(PL_AJ_K, false)) return; store.set(PL_AJ_K, true); let m = 0;
  plL.forEach(p => { const c = plEspec(p.e); if (!c) return;
    if (plMesmaEsp(p.e, "Zamioculcas") && Number(p.i) === 15) { p.i = 7; m++; }
    if (!p.z && Number(p.i) === c[1] && PL_VZ_CAT[c[1]]) { p.z = PL_VZ_CAT[c[1]]; m++; } });
  if (m) { plSalva(); plPaint(); plBadge(); plAvisaCache(); } }
// v622: o Renato começou na quarta-feira 25/11/2026 e todas as plantas já tinham sido regadas naquele dia — as que estão sem data de rega ficam como «regadas em 25/11» (uma vez só; quem já tem data não muda)
const PL_INI_K = "validamais-plantas-v622", PL_INI_DIA = "2026-11-25";
function plInicio() { if (store.get(PL_INI_K, false) || !plL.length) return; store.set(PL_INI_K, true); let m = 0;
  plL.forEach(p => { if (p.u || p.zr) return; p.u = PL_INI_DIA; p.h = [PL_INI_DIA]; delete p.ad; m++; });
  if (m) { plSalva(); plPaint(); plBadge(); plAvisaCache(); toast(m + (m === 1 ? " planta marcada" : " plantas marcadas") + " como regadas na quarta, 25/11."); } }
function plGaranteNovas() { plAjusta(); plInicio(); if (store.get(PL_NOVAS_K, false)) return; store.set(PL_NOVAS_K, true);
  let add = 0;
  PL_NOVAS.forEach(e => { if (plL.some(p => plMesmaEsp(p.e, e))) return;
    const c = plEspec(e); plL.push({ id: uid().slice(0, 8), n: "", e, loc: "", q: 1, i: c ? c[1] : 7, u: "", o: "", f: 0 }); add++; });
  if (add) { plSalva(); plPaint(); plBadge(); plAvisaCache(); toast(add + " plantas adicionadas à lista."); } }
function plFotosInicia() { if (plFotosOuve || !db) return; plFotosOuve = true;   // v967: a cópia guardada no aparelho (PL_FK) não se perde se a consulta vier vazia/parcial; foto só local volta para a nuvem
  try { V.onSnapshot(V.query(V.collection(db, "sh_cfg"), V.where("pl", "==", 1)), sn => { const m = {}, conf = new Set(); sn.forEach(x => { const o = x.data(); if (o && o.id && o.img) { m[o.id] = o.img; conf.add(o.id); } });
      const loc = Object.assign({}, store.get(PL_FK, {}), plFt), vivo = k => !plL.length || plL.some(x => x.id === k);
      Object.keys(loc).forEach(k => { if (!m[k] && loc[k] && vivo(k)) { m[k] = loc[k]; if (!sn.metadata.fromCache) V.setDoc(V.doc(db, "sh_cfg", "planta-" + k), { pl: 1, id: k, img: loc[k], em: Date.now() }).catch(e => console.warn("planta-foto-repara", e)); } });
      plFt = m; store.set(PL_FK, sn.metadata.fromCache ? m : Object.fromEntries(Object.entries(m).filter(([k]) => !conf.has(k)))); plPaint(); }, e => { console.warn("plantas-fotos", e); if (!plFotoErro) { plFotoErro = true; toast("Não consegui carregar as fotos das plantas (" + ((e && e.code) || "erro") + ")."); } }); } catch (e) { console.warn(e); } }
let plFotoErro = false;
async function plFotoGrava(id, img) { plFt[id] = img; store.set(PL_FK, plFt); if (db) await V.setDoc(V.doc(db, "sh_cfg", "planta-" + id), { pl: 1, id, img, em: Date.now() }); }
function plFotoApaga(id) { delete plFt[id]; store.set(PL_FK, plFt); if (db) V.deleteDoc(V.doc(db, "sh_cfg", "planta-" + id)).catch(e => console.warn(e)); }
function plBadge() { try { const ren = ehRenato(), b = $("mnPlantas"), n = ren ? plDevidas().length : 0;
  if (b) b.classList.toggle("hidden", !ren);
  const c = $("mnPlN"); if (c) { c.textContent = n || ""; c.classList.toggle("hidden", !n); }
  document.body.classList.toggle("pldue", n > 0); } catch (e) { console.warn(e); } }
function plRegou(id, iso) { const p = plL.find(x => x.id === id); if (!p) return; const s = plSnap(p); plMarca(p, iso || plIso(plHoje()));
  plSalva(); plRep();
  toast("Regada: " + plNome(p) + ".", "Desfazer", () => plRest(id, s)); }
// v613: retirar a rega marcada por engano — o aviso já tem «Desfazer» por 6 s, isto fica sempre no detalhe da planta
// v615: com o histórico, a planta volta para a rega anterior (sem histórico, fica «ainda não regada» como antes)
function plRetiraRega(id) { const p = plL.find(x => x.id === id); if (!p || !p.u) return; const s = plSnap(p); p.h = plHist(p).filter(x => x !== p.u); p.u = p.h.length ? p.h[p.h.length - 1] : ""; delete p.ad;
  plSalva(); plRep(); plDetalhe(id);
  toast("Rega retirada: " + plNome(p) + ".", "Desfazer", () => plRest(id, s)); }
// v618: ao tocar em «Reguei» o desenho vira um regador que inclina e pinga, o cartão brilha e só depois a rega é registrada (sem movimento se o aparelho pede menos animação)
function plAnimaRega(b, fim) { if (!b || b.dataset.rg) return; b.dataset.rg = "1";
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return fim();
  b.classList.add("regando"); b.innerHTML = `<span class="plrg">${ico("regador")}<i class="plgt"></i><i class="plgt"></i><i class="plgt"></i></span>Regando…`;
  const a = b.closest(".pitem"); if (a) a.classList.add("regou");
  try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
  setTimeout(fim, 1000); }
// v619: dia em que o Renato começou — as plantas já tinham sido regadas de manhã por outra pessoa; marca todas as que estão para regar como regadas hoje (com confirmação e «Desfazer»)
async function plTodasHoje() { const l = plDevidas(); if (!l.length) return;
  if (!(await askConfirm({ icon: "💧", title: "Marcar como regadas hoje?", text: l.length + (l.length === 1 ? " planta" : " plantas") + " para regar", sub: "Use se já regaram hoje de manhã.", ok: "Marcar", cancel: "Cancelar" }))) return;
  const sn = l.map(([d, p]) => [p.id, plSnap(p)]), hj = plIso(plHoje()); l.forEach(([d, p]) => plMarca(p, hj)); plSalva(); plRep();
  toast(l.length + (l.length === 1 ? " planta marcada" : " plantas marcadas") + " como regadas hoje.", "Desfazer", () => { sn.forEach(([id, x]) => { const q = plL.find(y => y.id === id); if (q) { q.u = x.u; q.h = x.h; if (x.ad) q.ad = x.ad; else delete q.ad; } }); plSalva(); plRep(); }); }
// v1129: zerar as datas de rega (uma planta ou todas), com confirmação e «Desfazer»; `zr` impede o preenchimento antigo de 25/11 de voltar
const plTemRega = p => !!(p.u || p.ad || (Array.isArray(p.h) && p.h.length));
async function plZerar(id) { const alvo = plL.filter(p => (!id || p.id === id) && plTemRega(p)); if (!alvo.length) return;
  if (!(await askConfirm({ icon: "🗑️", title: id ? "Zerar as datas de rega?" : "Zerar as regas de todas?", text: id ? plNome(alvo[0]) : alvo.length + (alvo.length === 1 ? " planta" : " plantas"), sub: "Apaga a última rega, o histórico e o adiamento. As plantas continuam cadastradas.", ok: "Zerar", cancel: "Cancelar" }))) return;
  const ids = alvo.map(p => p.id), sn = [];
  plL.forEach(q => { if (!ids.includes(q.id)) return; sn.push([q.id, plSnap(q)]); q.u = ""; q.h = []; q.zr = 1; delete q.ad; });
  plSalva(); plRep(); if (id && $("plM")) plDetalhe(id);
  toast(sn.length === 1 ? "Datas de rega zeradas." : "Datas de rega de " + sn.length + " plantas zeradas.", "Desfazer", () => { sn.forEach(([i, x]) => { const q = plL.find(y => y.id === i); if (!q) return; q.u = x.u; q.h = x.h; delete q.zr; if (x.ad) q.ad = x.ad; else delete q.ad; }); plSalva(); plRep(); if (id && $("plM")) plDetalhe(id); }); }
// v615: terra ainda úmida no teste do dedo → empurra a próxima rega para amanhã (pode repetir quantos dias precisar)
function plAdia(id) { const p = plL.find(x => x.id === id); if (!p) return; const s = plSnap(p), a = plHoje(); a.setDate(a.getDate() + 1); p.ad = plIso(a);
  plSalva(); plRep(); plFecha();
  toast("Adiada para amanhã: " + plNome(p) + " (terra ainda úmida).", "Desfazer", () => plRest(id, s)); }
const plFecha = () => { const m = $("plM"); if (m) m.remove(); };
function plModal() { plFecha(); const m = document.createElement("div"); m.id = "plM"; m.className = "modal plmodal"; document.body.appendChild(m); m.addEventListener("click", e => { if (e.target === m) plFecha(); }); return m; }
// v614 — o mesmo cartão .pitem de Perecíveis; a única diferença é a rega no lugar da validade
const plPrCls = d => d < 0 ? "prv" : d === 0 ? "prh" : d === 1 ? "pra pd1" : d === 2 ? "pra pd2" : d === 3 ? "pra pd3" : d <= 7 ? "pry" : "prok";
const plBadgePar = d => d < 0 ? ["ATRASADA", `há ${-d} dia${d < -1 ? "s" : ""}`] : d === 0 ? ["REGAR", "HOJE"] : d === 1 ? ["AMANHÃ", "regar"] : [String(d), "dias"];
const plFotoLado = p => { const ft = plFt[p.id];
  if (!ft) return `<span class="ico-tile ico-vazio" aria-hidden="true">${ico("cam", "ic")}</span>`;
  const s = silPronto(ft), sl = s !== ft, sw = s === ft && silEspera(ft);
  return `<span class="ico ico-foto ico-lado${sl ? " sil" : ""}${sw ? " silw" : ""}" data-pid="${esc(p.id)}"><img class="ico-img" src="${s}" alt="" decoding="async"></span>`; };
// v615: o título não repete a espécie (quando não há apelido); a etiqueta «Regar em N dias» saiu (o selo já diz); entram a última rega, a água de partida e o lembrete de foto; «Ainda úmida» aparece quando é dia de regar
function plCard(d, p) { const [big, small] = plBadgePar(d), qt = plAguaTxt(plAgua(p)), ft = plFt[p.id], ad = plData(p.ad), adia = !!ad && ad > plHoje();
  const sub = [p.n && p.e && norm(p.n) !== norm(p.e) ? p.e : "", p.loc].filter(Boolean).map(esc).join(" · ");
  const chips = [(Number(p.q) || 1) > 1 ? `${p.q} vasos` : "", adia ? "Adiada: terra úmida" : p.u ? "Regou " + plHaDias(p.u) : "Ainda não regada", qt].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join("")
    + (!ft ? `<span class="plch-f">Falta foto</span>` : "");
  return `<article class="pitem ${d > 0 ? "plneu" : plPrCls(d)} ${plCls(d)}" data-pid="${esc(p.id)}">
    <div class="pi-main"><span class="pi-lead">${plFotoLado(p)}</span>
      <div class="pi-txt"><b class="pi-nome">${esc(plNome(p))}</b>
        ${sub ? `<small class="pi-sub"><b>${sub}</b></small>` : ""}
        <small class="pi-sub2">${chips}</small>
        <small class="pi-rega">${ico("gota")}${esc(plAgua(p).modo)}</small></div>
      <div class="pi-badge"><b>${big}</b>${small ? `<span>${small}</span>` : ""}</div></div>
    <div class="pi-act"><button type="button" class="primary" data-pr="${esc(p.id)}">${ico("gota")}Reguei</button>${d <= 0 ? `<button type="button" class="secondary plum" data-pad="${esc(p.id)}">Ainda úmida</button>` : ""}</div>
  </article>`; }
function plPaint() { const v = $("plV"); if (!v) return;
  const q = norm(plBusca), L = plL.filter(p => !q || norm([p.n, p.e, p.loc, p.cb].join(" ")).includes(q)), g = { atr: [], hj: [], prox: [] };
  L.forEach(p => { const d = plDias(p); g[d < 0 ? "atr" : d === 0 ? "hj" : "prox"].push([d, p]); });
  Object.values(g).forEach(a => a.sort((x, y) => x[0] - y[0] || plNome(x[1]).localeCompare(plNome(y[1]), "pt-BR")));
  const tot = { atr: 0, hj: 0, prox: 0 }; plL.forEach(p => { const d = plDias(p); tot[d < 0 ? "atr" : d === 0 ? "hj" : "prox"]++; });
  $("plRes").innerHTML = `<span class="atr"><b>${tot.atr}</b> atrasada${tot.atr === 1 ? "" : "s"}</span><span class="hj"><b>${tot.hj}</b> hoje</span><span><b>${tot.prox}</b> próxima${tot.prox === 1 ? "" : "s"}</span>`;
  const sec = (t, a) => a.length ? `<div class="plgh">${t}<small>${a.length}</small></div>` + a.map(x => plCard(x[0], x[1])).join("") : "";
  $("plLista").innerHTML = !plL.length ? `<div class="plvazio"><p>Nenhuma planta cadastrada ainda.</p><button type="button" class="primary big" data-pseed="1">Adicionar as plantas da loja</button><p class="note">Orquídea, zamioculca, poinsétia, pinheiro de Natal, jiboia e samambaia, já com a rotina de rega. Depois você muda foto, local e quantidade.</p><button type="button" class="secondary big" data-pnew="1">＋ Cadastrar uma planta</button></div>`
    : !L.length ? `<p class="note">Nenhuma planta encontrada.</p>` : sec("Atrasadas", g.atr) + sec("Regar hoje", g.hj) + sec("Próximas", g.prox) + (!q && plL.some(plTemRega) ? `<button type="button" class="secondary plbig plundo" data-pzera="1">${ico("lixo")}Zerar datas de rega (todas)</button>` : "");
  const dev = tot.atr + tot.hj;
  if ($("plGuia")) $("plGuia").innerHTML = !plL.length ? "" : (dev ? `<div class="plg dia"><span><b>Hoje: regar ${dev} planta${dev > 1 ? "s" : ""}</b>Teste do dedo (2 cm): seca, regue. Úmida, «Ainda úmida».</span><button type="button" class="secondary" data-ptodas="1">Já regadas hoje</button></div>` : `<div class="plg ok"><b>Nada para regar hoje</b><span>Dê uma olhada nas folhas e na terra de vez em quando.</span></div>`);
  const sup = notifSuporte(), perm = sup ? Notification.permission : "unsupported", on = store.get(PL_ONK, false) && perm === "granted";
  $("plAv").innerHTML = !sup || perm === "denied" ? ""
    : on ? `<span>Aviso de rega todo dia às 08h: <b>ligado</b></span><button type="button" class="secondary" data-pav="teste">Testar</button><button type="button" class="secondary" data-pav="off">Desligar</button>`
    : `<span>Avisar quando tiver planta para regar (todo dia às 08h)</span><button type="button" class="primary" data-pav="on">Ativar aviso</button>`; }
function plDetalhe(id) { const p = plL.find(x => x.id === id); if (!p) return;
  const m = plModal(), sp = plEspec(p.e), d = plDias(p), ft = plFt[p.id], nm = plNome(p), pi = plInt(p), ajust = pi !== (Number(p.i) || 7);
  const fs = ft ? silPronto(ft) : "", fsl = !!ft && fs !== ft, fsw = !!ft && fs === ft && silEspera(ft);
  const lin = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : "";
  const ag = plAgua(p), hist = plHist(p).slice(-5).reverse().map(plBr).join(" · "), ad = plData(p.ad), adia = !!ad && ad > plHoje();
  m.innerHTML = `<section class="sheet plsheet" role="dialog" aria-modal="true" aria-label="${esc(nm)}">
    <div class="sheethead"><h2>${esc(nm)}</h2><button type="button" class="secondary" id="plMx" aria-label="Fechar">${ico("fechar", "ic ti only")}</button></div>
    ${ft ? `<span class="plimg${fsl ? " sil" : ""}${fsw ? " silw" : ""}"><img class="pldimg" src="${fs}" alt=""></span>` : ""}
    <p class="plst ${plCls(d)}">${plStatus(d)}${adia ? " (adiada: terra úmida)" : ""}</p>
    <dl class="pldl">${lin("Espécie", p.e)}${lin("Onde fica", p.loc)}${lin("Código de barras", p.cb)}${lin("Vasos", (Number(p.q) || 1) > 1 ? String(p.q) : "")}${lin("Tamanho do vaso", PL_VASOS[p.v] || PL_VASOS.M)}${lin("Água por rega", plAguaTxt(ag))}${lin("Rega", plVz(p) ? plVz(p) + (plVz(p) === 1 ? " vez" : " vezes") + " por semana" : "a cada " + pi + " dia" + (pi > 1 ? "s" : "") + (ajust ? " (ajustado pela estação)" : ""))}${lin("Última rega", p.u ? plBr(p.u) + " (" + plHaDias(p.u) + ")" : "ainda não regada")}${lin("Próxima rega", plBr(plIso(plProx(p))))}${lin("Últimas regas", plHist(p).length > 1 ? hist : "")}${lin("Luz", sp ? sp[2] : "")}</dl>
    <div class="plcuid plcomo"><b>Como regar</b><p>${esc(ag.modo)}</p><p>${esc(ag.teste)}</p><p class="plmut">Quantidade é ponto de partida (1 copo = 200 ml): o certo é regar até a terra ficar úmida, sem encharcar.</p></div>
    <div class="plcuid plregra"><b>Regra da loja: ${esc(plRegra(p)[0])}</b><p>${esc(plRegra(p)[1])}</p></div>
    ${sp ? `<div class="plcuid"><b>Cuidados</b><p>${esc(sp[3])}</p></div>` : ""}
    ${sp && sp[5] ? `<div class="plficha"><b>Ficha da espécie · o app sabe cuidar dela</b>${sp[5].map(x => `<p>${esc(x)}</p>`).join("")}</div>` : ""}
    ${p.o ? `<div class="plcuid"><b>Anotações</b><p>${esc(p.o)}</p></div>` : ""}
    <div class="toolbar plbar"><button type="button" class="primary big" id="plMr">${ico("gota")}Reguei agora</button></div>
    <button type="button" class="secondary plbig" id="plMad">Ainda úmida: adiar 1 dia</button>
    ${p.u ? `<button type="button" class="secondary plbig plundo" id="plMun">${ico("lixo")}Retirar rega</button>` : ""}
    ${plTemRega(p) ? `<button type="button" class="secondary plbig plundo" id="plMz">${ico("lixo")}Zerar datas de rega</button>` : ""}
    <label for="plMdt">Regou em outro dia</label><div class="plurow"><input type="date" id="plMdt" value="${plIso(plHoje())}" max="${plIso(plHoje())}"><button type="button" class="secondary" id="plMd">Registrar</button></div>
    <button type="button" class="secondary plbig" id="plMe">${ico("lapis")}Editar planta</button><button type="button" class="secondary plbig" id="plMcare">${ico("bus")}Buscar cuidados na internet</button><button type="button" class="secondary plbig" id="plMnet">${ico("bus")}Buscar foto na internet</button></section>`;
  $("plMx").onclick = plFecha;
  $("plMr").onclick = () => plAnimaRega($("plMr"), () => { plFecha(); plRegou(id); });
  $("plMad").onclick = () => plAdia(id);
  if ($("plMun")) $("plMun").onclick = () => plRetiraRega(id);
  if ($("plMz")) $("plMz").onclick = () => plZerar(id);
  $("plMd").onclick = () => { const v = $("plMdt").value; if (!plData(v)) return toast("Escolha a data."); plFecha(); plRegou(id, v); };
  $("plMe").onclick = () => plForm(id);
  $("plMcare").onclick = () => plCuidadosNet([p.e, p.n].filter(Boolean).join(" "));
  $("plMnet").onclick = () => plNetBusca([p.e, p.n].filter(Boolean).join(" ")); }
// v823: código de barras de cada planta (campo cb). O leitor abre por cima: a ficha fica escondida (não perde nada do que foi digitado) e volta ao ler ou cancelar
let plCbCb = null;
function plBipar(modo, cb) { plCbCb = cb; const m = document.getElementById("plM"); if (m) m.style.display = "none"; $("modal").classList.add("plscan"); openScan(modo); }
function plCode(code) { const cb = plCbCb; stopScanner(); closeModal(); plCbCb = null; sinal("ok"); if (cb) cb(String(code).replace(/\D/g, "")); }
function plForm(id) { const p = id ? plL.find(x => x.id === id) : null; if (id && !p) return;
  const d = p ? { ...p } : { id: uid().slice(0, 8), n: "", e: "", loc: "", q: 1, v: "M", i: 7, u: "", o: "", f: 0, c: plIso(plHoje()) };   // v615: planta nova começa «sem data de rega» (quem cadastra aos poucos nem sempre regou hoje)
  let pend = null, tocouI = !!p, vaso = PL_VASOS[d.v] ? d.v : "M", vz = plVz(d);
  const locais = [...new Set(plL.map(x => x.loc).filter(Boolean))], m = plModal(), ft = plFt[d.id];
  const fs = ft ? silPronto(ft) : "", fsl = !!ft && fs !== ft, fsw = !!ft && fs === ft && silEspera(ft);
  m.innerHTML = `<section class="sheet plsheet" role="dialog" aria-modal="true" aria-label="${p ? "Editar planta" : "Nova planta"}">
    <div class="sheethead"><h2>${p ? "Editar planta" : "Nova planta"}</h2><button type="button" class="secondary" id="plMx" aria-label="Fechar">${ico("fechar", "ic ti only")}</button></div>
    <div class="plfoto"><div class="plfbox${fsl ? " sil" : ""}${fsw ? " silw" : ""}" id="plFb">${ft ? `<img src="${fs}" alt="">` : ico("cam", "ic")}</div><div class="plfbt"><button type="button" class="secondary" id="plFc">${ico("cam")}Tirar foto</button><button type="button" class="secondary" id="plFg">${ico("img")}Escolher imagem</button><button type="button" class="secondary" id="plFnet">${ico("bus")}Buscar na internet</button></div></div>
    <input type="file" id="plFi1" accept="image/*" capture="environment" hidden><input type="file" id="plFi2" accept="image/*" hidden>
    <label for="plE">Espécie</label><input id="plE" list="plEsp" maxlength="40" autocomplete="off" placeholder="Ex.: Samambaia" value="${esc(d.e)}"><datalist id="plEsp">${PL_CAT.map(x => `<option value="${esc(x[0])}"></option>`).join("")}</datalist>
    <p class="note plinfo" id="plInfo"></p>
    <label for="plN">Nome ou apelido (opcional)</label><input id="plN" maxlength="40" autocomplete="off" placeholder="Ex.: Samambaia grande" value="${esc(d.n)}">
    <label for="plLc">Onde fica na loja</label><input id="plLc" list="plLoc" maxlength="40" autocomplete="off" placeholder="Ex.: Bancada 2" value="${esc(d.loc)}"><datalist id="plLoc">${locais.map(x => `<option value="${esc(x)}"></option>`).join("")}</datalist>
    <label for="plCb">Código de barras (opcional)</label><div class="plurow"><input id="plCb" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="Bipe ou digite o código" value="${esc(d.cb || "")}"><button type="button" class="secondary" id="plCbip">${ico("cam")}Bipar</button></div><p class="note" id="plCbn"></p>
    <label>Quantidade de vasos</label><div class="stepper"><button type="button" class="secondary" id="plQm" aria-label="Diminuir">−</button><input id="plQ" type="text" readonly inputmode="none" value="${Number(d.q) || 1}"><button type="button" class="secondary" id="plQp" aria-label="Aumentar">＋</button></div>
    <label>Vezes por semana</label><div class="plqk" id="plVz">${[1, 2, 3].map(k => `<button type="button" class="secondary${k === vz ? " on" : ""}" data-vz="${k}">${k}x</button>`).join("")}</div><label>Ou regar a cada (dias)</label><div class="stepper"><button type="button" class="secondary" id="plIm" aria-label="Diminuir">−</button><input id="plI" type="text" readonly inputmode="none" value="${Number(d.i) || 7}"><button type="button" class="secondary" id="plIp" aria-label="Aumentar">＋</button></div><p class="note" id="plIn"></p>
    <label>Tamanho do vaso</label><div class="plqk" id="plVs">${["P", "M", "G"].map(k => `<button type="button" class="secondary${k === vaso ? " on" : ""}" data-vs="${k}">${PL_VASOS[k]}</button>`).join("")}</div><p class="note" id="plAn"></p>
    <label for="plU">Última rega</label><div class="plqk" id="plQk"><button type="button" class="secondary" data-qu="0">Hoje</button><button type="button" class="secondary" data-qu="1">Ontem</button><button type="button" class="secondary" data-qu="x">Não sei</button></div>
    <input type="date" id="plU" value="${esc(d.u)}" max="${plIso(plHoje())}"><p class="note" id="plUn"></p>
    <label for="plO">Anotações (opcional)</label><textarea id="plO" maxlength="300" rows="2" placeholder="Ex.: folhas amareladas, chegou dia 20">${esc(d.o)}</textarea>
    <div class="toolbar plbar"><button type="button" class="primary big" id="plMs">Salvar</button></div>${p ? `<button type="button" class="lmdel" id="plMdel">${ico("lixo")}Apagar planta</button>` : ""}</section>`;
  const info = () => { const s = plEspec($("plE").value); $("plInfo").innerHTML = s ? `<b>${esc(s[2])}</b> · ${esc(s[3])}` : ""; };
  const dica = () => { const i = Number($("plI").value) || 7, u = plData($("plU").value) || plHoje(), e = Math.max(1, Math.round(i * plFator(u))); $("plIn").textContent = e !== i ? `Pela estação, vai contar ${e} dia${e > 1 ? "s" : ""} entre as regas.` : ""; };
  const vzMarca = () => $("plVz").querySelectorAll("[data-vz]").forEach(x => x.classList.toggle("on", Number(x.dataset.vz) === vz));
  const passo = (campo, delta, min, max, tocou) => { const e = $(campo); e.value = Math.max(min, Math.min(max, (Number(e.value) || min) + delta)); if (tocou) { tocouI = true; if (campo === "plI") { vz = 0; vzMarca(); } } dica(); };
  const agua = () => { const a = plAgua({ e: $("plE").value, v: vaso }); $("plAn").textContent = a.ml ? "Água de partida: " + plCopo(a.ml) + " por rega (vaso " + PL_VASOS[vaso].toLowerCase() + ")." : a.modo; };
  const ultima = () => { const u = $("plU").value, ont = plHoje(); ont.setDate(ont.getDate() - 1);
    $("plQk").querySelectorAll("[data-qu]").forEach(x => x.classList.toggle("on", x.dataset.qu === "x" ? !u : u === plIso(x.dataset.qu === "0" ? plHoje() : ont)));   // destaca o atalho que bate com a data
    $("plUn").textContent = u ? "Última rega " + plHaDias(u) + "." : "Sem data: o app mostra «Regar hoje». Faça o teste do dedo e toque em «Reguei» ou «Ainda úmida»."; };
  info(); dica(); agua(); ultima();
  $("plMx").onclick = plFecha;
  $("plVz").onclick = e => { const b = e.target.closest("[data-vz]"); if (!b) return; vz = Number(b.dataset.vz); tocouI = true; $("plI").value = PL_VZ[vz]; vzMarca(); dica(); };
  $("plVs").onclick = e => { const b = e.target.closest("[data-vs]"); if (!b) return; vaso = b.dataset.vs; $("plVs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); agua(); };
  $("plQk").onclick = e => { const b = e.target.closest("[data-qu]"); if (!b) return; const k = b.dataset.qu, x = plHoje(); if (k === "x") $("plU").value = ""; else { x.setDate(x.getDate() - Number(k)); $("plU").value = plIso(x); } dica(); ultima(); };
  $("plE").oninput = () => { info(); agua(); const s = plEspec($("plE").value); if (s && !tocouI) { $("plI").value = s[1]; vz = PL_VZ_CAT[s[1]] || 0; vzMarca(); dica(); } };
  $("plQm").onclick = () => passo("plQ", -1, 1, 999); $("plQp").onclick = () => passo("plQ", 1, 1, 999);
  $("plIm").onclick = () => passo("plI", -1, 1, 60, true); $("plIp").onclick = () => passo("plI", 1, 1, 60, true);
  $("plU").oninput = () => { dica(); ultima(); };
  const cbAviso = () => { const c = $("plCb").value.replace(/\D/g, ""), o = c && plL.find(x => x.cb === c && x.id !== d.id); $("plCbn").textContent = o ? "Atenção: esse código já está na planta «" + plNome(o) + "»." : ""; };
  $("plCb").oninput = cbAviso; cbAviso();
  $("plCbip").onclick = () => plBipar("planta", c => { $("plCb").value = c; cbAviso(); });
  $("plFc").onclick = () => $("plFi1").click(); $("plFg").onclick = () => $("plFi2").click();
  $("plFnet").onclick = () => plNetBusca([$("plE").value.trim(), $("plN").value.trim()].filter(Boolean).join(" "));
  [$("plFi1"), $("plFi2")].forEach(inp => inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return;
    fotoReduz(f).then(img => { pend = img; const s = silPronto(img), sl = s !== img, sw = s === img && silEspera(img);
      const box = $("plFb"); box.className = "plfbox" + (sl ? " sil" : "") + (sw ? " silw" : ""); box.innerHTML = `<img src="${s}" alt="">`;
    }).catch(() => toast("Não consegui ler essa imagem.")); inp.value = ""; });
  $("plMs").onclick = async () => { const e = $("plE").value.trim().slice(0, 40), n = $("plN").value.trim().slice(0, 40);
    if (!e && !n) { toast("Escreva o nome ou a espécie da planta."); return $("plE").focus(); }
    $("plMs").disabled = true;
    Object.assign(d, { e, n, loc: $("plLc").value.trim().slice(0, 40), q: Number($("plQ").value) || 1, v: vaso, z: vz || 0, i: Number($("plI").value) || 7, u: plData($("plU").value) ? $("plU").value : "", o: $("plO").value.trim().slice(0, 300), cb: $("plCb").value.replace(/\D/g, "").slice(0, 14) });
    if (d.u && !plHist(d).includes(d.u)) d.h = plHist(d).concat(d.u).sort().slice(-12);   // a data digitada entra no histórico de regas
    if (pend) { try { await plFotoGrava(d.id, pend); d.f = 1; } catch (er) { console.warn(er); toast("Salvei a planta, mas não consegui salvar a foto na nuvem (" + ((er && er.code) || "erro") + "). Ela fica neste aparelho."); } }
    const cur = plL.find(x => x.id === d.id); if (cur) Object.assign(cur, d); else plL.push(d);   // procura de novo: a lista pode ter vindo da nuvem com a janela aberta
    plSalva(); plFecha(); plPaint(); plBadge(); plAvisaCache();
    if (cur) toast("Planta salva."); else toast("Planta salva." + (d.f ? "" : " Falta a foto."), "Cadastrar outra", () => plForm(null)); };   // v615: cadastro aos poucos — «Cadastrar outra» abre o formulário limpo
  if (p) $("plMdel").onclick = async () => { if (!(await askConfirm({ icon: "🗑", title: "Apagar esta planta?", text: plNome(p), sub: "Ela sai da lista.", ok: "Apagar", cancel: "Cancelar" }))) return;
    plL = plL.filter(x => x.id !== p.id); plFotoApaga(p.id); plSalva(); plFecha(); plPaint(); plBadge(); plAvisaCache(); toast("Planta apagada."); }; }
function plSemeia() { const base = ["Orquídea Phalaenopsis", "Zamioculca", "Poinsétia (vermelha)", "Pinheiro de Natal", "Jiboia", "Samambaia"];   // plantas da rotina da loja; sem data de rega (aparecem «Regar hoje» até marcar «Reguei»)
  base.forEach(e => { if (plL.some(x => norm(x.e) === norm(e))) return; const c = plEspec(e); plL.push({ id: uid().slice(0, 8), n: "", e, loc: "", q: 1, i: c ? c[1] : 7, u: "", o: "", f: 0 }); });
  plSalva(); plPaint(); plBadge(); plAvisaCache(); toast("Plantas adicionadas. Toque em «Reguei» quando regar."); }
function plAbrir() { if (!ehRenato()) return; plInicia(); plFotosInicia(); if (!db) plGaranteNovas();
  let v = $("plV"); if (!v) { v = document.createElement("div"); v.id = "plV"; v.className = "plv"; document.body.appendChild(v);
    v.innerHTML = `<div class="plh"><button type="button" id="plX" class="secondary">Fechar</button><h2>Plantas</h2><button type="button" id="plNew" class="primary">＋ Nova</button></div>
      <div id="plRes" class="plres"></div>
      <div id="plAv" class="plav"></div>
      <div class="plqrow"><input id="plQ0" class="plq" type="search" placeholder="Buscar planta, espécie, local ou código" autocomplete="off" aria-label="Buscar planta"><button type="button" class="secondary plqbip" id="plQbip" aria-label="Bipar o código de uma planta">${ico("cam")}</button></div>
      <div id="plLista"></div>`;
    $("plQ0").oninput = e => { plBusca = e.target.value; plPaint(); };
    $("plQbip").onclick = () => plBipar("plantabusca", c => { const p = plL.find(x => x.cb === c); if (p) plDetalhe(p.id); else toast("Nenhuma planta com esse código. Cadastre o código na ficha da planta."); });
    v.onclick = e => { const r = e.target.closest("[data-pr]"), a = e.target.closest("[data-pav]"), c = e.target.closest("[data-pid]");
      if (e.target.closest("#plX")) { v.remove(); document.body.classList.remove("plOn"); return; }
      if (e.target.closest("[data-ptodas]")) return plTodasHoje();
      const ad = e.target.closest("[data-pad]"); if (ad) return plAdia(ad.dataset.pad);
      if (e.target.closest("[data-pseed]")) return plSemeia();
      if (e.target.closest("[data-pzera]")) return plZerar();
      if (e.target.closest("#plNew") || e.target.closest("[data-pnew]")) return plForm(null);
      if (a) return plAviso(a.dataset.pav);
      if (r) return plAnimaRega(r, () => plRegou(r.dataset.pr));
      if (c) return plDetalhe(c.dataset.pid); }; }
  document.body.classList.add("plOn"); plPaint(); }
// ---- aviso de rega ----
function plTextoAviso(l) { const n = l.length, itens = l.slice(0, 4).map(([d, p]) => `${plNome(p)} — ${d < 0 ? "atrasada " + (-d) + " dia" + (d < -1 ? "s" : "") : "hoje"}`);
  return { title: n === 1 ? "1 planta para regar" : n + " plantas para regar", body: itens.concat(n > 4 ? ["+ " + (n - 4) + " plantas"] : []).join("\n") }; }
async function plUltimoCache() { try { const ch = await caches.open("vm-cfg"), r = await ch.match("vm-plantas.json"); return r ? ((await r.json()).ultimo || "") : ""; } catch (e) { return ""; } }
async function plAvisaCache(ultimo) {   // o service worker lê esta cópia para avisar com o app fechado (Chrome/Android com o app instalado)
  try { if (!ehRenato() || !store.get(PL_ONK, false) || !notifSuporte() || Notification.permission !== "granted") return;
    const ch = await caches.open("vm-cfg"); await ch.put("vm-plantas.json", new Response(JSON.stringify({ on: true, pid: fb.projectId || "", key: fb.apiKey || "", ultimo: ultimo || store.get(PL_AVK, "") }), { headers: { "content-type": "application/json" } }));
    const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register("vm-plantas", { minInterval: 3600 * 1000 }); } catch (e) { console.warn(e); } }
async function plAvisa(forcar) {   // no máximo uma vez por dia, depois das 08h (ou quando o teste é pedido)
  try { if (!ehRenato() || !notifSuporte() || Notification.permission !== "granted" || (!forcar && !store.get(PL_ONK, false))) return false;
    if (!forcar && (new Date().getHours() < NOTIF_HORA || store.get(PL_AVK, "") === diaKey() || !plPronto || (await plUltimoCache()) === diaKey())) return false;
    const l = plDevidas(); if (!l.length) { if (forcar) toast("Nenhuma planta para regar agora."); return false; }
    const t = plTextoAviso(l), reg = await navigator.serviceWorker.ready;
    await reg.showNotification(t.title, { body: t.body, tag: "vm-plantas", icon: "icon-192.png", badge: "icon-192.png", data: { url: "./" } });
    if (!forcar) { store.set(PL_AVK, diaKey()); plAvisaCache(diaKey()); } return true; } catch (e) { console.warn(e); return false; } }
async function plAviso(acao) {
  if (acao === "off") { store.set(PL_ONK, false); try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.unregister("vm-plantas"); const ch = await caches.open("vm-cfg"); await ch.delete("vm-plantas.json"); } catch (e) { console.warn(e); } plPaint(); return toast("Aviso de rega desligado."); }
  if (!notifSuporte()) return toast("Este aparelho não mostra avisos.");
  if (Notification.permission !== "granted") { let r = "denied"; try { r = await Notification.requestPermission(); } catch (e) { console.warn(e); } if (r !== "granted") { plPaint(); return toast("Sem permissão para avisar. Libere as notificações do app no celular."); } }
  if (acao === "on") { store.set(PL_ONK, true); await plAvisaCache(); plPaint(); toast("Aviso ligado: todo dia às 08h, se tiver planta para regar."); plAvisa(); return; }
  if (acao === "teste") { const ok = await plAvisa(true); if (ok) toast("Aviso enviado."); } }
try {
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#moreBtn")) { plInicia(); plBadge(); } }, true);   // o nome do operador pode ter mudado: reavalia se o item aparece
  if ($("mnPlantas")) $("mnPlantas").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } plAbrir(); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { plBadge(); plAvisa(); } });
  setInterval(() => { plBadge(); plAvisa(); }, 15 * 60 * 1000);   // cobre o celular que dormiu e o virar do dia
  setTimeout(() => { if (ehRenato()) { plInicia(); plBadge(); plAvisa(); } }, 2500);
} catch (e) { console.warn("plantas", e); }
// ---------- atalhos do ícone (segurar o ícone do app): ?acao=bipar | hoje ----------
$("acaoX").onclick = () => { acaoF = ""; render(); };
window.vmLogPerso = v => { try { if (ehRenatoReal()) return; logAtv("perso", "escolheu o visual " + ({ oled: "OLED minimal", cafe: "Café & cobre", cal: "Calendário da semana" }[v] || "Padrão")); } catch (e) {} };
const logModo = v => { try { if (ehRenatoReal()) return; logAtv("modo", "passou para o modo " + (v === "compacto" ? "Compacto" : v === "grade" ? "Grade" : "Normal")); } catch (e) {} };
window.addEventListener("vm-visao", e => { store.set(VSK, e.detail); render(); logModo(e.detail); });   // v891: Normal / Compacto em ⋮ → Personalização
$("novoBtn").onclick = () => { novoF = true; render(); window.scrollTo(0, 0); };
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-novochip]")) { novoF = true; render(); window.scrollTo(0, 0); } });   // v678: «Últimos» é um balão na própria barra de filtro   // «🆕 Últimos lançados»
$("novoBar").onclick = () => { novoF = false; render(); };   // v464: tocar em qualquer parte do balão volta ao normal (o botão «Ver tudo» faz o mesmo)
$("novoBar").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("novoBar").click(); } };
function acaoRoda(a) {
  if (a === "bipar") { $("fab").click(); }
  else if (a === "hoje") { if (curTab !== "Loja") tab("Loja"); acaoF = "hoje"; render(); window.scrollTo(0, 0); }
}
{ const a = new URLSearchParams(location.search).get("acao"); if (a) { try { history.replaceState(null, "", location.pathname); } catch (e) {} let n = 0; const t = setInterval(() => { n++; if (products.length || n > 12) { clearInterval(t); setTimeout(() => acaoRoda(a), 700); } }, 500); } }
$("mnGrupos").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } try { localStorage.setItem("validamais-grupos", gruposOn() ? "0" : "1"); } catch (e) {} render(); toast(gruposOn() ? "Agrupado por urgência." : "Lista inteira, só com as cores."); };
$("mnVis").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } visAbrir(); };

// entrada: ao abrir o app (sem repetir se foi há menos de 10 min) e ao voltar depois de 30 min fora; a tela de Atividade junta as do mesmo dia numa linha só
// v850: registra no histórico quando o app do usuário é atualizado: de qual versão para qual, e o que mudou
setTimeout(() => { try { const nv = String(window.APP_VERSION || "").split("-").pop(), ant = localStorage.getItem("validamais-ver-log"); if (!nv || ant === nv) return; localStorage.setItem("validamais-ver-log", nv);
  if (ant) { const n = Math.max(1, Math.min(5, (parseInt(nv, 10) || 0) - (parseInt(ant, 10) || 0))), nov = (window.UPDATES || []).slice(0, n).map(u => (u.itens || []).join("; ")).join(" • ");
    logAtv("versao", "v" + ant + " → v" + nv + (nov ? " · " + nov : "")); } } catch (e) {} }, 4000);
{ let fora = 0; const entra = () => { try { const u = Number(localStorage.getItem("validamais-ult-entrada") || 0); if (Date.now() - u < 10 * 60 * 1000) return; localStorage.setItem("validamais-ult-entrada", String(Date.now())); logAtv("entrou", "Abriu o app"); } catch (e) {} };
  setTimeout(entra, 2500);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") fora = Date.now(); else if (fora && Date.now() - fora > 30 * 60 * 1000) { fora = 0; try { localStorage.setItem("validamais-ult-entrada", "0"); } catch (e) {} entra(); } }); }
// ---------- reportar erro (qualquer pessoa envia; o Admin lê em "Atividade dos usuários → Erros") ----------
const errBuf = []; const errPush = m => { errBuf.unshift(String(m).slice(0, 160)); errBuf.length = Math.min(errBuf.length, 5); };
window.addEventListener("error", e => errPush(e.message || "erro")); window.addEventListener("unhandledrejection", e => errPush("promessa: " + ((e.reason && (e.reason.message || e.reason)) || "")));
function erroAbrir() {
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "erroModal"; let cat = "Outro";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Feedback"><div class="sheethead"><h2>💬 Feedback</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note">Conte o que aconteceu. O app já anexa a versão, a tela e o horário.</p>
    <div class="vspre" id="erCat" style="flex-wrap:wrap">${["Validades", "Cadastro", "Etiquetas", "Pesáveis", "Doação", "Outro"].map(c => `<button type="button" data-c="${c}" class="${c === cat ? "on" : ""}">${c}</button>`).join("")}</div>
    <textarea id="erTxt" rows="5" maxlength="500" placeholder="O que você estava fazendo e o que deu errado?" style="width:100%;box-sizing:border-box"></textarea>
    <p class="note" id="erN" style="text-align:right;margin:2px 0 8px">0/500</p>
    <div class="toolbar"><button class="primary big" type="button" id="erEnv">Enviar</button><button class="secondary" type="button" data-x>Cancelar</button></div></section>`;
  document.body.appendChild(bg);
  const q = x => bg.querySelector(x);
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); const c = e.target.closest("[data-c]"); if (c) { cat = c.dataset.c; bg.querySelectorAll("[data-c]").forEach(b => b.classList.toggle("on", b === c)); } };
  q("#erTxt").oninput = () => { q("#erN").textContent = q("#erTxt").value.length + "/500"; };
  q("#erEnv").onclick = () => {
    const txt = q("#erTxt").value.trim(); if (txt.length < 5) return toast("Descreva o problema em poucas palavras.");
    const ctx = `v${(window.APP_VERSION || "").split("-").pop()} · aba ${curTab} · ${innerWidth}x${innerHeight} · ${navigator.onLine ? "online" : "offline"}${errBuf.length ? " · erros: " + errBuf.join(" | ") : ""}`.slice(0, 600);
    try { const rec = { tipo: "atv", t: Date.now(), quem: myName().slice(0, 40), perfil: PERFIL || "", setor: SETOR || "", dev: myId, a: "erro", cat, txt: txt.slice(0, 500), ctx };
      if (db) V.addDoc(V.collection(db, "acessos"), rec).then(() => toast("Erro enviado. Obrigado!")).catch(e => { console.warn(e); toast("Não consegui enviar agora. Tente de novo mais tarde."); });
      else { const l = store.get(ATK, []); l.unshift(rec); store.set(ATK, l.slice(0, 300)); toast("Erro registrado neste aparelho (sem nuvem)."); } } catch (e) { console.warn(e); return toast("Não consegui enviar."); }
    bg.remove(); };
}
$("mnErro").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } erroAbrir(); };
const ATV_ICO = { release: "🚀", versao: "🔄", hist: "🕵️", modo: "👁‍🗨", perso: "🎨", filtro: "🔎", entrou: "🚪", cadastrou: "➕", editou: "✏️", retirou: "📦", devolveu: "↩️", removeu: "🗑️", "doação": "🎁", etiqueta: "🏷️", acessou: "👁️", importou: "📥", oferta: "🔥", foto: "🖼️", erro: "🐞" };
const ATV_VERBO = { release: "versão publicada", versao: "atualizou o app", hist: "abriu o histórico de ações", modo: "mudou o modo da lista", perso: "mudou a personalização", filtro: "usou o filtro", entrou: "entrou no app", cadastrou: "lançou uma validade", editou: "corrigiu um lançamento", retirou: "retirou da loja", devolveu: "devolveu à loja", removeu: "apagou da lista", "doação": "fez doação", etiqueta: "lançou etiqueta", acessou: "acessou", importou: "importou", oferta: "criou oferta", foto: "mudou a foto de um produto", erro: "reportou um erro" };
// v521: detalhe claro de cada ação (nome, validade com dias, quantidade, motivo) + foto do item
function atvItem(r) {
  if (r.ed) return `<small>${esc(r.txt || "")}</small>`;   // v862: texto editado pelo Admin
  const m = /^(.*?) · vence (\d{2})\/(\d{2})\/(\d{4})(?: · qtd (\d+))?(?: · (.+))?$/.exec(r.txt || "");
  if (!["cadastrou", "editou", "retirou", "devolveu"].includes(r.a) || !m) { const nm = /^(.*?) \(só da lista\)$/.exec(r.txt || ""); if (r.a === "removeu" && nm) return atvFoto(nm[1]) + `<div class="atvit"><strong>${esc(nm[1])}</strong></div>`; return r.txt && r.a !== "entrou" ? `<small>${esc(r.txt)}</small>` : ""; }
  const dt = new Date(+m[4], +m[3] - 1, +m[2]), hj = new Date(); hj.setHours(0, 0, 0, 0); const dd = Math.round((dt - hj) / 864e5);
  const quando = dd < 0 ? `venceu há ${-dd} ${-dd === 1 ? "dia" : "dias"}` : dd === 0 ? "vence hoje" : dd === 1 ? "vence amanhã" : `vence em ${dd} dias`;
  const det = [`validade ${m[2]}/${m[3]}/${m[4]} (${quando})`, m[5] ? `${m[5]} un.` : ""].filter(Boolean).join(" · "), mot = (r.a === "retirou" || r.a === "devolveu") && m[6] ? `<em class="atvmot">${esc(m[6])}</em>` : "";
  return atvFoto(m[1]) + `<div class="atvit"><strong>${esc(m[1])}</strong><small>${esc(det)}</small>${mot}</div>`;
}
function atvFoto(nome) { if (!iconesOn()) return ""; const d = fotoVal(fotoK(nome)); return `<span class="atvfoto">${d ? `<img src="${d}" alt="" decoding="async">` : ""}</span>`; }
const PVK = "validamais-atv-vis-per", ehPerAtv = r => r.setor === PER || r.perfil === PER;
// v861: o Admin escolhe quais tipos de ação os usuários enxergam no histórico (sh_cfg/histvis); o Admin sempre vê tudo
const HV_TIPOS = [["cadastrou", "➕ Lançou validade"], ["editou", "✏️ Corrigiu lançamento"], ["retirou", "📦 Retirou da loja"], ["devolveu", "↩️ Devolveu"], ["removeu", "🗑️ Apagou da lista"], ["doação", "🎁 Doação"], ["etiqueta", "🏷️ Etiqueta"], ["oferta", "🔥 Oferta"], ["foto", "🖼️ Foto"], ["importou", "📥 Importou"], ["entrou", "🚪 Entradas no app"], ["acessou", "👁️ Telas acessadas"], ["hist", "🕵️ Abriu o histórico"], ["modo", "👁‍🗨 Mudou o modo da lista"], ["perso", "🎨 Mudou a personalização"], ["release", "🚀 Versões publicadas"]];
let histOc = new Set(store.get("validamais-histoc", ["hist", "modo", "perso"])); if (!store.get("validamais-histoc-v2", 0)) { histOc.add("perso"); store.set("validamais-histoc-v2", 1); }
if (!store.get("validamais-histoc-v3", 0)) { histOc.add("filtro"); store.set("validamais-histoc-v3", 1); store.set("validamais-histoc", [...histOc]); }   // v975: «usou o filtro» só o Admin vê (como «modo» e «perso»)
const histOcSalva = () => { store.set("validamais-histoc", [...histOc]); if (db) V.setDoc(V.doc(db, "sh_cfg", "histvis"), { oc: [...histOc], v: 2, em: Date.now() }).catch(e => { console.warn(e); toast("Salvo só neste aparelho (a nuvem recusou)."); }); };
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "histvis"), sn => { if (sn.exists() && Array.isArray(sn.data().oc)) { histOc = new Set(sn.data().oc); if (sn.data().v !== 2) histOc.add("perso"); store.set("validamais-histoc", [...histOc]); if ($("atvModal") && window.__atvRedesenha) window.__atvRedesenha(); } }, e => console.warn(e)); } catch (e) {} }
let histRel = store.get("validamais-histrel", {});   // v864: Admin edita/apaga as linhas de versão publicada (sh_cfg/histrel)
const histRelSalva = () => { store.set("validamais-histrel", histRel); if (db) V.setDoc(V.doc(db, "sh_cfg", "histrel"), { m: histRel, em: Date.now() }).catch(e => { console.warn(e); toast("Salvo só neste aparelho (a nuvem recusou)."); }); };
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "histrel"), sn => { if (sn.exists() && sn.data().m) { histRel = sn.data().m; store.set("validamais-histrel", histRel); if ($("atvModal") && window.__atvRedesenha) window.__atvRedesenha(); } }, e => console.warn(e)); } catch (e) {} }
let atvUn = null;
function atvAbrir(soPer) {
  const adminV = PERFIL === "Admin" && ehRenatoReal(), podeEd = ehRenatoReal();   // v872: podeEd = você (Renato) mesmo no "ver como usuário": continua editando/apagando
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "atvModal"; const q0 = x => bg.querySelector(x);
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Atividade dos usuários"><div class="sheethead"><h2>${adminV ? "🕘 Histórico · " + SETOR + " · visão Admin" : podeEd ? "🕘 Histórico · " + SETOR + " · visão do usuário" : "🕘 Histórico · " + SETOR}</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
${adminV ? `<p class="note atvnota">👑 Visão Admin: você vê tudo, inclusive o que os usuários não veem. Toque numa linha com ✏️ para editar ou apagar.</p>` : podeEd ? `<p class="note atvnota">👁 Visão do usuário: é exatamente o que eles veem. Você ainda pode tocar numa linha com ✏️ para editar ou apagar.</p>` : ""}    <div class="atvf" id="atvF"></div><div id="atvSum" class="atvsum"></div><div id="atvL" class="atvl"><p class="note">Carregando…</p></div><button type="button" class="secondary atvcopia hidden" id="atvCopia">📋 Copiar histórico para colar no chat</button><button type="button" class="secondary atvcopia hidden" id="atvVis">⚙️ Escolher o que os usuários veem</button><button type="button" class="secondary atvlimpa" id="atvLimpa">🗑️ Limpar histórico</button></section>`;
  document.body.appendChild(bg);
  const visAnt = soPer && adminV ? Number(store.get(PVK, 0)) || 0 : 0; if (soPer && adminV) store.set(PVK, Date.now());
  let atvT = 0, atvPrim = false, ultL = [], dados = [], buscas = [], refs = [], filtro = soPer && adminV ? "@tudo" : "", pessoa = "", corte = store.get("validamais-atv-corte", null) || { t: 0, manter: false };
  const hm = t => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), dia = t => { const d = new Date(t), h = new Date(); h.setHours(0, 0, 0, 0); const ontem = new Date(h - 864e5); return d >= h ? "Hoje" : d >= ontem ? "Ontem" : d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" }); };
  const mantem = r => r.a === "erro" || (r.a === "retirou" && r.motivo);   // erros e retiradas com motivo
  const escondido = r => (r.t <= corte.t && !(corte.manter && mantem(r))) || (() => { const c = (corte.p || {})[r.quem]; return !!c && r.t <= c.t && !(c.manter && mantem(r)); })();
  const doSetor = r => !soPer || (r.setor || r.perfil) === SETOR;   // v854: o histórico de um setor só mostra gente (e ações) daquele setor
  let rowsAtv = [];
  const desenha = () => {
    const nomes = [...new Set(dados.filter(r => r.a !== "erro" && doSetor(r)).map(r => r.quem))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    bg.querySelector("#atvF").innerHTML = `<label class="atvp"><select id="atvPes" aria-label="Pessoa"><option value="">Todas as pessoas</option>${nomes.map(n => `<option value="${esc(n)}"${n === pessoa ? " selected" : ""}>${esc(semAdmin(n))}</option>`).join("")}</select></label><button type="button" class="atvmais${filtro === "@tudo" ? " on" : ""}" data-n="${filtro === "@tudo" ? "" : "@tudo"}" aria-pressed="${filtro === "@tudo"}">Entradas e telas</button>`;   // v493: básico — só ações; entradas e telas ficam atrás deste botão
    bg.querySelector("#atvLimpa").classList.toggle("hidden", !adminV); bg.querySelector("#atvCopia").classList.toggle("hidden", !adminV); bg.querySelector("#atvVis").classList.toggle("hidden", !adminV);
    if (!adminV) { const m = bg.querySelector(".atvmais"); if (m) m.remove(); }
    const l = dados.filter(r => r.a !== "erro" && (!soPer || ((r.setor || r.perfil) === SETOR && (adminV || (!histOc.has(r.a) && r.a !== "versao")))) && (adminV || !histOc.has(r.a)) && r.a !== "versao" && (filtro === "@tudo" || (r.a !== "acessou" && r.a !== "entrou")) && (!pessoa || r.quem === pessoa)).concat(pessoa || (!adminV && histOc.has("release")) ? [] : (window.UPDATES_H || []).filter(u => !(histRel[u.v] || {}).del).map(u => { const o = histRel[u.v] || {}; return { a: "release", t: new Date(u.t).getTime(), quem: "App", setor: SETOR, txt: o.txt || ("v" + u.v + " · " + (u.itens || []).join(" • ")), txt0: "v" + u.v + " · " + (u.itens || []).join(" • "), rot: o.rot || "", ed: !!o.txt, _rel: String(u.v) }; })).sort((a, b) => b.t - a.t), hj = new Date(); hj.setHours(0, 0, 0, 0); ultL = l;
    const res = {}; dados.filter(r => r.t >= hj && doSetor(r)).forEach(r => { const o = res[r.quem] || (res[r.quem] = { ent: 0, n: 0, ult: 0 }); if (r.a === "entrou") { if (!o.ent || r.t < o.ent) o.ent = r.t; } else o.n++; o.ult = Math.max(o.ult, r.t); });
    bg.querySelector("#atvSum").innerHTML = Object.keys(res).length ? "<b>Hoje</b>" + Object.entries(res).sort((x, y) => y[1].ult - x[1].ult).filter(([n]) => !pessoa || n === pessoa).map(([n, o]) => `<div><span>${esc(semAdmin(n))}</span><small>${o.ent ? hm(o.ent) + " – " : "até "}${hm(o.ult)}${o.n ? " · " + o.n + (o.n === 1 ? " ação" : " ações") : ""}</small></div>`).join("") : "";
    let ult = "";
    const gp = {}, l2 = [];   // máx. 150 linhas desenhadas; várias "entrou no app" da mesma pessoa no mesmo dia viram uma linha só
    l.forEach(r => { if (r.a !== "entrou") { l2.push(r); return; } const k = r.quem + "|" + dia(r.t), g = gp[k]; if (g) { g.n++; g.prim = Math.min(g.prim, r.t); } else { const c = { ...r, n: 1, prim: r.t }; gp[k] = c; l2.push(c); } });
    bg.querySelector("#atvL").innerHTML = l2.length ? (rowsAtv = l2.slice(0, 150)).map((r, ri) => { const d = dia(r.t), h = d !== ult ? `<div class="atvd">${esc(d)}</div>` : ""; ult = d;
      return h + `<div class="atvr a-${esc(r.a)}${podeEd && (r._ref || r._rel) ? " atved" : ""}${r.a === "entrou" ? " ent" : ""}${soPer && visAnt && r.a !== "release" && r.t > visAnt && semAdmin(r.quem) !== semAdmin(myName()) ? " atvnovo" : ""}" data-ri="${ri}"><time>${hm(r.t)}</time><div><b>${esc(semAdmin(r.quem))}</b> ${ATV_ICO[r.a] || "•"} ${esc(r.rot || ATV_VERBO[r.a] || r.a)}${podeEd && (r._ref || r._rel) ? ' <i class="atvlap" aria-hidden="true">✏️</i>' : ""}${r.n > 1 ? ` <small>${r.n}× no dia · 1ª às ${hm(r.prim)}</small>` : ""}${r.a === "erro" ? `<span class="atverr"><b>${esc(r.cat || "")}</b> ${esc(r.txt || "")}<small>${esc(r.ctx || "")}</small></span>` : `<div class="atvbox">${atvItem(r)}</div>`}</div></div>`; }).join("") : '<p class="note">Nenhuma ação registrada.</p>';
  };
  const fecha = () => { try { atvUn && atvUn(); } catch (e) {} atvUn = null; bg.remove(); };
  const editaLinha = r => {
    const m = document.createElement("div"); m.className = "modal"; m.style.zIndex = 9999;
    m.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Editar linha do histórico"><div class="sheethead"><h2>✏️ Editar linha</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note">${esc(r._rel ? "Versão publicada" : semAdmin(r.quem))} · ${hm(r.t)}. Mexe só na escrita; vale para todos que veem essa linha.</p><label class="note">Ação (ex.: "retirou da loja")</label><input type="text" id="edRot" maxlength="60" value="${esc(r.rot || ATV_VERBO[r.a] || r.a)}"><label class="note">Detalhe</label><textarea id="edTxt" rows="4" maxlength="420">${esc(r.txt || "")}</textarea><div class="row"><button type="button" id="edOk">Salvar</button><button type="button" class="secondary" id="edOrig">Voltar ao original</button></div><button type="button" class="secondary atvlimpa" id="edDel">🗑️ Apagar esta linha</button></section>`;
    document.body.appendChild(m); const g = x => m.querySelector(x), fim = () => m.remove();
    const grava = async (campos, local) => { try { if (r._rel) { if (campos.ed) histRel[r._rel] = { ...(histRel[r._rel] || {}), txt: campos.txt, rot: campos.rot }; else delete histRel[r._rel]; histRelSalva(); } else if (db) await V.setDoc(r._ref, campos, { merge: true }); Object.assign(r, local); const o = r._rel ? null : dados.find(x => x._ref === r._ref); if (o) Object.assign(o, local); desenha(); fim(); toast("Linha salva."); } catch (e) { console.warn(e); toast("Não consegui salvar na nuvem."); } };
    m.onclick = e => { if (e.target === m || e.target.closest("[data-x]")) fim(); };
    g("#edOk").onclick = () => { const rot = g("#edRot").value.trim().slice(0, 60), txt = g("#edTxt").value.trim().slice(0, 420), t0 = r.txt0 != null ? r.txt0 : (r.txt || ""); grava({ rot, txt, ed: true, txt0: t0 }, { rot, txt, ed: true, txt0: t0 }); };
    g("#edOrig").onclick = () => { const t0 = r.txt0 != null ? r.txt0 : (r.txt || ""); grava({ rot: "", txt: t0, ed: false }, { rot: "", txt: t0, ed: false }); };
    g("#edDel").onclick = async () => { const ok = await askConfirm({ icon: "🗑️", title: "Apagar esta linha?", subtitle: "Some do histórico de todos.", ok: "Apagar", cancel: "Cancelar" }); if (ok !== true) return; try { if (r._rel) { histRel[r._rel] = { ...(histRel[r._rel] || {}), del: true }; histRelSalva(); } else if (db) await V.deleteDoc(r._ref); dados = dados.filter(x => !x._ref || x._ref !== r._ref); desenha(); fim(); toast("Linha apagada."); } catch (e) { console.warn(e); toast("Não consegui apagar."); } };
  };
  bg.onclick = e => { if (podeEd && !e.target.closest("button,a,select,input,[data-promoate]")) { const ln = e.target.closest(".atvr.atved"); if (ln && rowsAtv[+ln.dataset.ri]) { editaLinha(rowsAtv[+ln.dataset.ri]); return; } } if (e.target === bg || e.target.closest("[data-x]")) fecha(); const b = e.target.closest("[data-n]"); if (b) { filtro = b.dataset.n; desenha(); } };
  bg.onchange = e => { if (e.target.id === "atvPes") { pessoa = e.target.value; desenha(); } };
  if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "atividade"), sn => { if (sn.exists()) { const d = sn.data() || {}, c = { t: Math.max(Number(d.t) || 0, corte.t), manter: (Number(d.t) || 0) >= corte.t ? !!d.manter : corte.manter, p: Object.assign({}, corte.p || {}) }; Object.keys(d.p || {}).forEach(n => { const x = d.p[n]; if (x && Number(x.t) > ((c.p[n] || {}).t || 0)) c.p[n] = { t: Number(x.t), manter: !!x.manter }; }); corte = c; store.set("validamais-atv-corte", c); dados = dados.filter(r => !escondido(r)); desenha(); } }, () => {}); } catch (e) { console.warn(e); } }
  window.__atvRedesenha = () => { try { desenha(); } catch (e) {} };
  q0("#atvVis").onclick = () => {
    const m = document.createElement("div"); m.className = "modal"; m.style.zIndex = 9999;
    m.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="O que os usuários veem"><div class="sheethead"><h2>⚙️ O que os usuários veem</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note">Marcado = aparece no histórico dos usuários. Desmarcado = só você, Admin, vê.</p>${HV_TIPOS.map(([k, n]) => `<label class="atvvl"><input type="checkbox" data-k="${esc(k)}"${histOc.has(k) ? "" : " checked"}> ${n}</label>`).join("")}</section>`;
    document.body.appendChild(m);
    m.onclick = e => { if (e.target === m || e.target.closest("[data-x]")) { m.remove(); return; } const c = e.target.closest("input[data-k]"); if (!c) return; if (c.checked) histOc.delete(c.dataset.k); else histOc.add(c.dataset.k); histOcSalva(); desenha(); };
  };
  q0("#atvCopia").onclick = async () => {   // v848: texto puro para o Admin colar no chat (respeita a pessoa escolhida)
    const f2 = n => String(n).padStart(2, "0"), dt = t => { const d = new Date(t); return f2(d.getDate()) + "/" + f2(d.getMonth() + 1) + " " + f2(d.getHours()) + ":" + f2(d.getMinutes()); };
    const L = ultL.slice().sort((a, b) => a.t - b.t), ext = r => Object.keys(r).filter(k => !["tipo", "t", "quem", "perfil", "setor", "dev", "a", "txt", "_ref", "n", "prim"].includes(k) && r[k] !== "" && r[k] != null && typeof r[k] !== "object").map(k => k + "=" + r[k]).join("; ");
    const txt = "HISTÓRICO ValidaMais — " + (pessoa ? semAdmin(pessoa) : "todas as pessoas") + (soPer ? " — setor " + SETOR : "") + " — " + L.length + " registros" + (L.length ? " (" + dt(L[0].t) + " a " + dt(L[L.length - 1].t) + ")" : "") + "\nformato: data hora | pessoa | setor | ação | detalhe\n" + L.map(r => [dt(r.t), semAdmin(r.quem), r.setor || r.perfil || "", ATV_VERBO[r.a] || r.a, (r.txt || "") + (ext(r) ? " [" + ext(r) + "]" : "")].join(" | ")).join("\n");
    let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) { try { const ta = document.createElement("textarea"); ta.value = txt; ta.style.cssText = "position:fixed;opacity:0;top:0"; document.body.appendChild(ta); ta.focus(); ta.select(); ok = document.execCommand("copy"); ta.remove(); } catch (e2) {} }
    toast(ok ? "Copiado: " + L.length + " registros. Cole no chat." : "Não consegui copiar."); };
  q0("#atvLimpa").onclick = async () => {
    const ok = await askConfirm({ icon: "🗑️", title: pessoa ? "Limpar histórico de " + semAdmin(pessoa) : "Limpar histórico", subtitle: "O que apagar?", motivos: ["Só entradas e ações", "Tudo, até erros"], motivo: "Só entradas e ações", ok: "Limpar", cancel: "Cancelar" }); if (ok !== true) return;
    const tudo = window.vmMotivo === "Tudo, até erros", agora = Date.now(); let falhou = 0, n = 0;
    if (!db) { const l = store.get(ATK, []); const rest = l.filter(r => (pessoa && r.quem !== pessoa) || (!tudo && mantem(r))); store.set(ATK, rest); dados = rest; desenha(); return toast("Histórico limpo."); }
    const alvo = dados.filter(r => r._ref && (!pessoa || r.quem === pessoa) && (tudo || !mantem(r)));
    if (pessoa) { corte = { ...corte, p: { ...(corte.p || {}), [pessoa]: { t: agora, manter: !tudo } } }; V.setDoc(V.doc(db, "sh_cfg", "atividade"), { p: { [pessoa]: { t: agora, manter: !tudo } } }, { merge: true }).catch(e => console.warn(e)); }
    else { corte = { t: agora, manter: !tudo, p: {} }; V.setDoc(V.doc(db, "sh_cfg", "atividade"), { t: agora, manter: !tudo, p: {} }).catch(e => console.warn(e)); }
    store.set("validamais-atv-corte", corte); dados = dados.filter(r => !escondido(r)); desenha(); toast(pessoa ? "Histórico de " + semAdmin(pessoa) + " limpo." : "Histórico limpo.");   // some na hora; apagar de verdade acontece depois, em segundo plano
    (async () => { for (let i = 0; i < alvo.length; i += 25) await Promise.all(alvo.slice(i, i + 25).map(r => V.deleteDoc(r._ref).catch(e => { console.warn("limpar", e && e.code); }))); })();
  };
  if (db) { try { atvUn = V.onSnapshot(V.query(V.collection(db, "acessos"), V.orderBy("t", "desc"), V.limit(800)), sn => { try { const corte60 = Date.now() - 60 * 864e5; sn.docs.filter(d => { const x = d.data() || {}; return x.tipo === "atv" && Number(x.t) < corte60; }).slice(0, 20).forEach(d => V.deleteDoc(d.ref).catch(() => {})); } catch (e) {}
    refs = sn.docs.filter(d => (d.data() || {}).tipo === "atv" && d.data().t); dados = refs.map(d => ({ ...d.data(), _ref: d.ref })).filter(r => !escondido(r)); clearTimeout(atvT); atvT = setTimeout(desenha, dados.length > 0 && !atvPrim ? 0 : 200); atvPrim = true; }, e => { console.warn(e); bg.querySelector("#atvL").innerHTML = '<p class="note">Não consegui ler o histórico na nuvem (confira se as regras permitem ler «acessos»).</p>'; }); } catch (e) { console.warn(e); } }
  else { dados = store.get(ATK, []); desenha(); }
}
$("mnAtvPer").onclick = () => { if (!ehRenatoReal()) logAtv("hist", "abriu o histórico de ações (" + SETOR + ")"); if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } atvAbrir(true); const b = $("mnAtvPerN"); if (b) b.classList.add("hidden"); };
// v835: Admin no setor Perecíveis: item «Histórico de todas as ações» no ⋮ + aviso de ações novas dos usuários desde a última vez que abriu
let atvPerUn = null, atvPerToast = false;
function atvPerAtualiza() {
  $("mnAtvPer").classList.remove("hidden"); { const sp = $("mnAtvPer").querySelector("span"); if (sp) sp.textContent = "Histórico"; const a0 = $("mnAtv"); if (a0) a0.classList.add("hidden"); } const mostra = PERFIL === "Admin" && ehRenatoReal();
  if (!mostra) { if (atvPerUn) { try { atvPerUn(); } catch (e) {} atvPerUn = null; } return; }
  if (!db || atvPerUn) return;
  try { atvPerUn = V.onSnapshot(V.query(V.collection(db, "acessos"), V.orderBy("t", "desc"), V.limit(120)), sn => {
    const vis = Number(store.get(PVK, 0)) || 0, eu = semAdmin(myName()); if (!vis) { store.set(PVK, Date.now()); return; }
    const n = sn.docs.map(d => d.data() || {}).filter(x => x.tipo === "atv" && Number(x.t) > vis && x.a !== "entrou" && x.a !== "acessou" && x.a !== "erro" && x.a !== "versao" && semAdmin(x.quem) !== eu).length;
    { const vk = Number(store.get("validamais-ver-vis", 0)) || 0, nv = sn.docs.map(d => d.data() || {}).filter(x => x.tipo === "atv" && x.a === "versao" && Number(x.t) > (vk || vis) && semAdmin(x.quem) !== eu).sort((a, b) => a.t - b.t); if (nv.length) { store.set("validamais-ver-vis", Number(nv[nv.length - 1].t)); toast(nv.slice(-3).map(x => "📲 " + (x.quem || "Alguém") + " atualizou o app (" + String(x.txt || "").split(" · ")[0] + ")").join("  ")); } else if (!vk) store.set("validamais-ver-vis", Date.now()); }
    const b = $("mnAtvPerN"); if (b) { b.textContent = n > 99 ? "99+" : String(n); b.classList.toggle("hidden", !n || !!$("atvModal")); } }, e => console.warn(e)); } catch (e) { console.warn(e); } }
setTimeout(atvPerAtualiza, 1500);
$("mnAcoes").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } atvAbrir(); };
// v946: item de novidade começando por «Fiscal:», «FLV:» ou «Perecíveis:» só aparece para esse setor (Admin vê tudo)
function itemSetorOk(t) { const m = /^(?:•\s*)?(Fiscal|FLV|Perecíveis):/.exec(String(t).trim()); return !m || PERFIL === "Admin" || m[1] === SETOR; }
$("mnUpd").onclick = () => {   // v920: histórico das atualizações (data/updates.json) — Fiscal
  if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); }
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "updModal"; const L = (window.UPDATES || []).slice(0, 40);
  const dt = t => { const d = new Date(t); return t && !isNaN(d) ? d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""; };
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Histórico das atualizações"><div class="sheethead"><h2>📜 Atualizações</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note">Versão atual: ${esc($("appVer").textContent)}</p>${L.length ? L.map(u => `<div class="updit">${dt(u.t) ? `<small class="note">${esc(dt(u.t))}</small>` : ""}<ul>${(u.itens || []).filter(itemSetorOk).map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("") : '<p class="empty">Sem registros.</p>'}</section>`;
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); }; document.body.appendChild(bg); };
$("mnAtv").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } atvAbrir(); };
// ---------- notificações de vencimento (cada pessoa liga e escolhe quantos dias antes quer ser avisada) ----------
const NTK = "validamais-notif";
const NOTIF_DIAS_PER = 3;   // Perecíveis: avisa o que vence em até 3 dias (e o que já venceu)
const NOTIF_HORA = 8;   // avisa todos os dias (seg a dom) a partir das 08h
const notifSuporte = () => "Notification" in window && "serviceWorker" in navigator;
const notifCfg = () => { const c = store.get(NTK, null) || {}; if (PERFIL === PER) return { on: true, dias: NOTIF_DIAS_PER, setores: [PER], ultimo: c.ultimo || "" };   // Perecíveis: aviso obrigatório, sem opções (sempre ligado, 3 dias, 08h)
  return { on: !!c.on, dias: Number(c.dias) > 0 ? Number(c.dias) : (PERFIL === PER ? 7 : 2), setores: c.setores || (PERFIL === PER ? [PER] : PERFIL === "FLV" ? ["FLV"] : ["FLV", PER]), ultimo: c.ultimo || "" }; };
const diaKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
async function notifGravaCache(c) {   // o service worker lê esta cópia para avisar com o app fechado
  try { const ch = await caches.open("vm-cfg"); await ch.put("vm-cfg.json", new Response(JSON.stringify({ on: c.on, dias: c.dias, setores: c.setores, ultimo: c.ultimo, pid: fb.projectId || "", key: fb.apiKey || "" }), { headers: { "content-type": "application/json" } })); } catch (e) { console.warn(e); }
}
async function notifSalva(c) {
  c = { ...c, on: false };   // v693: sempre desligada
  store.set(NTK, c); await notifGravaCache(c);
  try { const reg = await navigator.serviceWorker.ready;
    if (reg.periodicSync) { if (c.on) await reg.periodicSync.register("vm-venc", { minInterval: 3600 * 1000 }); else await reg.periodicSync.unregister("vm-venc"); } } catch (e) { console.warn(e); }
}
function notifLista(c) {   // [{name, dl}] dos produtos que pedem aviso, do mais urgente ao menos
  const out = [], vistos = new Set();
  (db ? rawAll : products.concat(outros)).forEach(p => { if (!p || !p.name || p.retirado || p.lixo || !/^\d{4}-\d\d-\d\d$/.test(p.expiry || "")) return;
    if (!c.setores.includes(p.category === PER ? PER : "FLV")) return; const dl = daysLeft(p.expiry); if (dl === null || dl > c.dias) return;
    const k = norm(p.name) + "|" + p.expiry; if (vistos.has(k)) return; vistos.add(k); out.push({ name: p.name, dl }); });
  return out.sort((a, b) => a.dl - b.dl || a.name.localeCompare(b.name, "pt-BR"));
}
function notifTexto(l, dias) {
  const n = (f) => l.filter(f).length, ven = n(x => x.dl < 0), hoje = n(x => x.dl === 0), prox = n(x => x.dl > 0);
  const total = l.length, plural = total > 1;
  const titulo = ven === total ? `${total} produto${plural ? "s" : ""} vencido${plural ? "s" : ""}` : `${total} produto${plural ? "s" : ""} para vencer`;
  const partes = [];
  if (ven) partes.push(`${ven} vencido${ven > 1 ? "s" : ""}`);
  if (hoje) partes.push(`${hoje} ${hoje > 1 ? "vencem" : "vence"} hoje`);
  if (prox) partes.push(`${prox} em até ${dias} dia${dias > 1 ? "s" : ""}`);
  const resumo = partes.length > 1 ? partes.join(" · ") : "";
  const itens = l.slice(0, 3).map(x => `${x.name.length > 32 ? x.name.slice(0, 31) + "…" : x.name} — ${when(x.dl).toLowerCase()}`);
  const resto = total > 3 ? `+ ${total - 3} produto${total - 3 > 1 ? "s" : ""}` : "";
  return { title: titulo, body: [resumo, ...itens, resto].filter(Boolean).join("\n") };
}
async function notifVerifica(forcar) {   // v693: notificação de validade DESLIGADA (não avisa nem vibra ao abrir o app)
  if (!forcar || true) return false;
  try { const c = notifCfg(); if (!notifSuporte() || Notification.permission !== "granted" || (!c.on && !forcar)) return false; if (!forcar && (new Date().getHours() < NOTIF_HORA || c.ultimo === diaKey() || !(db ? window.__hReady : true))) return false;
    const l = notifLista(c); if (!l.length) { if (forcar) toast("Nenhum produto dentro do prazo escolhido. Está tudo em dia."); return false; }
    const t = notifTexto(l, c.dias), reg = await navigator.serviceWorker.ready;
    await reg.showNotification(t.title, { body: t.body, tag: "vm-venc", icon: "icon-192.png", badge: "icon-192.png", data: { url: "./" } });
    if (!forcar) { c.ultimo = diaKey(); await notifSalva(c); } return true; } catch (e) { console.warn(e); return false; }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") notifVerifica(); });
// app aberto antes das 08h: dispara na hora certa; depois confere de novo a cada 15 min (cobre o celular que dormiu)
function notifAgenda() { const n = new Date(), alvo = new Date(n.getFullYear(), n.getMonth(), n.getDate(), NOTIF_HORA, 0, 5); if (alvo > n) setTimeout(() => { notifVerifica(); notifAgenda(); }, alvo - n); else setTimeout(() => { notifVerifica(); notifAgenda(); }, 15 * 60 * 1000); }
notifAgenda();
// v693: limpa o que já estava ligado nos aparelhos (aviso em segundo plano e cópia lida pelo service worker)
try { store.set(NTK, { on: false }); notifGravaCache({ on: false }); if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.periodicSync && r.periodicSync.unregister("vm-venc")).catch(() => {}); } catch (e) {}
// Perecíveis: ao abrir o app o navegador pede a permissão (uma vez por abertura) e o aviso diário das 08h fica ligado, sem opção de desligar
async function notifPerObrig(gesto) {
  return;   // v693: não pede mais permissão nem liga o aviso diário
  try { if (PERFIL !== PER || !notifSuporte()) return;
    if (Notification.permission === "default" && (gesto || !sessionStorage.getItem("vm-notif-pedido"))) {
      sessionStorage.setItem("vm-notif-pedido", "1");
      try { await Notification.requestPermission(); } catch (e) { console.warn(e); }
      if (Notification.permission === "default" && !gesto) {   // o navegador (ex.: iPhone) só pergunta depois de um toque: pergunta no primeiro toque
        const um = () => { document.removeEventListener("pointerup", um, true); notifPerObrig(true); }; document.addEventListener("pointerup", um, true); } }
    if (Notification.permission === "granted") { await notifSalva(notifCfg()); notifVerifica(); } } catch (e) { console.warn(e); }
}
setTimeout(notifPerObrig, 1500);
function notifAbrirPer() {
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "notifModal";
  const sup = notifSuporte(), perm = sup ? Notification.permission : "unsupported";
  const est = !sup ? "Este navegador não permite notificações." : perm === "granted" ? "✓ Ativado neste aparelho." : perm === "denied" ? "As notificações estão bloqueadas. Libere nas configurações do celular (Configurações → Apps → Valida+/Chrome → Notificações)." : "Falta permitir as notificações neste aparelho.";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Notificações"><div class="sheethead"><h2>🔔 Aviso diário</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note" id="nfEst">${esc(est)}</p>
    <p class="note"><b>Todos os dias, às 08h</b>, o app avisa os produtos dos Perecíveis que vencem em até <b>${NOTIF_DIAS_PER} dias</b> (e os já vencidos). Este aviso é obrigatório neste perfil.</p>
    ${sup && perm === "default" ? '<button type="button" class="primary big" id="nfPerm">Permitir notificações</button>' : ""}
    <button type="button" class="secondary big" id="nfTeste" style="margin-top:8px" ${!sup || perm !== "granted" ? "disabled" : ""}>Testar agora</button>
    <p class="note" style="margin-top:12px">No <b>Android</b>, com o app instalado na tela inicial, o aviso chega mesmo com o app fechado (o horário exato quem decide é o Android, então pode chegar alguns minutos ou horas depois das 08h). No <b>iPhone</b> o aviso aparece quando você abre o app depois das 08h.</p></section>`;
  document.body.appendChild(bg);
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); };
  const pm = bg.querySelector("#nfPerm"); if (pm) pm.onclick = async () => { await notifPerObrig(true); bg.remove(); notifAbrirPer(); };
  bg.querySelector("#nfTeste").onclick = async () => { const ok = await notifVerifica(true); if (ok) toast("Notificação enviada. Veja a barra do celular."); };
}
function notifAbrir() {
  if (PERFIL === PER) return notifAbrirPer();
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "notifModal";
  const sup = notifSuporte(), perm = sup ? Notification.permission : "unsupported", c = notifCfg(), admin = PERFIL === "Admin";
  const opc = [1, 2, 3, 5, 7, 10, 15, 20, 30], estado = !sup ? "Este navegador não permite notificações." : perm === "denied" ? "As notificações estão bloqueadas para o app. Libere nas configurações do celular (Configurações → Apps → Valida+/Chrome → Notificações)." : c.on && perm === "granted" ? "Ativadas neste aparelho." : "Desativadas.";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Notificações"><div class="sheethead"><h2>🔔 Notificações</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div>
    <p class="note" id="nfEst">${esc(estado)}</p>
    <label class="nfrow"><span><b>Avisar sobre vencimentos</b><small>Todos os dias, de segunda a domingo, às 08h</small></span><input type="checkbox" id="nfOn" ${c.on && perm === "granted" ? "checked" : ""} ${!sup || perm === "denied" ? "disabled" : ""}></label>
    <label class="nfrow"><span><b>Avisar quando faltar até</b><small>Você escolhe o prazo</small></span><select id="nfDias">${opc.concat(opc.includes(c.dias) ? [] : [c.dias]).sort((a, b) => a - b).map(d => `<option value="${d}" ${d === c.dias ? "selected" : ""}>${d} dia${d > 1 ? "s" : ""}</option>`).join("")}</select></label>
    ${admin ? `<label class="nfrow"><span><b>Setores</b><small>Só você, Admin, escolhe</small></span><select id="nfSet"><option value="both" ${c.setores.length > 1 ? "selected" : ""}>FLV e Perecíveis</option><option value="FLV" ${c.setores.length === 1 && c.setores[0] === "FLV" ? "selected" : ""}>Só FLV</option><option value="PER" ${c.setores.length === 1 && c.setores[0] === PER ? "selected" : ""}>Só Perecíveis</option></select></label>` : ""}
    <button type="button" class="primary big" id="nfTeste" style="margin-top:8px" ${!sup || perm === "denied" ? "disabled" : ""}>Testar agora</button>
    <p class="note" style="margin-top:12px">Como funciona: no <b>Android</b>, com o app instalado na tela inicial, o aviso chega mesmo com o app fechado (o aviso sai a partir das 08h; o horário exato quem decide é o Android, então pode chegar alguns minutos ou horas depois). No <b>iPhone</b> o aviso aparece quando você abre o app depois das 08h. Vale por aparelho: cada pessoa configura o seu.</p></section>`;
  document.body.appendChild(bg);
  const le = () => { const v = bg.querySelector("#nfSet") ? bg.querySelector("#nfSet").value : null; return { on: bg.querySelector("#nfOn").checked, dias: Number(bg.querySelector("#nfDias").value), setores: v === "FLV" ? ["FLV"] : v === "PER" ? [PER] : v === "both" ? ["FLV", PER] : c.setores, ultimo: "" }; };
  const salva = async () => { await notifSalva(le()); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) bg.remove(); };
  bg.querySelector("#nfOn").onchange = async e => { if (e.target.checked && Notification.permission !== "granted") { const r = await Notification.requestPermission(); if (r !== "granted") { e.target.checked = false; bg.querySelector("#nfEst").textContent = "Sem permissão, as notificações não podem ser ativadas."; if (r === "denied") e.target.disabled = true; return; } }
    await salva(); bg.querySelector("#nfEst").textContent = e.target.checked ? "Ativadas neste aparelho." : "Desativadas."; if (e.target.checked) toast("Notificações ativadas."); };
  bg.querySelector("#nfDias").onchange = salva; if (bg.querySelector("#nfSet")) bg.querySelector("#nfSet").onchange = salva;
  bg.querySelector("#nfTeste").onclick = async () => { if (Notification.permission !== "granted") { const r = await Notification.requestPermission(); if (r !== "granted") return toast("Sem permissão para notificar."); }
    const c2 = le(); store.set(NTK, { ...c2, on: bg.querySelector("#nfOn").checked }); const ok = await notifVerifica(true); if (ok) toast("Notificação enviada. Veja a barra do celular."); };
}
$("mnNotif").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } notifAbrir(); };
const mnFecha = () => { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); };
// ---------- v974: Filtrar (menu ⋮): vence em / lançado / quantidade / outros, combináveis; favoritos por setor (compartilhados em sh_cfg/filtros-fav) ----------
function fmVs(f) { return f.v ? String(f.v).split(",").filter(Boolean) : []; }
function fmVsSet(a) { a = [...new Set(a)].sort((x, y) => (x === "x" ? -1 : y === "x" ? 1 : Number(x) - Number(y))); if (a.length) fmF.v = a.join(","); else delete fmF.v; }
function fmAtivo() { return Object.keys(fmF).some(k => fmF[k]); }
function fmOk(p) {
  if (!fmAtivo()) return true;
  const dl = daysLeft(p.expiry), v = fmF.v;
  if (v && !fmVs(fmF).some(n => n === "x" ? (dl !== null && dl < 0) : dl === Number(n))) return false;   // v977/v978: só os dias escolhidos (podem ser vários)
  if (fmF.l) { const t = lancMs(p), d0 = new Date(); d0.setHours(0, 0, 0, 0); const h = d0.getTime(), dia = 86400000; if (!(t > 0)) return false;
    if (fmF.l[0] === "d" && t < h - (Math.max(1, Number(fmF.l.slice(1))) - 1) * dia) return false; if (fmF.l === "h" && t < h) return false; if (fmF.l === "o" && !(t >= h - dia && t < h)) return false; if (fmF.l === "s" && t < h - 6 * dia) return false; }
  if (fmF.q) { const n = Number(String(p.quantity).replace(",", ".")); if (!isFinite(n)) return false; if (fmF.q === "b" && n > (Number(fmF.qn) || FM_BAIXA)) return false; if (fmF.q === "a" && n < (Number(fmF.qn) || FM_ALTA)) return false; }
  if (fmF.m && norm(p.por || "") !== norm(myName())) return false;
  if (fmF.f && fotoDe(p)) return false;
  if (fmF.c && (p.barcode || p.codigo_balanca || p.codigo_doacao)) return false;
  return true;
}
function fmRotulo(f) { const r = []; FM_G.forEach(g => { const o = g.o.find(x => x[0] === f[g.k]); if (o) r.push(g.k === "v" ? "" : g.k === "l" ? "Lançado " + o[1].toLowerCase() : "Qtd " + (f.qn ? (o[0] === "b" ? "até " : "de ") + f.qn + (o[0] === "b" ? "" : " ou mais") : o[1].split(" (")[0].toLowerCase())); });
  { const vs = fmVs(f); if (vs.length === 1 && vs[0] === "x") r.push("Vencidos"); else if (vs.length === 1 && vs[0] === "0") r.push("Vence hoje"); else if (vs.length) r.push("Vence em " + vs.map(n => n === "x" ? "vencidos" : n === "0" ? "hoje" : n + " dias").join(" ou ")); } if (f.l && !FM_G[1].o.some(x => x[0] === f.l)) r.push(f.l.slice(1) === "1" ? "Lançado hoje" : "Lançado nos últimos " + f.l.slice(1) + " dias"); FM_B.forEach(b => { if (f[b[0]]) r.push(b[1]); }); return r.filter(Boolean).join(" + "); }
function fmIgual(a, b) { return ["v", "l", "q", "qn", "m", "f", "c"].every(k => (a[k] || "") === (b[k] || "")); }
function fmLog(t) { try { if (!ehRenatoReal() && t) logAtv("filtro", t); } catch (e) {} }
function fmPergunta(k, v) {   // v975: segurar um botão = digitar outro valor
  const T = { v: ["Vence em quantos dias?", "dias", 365], l: ["Lançado nos últimos quantos dias? (1 = hoje)", "dias", 90], q: [v === "a" ? "Quantidade alta: a partir de quantas unidades?" : "Quantidade baixa: até quantas unidades?", "un", 100000] }[k];
  const bg = document.createElement("div"); bg.className = "askbg"; bg.style.zIndex = 400;
  bg.innerHTML = `<div class="ask" style="text-align:left"><h3 style="margin:0 0 8px">${esc(T[0])}</h3><input type="text" id="fmIn" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" placeholder="Número" style="width:100%;font-size:22px;text-align:center"><p class="note" id="fmErr" style="color:#f08a8a;min-height:18px;margin:6px 0 0"></p><div class="arow"><button type="button" class="secondary" data-c="1">Cancelar</button><button type="button" class="ok" data-o="1">Usar</button></div></div>`;
  const fecha = () => bg.remove(), usa = () => { const n = Math.round(Number(String(bg.querySelector("#fmIn").value).replace(",", "."))); if (!isFinite(n) || n < (k === "v" ? 0 : 1) || n > T[2]) { bg.querySelector("#fmErr").textContent = "Digite um número de " + (k === "v" ? 0 : 1) + " a " + T[2] + "."; return; }
    if (k === "v") fmVsSet(fmVs(fmF).concat(String(n))); else if (k === "l") fmF.l = "d" + n; else { fmF.q = v === "a" ? "a" : "b"; fmF.qn = n; }
    fmUsou = "1"; fecha(); render(); if (fmSheet && fmSheet.isConnected) fmSheetPinta(); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-c]")) return fecha(); if (e.target.closest("[data-o]")) usa(); };
  bg.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); usa(); } };
  document.body.appendChild(bg); setTimeout(() => bg.querySelector("#fmIn").focus(), 50);
}
function fmFavs() { return fmFav[SETOR] || []; }
function fmFavSalva() { store.set(FM_K, fmFav); if (db) V.setDoc(V.doc(db, "sh_cfg", "filtros-fav"), { m: fmFav, em: Date.now(), por: myName().slice(0, 40) }).catch(e => { console.warn(e); toast("Não consegui salvar na nuvem (" + ((e && e.code) || "erro") + ")."); }); }
function fmInicia() { if (fmOuve || !db) return; fmOuve = true; try { V.onSnapshot(V.doc(db, "sh_cfg", "filtros-fav"), sn => { if (sn.exists() && sn.data().m) { fmFav = sn.data().m; store.set(FM_K, fmFav); fmBarra(); if (fmSheet && fmSheet.isConnected) fmSheetPinta(); } }, e => console.warn("filtros-fav", e)); } catch (e) { console.warn(e); } }
function fmBarra() {
  fmInicia(); const L = $("list"); if (!L || !L.parentNode) return; let b = $("fmBar");
  if (!b) { b = document.createElement("div"); b.id = "fmBar"; L.parentNode.insertBefore(b, L); b.onclick = e => { if (e.target.closest("[data-fmx]")) { fmF = {}; render(); return; } const f = e.target.closest("[data-fmfav]"); if (f) { const x = fmFavs()[+f.dataset.fmfav]; if (x) { fmF = { ...x.f }; fmLog("usou favorito «" + x.n + "»"); render(); } } }; }
  const fav = fmFavs(), na = fmAtivo();
  b.hidden = curTab !== "Loja" || !(na || fav.length);
  b.innerHTML = na ? `<button type="button" class="fmchip on" data-fmx="1">Filtro: ${esc(fmRotulo(fmF))} <i>✕</i></button>` : fav.map((x, i) => `<button type="button" class="fmchip" data-fmfav="${i}">★ ${esc(x.n)}</button>`).join("");
}
function fmSheetPinta() {
  const bg = fmSheet, y = bg.querySelector(".sheet") ? bg.querySelector(".sheet").scrollTop : 0, fav = fmFavs(), jaFav = fav.some(x => fmIgual(x.f, fmF));
  const on = (k, v) => k === "v" ? fmVs(fmF).includes(v) : fmF[k] === v, btn = (k, v, t) => `<button type="button" class="fmopt${on(k, v) ? " on" : ""}" data-fk="${k}" data-fv="${v}" aria-pressed="${on(k, v)}">${esc(t)}</button>`;
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Filtrar"><div class="sheethead"><h2>Filtrar</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note">Setor <b>${esc(SETOR)}</b> · escolha um ou mais; vale na tela de validades. <b>Segure um botão</b> de «Vence em», «Lançado» ou «Quantidade» para digitar outro valor.</p>` +
    FM_G.map(g => { const ex = g.k === "v" ? fmVs(fmF).filter(n => !g.o.some(x => x[0] === n)).map(n => btn("v", n, n + " dias")).join("") : g.k === "l" && fmF.l && !g.o.some(x => x[0] === fmF.l) ? btn("l", fmF.l, "Últimos " + fmF.l.slice(1) + " dias") : "";
      return `<div class="fmg"><div class="fmt">${g.t}</div><div class="fmrow">${g.o.map(o => g.k === "q" && fmF.q === o[0] && fmF.qn ? btn("q", o[0], o[0] === "b" ? "Baixa (até " + fmF.qn + ")" : "Alta (" + fmF.qn + " ou mais)") : btn(g.k, o[0], o[1])).join("")}${ex}</div></div>`; }).join("") +
    `<div class="fmg"><div class="fmt">Outros</div><div class="fmrow">${FM_B.map(o => btn(o[0], "1", o[1])).join("")}</div></div>` +
    (fav.length ? `<div class="fmg"><div class="fmt">Favoritos deste setor</div><div class="fmrow">${fav.map((x, i) => `<span class="fmfv"><button type="button" class="fmopt" data-fmusa="${i}">★ ${esc(x.n)}</button><button type="button" class="fmdel" data-fmdel="${i}" aria-label="Remover favorito">✕</button></span>`).join("")}</div></div>` : "") +
    `<div class="fmact"><button type="button" class="secondary" data-fmlimpa="1">Limpar</button>${fmAtivo() && !jaFav ? `<button type="button" class="secondary" data-fmfavsalva="1">☆ Salvar como favorito</button>` : ""}<button type="button" class="primary" data-x>Ver lista</button></div></section>`;
  bg.querySelector(".sheet").scrollTop = y;
}
function fmAbrir() {
  fmInicia(); const bg = document.createElement("div"); bg.className = "modal"; bg.id = "fmModal"; fmSheet = bg;
  let lpT = 0, lpX = 0, lpY = 0, lpFeito = false;
  bg.addEventListener("pointerdown", e => { const o = e.target.closest("[data-fk]"); lpFeito = false; clearTimeout(lpT); if (!o || !["v", "l", "q"].includes(o.dataset.fk)) return; lpX = e.clientX; lpY = e.clientY;
    lpT = setTimeout(() => { lpFeito = true; try { navigator.vibrate && navigator.vibrate(15); } catch (er) {} fmPergunta(o.dataset.fk, o.dataset.fv); }, 550); });
  const lpCancela = () => clearTimeout(lpT);
  bg.addEventListener("pointermove", e => { if (Math.abs(e.clientX - lpX) > 10 || Math.abs(e.clientY - lpY) > 10) lpCancela(); });
  bg.addEventListener("pointerup", lpCancela); bg.addEventListener("pointercancel", lpCancela); bg.addEventListener("contextmenu", e => { if (e.target.closest("[data-fk]")) e.preventDefault(); });
  bg.addEventListener("click", e => { if (lpFeito && e.target.closest("[data-fk]")) { e.stopImmediatePropagation(); e.preventDefault(); lpFeito = false; } }, true);
  bg.onclick = e => {
    if (e.target === bg || e.target.closest("[data-x]")) { bg.remove(); fmSheet = null; if (fmUsou) { fmLog(fmAtivo() ? fmRotulo(fmF) : "limpou o filtro"); fmUsou = ""; } return; }
    const o = e.target.closest("[data-fk]"); if (o) { const k = o.dataset.fk, v = o.dataset.fv; if (k === "v") { const a = fmVs(fmF), i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); fmVsSet(a); } else if (fmF[k] === v) { delete fmF[k]; if (k === "q") delete fmF.qn; } else { fmF[k] = v; if (k === "q") delete fmF.qn; } fmUsou = "abriu o Filtrar"; render(); fmSheetPinta(); return; }
    if (e.target.closest("[data-fmlimpa]")) { fmF = {}; render(); fmSheetPinta(); return; }
    if (e.target.closest("[data-fmfavsalva]")) { const l = fmFavs().slice(); l.push({ n: fmRotulo(fmF).slice(0, 60), f: { ...fmF } }); fmFav[SETOR] = l; fmFavSalva(); toast("Favorito salvo."); fmLog("salvou favorito «" + fmRotulo(fmF) + "»"); fmBarra(); fmSheetPinta(); return; }
    const u = e.target.closest("[data-fmusa]"); if (u) { const x = fmFavs()[+u.dataset.fmusa]; if (x) { fmF = { ...x.f }; render(); fmSheetPinta(); } return; }
    const d = e.target.closest("[data-fmdel]"); if (d) { const l = fmFavs().slice(); l.splice(+d.dataset.fmdel, 1); fmFav[SETOR] = l; fmFavSalva(); fmBarra(); fmSheetPinta(); }
  };
  fmSheetPinta(); document.body.appendChild(bg);
}
$("mnFiltro").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } go("Loja"); fmAbrir(); };
$("mnSaude").onclick = () => { if ($("moreMenu")) { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } saudeAbrir(); };
const tabInicial = () => SETOR === FIS ? "Cadastros" : SETOR === PER ? "Loja" : "Doacao";
function trocaSetor(alvo) {   // troca FLV / Perecíveis / Fiscal sem recarregar a página
  if (alvo === SETOR || ![ "FLV", PER, FIS ].includes(alvo)) return;
  const adminReal = PERFIL_REAL === "Admin" && ehRenatoReal();
  if (!adminReal && alvo !== PERFIL) return;   // só o Admin troca de setor
  if (VER_COMO) {   // v928: nunca mistura perfil simulado com setor novo — volta ao Admin de verdade
    try { localStorage.removeItem(VER_K); } catch (e) {}
    VER_COMO = null; PERFIL = "Admin";
    const fx = $("verComoFaixa"); if (fx) fx.remove();
    const vb = $("mnVerComo"); if (vb) { const sp = vb.querySelector("span"); if (sp) sp.textContent = "Ver como usuário normal"; }
  }
  try { if (typeof stopScanner === "function") stopScanner(); closeModal(); } catch (e) {}
  const todos = db ? rawAll : products.concat(lixeira, outros);   // todos os cadastros, de todos os setores
  if (SETOR === "FLV") etqFlv = labels;
  clearTimeout(snapTm); try { localStorage.removeItem("vm-snap"); } catch (e) {}   // v924: a foto da lista de abertura é do setor antigo: descarta
  SETOR = alvo; try { sessionStorage.setItem("validamais-setor", alvo); if (adminReal) localStorage.setItem("validamais-setor-adm", alvo); } catch (e) {}
  document.body.classList.toggle("adm-on", PERFIL === "Admin");   // v928: faixa/header acompanham o perfil real
  derivaSetor(); separaLixo(todos); lixoBtn();   // v928: dataset.setor/perfil sempre acompanham o setor novo
  DK = chaveSetor("validamais-doacao"); don = store.get(DK, null) || { itens: [], inicio: new Date().toISOString() }; dSel = ""; dVal = "";
  EK = chaveSetor(EK_FLV); EHK = chaveSetor("validamais-etqhist");
  labels = alvo === "FLV" ? (etqFlv || store.get(EK_FLV, [])) : store.get(EK, []); pend = null; eHits = []; eFiltro = "";
  ["search", "cBusca", "eBusca", "dBusca"].forEach(i => { const e = $(i); if (e) e.value = ""; }); $("eRes").innerHTML = "";
  cFiltro = ""; retView = false; $("statusFilter").value = "";
  fillCategories(); $("categoryFilter").dataset.sig = ""; $("categoryFilter").value = CATSET; store.set(LC, CATSET);
  cadReset();
  pintaSetor(); rotulosSetor(); try { atvPerAtualiza(); } catch (e) {}
  render(); cadPaint(); renderDon(); renderLabels();
  if (SETOR === FIS) fisTodos = false;   // v930: abre no modo «Buscar produto»
  tab(tabInicial()); if (SETOR === FIS) cadPaint(); else render();   // v928: repinta depois da troca de aba (layout nunca fica do setor anterior)
  window.scrollTo(0, 0); }
tab(tabInicial()); if (SETOR === FIS) cadPaint();

// ---------- aba Etiquetas ----------
const EK_FLV = "validamais-etiquetas";
let EK = chaveSetor(EK_FLV), etqFlv = null;   // etqFlv: lista do FLV guardada enquanto se trabalha em outro setor
const EUK = "validamais-etq-uni";   // EUK: código original -> código do sistema (só para a lista de etiquetas)
const uniCode = c => (c && store.get(EUK, {})[c]) || c;
const SZ = { P: { w: 63, h: 30, cols: 3, rows: 9, nome: 8, preco: 15, cod: 6, bar: 6 }, M: { w: 95, h: 50, cols: 2, rows: 5, nome: 12, preco: 26, cod: 8, bar: 12 }, G: { w: 190, h: 90, cols: 1, rows: 3, nome: 20, preco: 52, cod: 11, bar: 24 } };
let labels = store.get(EK, []), pend = null, eHits = [], eFiltro = "";
// itens pesados (FLV/Padaria) usam o código de balança; os demais usam o EAN
const codeText = c => c.code ? `${c.kg ? "Código de balança" : "EAN"}: ${c.code}` : "⚠ Sem EAN nem código de balança cadastrado para este produto.";
function labelDropMany(its) {
  const idx = its.map(l => ({ l, x: labels.indexOf(l) })).filter(o => o.x >= 0).sort((a, b) => a.x - b.x); if (!idx.length) return;
  idx.slice().reverse().forEach(o => labels.splice(o.x, 1)); store.set(EK, labels); renderLabels(); if (SETOR === FIS) etqImgApaga(idx.map(o => o.l));
  toast(idx.length > 1 ? idx.length + " etiquetas removidas." : "Etiqueta removida.", "Desfazer", () => { idx.forEach(o => labels.splice(Math.min(o.x, labels.length), 0, o.l)); if (SETOR === FIS) etqImgVolta(idx.map(o => o.l)); store.set(EK, labels); renderLabels(); });
}
// etiquetas já na lista: se o produto tem EAN, mostra o EAN (em vez do código de balança); sem EAN, volta o código de balança
function etqFixEan() {
  if (!products.length) return; let mud = false;
  labels.forEach(l => {
    if (!l.kg && l.code) return;
    const p = products.find(x => pkey(x) === l.key || norm(x.name || "") === norm(l.nome)); if (!p) return;
    const c = labelCode(p), ant = l.plu || l.orig || l.code; if (!c.code && !ant) return;
    const cod = c.code || ant, kg = c.code ? c.kg : true;
    if (l.orig !== cod || l.kg !== kg) { l.orig = cod; l.code = uniCode(cod); l.kg = kg; mud = true; } });
  if (mud) store.set(EK, labels);
}
function etqFoto(l) {   // v501: no FLV cada etiqueta da lista mostra a foto do produto (foto exata ou da mesma família)
  if (SETOR === FIS || !iconesOn()) return "";   // v1116: Perecíveis também (só a foto do nome exato, para não trocar um queijo por outro)
  const d = SETOR === PER ? fotoDe({ name: l.nome }) : balFoto(l.nome);
  const s = d ? silPronto(d) : "", sl = d && s !== d, sw = d && !sl && silEspera(d);
  return `<span class="elead${sl ? " sil" : ""}${sw ? " silw" : ""}">${d ? `<img class="ico-img" src="${s}" alt="" decoding="async">` : icoVazio()}</span>`; }
function renderLabels() {
  etqFixEan();
  $("eLimpa").classList.toggle("hidden", labels.length <= 5); if (SETOR === FIS && $("eLimpa").lastChild && $("eLimpa").lastChild.nodeType === 3) $("eLimpa").lastChild.nodeValue = "Limpar lista"; { const n = labels.filter(l => l.ok).length; $("eMarc").textContent = labels.length && SETOR !== FIS ? `✓ ${n} de ${labels.length} já colocadas para impressão` : ""; } $("eSumP").textContent = labels.length; $("eSumQ").textContent = labels.reduce((s, l) => s + (Number(l.qtd) || 0), 0);
  const mapaE = codMapa(), infoE = labels.map(l => ({ rev: revOn(l.nome), dup: dupLabel(l, mapaE) }));
  filtBar($("eFilt"), eFiltro, infoE.filter(o => o.rev).length, infoE.filter(o => o.dup.length).length);
  // v1125: o último incluído (ou bipado de novo) fica em primeiro, em todos os setores
  $("eLista").innerHTML = labels.length ? labels.map((l, i) => ({ l, i })).sort((a, b) => b.i - a.i).filter(({ i }) => !eFiltro || (eFiltro === "rev" ? infoE[i].rev : infoE[i].dup.length)).map(({ l, i }) => `<div class="crwrap"><div class="crw${l.ok ? " done" : ""}${infoE[i].rev ? " rv" : ""}" data-li="${i}"><button type="button" class="lchk" data-lchk="${i}" role="checkbox" aria-checked="${l.ok ? "true" : "false"}" aria-label="Já colocada para impressão: ${esc(l.nome)}">${l.ok ? "✓" : ""}</button>${etqFoto(l)}${etqProdFoto(l)}<div class="crl"><div class="ccode${(l.code || "").length > 14 ? " long" : ""}">${l.code ? esc(l.code) : "SEM CÓDIGO"}${l.orig && l.orig !== l.code ? ` <span class="unib">unificado</span>` : ""}${infoE[i].rev ? ` <span class="rvtag">🚩 revisar</span>` : ""}${infoE[i].dup.length ? ` <span class="duptag" data-dupi="${i}">⚠ repetido</span>` : ""}</div><div class="cname">${esc(l.nome)}</div>${pvLinha(l.nome)}${flvLike() && SETOR !== FIS ? `<div class="ctam"><span class="tbadge">${(l.tam || "P") === "P" ? "P serrilhado" : l.tam}</span></div>` : ""}</div>${SETOR === FIS ? "" : `<div class="crr"><div class="cqty"><span class="cq-x">×</span><b class="cq-n">${l.qtd}</b><small class="cq-l">${l.qtd === 1 ? "etiqueta" : "etiquetas"}</small>${SETOR !== "FLV" && (l.tam || "M") !== "M" ? `<span class="tbadge">${l.tam}</span>` : ""}</div></div>`}<button type="button" class="crx" data-ldrop="${i}" aria-label="Remover etiqueta: ${esc(l.nome)}">✕</button></div></div>`).join("") : '<p class="empty">Nenhum item na lista.</p>';
  fisHomeDesenha();
  fitCodigos(); setTimeout(fitCodigos, 350);   // v523: o código nunca fica cortado
}
// v1014 — Fiscal: com a lista de etiquetas vazia, a tela mostra atalhos (Bipar, Buscar, Ocorrência, Etiquetas) e os produtos vistos por último
function fisHomeHtml(all, aba) {   // v1017 — leitura fácil: tópicos do que o Fiscal faz no app (some ao pesquisar)
  const n = { FLV: 0, PER: 0, OUT: 0 };
  all.forEach(x => { const c = x.p && x.p.category; if (c === PER) n.PER++; else if (c === FIS) n.OUT++; else n.FLV++; });
  const ic = { bus: "i-bus", bip: "BAR", ver: "i-img", etq: "i-etq", oco: "i-alerta", cad: "i-mais" };
  const r = (k, t, d) => `<div class="fhr"><span class="fhi">${ic[k] === "BAR" ? '<svg class="ic ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 5v14M8 5v14M12 5v14M16 5v14M20 5v14"/></svg>' : `<svg class="ic ti" aria-hidden="true"><use href="#${ic[k]}"/></svg>`}</span><div><b>${t}</b><small>${d}</small></div></div>`;
  if (aba === "etq") return `<div class="fishome"><p class="fht">O que se faz na aba Etiquetas</p>`
    + r("etq", "Guardar etiquetas", "Bipe a etiqueta ou pesquise o produto. O app guarda o código e uma foto da etiqueta, com preço, peso e datas.")
    + r("ver", "Ver a foto da etiqueta", "Toque no produto: aparecem os códigos, o código de barras e a foto da etiqueta (o 📷 amarelo mostra quem tem).")
    + `<p class="fhsim"><b>Funciona ao vivo.</b> A lista de etiquetas e as fotos são compartilhadas: o que um fiscal guarda, os outros fiscais veem na hora.</p></div>`;
  return `<div class="fishome"><p class="fht">O que se faz na aba Buscar produto</p>`
    + r("bus", "Buscar produto", "Por nome, código de barras ou código de balança.")
    + r("bip", "Bipar", "Leia o código ou a etiqueta da balança e abra o produto.")
    + r("ver", "Ver o cadastro", "Foto, códigos e o código de barras na tela.")
    + r("oco", "Registrar ocorrência", "Preço divergente, produto vencido, etiqueta rasurada ou sem pesar. <u>Aparece na hora no setor responsável (FLV ou Perecíveis).</u>")
    + r("cad", "Cadastrar produto", "Não achou? Cadastre ou deixe pendente.")
    + `<p class="fhs">${n.FLV} FLV · ${n.PER} Perecíveis · ${n.OUT} outros setores</p></div>`;
}
function fisHomeDesenha() {
  let h = $("fisHome");
  if (!h) { h = document.createElement("div"); h.id = "fisHome"; $("eLista").parentNode.insertBefore(h, $("eLista").nextSibling); }
  h.innerHTML = SETOR === FIS && !labels.length ? fisHomeHtml(cadGroups(), "etq") : "";
}
// v523: encolhe o código da etiqueta até caber inteiro na linha (13+ dígitos + quantidade)
try { if (window.ResizeObserver && $("eLista")) new ResizeObserver(() => fitCodigos()).observe($("eLista")); } catch (e) {}   // a aba pode estar escondida ao desenhar: refaz quando aparece
function fitCodigos() {
  try { document.querySelectorAll("#eLista .ccode").forEach(el => { el.style.removeProperty("font-size"); let fs = parseFloat(getComputedStyle(el).fontSize) || 24, n = 0;
    while (el.clientWidth && el.scrollWidth > el.clientWidth + 1 && fs > 12 && n++ < 40) { fs -= 1; el.style.setProperty("font-size", fs + "px", "important"); } }); } catch (e) { console.warn(e); }
}
// efeito: o item novo é escrito à mão, devagar — uma mão (✍️) vai riscando o código e depois o nome, com tinta vermelha que seca
function etqEscrever(row) {
  try {
    if (!row || !row.isConnected || !row.animate || document.hidden || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const code = row.querySelector(".ccode"), nome = row.querySelector(".cname"); if (!code || !nome) return;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const inkify = (el, t0, step, gd) => {
      const tn = [...el.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim()); if (!tn) return { list: [], end: t0 };
      const frag = document.createDocumentFragment(), list = []; let t = t0;
      tn.nodeValue.normalize("NFC").trim().split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(" ")); t += step * 0.6; return; }
        const ws = document.createElement("span"); if (w.length <= 16) ws.style.whiteSpace = "nowrap";
        for (const ch of w) {
          const sp = document.createElement("span"); sp.className = "ink"; sp.textContent = ch;
          sp.style.setProperty("--d", Math.round(t) + "ms"); sp.style.setProperty("--gd", gd + "ms");
          sp.style.setProperty("--r", rnd(-7, 7).toFixed(1) + "deg"); sp.style.setProperty("--y", rnd(-2, 2).toFixed(1) + "px");
          ws.appendChild(sp); list.push({ s: sp, t, gd }); t += step * rnd(0.8, 1.25);
        }
        frag.appendChild(ws);
      });
      el.replaceChild(frag, tn); return { list, end: t };
    };
    const nLen = (nome.textContent || "").length;
    const c = inkify(code, 250, 170, 420);                                   // código: bem devagar
    const n = inkify(nome, c.end + 450, Math.min(60, 1500 / Math.max(1, nLen)), 300);   // nome: um pouco mais rápido
    const all = [...c.list, ...n.list]; if (!all.length) return;
    const T = Math.max(c.end, n.end) + 320;
    const P = e => ({ x: e.s.offsetLeft + e.s.offsetWidth * 0.5, y: e.s.offsetTop + e.s.offsetHeight * 0.88 });   // offset*: ignora o "pulo" (scale) da linha
    const fr = (off, x, y, rot, op) => ({ offset: Math.min(1, Math.max(0, off)), opacity: op, transform: "translate(" + (x - 4).toFixed(1) + "px," + (y - 21).toFixed(1) + "px) rotate(" + rot.toFixed(1) + "deg)" });
    const kf = [], p0 = P(all[0]); kf.push(fr(0, p0.x - 20, p0.y - 18, -12, 0));
    all.forEach(e => { const q = P(e); kf.push(fr((e.t + e.gd * 0.5) / T, q.x + rnd(-1, 1), q.y + rnd(-2, 2), rnd(-5, 3), 1)); });
    const pl = P(all[all.length - 1]); kf.push(fr(1, pl.x + 26, pl.y - 30, 14, 0));
    const hand = document.createElement("span"); hand.className = "etq-hand"; hand.setAttribute("aria-hidden", "true"); hand.textContent = "✍️"; row.appendChild(hand);
    const a = hand.animate(kf, { duration: T, easing: "linear", fill: "both" }); a.onfinish = a.oncancel = () => hand.remove();
    row.animate([{ boxShadow: "inset 0 0 0 0 rgba(176,8,20,0)" }, { boxShadow: "inset 0 0 30px 2px rgba(176,8,20,.34)", offset: 0.15 }, { boxShadow: "inset 0 0 30px 2px rgba(176,8,20,.3)", offset: 0.85 }, { boxShadow: "inset 0 0 0 0 rgba(176,8,20,0)" }], { duration: T + 900, delay: 400, easing: "ease-in-out" });
    const rc = row.getBoundingClientRect(); if (rc.top < 70 || rc.bottom > innerHeight - 90) row.scrollIntoView({ block: "center", behavior: "smooth" });
  } catch (_) {}
}
function labelPick(p, ean, foto) {   // ean: código de barras que foi bipado (item por unidade) — a etiqueta fica com o EAN, não com o código de balança
  buzz();
  const c = ean ? { code: ean, kg: false } : labelCode(p), key = pkey(p), ex = labels.find(l => !l.dup && l.key === key && (l.orig || l.code) === c.code), fis = SETOR === FIS;
  let it = ex;
  if (ex) { if (!fis) { ex.qtd = (Number(ex.qtd) || 1) + 1; ex.ok = false; } labels.splice(labels.indexOf(ex), 1); labels.push(ex); } else { it = { nome: p.name, code: uniCode(c.code), orig: c.code, kg: c.kg, tam: tamOf(p), key, qtd: 1 }; labels.push(it); }
  if (fis && foto) { it.id = it.id || etqIdNovo(); it.fo = 1; etqImgSalva(it.id, foto); }   // v955: foto da etiqueta junto com o EAN
  store.set(EK, labels); pend = null; $("eBusca").value = ""; $("eRes").innerHTML = ""; renderLabels();
  // v904: sem animação ao adicionar etiqueta (antes: pulo dourado + tinta escrevendo)
  toast((c.code ? c.code + " · " : "") + p.name + (fis && ex ? (foto ? " já estava na lista · foto atualizada." : " já estava na lista.") : " adicionado."));
}
// ---------- v955: Fiscal — foto da etiqueta tirada no bip. Fica em sh_cfg/etqf-<id> (campo img, separado da lista compartilhada para não pesá-la); o item só leva fo:1 ----------
function etqIdNovo() { return "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function etqJpg(el, sw, sh) {   // reduz para até 800 px de largura e comprime (~50–90 KB)
  const w = Math.min(800, sw), h = Math.round(sh * w / sw), c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(el, 0, 0, w, h);
  let q = 0.65, d = c.toDataURL("image/jpeg", q); while (d.length > 140000 && q > 0.35) { q -= 0.1; d = c.toDataURL("image/jpeg", q); } return d; }
function etqFrame() { try { const v = document.querySelector("#reader video"); return v && v.videoWidth ? etqJpg(v, v.videoWidth, v.videoHeight) : ""; } catch (e) { console.warn(e); return ""; } }
function etqArq(file, cb) { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => cb(etqJpg(im, im.naturalWidth, im.naturalHeight)); im.src = r.result; }; r.readAsDataURL(file); }
function etqImgSalva(id, d) { etqImg[id] = d;
  if (db) V.setDoc(V.doc(db, "sh_cfg", "etqf-" + id), { img: d, em: Date.now() }).catch(e => { console.warn(e); toast("Foto da etiqueta salva só neste aparelho (a nuvem recusou)."); });
  else { try { localStorage.setItem("validamais-etqf-" + id, d); } catch (e) {} } etqImgPinta(id); }
function etqImgApaga(ls) { ls.forEach(l => { if (l && l.fo && l.id) { if (db) V.deleteDoc(V.doc(db, "sh_cfg", "etqf-" + l.id)).catch(e => console.warn(e)); else { try { localStorage.removeItem("validamais-etqf-" + l.id); } catch (e) {} } } }); }
function etqImgVolta(ls) { ls.forEach(l => { if (l && l.fo && l.id && etqImg[l.id]) etqImgSalva(l.id, etqImg[l.id]); }); }   // «Desfazer» a remoção: regrava a foto que ainda está na memória
function etqImgPinta(id) { document.querySelectorAll('[data-efid="' + id + '"]').forEach(el => { el.classList.toggle("vz", !etqImg[id]); el.innerHTML = etqImg[id] ? `<img src="${etqImg[id]}" alt="" decoding="async">` : "📷"; }); }
function etqImgLoad(id) {   // baixa a foto de uma etiqueta que outro aparelho tirou (espera até 30 s se ainda estiver subindo)
  if (!id || etqImg[id] || etqImgBusy[id]) return;
  if (!db) { try { const d = localStorage.getItem("validamais-etqf-" + id); if (d) etqImg[id] = d; } catch (e) {} return; }
  etqImgBusy[id] = 1; let un = null, tm = null, feito = false;
  const fim = () => { if (feito) return; feito = true; clearTimeout(tm); delete etqImgBusy[id]; try { un && un(); } catch (e) {} };
  try { un = V.onSnapshot(V.doc(db, "sh_cfg", "etqf-" + id), sn => { if (sn.exists() && sn.data().img) { etqImg[id] = sn.data().img; etqImgPinta(id); fim(); } }, fim); tm = setTimeout(fim, 30000); if (feito) { try { un && un(); } catch (e) {} } } catch (e) { fim(); } }
function etqProdFoto(l) {   // v958: Fiscal — foto do produto ao lado do item; 📷 pequeno quando há foto da etiqueta (fica dentro do cartão)
  if (SETOR !== FIS) return ""; if (l.fo && l.id) etqImgLoad(l.id);
  const d = fotoDe({ name: l.nome }), pr = products.find(q => norm(q.name || "") === norm(l.nome || ""));
  return `<span class="etqpf">${d ? `<img src="${d}" alt="" decoding="async">` : `<i class="etqem">${setEmo(pr ? pr.category : "", l.nome)}</i>`}${l.fo ? '<i class="etqcam" aria-label="Tem foto da etiqueta">📷</i>' : ""}</span>`; }
function etqThumb(l, i) { if (SETOR !== FIS) return ""; if (l.fo && l.id) etqImgLoad(l.id); const d = l.fo && l.id && etqImg[l.id];
  return `<button type="button" class="etqfo${d ? "" : " vz"}" data-efo="${i}" data-efid="${esc(l.id || "")}" aria-label="Foto da etiqueta: ${esc(l.nome)}">${d ? `<img src="${d}" alt="" decoding="async">` : "📷"}</button>`; }
function etqAbreCartao(i) {   // v957: Fiscal — cartão do produto (códigos, código de barras, editar) a partir da lista de etiquetas
  const l = labels[i]; if (!l) return; const n = norm(l.nome || ""), eq = l.orig || "", g = cadGroups();
  const x = g.find(y => norm(y.name) === n && (!eq || y.barcode === eq)) || g.find(y => norm(y.name) === n) || (eq && g.find(y => y.barcode === eq));
  if (!x) return toast("Não achei esse produto nos cadastros.");
  cadCodigos(x, i); }
function etqFotoVer(i) {
  const l = labels[i]; if (!l || SETOR !== FIS) return; const d = l.fo && l.id && etqImg[l.id];
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "etqVer";
  bg.innerHTML = `<section class="sheet fcard" role="dialog" aria-modal="true" aria-label="Foto da etiqueta"><div class="sheethead"><h2>${esc(l.nome)}</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note">${l.orig || l.code ? "EAN " + esc(l.orig || l.code) : "Sem código"}</p>${d ? `<div class="fcfoto"><img src="${d}" alt="Foto da etiqueta" style="max-height:60vh"></div>` : `<p class="note">${l.fo ? "Carregando a foto…" : "Ainda sem foto desta etiqueta."}</p>`}<div class="fcbtns"><button type="button" class="secondary" data-ft>📷 ${d ? "Tirar outra" : "Tirar foto"}</button>${d ? '<button type="button" class="secondary" data-fr>🗑 Remover foto</button>' : ""}</div><button type="button" class="secondary" data-x style="width:100%;margin-top:10px;min-height:48px;font-weight:700">← Retornar</button></section>`;
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.setAttribute("capture", "environment"); inp.hidden = true; bg.appendChild(inp);
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; etqArq(f, d2 => { l.id = l.id || etqIdNovo(); l.fo = 1; etqImgSalva(l.id, d2); store.set(EK, labels); renderLabels(); bg.remove(); toast("Foto da etiqueta guardada."); }); };
  bg.onclick = ev => { if (ev.target === bg || ev.target.closest("[data-x]")) { bg.remove(); return; }
    if (ev.target.closest("[data-ft]")) { inp.click(); return; }
    if (ev.target.closest("[data-fr]")) { etqImgApaga([l]); if (l.id) delete etqImg[l.id]; delete l.fo; store.set(EK, labels); renderLabels(); bg.remove(); toast("Foto removida."); } };
  document.body.appendChild(bg); }
// ---------- v959: Fiscal — ocorrências (problema com um produto, com foto). Lista compartilhada em sh_cfg/ocorr-fiscal (campo i = { id: ocorrência }); foto em sh_cfg/ocorrf-<id> (campo img) ----------
const OC_TIPOS = { preco: "Preço divergente na gôndola", venc: "Produto vencido na gôndola", etr: "Etiqueta rasurada", psem: "Produto sem pesar", caixa: "Não passa no caixa", etq: "Etiqueta errada", sem: "Sem código", outro: "Outro" }, OC_K = "validamais-ocorr-fis";
// v1005: ocorrências chegam ao setor (FLV / Perecíveis) na hora; vencido é GRAVE (sempre no topo)
const OC_OK = { preco: "✓ Corrigi o preço", venc: "✓ Retirei da gôndola", etr: "✓ Reimpressa", psem: "✓ Pesado e etiquetado" }, ocGrave = o => o && o.tp === "venc", ocAdm = () => SETOR === FIS || ehRenato(), ocVe = o => ocAdm() || o.sa === SETOR;
let ocMapa = {}, ocRedesenha = null; const ocImg = {}, ocBusy = {};
const ocFalha = e => { console.error(e); toast("Não consegui enviar à nuvem. Tente de novo."); };
function ocLista() { return Object.entries(ocMapa).filter(([, o]) => o && typeof o === "object" && o.st !== "x").map(([id, o]) => ({ ...o, id })).filter(ocVe).sort((a, b) => (a.st === "r") - (b.st === "r") || ocGrave(b) - ocGrave(a) || (b.em || 0) - (a.em || 0)); }
function ocConta() { const l = ocLista().filter(o => o.st !== "r"), n = l.length, t = $("mnOcT"); if (t) t.textContent = "Ocorrências" + (n ? " (" + n + ")" : ""); const m = $("mnOcorr"); if (m) m.classList.remove("fisonly", "hidden"); document.body.classList.toggle("ocab", n > 0); }
function ocSalva(id, o) { ocMapa[id] = o; if (db) V.setDoc(V.doc(db, "sh_cfg", "ocorr-fiscal"), { i: { [id]: o } }, { merge: true }).catch(ocFalha); else store.set(OC_K, ocMapa); ocConta(); }
function ocApaga(id) { const o = ocMapa[id]; delete ocMapa[id]; delete ocImg[id];
  if (db) { V.setDoc(V.doc(db, "sh_cfg", "ocorr-fiscal"), { i: { [id]: V.deleteField ? V.deleteField() : { st: "x" } } }, { merge: true }).catch(ocFalha); if (o && o.fo) V.deleteDoc(V.doc(db, "sh_cfg", "ocorrf-" + id)).catch(e => console.warn(e)); }
  else { store.set(OC_K, ocMapa); try { localStorage.removeItem("validamais-ocorrf-" + id); } catch (e) {} } ocConta(); }
function ocImgSalva(id, d) { ocImg[id] = d; if (db) V.setDoc(V.doc(db, "sh_cfg", "ocorrf-" + id), { img: d, em: Date.now() }).catch(e => { console.warn(e); toast("Foto salva só neste aparelho (a nuvem recusou)."); }); else { try { localStorage.setItem("validamais-ocorrf-" + id, d); } catch (e) {} } }
function ocImgLoad(id) {
  if (!id || ocImg[id] || ocBusy[id]) return;
  if (!db) { try { const d = localStorage.getItem("validamais-ocorrf-" + id); if (d) ocImg[id] = d; } catch (e) {} return; }
  ocBusy[id] = 1; let un = null, tm = null, feito = false;
  const fim = () => { if (feito) return; feito = true; clearTimeout(tm); delete ocBusy[id]; try { un && un(); } catch (e) {} };
  try { un = V.onSnapshot(V.doc(db, "sh_cfg", "ocorrf-" + id), sn => { if (sn.exists() && sn.data().img) { ocImg[id] = sn.data().img; if (ocRedesenha) ocRedesenha(); fim(); } }, fim); tm = setTimeout(fim, 30000); if (feito) { try { un && un(); } catch (e) {} } } catch (e) { fim(); } }
function ocAchaCartao(o) { const n = norm(o.n || ""), eq = o.e || "", g = cadGroups(); const x = g.find(y => norm(y.name) === n && (!eq || y.barcode === eq)) || g.find(y => norm(y.name) === n) || (eq && g.find(y => y.barcode === eq)); if (!x) return toast("Não achei esse produto nos cadastros."); cadCodigos(x); }
function ocReportar(x) {
  let tipo = "", foto = "", sa = /^(FLV|Perecíveis)$/.test(x.category || "") ? x.category : "";
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "ocRep";
  bg.innerHTML = `<section class="sheet fcard" role="dialog" aria-modal="true" aria-label="Relatar problema"><div class="sheethead"><h2>⚠ O que você achou?</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note"><b>${esc(x.name)}</b></p>
    <div class="ocgrid oc4"><button type="button" class="secondary ocopt ocbig" data-ot="preco">💲 Preço divergente na gôndola</button><button type="button" class="secondary ocopt ocgrv" data-ot="venc"><span class="ocgtag">⚠ GRAVE</span>📅 Produto vencido na gôndola<small>só registrar · o setor retira</small></button><button type="button" class="secondary ocopt" data-ot="etr">🏷️ Etiqueta rasurada</button><button type="button" class="secondary ocopt" data-ot="psem">⚖️ Sem pesar</button></div>
    <div id="ocPr" class="ocpr hidden"><input id="ocPg" inputmode="decimal" maxlength="10" placeholder="Gôndola R$ (opc.)" autocomplete="off"><input id="ocPc" inputmode="decimal" maxlength="10" placeholder="Correto R$ (opc.)" autocomplete="off"></div>
    <div class="ocsa"><span>Avisar o setor</span><button type="button" class="secondary" data-sa="FLV">FLV</button><button type="button" class="secondary" data-sa="Perecíveis">Perecíveis</button></div>
    <div class="ocfoto"><button type="button" class="secondary" data-ofo>📷 Foto</button><span id="ocFt"></span></div><input id="ocNota" maxlength="120" placeholder="Nota curta (opcional)" autocomplete="off" style="margin-top:10px"><button type="button" class="primary big" data-os style="width:100%;margin-top:12px;min-height:48px">Avisar o setor</button></section>`;
  const pintaSa = () => bg.querySelectorAll("[data-sa]").forEach(b => b.classList.toggle("sel", b.dataset.sa === sa)); pintaSa();
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.setAttribute("capture", "environment"); inp.hidden = true; bg.appendChild(inp);
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; etqArq(f, d => { foto = d; bg.querySelector("#ocFt").innerHTML = `<img class="ocmini" src="${d}" alt="Foto do problema">`; }); };
  bg.onclick = ev => { const t = ev.target;
    if (t === bg || t.closest("[data-x]")) { bg.remove(); return; }
    const o = t.closest("[data-ot]"); if (o) { tipo = o.dataset.ot; bg.querySelectorAll(".ocopt").forEach(b => b.classList.toggle("sel", b === o)); bg.querySelector("#ocPr").classList.toggle("hidden", tipo !== "preco"); return; }
    const a = t.closest("[data-sa]"); if (a) { sa = a.dataset.sa; pintaSa(); return; }
    if (t.closest("[data-ofo]")) { inp.click(); return; }
    if (t.closest("[data-os]")) { if (!tipo) return toast("Escolha o que aconteceu."); if (!sa) return toast("Escolha o setor: FLV ou Perecíveis.");
      const id = etqIdNovo(), c = fisCod(x), rec = { n: x.name, e: c.ean || x.barcode || "", tp: tipo, sa, nt: bg.querySelector("#ocNota").value.trim().slice(0, 120), em: Date.now(), por: myName().slice(0, 40), st: "a", fo: foto ? 1 : 0 };
      if (tipo === "preco") { const g = bg.querySelector("#ocPg").value.trim(), c2 = bg.querySelector("#ocPc").value.trim(); if (g) rec.pg = g; if (c2) rec.pc = c2; }
      if (foto) ocImgSalva(id, foto); ocSalva(id, rec); bg.remove(); toast("Aviso enviado ao setor " + sa + "."); } };
  document.body.appendChild(bg); }
function ocAbrir() {
  { const m = $("moreMenu"); if (m) { m.classList.add("hidden"); $("moreBg").classList.add("hidden"); } }
  let filtro = "a";
  const bg = document.createElement("div"); bg.className = "modal"; bg.id = "ocModal";
  bg.innerHTML = `<section class="sheet fcard" role="dialog" aria-modal="true" aria-label="Ocorrências"><div class="sheethead"><h2>⚠ Ocorrências${ocAdm() ? "" : " · " + esc(SETOR)}</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><div class="ocfil"><button type="button" class="secondary sel" data-of="a">Abertas</button><button type="button" class="secondary" data-of="t">Todas</button><button type="button" class="secondary" data-of="p">📊 Semana</button></div><div id="ocRows"></div><button type="button" class="secondary" data-x style="width:100%;margin-top:10px;min-height:48px;font-weight:700">← Retornar</button></section>`;
  const min = ms => ms < 6e4 ? "agora" : ms < 36e5 ? Math.round(ms / 6e4) + " min" : Math.floor(ms / 36e5) + " h " + String(Math.round(ms % 36e5 / 6e4)).padStart(2, "0");
  function placar() { const seg = new Date(); seg.setHours(0, 0, 0, 0); seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7)); const l = ocLista().filter(o => (o.em || 0) >= seg.getTime()), mx = Math.max(1, ...["preco", "venc", "etr", "psem"].map(k => l.filter(o => o.tp === k).length));
    const tipos = ["preco", "venc", "etr", "psem", "outro"].map(k => { const n = l.filter(o => o.tp === k || (k === "outro" && !OC_TIPOS[o.tp] ? false : (k === "outro" && ["caixa", "etq", "sem", "outro"].includes(o.tp)))).length; return n || k !== "outro" ? `<div class="rkt"><span>${k === "venc" ? "⚠ " : ""}${esc(({ preco: "Preço", venc: "Vencido", etr: "Rasurada", psem: "Sem pesar", outro: "Outras" })[k])}</span><i class="rkb"><u style="width:${Math.max(n ? 6 : 0, Math.round(n / mx * 100))}%"></u></i><b>${n}</b></div>` : ""; }).join("");
    const setor = ["FLV", "Perecíveis"].map(sx => { const a = l.filter(o => o.sa === sx), r = a.filter(o => o.st === "r" && o.rEm && o.em), m = r.length ? Math.round(r.reduce((t, o) => t + (o.rEm - o.em), 0) / r.length) : 0; return a.length ? `<div class="rkt"><span>${sx}</span><b style="flex:1;text-align:left">${a.length} aviso${a.length > 1 ? "s" : ""}</b><small>${r.length ? "resolve em " + min(m) : "sem resolvidas"}</small></div>` : ""; }).join("");
    return `<h4 class="rkh4">Esta semana · ${l.length} ocorrência${l.length === 1 ? "" : "s"}</h4>${l.length ? tipos + (setor ? `<h4 class="rkh4">Por setor</h4>${setor}` : "") : `<p class="empty">Nada registrado esta semana.</p>`}`; }
  const desenha = ocRedesenha = () => { const rows = bg.querySelector("#ocRows"); if (filtro === "p") { rows.innerHTML = placar(); return; }
    const l = ocLista().filter(o => filtro === "t" || o.st !== "r");
    rows.innerHTML = l.length ? l.map(o => { if (o.fo) ocImgLoad(o.id); const d = o.fo && ocImg[o.id], id = esc(o.id), gr = ocGrave(o) && o.st !== "r", atr = gr && Date.now() - (o.em || 0) > 30 * 6e4;
      const pr = o.tp === "preco" && (o.pg || o.pc) ? `<small class="ocpv">${o.pg ? "gôndola R$ " + esc(o.pg) : ""}${o.pg && o.pc ? " · " : ""}${o.pc ? "correto R$ " + esc(o.pc) : ""}</small>` : "";
      return `<div class="ocrow${o.st === "r" ? " ok" : ""}${gr ? " grave" : ""}${atr ? " late" : ""}"><div class="ocmain">${o.fo ? `<button type="button" class="etqfo${d ? "" : " vz"}" data-oz="${id}" aria-label="Ver foto do problema">${d ? `<img src="${d}" alt="">` : "📷"}</button>` : ""}<div class="oct">${gr ? `<span class="ocgtag in">⚠ GRAVE</span>` : ""}<b>${esc(o.n)}</b><small>${esc(OC_TIPOS[o.tp] || "Outro")}${o.sa ? " · " + esc(o.sa) : ""}${o.e ? " · EAN " + esc(o.e) : ""}</small>${pr}<small>${phWhen(o.em)} · ${esc(o.por || "")}${o.st === "r" ? " · ✓ resolvida" + (o.rPor ? " por " + esc(o.rPor) : "") : ""}</small>${atr ? `<small class="ocat">⏱ sem retirar há ${min(Date.now() - o.em)}</small>` : ""}${o.nt ? `<small class="ocnt">“${esc(o.nt)}”</small>` : ""}</div></div><div class="ocac">${ocAdm() ? `<button type="button" class="secondary" data-oc="${id}">Abrir cartão</button>` : ""}<button type="button" class="${o.st === "r" ? "secondary" : "primary"} ocres" data-or="${id}">${o.st === "r" ? "Reabrir" : (OC_OK[o.tp] || "✓ Resolvida")}</button>${ocAdm() ? `<button type="button" class="secondary" data-od="${id}">Apagar</button>` : ""}</div></div>`; }).join("") : `<p class="empty">Nenhuma ocorrência ${filtro === "a" ? "aberta" : "registrada"}.</p>`; };
  bg.onclick = async ev => { const t = ev.target;
    if (t === bg || t.closest("[data-x]")) { ocRedesenha = null; bg.remove(); return; }
    const f = t.closest("[data-of]"); if (f) { filtro = f.dataset.of; bg.querySelectorAll(".ocfil button").forEach(b => b.classList.toggle("sel", b === f)); desenha(); return; }
    const z = t.closest("[data-oz]"); if (z) { const d = ocImg[z.dataset.oz]; if (d) fotoZoom(d, (ocMapa[z.dataset.oz] || {}).n); return; }
    const c = t.closest("[data-oc]"); if (c) { const o = ocMapa[c.dataset.oc]; if (o) ocAchaCartao(o); return; }
    const r = t.closest("[data-or]"); if (r) { const o = ocMapa[r.dataset.or]; if (o) { ocSalva(r.dataset.or, o.st === "r" ? { ...o, st: "a", rEm: 0, rPor: "" } : { ...o, st: "r", rEm: Date.now(), rPor: myName().slice(0, 40) }); desenha(); } return; }
    const d = t.closest("[data-od]"); if (d) { const o = ocMapa[d.dataset.od]; if (o && await askConfirm({ icon: "🗑", title: "Apagar esta ocorrência?", text: o.n, ok: "Apagar" })) { ocApaga(d.dataset.od); desenha(); } } };
  document.body.appendChild(bg); desenha(); }
$("mnOcorr").onclick = ocAbrir;
$("mnPesNovo").onclick = () => { try { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } catch (e) {} tab("Pesaveis"); $("pesNovo").click(); };   // v1028: Cadastrar pesável no menu ⋮ (Perecíveis)

// ---------- v1041: Inventário / balanço mensal (menu ⋮, só Perecíveis) — tela inicial, vai crescendo aos poucos ----------
function invMesK() { return "2026-12"; }   // uma contagem só, sem prazo: a chave é fixa (a 1ª nasceu nela) e não muda na virada do mês
const invDia = t => new Date(t).toLocaleDateString("pt-BR");
const INV_ITENS = [["253626","BACALHAU COD MORHUA KG",""],["133893","BACON MANTA 1KG FRIMESA",""],["215964","BACON PALETA PAMPLONA PC KG",""],["131663","BACON TABLETE PAMPLONA PECA KG",""],["157439","COPA CURADA FRIMESA KG",""],["151245","COPA HACIENDAS PECA KG",""],["133904","COST SUINA DEF.CRY COST.SUINA",""],["234975","COSTELINHA SUINA DEFUMADA FA KG",""],["133151","ENT BACON MANT PAMP PECA KG","789671631176-8"],["135258","ENT ETIQUETA BALANCA 60X110 DELI","4000135258-6"],["132092","ENT FILME DE ALIMENT 380X10X1400 DE","4000132092-9"],["137303","ETIQUETA QUEIJOS ETIQUETA QUEIJOS","4000137303-1"],["259768","FRANGO COZ DEF KASSEL KG",""],["132004","FRANGO DEFUMADO SEARA GOURMET KG",""],["133834","GORGONZOLA FRAC GRAN MESTRI KG",""],["215683","KIT SAMS QUEIJOS DO MUNDO",""],["157408","LINGUICA PAIO FRIMESA KG",""],["173959","M PADRAO ZERO LACTOSE S VICENTE KG",""],["132050","MINAS PADRAO LACFREE ZERO LACTOSE K",""],["134594","MINI TENDER SADIA PECAKG",""],["133870","MUSSARELA BOLINHA BUFALA KG BOM DES",""],["133867","MUSSARELA BUF MANTA BOM DESTINO KG",""],["171595","MUSSARELA DI FRATELLI PC KG",""],["133041","MUSSARELA LA PAULINA KG",""],["133869","MUSSARELA LANCHE BUFALA KG BOM DEST",""],["133680","MUSSARELA LATELLI PECA KG",""],["242622","MUSSARELA LEJANE PC KG",""],["263015","MUSSARELA ROHDEN PC KG",""],["133866","MUSSARELA TRANCA BUFALA KG BOM DEST",""],["215681","PALETA DEFUMADA DE SUINO FRIMESA KG",""],["133130","PARMESAO IMPORTADO FRACIONADO KG",""],["133835","PROVOLONE MAT DEF GRAN MESTRI KG",""],["133836","PROVOLONETE MAT DEF GRAN MESTRI KG",""],["260367","PROVOLONETE MAT DEF GRAN MESTRI KG",""],["242620","QJ A TAL DA CHICA PC KG",""],["253109","QJ AZUL FRAC MEMBERS MARK KG",""],["173957","QJ AZUL SPECIALITE SAO VICENTE KG",""],["255622","QJ AZUL ZERO LACT PAIOLZINHO KG",""],["264513","QJ BRIE INTEIRO DUPLO CREME KG",""],["252274","QJ COALHO CUBOS SAO VICENTE KG",""],["252273","QJ COALHO ESPETO SAO VICENTE KG",""],["260722","QJ DUO DA SERRA LEJANE PC KG",""],["171334","QJ EMMENTAL KROON FRACAO KG",""],["242621","QJ LE VIN MEIA CURA LEJANE KG",""],["255646","QJ LES ALPES TP SUICO FRAC KG",""],["242623","QJ MEIA CURA LEJANE FRAC KG",""],["253528","QJ MINAS FRESCAL LIGHT QUATA PC KG",""],["253527","QJ MINAS FRESCAL QUATA PC KG",""],["248107","QJ MINAS FRESCAL XANDO PC KG",""],["133082","QJ MINAS PADR BUFALA BOM DESTINO KG",""],["252272","QJ MINAS PADRAO MEMBERS MARK PC KG",""],["262988","QJ MINAS PADRÃO COFFEE KG",""],["153081","QJ MINAS PADRÃO CRUZILIA FRACAO KG",""],["173958","QJ MINAS PADRÃO SAO VICENTE KG",""],["262989","QJ MONTANHES FRAC KG",""],["252277","QJ MUSS BUFALA MEMBERS MARK PC KG",""],["263112","QJ MUSS FAT INTERF ROHDEN KG",""],["133125","QJ MUSS INTERFOLHADA KG",""],["239855","QJ MUSSARELA KG POLENGHI",""],["255645","QJ MUSSA BARRA MINI VACUO KG LEJANE",""],["252271","QJ PARMESAO RALADO FRESCO NACON KG",""],["258475","QJ PRATO BOLA FRAC LEJANE KG",""],["255017","QJ PRATO PAIOLZINHO PC KG",""],["253529","QJ RICOTA QUATA PC KG",""],["133050","QJ TP GRANA 12 MESES GRAN MESTRI KG",""],["260370","QJ TP GRANA 12 MESES GRAN MESTRI KG",""],["133051","QJ TP GRANA NERO GRAN MESTRI KG",""],["259739","QJ TRAD CACCIOTA BONFIORI PC KG",""],["252276","QJAZUL PAIOLZINHO PC KG",""],["260565","QJO MINAS FRESCAL ZERO LAC FAZ KG",""],["133123","QJO PROV TANIA FRAC FRACAO KG",""],["258664","QJO PROVOLONE FRESCO DEFUMADO FRAC",""],["133122","QJO PROVOLONE TANIA PECA KG",""],["233209","QJO VERSOS DE MINAS FRACAO KG",""],["255647","QUEIJO CATEDRAL FRAC KG LEJANE",""],["133421","QUEIJO DE COALHO BUFALA PALITO KG",""],["258468","QUEIJO ESTRADEIRO KG",""],["133789","QUEIJO GOUDA KROON KG",""],["133632","QUEIJO MAASDAM KROON KG",""],["156111","QUEIJO MINAS ARTESANAL FAZ FOR KG",""],["133464","QUEIJO MINAS FRESCAL BUFALA",""],["133423","QUEIJO MINAS FRESCAL FAZENDA KG",""],["133047","QUEIJO PARMESAO FRACIONADO NERO KG",""],["133053","QUEIJO TPO GRANA 12M GRAN FORMAGGIO",""],["248499","REQUEIJAO TRADIC LEJANE KG",""],["133868","RICOTA BUFALA BOM DESTINO KG",""],["133124","RICOTA DEF TANIA FRACAO KG",""],["133832","RICOTA DEFUM PICANTE FRACIONADA TAN",""],["133424","RICOTA FRESCA FAZENDA KG",""],["133195","SALAME ITALIANO FRIM SALAME ITALIAN",""],["254643","SALAME ITALIANO PQ S GOURMET",""],["131716","SALAME PERDIGAO PECA KG",""],["157414","SALAME TP ALEMAO FRIMESA PC/KG",""],["157411","SALAMINHO FRIMESA PC/KG",""],["215963","SALAMINHO GOURMET SEARA PC KG",""],["215682","SALAMINHO PERDIGAO PC KG",""],["133131","SALAMINHO SADIA PECA KG",""],["254644","SALAMINHO SEARA",""],["262520","SALSICHA BRANCA KG",""],["262519","SALSICHA COM ALHO KG",""],["262489","SALSICHA FRANKFURT KG",""],["262518","SALSICHA VIENA KG",""],["135565","STO CASAMENTEIRO CRUZILIA",""],["156113","TABUA DE QUEIJOS KROON SUPREME KG",""],["135693","TENDER BOLINHA SEARA PECA KG",""],["135469","TENDER FRIMESA PC KG",""],["135562","TENDER GOURMET SEARA PECA KG",""],["136144","TENDER PERDIGAO SEM OSSO KG",""],["135692","TENRO COM OSSO FRIMESA PC KG",""]];   // formulário «Estoque salsicharia»: [número do item, descrição, EAN]
const INV_UNID = new Set(["135258","132092","137303"]), invMed = code => INV_UNID.has(code) ? "UNID" : "KG";   // materiais contados por unidade; o resto é KG
let invC = store.get("validamais-inv-cont", {}) || {}, invQ = "", invSo = false;   // invC = { "2026-12": { "131663": { l: "2,5", e: "10" } } }
const invNum = v => { const n = parseFloat(String(v || "").replace(",", ".")); return isNaN(n) ? 0 : n; };
const invFmt = n => (Math.round(n * 1000) / 1000).toString().replace(".", ",");
const invCont = c => !!(c && (c.l !== undefined && c.l !== "" || c.e !== undefined && c.e !== ""));
function invCloud(code) { const k = invMesK(), c = (invC[k] || {})[code] || { l: "", e: "" }; store.set("validamais-inv-cont", invC); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { c: { [k]: { [code]: { l: c.l || "", e: c.e || "", p: c.p || "", t: c.t || 0, by: { l: (c.by || {}).l || "", e: (c.by || {}).e || "" }, ls: { l: (c.ls || {}).l || [], e: (c.ls || {}).e || [] } } } } }, { merge: true }).catch(e => { console.warn(e); toast("Contagem salva só neste aparelho (a nuvem recusou)."); }); }
// «não precisa contar»: sai desta contagem (sh_cfg/inv.rm = { item: hora }, 0 = voltou). A lixeira desfaz por 2 dias ou até salvar a contagem.
const invRm = () => (store.get("validamais-inv-rm", {}) || {})[invMesK()] || {};
const invFora = code => invRm()[code] > 0;
const invAtivos = () => INV_ITENS.filter(i => !invFora(i[0]));
const invLixo = () => (invIni() || {}).fim ? [] : INV_ITENS.filter(i => invFora(i[0]) && Date.now() - invRm()[i[0]] < 2 * 864e5);
function invRmSalva(x) { const k = invMesK(), o = store.get("validamais-inv-rm", {}) || {}; o[k] = { ...(o[k] || {}), ...x }; store.set("validamais-inv-rm", o); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { rm: { [k]: x } }, { merge: true }).catch(e => { console.warn(e); toast("Removido só neste aparelho (a nuvem recusou)."); }); }
// «verificar»: exclamação no item, para todos (sh_cfg/inv.ver = { item: hora }, 0 = sem aviso)
const invVer = code => ((store.get("validamais-inv-ver", {}) || {})[invMesK()] || {})[code] > 0;
const invExc = code => invVer(code) ? `<span class="invex" role="img" aria-label="Verificar">!</span>` : "";
function invVerSalva(x) { const k = invMesK(), o = store.get("validamais-inv-ver", {}) || {}; o[k] = { ...(o[k] || {}), ...x }; store.set("validamais-inv-ver", o); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { ver: { [k]: x } }, { merge: true }).catch(e => { console.warn(e); toast("Aviso salvo só neste aparelho (a nuvem recusou)."); }); }
function invItemMenu(code) {   // segurar no item (fora da foto)
  const it = INV_ITENS.find(i => i[0] === code); if (!it) return;
  invFolha(`<b>${esc(nomeBonito(it[1]))}</b><span>${esc(code)}</span><div class="invbt"><button type="button" class="btn" data-verif="${code}">${invVer(code) ? "Tirar o aviso de verificar" : "❗ Verificar"}</button><button type="button" class="btn" data-trocafoto="${code}">📷 Trocar foto (não condiz)</button><button type="button" class="btn" data-tirar="${code}">🚫 Não entra na contagem</button><button type="button" class="btn" id="invF0">Cancelar</button></div>`);
}
async function invTiraItem(code) {
  const it = INV_ITENS.find(i => i[0] === code); if (!it) return;
  if (!(await askConfirm({ icon: "🗑", title: "Tem certeza disso?", text: `${nomeBonito(it[1])} sairá do relatório de contagem e ficará na lixeira por até 2 dias ou até terminar o inventário.`, ok: "Sim, tirar", cancel: "Voltar" }))) return;
  invRmSalva({ [code]: Date.now() }); invLista(); invAviso(code); }
function invVolta(code) { invRmSalva({ [code]: 0 }); const a = $("invUndoBar"); if (a) a.remove(); invAba === "resumo" ? invPaint() : invLista(); }
function invAviso(code) {   // barra «Desfazer» por alguns segundos
  const v = $("invV"); if (!v) return; let a = $("invUndoBar"); if (a) a.remove(); const it = INV_ITENS.find(i => i[0] === code);
  a = document.createElement("div"); a.id = "invUndoBar"; a.className = "invundo"; a.innerHTML = `<span>${esc(nomeBonito(it ? it[1] : code))} removido</span>${(invIni() || {}).fim ? "" : `<button type="button" data-volta="${code}">Desfazer</button>`}`; v.appendChild(a); setTimeout(() => a.remove(), 8000);
}
function invLixeira() {
  const L = invLixo();
  invFolha(`<b>🗑 Lixeira</b><span>${L.length ? "Fica por 2 dias ou até salvar a contagem." : "Vazia."}</span><div class="invlixo">${L.map(i => `<div><span>${esc(nomeBonito(i[1]))}</span><button type="button" data-volta="${i[0]}">Desfazer</button></div>`).join("")}</div><div class="invbt"><button type="button" class="btn" id="invF0">Fechar</button></div>`);
}
function invRecentPaint() { const el = $("invRecent"); if (!el) return; if (!invRecent.length) { el.innerHTML = ""; el.style.display = "none"; return; } el.style.display = ""; el.innerHTML = `<div class="invrec-h"><b>Últimos bips</b><small>toque para desfazer</small></div><div class="invrec-list">${invRecent.slice(0, 3).map((r, i) => `<button type="button" class="invrec" data-rmrec="${i}"><span class="invrec-n">${esc(r.nome)}</span><span class="invrec-v">+${esc(invFmt(r.n))} ${esc(r.med)} · ${r.col === "l" ? "Loja" : "Est."}</span><span class="invrec-x">desfazer</span></button>`).join("")}</div>`; }
function invProg() { const m = invMes(), total = invAtivos().length, n = invAtivos().filter(i => invCont(m[i[0]])).length, faltam = total - n, pc = Math.round(n / total * 100); const el = $("invProg"); if (el) el.textContent = "Faltam " + faltam + " de " + total; const t2 = $("invProgT"); if (t2) { const x = invIni() || {}; if (x.fim) t2.textContent = "Contagem salva em " + invDia(x.fim); else { let s = n + " contados"; if (x.t) { const min = Math.max(1, Math.round((Date.now() - x.t) / 60000)), ritmo = n / min, hh = Math.floor(min / 60), mm = min % 60; s += " · " + (hh ? hh + "h " + mm + "min" : mm + " min") + " · " + invFmt(Math.round(ritmo * 10) / 10) + " itens/min"; } t2.textContent = s; } }
  const bar = $("invV") && $("invV").querySelector(".invbar span"), pt = $("invV") && $("invV").querySelector(".invpct"); if (bar) bar.style.width = pc + "%"; if (pt) pt.textContent = pc + "%"; invQuemPaint(); invRecentPaint(); if (total && faltam === 0 && invFaltavam > 0) setTimeout(invFesta, 350); invFaltavam = faltam; return n; }
function invPartes() {   // parte de cada um nos itens contados (Loja e Estoque por pessoas diferentes = meio item para cada)
  const m = invMes(), P = {}; let tot = 0;
  invAtivos().forEach(i => { const c = m[i[0]]; if (!invCont(c)) return; const by = c.by || {}; let q = [...new Set([by.l, by.e].filter(Boolean))]; if (!q.length && c.p) q = [c.p]; if (!q.length) return; tot++;
    q.forEach(n => { const x = P[n] || (P[n] = { n, pts: 0, itens: [] }); x.pts += 1 / q.length;
      const areas = [["l", "Loja"], ["e", "Estoque"]].filter(([k]) => (by[k] || c.p) === n && String(c[k] || "") !== "");
      x.itens.push({ nome: nomeBonito(i[1]), qt: invNum(c.l) + invNum(c.e) === 0 ? "não tem" : areas.map(([k, t]) => `${t} ${c[k]} ${invMed(i[0])}`).join(" · "), t: c.t || 0 }); }); });
  return Object.values(P).sort((a, b) => b.pts - a.pts).map(x => ({ ...x, pc: Math.round(x.pts / tot * 100), itens: x.itens.sort((a, b) => b.t - a.t) }));
}
function invQuemPaint() { invIniPaint(); const el = $("invQuem"); if (!el) return; el.innerHTML = invAba === "inventariantes" ? "" : invPartes().map(x => `<span><b>${esc(x.n)}</b> ${x.pc}%</span>`).join(""); }
let invAberto = new Set();
function invPessoas(entra) {
  const L = invPartes(); if (!L.length) return `<p class="invsub" style="text-align:center;padding:26px 10px">Ninguém contou ainda.<br>Quem contar aparece aqui.</p>`;
  return L.map((x, i) => { const ab = invAberto.has(x.n); return `<div class="invpes${i === 0 ? " lider" : ""}"><button type="button" data-pessoa="${esc(x.n)}" aria-expanded="${ab}"><span class="nm"><b>${esc(x.n)}</b></span><strong>${x.pc}%</strong><span class="barra"><i style="width:${Math.max(x.pc, 4)}%"></i></span><small>${x.itens.length} ${x.itens.length === 1 ? "item contado" : "itens contados"} · ${ab ? "esconder ▲" : "ver o que contou ▼"}</small></button>${ab ? `<ul>${x.itens.map(it => `<li><span>${esc(it.nome)}</span><em>${esc(it.qt)}</em></li>`).join("")}</ul>` : ""}</div>`; }).join("");
}
let invAba = "todos";   // abas do Inventário: todos (Contar), faltam, contados, resumo
const invMes = () => invC[invMesK()] || {};
// fotos tiradas no Inventário: imagem em sh_cfg/invf-<item>; sh_cfg/inv.fo = { item: hora } (0 = sem foto)
const invFo = () => store.get("validamais-inv-fo", {}) || {};
let invImg = {}, invImgBusy = {};
function invFotoDe(code) {
  const t = invFo()[code]; if (!t) return ""; const x = invImg[code];
  if ((!x || x.t !== t) && db && !invImgBusy[code]) { invImgBusy[code] = 1; let un = null, tm = null, fim = false;
    const fecha = () => { if (fim) return; fim = true; clearTimeout(tm); delete invImgBusy[code]; try { un && un(); } catch (e) {} };
    try { un = V.onSnapshot(V.doc(db, "sh_cfg", "invf-" + code), sn => { const d = sn.exists() && sn.data(); if (d && d.img && d.em >= t) { invImg[code] = { t, d: d.img }; if (invAba !== "resumo") invLista(); fecha(); } }, fecha); tm = setTimeout(fecha, 30000); if (fim) { try { un && un(); } catch (e) {} } } catch (e) { fecha(); } }
  return x ? x.d : "";
}
function invFotoMarca(code, t) { const o = invFo(); o[code] = t; store.set("validamais-inv-fo", o); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { fo: { [code]: t } }, { merge: true }).catch(e => console.warn("inv foto", e)); }
function invFotoTirar(code) {   // câmera ou galeria
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (f) invFotoSalva(code, f); };
  inp.click();
}
const invNomeBusca = n => n.replace(/\b(QJO?|QJ)\b/g, "QUEIJO").replace(/\b(ENT|KG|PC|PECA|PECAKG|FRAC|FRACAO|FRACIONADO)\b|\/KG/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
function invFotoNet(code) { const it = INV_ITENS.find(i => i[0] === code); if (it) fotoNetPicker(invNomeBusca(it[1]), "", f => invFotoSalva(code, f)); }
async function invFotoSalva(code, f) {
    try { const d = await fotoReduz(f), t = Date.now(); invImg[code] = { t, d };
      if (db) V.setDoc(V.doc(db, "sh_cfg", "invf-" + code), { img: d, em: t }).then(() => invFotoMarca(code, t), e => { console.warn(e); toast("Foto ficou só neste aparelho (a nuvem recusou)."); });
      const o = invFo(); o[code] = t; store.set("validamais-inv-fo", o);
      const fo = $("invF"); if (fo) fo.remove(); invLista(); toast("Foto salva.");
    } catch (e) { console.warn(e); toast("Não consegui ler essa foto."); }
}
function invBalMapa() {   // cód. de balança de cada item, tirado do cadastro (pelo código interno; senão EAN ou nome)
  const P = products.concat(rawAllAtivos()).filter(p => p.codigo_balanca), porCod = new Map(), porEan = new Map(), porNome = new Map(), o = {};
  P.forEach(p => { const v = String(p.codigo_balanca), c = String(p.codigo_doacao || "").trim(); if (c) porCod.set(c, v); if (p.barcode) porEan.set(String(p.barcode), v); if (p.name) porNome.set(norm(p.name), v); });
  INV_ITENS.forEach(i => { const e = String(i[2] || "").replace(/\D/g, ""), v = porCod.get(i[0]) || (e && porEan.get(e)) || porNome.get(norm(i[1])); if (v) o[i[0]] = v; });
  return o;
}
const invBalTxt = code => { const v = invBalMapa()[code]; return v ? ` · ⚖️ Balança ${esc(v)}` : ""; };
function invCard(i, m, bal) {
  const c = m[i[0]] || {}, ct = invCont(c), t = invNum(c.l) + invNum(c.e), nn = norm(i[1]), pr = products.find(x => x.name && norm(x.name) === nn), fl = pr ? fotoLado(pr) : "", fi = invFotoDe(i[0]), lead = `<span class="pi-lead" data-lead="${i[0]}">${fi ? `<img class="invfoto" src="${fi}" alt="Foto do produto">` : fl || `<span class="ico-tile ico-vazio" aria-hidden="true">${ico("cam", "ic")}</span>`}</span>`;
  return `<article class="pitem ${ct ? "prok" : "prfal"}" data-ic="${i[0]}"><div class="pi-main"><div class="pi-toprow"><span class="pi-tags">${invExc(i[0])}</span><span class="pi-dt" title="Número do item">${esc(i[0])}</span></div>${lead}<div class="pi-txt"><b class="pi-nome"><span class="pi-nt">${esc(nomeBonito(i[1]))}</span></b>${bal[i[0]] ? `<small class="invbal">⚖️ Balança ${esc(bal[i[0]])}</small>` : ""}${ct ? `<small class="pi-sub2"><span class="pi-vc">Loja ${esc(c.l || "0")} · Est. ${esc(c.e || "0")}</span></small>${invEtqN(i[0], "l") + invEtqN(i[0], "e") ? `<small class="invpor">🏷️ ${[["l", "Loja"], ["e", "Est."]].filter(([k]) => invEtqN(i[0], k)).map(([k, t]) => t + " " + invEtqTxt(i[0], k)).join(" · ")}</small>` : ""}${c.p ? `<small class="invpor">por ${esc(c.p)}${c.t ? " · " + new Date(c.t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}</small>` : ""}` : ""}</div>${ct ? `<div class="pi-badge"><b>${invFmt(t)}</b><span>${invMed(i[0])}</span></div>` : ""}</div>${!ct && invAba === "faltam" ? `<button type="button" class="invnt" data-naotem="${i[0]}">Não tem</button>` : ""}${invAba === "faltam" && !ct ? `<button type="button" class="invx" data-tirar="${i[0]}" aria-label="Não precisa contar">✕</button>` : invAba === "todos" && ct ? `<button type="button" class="invx" data-zerar="${i[0]}" aria-label="Apagar contagem">✕</button>` : ""}</article>`;
}
function invLinha(i, m, bal) {   // linha compacta (Faltam/Contar): contado fica marcado com ✓ verde
  const cod = i[0], c = m[cod] || {}, ct = invCont(c), pr = products.find(x => x.name && norm(x.name) === norm(i[1])), fi = invFotoDe(cod), fl = pr ? fotoLado(pr) : "", nome = esc(nomeBonito(i[1])), q = invNum(c.l) + invNum(c.e);
  const acoes = ct
    ? `<span class="ok" role="img" aria-label="Contado">✓</span>` + (invAba === "todos" ? `<button type="button" class="zr" data-zerar="${cod}" aria-label="Apagar contagem">✕</button>` : "")
    : `<button type="button" class="nt" data-naotem="${cod}">Não tem</button><button type="button" class="tr" data-tirar="${cod}" aria-label="Não precisa contar ${nome}">✕</button>`;
  const qtd = ct ? `<small style="opacity:.9;font-weight:700;margin-left:auto;white-space:nowrap">${esc(invFmt(q))} ${esc(invMed(cod))}</small>` : "";
  return `<article class="invlin${ct ? " feito" : " falta"}" data-ic="${cod}"><span class="pi-lead" data-lead="${cod}">${fi ? `<img class=\"invfoto\" src=\"${fi}\" alt=\"\">` : fl || `<span class=\"ico-tile ico-vazio\" aria-hidden=\"true\">${ico("cam", "ic")}</span>`}</span><div class=\"tx\"><b>${nome}</b><small>${esc(cod)}${bal[cod] ? ` · bal. ${esc(bal[cod])}` : ""}${ct && c.p ? ` · ${esc(c.p)}` : ""}</small></div>${qtd}${invExc(cod)}` + acoes + `</article>`;
}
function invLista() {
  const el = $("invV") && $("invV").querySelector("#list"); if (!el) return; const m = invMes(), q = norm(invQ).trim();
  const bal = invBalMapa(), col = $("invCol"); if (col) col.style.display = invAba === "inventariantes" && !q ? "none" : "";
  if (invAba === "inventariantes" && !q) { el.innerHTML = invPessoas() + `<div id="invRecent" class="invrecent" style="margin-top:10px"></div>`; const n = invPartes().length, lt = $("invV").querySelector(".listtotal"); if (lt) lt.textContent = n ? n + (n === 1 ? " usuário" : " usuários") : ""; invProg(); return; }
  let L = invAtivos().filter(i => (!q || norm(i[1] + " " + i[0] + " " + i[2] + " " + (bal[i[0]] || "")).includes(q)) && (q ? true : invAba === "todos" ? invCont(m[i[0]]) : invAba === "faltam" ? true : invCont(m[i[0]])));
  if (invAba === "todos" && !q) L = L.sort((a, b) => ((m[b[0]] || {}).t || 0) - ((m[a[0]] || {}).t || 0));   // Contar: só o que já foi contado, o último em cima
  const falt = invAba === "faltam" ? L.filter(i => !invCont(m[i[0]])).length : 0;
  el.innerHTML = L.map(i => ((invAba === "faltam" || invAba === "todos") ? invLinha : invCard)(i, m, bal)).join("") || `<p class="invsub" style="text-align:center;padding:26px 10px">${invAba === "faltam" ? "Tudo contado. ✓" : invAba === "todos" ? "Nada contado ainda.<br>Toque no botão de bipar, ou busque o produto, para começar." : "Nada por aqui."}</p>`;
  if (invAba === "todos" && !q) el.innerHTML += invXtraHtml(invXtra(), !(invIni() || {}).fim);
  const lt = $("invV").querySelector(".listtotal"); if (lt) lt.textContent = invAba === "faltam" && L.length ? (falt ? "Faltam " + falt : "Tudo contado 🎉") : L.length ? L.length + (L.length === 1 ? " item" : " itens") + (invAba === "todos" && !q ? " contado" + (L.length === 1 ? "" : "s") : " na lista") : "";
  invProg();
}
// início do balanço do mês, igual para todos (sh_cfg/inv.ini)
const invIni = () => (store.get("validamais-inv-ini", {}) || {})[invMesK()];
const invIniTxt = x => new Date(x.t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às");
function invIniPaint() { const el = $("invIni"); if (!el) return; const x = invIni(), m = invMes(), tem = (x && (x.t || x.fim)) || INV_ITENS.some(i => invFora(i[0])) || INV_ITENS.some(i => invCont(m[i[0]])); el.innerHTML = (x && x.t ? `<small>▶ Início: <b>${invIniTxt(x)}</b> · ${esc(x.por || "")}</small>` : `<button type="button" id="invComecar" class="btn">▶ Começar inventário</button>`) + (x && x.fim ? `<small>✅ Salva em <b>${invIniTxt({ t: x.fim })}</b> · ${esc(x.fimPor || "")}</small>` : "") + (tem ? `<button type="button" id="invCancela" class="invcanc">${x && x.fim ? "＋ Nova contagem" : "✕ Cancelar contagem"}</button>` : ""); }
async function invCancelar() {   // apaga início e contagens do mês (fotos e R$/kg ficam)
  const k = invMesK(), m = invMes(), cods = INV_ITENS.map(i => i[0]).filter(c => invCont(m[c])), n = cods.length;
  if (!(await askConfirm({ icon: "🗑", title: (invIni() || {}).fim ? "Começar nova contagem?" : "Cancelar a contagem?", text: `Só existe uma contagem: ${n} ${n === 1 ? "item contado será apagado" : "itens contados serão apagados"}, para todos.`, ok: "Apagar", cancel: "Voltar" }))) return;
  const vazio = {}; cods.forEach(c => { vazio[c] = { l: "", e: "", p: "", t: Date.now(), by: { l: "", e: "" }, ls: { l: [], e: [] } }; });
  const volta = {}; INV_ITENS.forEach(i => { if (invFora(i[0])) volta[i[0]] = 0; }); if (Object.keys(volta).length) invRmSalva(volta);
  const semAviso = {}; INV_ITENS.forEach(i => { if (invVer(i[0])) semAviso[i[0]] = 0; }); if (Object.keys(semAviso).length) invVerSalva(semAviso);   // contagem nova: todos voltam
  const semX = {}; invXtra().forEach(e => { semX[e.id] = { del: Date.now() }; }); if (Object.keys(semX).length) invXtraSalva(semX);
  invC[k] = { ...(invC[k] || {}), ...vazio }; store.set("validamais-inv-cont", invC);
  if (db && n) V.setDoc(V.doc(db, "sh_cfg", "inv"), { c: { [k]: vazio } }, { merge: true }).catch(e => { console.warn(e); toast("Apagado só neste aparelho (a nuvem recusou)."); });
  invIniSalva({ t: 0, por: "", fim: 0, fimPor: "" }); const f = $("invF"); if (f) f.remove(); invPaint(); toast("Contagem apagada.");
}
function invIniSalva(x) { const k = invMesK(), o = store.get("validamais-inv-ini", {}) || {}; o[k] = x; store.set("validamais-inv-ini", o); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { ini: { [k]: x } }, { merge: true }).catch(e => { console.warn(e); toast("Início salvo só neste aparelho (a nuvem recusou)."); }); invIniPaint(); }
let invCol = "l";   // coluna que está sendo contada: l = Loja, e = Estoque
const invContOn = true; // inventário: leitura contínua automática (só celular/câmera)
let invLastScan = { code: "", t: 0 }, invDupT = 0, invPausado = false;
let invRecent = [], invLastSum = null, invUltCod = "", invLido = "";   // invLido = último código bipado
let invSomado = "", invSomadoT = 0, invRep = false, invPula = "", invPulaT = 0;   // última etiqueta SOMADA: não soma de novo sozinha, só pelo botão «É outra peça»
function invRegistra(code, col, n) { const it = INV_ITENS.find(i => i[0] === code); invLastSum = { code, col, n, med: invMed(code), nome: it ? nomeBonito(it[1]) : code, ts: Date.now() }; invRecent.unshift({ ...invLastSum }); if (invRecent.length > 5) invRecent.length = 5; invContaPaint(); }
function invDesfazRec(idx) { const r = invRecent[idx]; if (!r) return; const c = invGuarda(r.code); const L = invPesagens(c, r.col); let pos = -1; for (let i = L.length - 1; i >= 0; i--) if (Math.abs(invNum(L[i]) - Number(r.n)) < 0.001) { pos = i; break; } if (pos >= 0) invTirar(r.code, r.col, pos); invRecent.splice(idx, 1); invLastSum = invRecent[0] || null; invLista(); toast("Desfeito: " + r.nome); }
function invMoveUltimo() { const r = invLastSum; if (!r) return toast("Nada para mover."); const de = r.col, para = de === "l" ? "e" : "l"; const c = invGuarda(r.code); const L = invPesagens(c, de); let pos = -1; for (let i = L.length - 1; i >= 0; i--) if (Math.abs(invNum(L[i]) - Number(r.n)) < 0.001) { pos = i; break; } if (pos < 0) return toast("Não achei essa pesagem para mover."); const lm = ((c.log || {})[de] || []).slice().reverse().find(e => Math.abs(invNum(e && e.v) - Number(r.n)) < 0.001), raw = lm ? lm.raw : ""; invTirar(r.code, de, pos); invPesar(r.code, para, r.n, raw); r.col = para; invLastSum = { ...r }; const rr = invRecent.find(x => x.ts === r.ts && x.code === r.code); if (rr) rr.col = para; invLista(); toast("Movido para " + (para === "l" ? "Loja" : "Estoque") + "."); }
const invPluMap = () => store.get("validamais-inv-plu", {}) || {};
function invPluSave(plu, code) { const m = invPluMap(); m[String(plu)] = String(code); store.set("validamais-inv-plu", m); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { plu: m }, { merge: true }).catch(e => console.warn("inv plu", e)); }
let invPendPlu = null;
function invVincLista(q) {
  const el = $("invVlist"); if (!el) return;
  const n = norm(q || "").trim();
  const L = INV_ITENS.filter(i => !n || norm(i[1] + " " + i[0]).includes(n)).slice(0, 30);
  el.innerHTML = L.map(i => `<button type="button" class="btn" data-vincitem="${esc(i[0])}" style="display:block;width:100%;text-align:left;margin-top:6px;white-space:normal"><b>${esc(nomeBonito(i[1]))}</b><br><small>${esc(i[0])}</small></button>`).join("") || `<p class="invsub" style="padding:10px 0">Nada encontrado.</p>`;
}
function invSnap(code) { const k = invMesK(); invC[k] = invC[k] || {}; const c = (invC[k][code] = invC[k][code] || { l: "", e: "" }); return { k, c }; }
function invGuarda(code) { return invSnap(code).c; }
function invPesagens(c, col) { const L = (c.ls || {})[col] || [], tot = invNum(c[col]); return Math.abs(L.reduce((a, v) => a + invNum(v), 0) - tot) < 0.001 ? L.slice() : (tot > 0 ? [c[col]] : []); }   // contagem antiga sem lista vira 1 pesagem
function invGrava(code, c, col) { c.p = myName(); c.t = Date.now(); c.by = c.by || {}; c.by[col] = c.p; invCloud(code); }
async function invZerar(code) {   // ✕ da aba Contar: apaga só a contagem (o item volta para Faltam)
  const it = INV_ITENS.find(i => i[0] === code), c = invMes()[code] || {}; if (!it) return;
  if (!(await askConfirm({ icon: "🗑", title: "Apagar a contagem?", text: `${nomeBonito(it[1])}: ${invFmt(invNum(c.l) + invNum(c.e))} ${invMed(code)}. O produto continua na lista, em Faltam.`, ok: "Apagar", cancel: "Voltar" }))) return;
  invLimpar(code); invLista(); toast("Contagem apagada.");
}
const invLimite = code => INV_UNID.has(code) ? 100 : 50;   // acima disso, pede confirmação
async function invConfere(n, code) {
  if (!(n > invLimite(code))) return true;
  const it = INV_ITENS.find(i => i[0] === code);
  return !!(await askConfirm({ icon: "⚠️", title: `Tem certeza? ${invFmt(n)} ${invMed(code)}`, text: `${it ? nomeBonito(it[1]) : code}: esse valor está alto. Confira antes de somar.`, ok: "Sim, está certo", cancel: "Corrigir" }));
}
function invPesar(code, col, v, raw) { if (invFora(code)) invRmSalva({ [code]: 0 }); const c = invGuarda(code), L = invPesagens(c, col).concat(invFmt(v)); c.ls = c.ls || {}; c.ls[col] = L; c.log = c.log || { l: [], e: [] }; c.log[col] = Array.isArray(c.log[col]) ? c.log[col] : []; c.log[col].push({ v: invFmt(v), t: Date.now(), raw: String(raw || ''), por: myName() }); c[col] = invFmt(L.reduce((a, x) => a + invNum(x), 0)); invGrava(code, c, col); const d = String(raw || ""); if (/^\d+$/.test(d)) { invSomado = d; invSomadoT = Date.now(); invRep = false; } }
function invTirar(code, col, i) { invSomado = ""; invRep = false; const c = invGuarda(code), L = invPesagens(c, col); const val = L[i]; L.splice(i, 1); c.ls = c.ls || {}; c.ls[col] = L; c.log = c.log || { l: [], e: [] }; const lg = Array.isArray(c.log[col]) ? c.log[col] : []; let p = -1; for (let j = lg.length - 1; j >= 0; j--) { if (Math.abs(invNum(lg[j] && lg[j].v) - invNum(val)) < 0.001) { p = j; break; } } if (p >= 0) lg.splice(p, 1); c.log[col] = lg; c[col] = L.length ? invFmt(L.reduce((a, x) => a + invNum(x), 0)) : ""; invGrava(code, c, col); }
function invNaoTem(code) { const c = invGuarda(code); c.l = "0"; c.e = "0"; c.ls = { l: [], e: [] }; c.log = { l: [], e: [] }; c.p = myName(); c.t = Date.now(); c.by = { l: c.p, e: c.p }; invCloud(code); }
function invLimpar(code) { invSomado = ""; invRep = false; const c = invGuarda(code); c.l = ""; c.e = ""; c.ls = { l: [], e: [] }; c.log = { l: [], e: [] }; c.by = { l: "", e: "" }; c.p = ""; c.t = Date.now(); invCloud(code); }
function invEtqN(code, col) {   // quantas das pesagens vieram de etiqueta bipada (fora: caixa e digitado no cartão)
  const c = invMes()[code] || {}, lg = (c.log || {})[col], livres = (Array.isArray(lg) ? lg : []).slice();
  return invPesagens(c, col).reduce((n, v) => { const j = livres.findIndex(e => Math.abs(invNum(e && e.v) - invNum(v)) < 0.001); if (j < 0) return n; const e = livres.splice(j, 1)[0]; return /^\d+$/.test(String(e.raw || "")) ? n + 1 : n; }, 0);
}
const invEtqTxt = (code, col) => { const n = invEtqN(code, col); return n ? n + (n === 1 ? " etiqueta" : " etiquetas") : ""; };
const invEtqSuf = (code, col) => { const t = invEtqTxt(code, col); return t ? " · " + t : ""; };
function invContaPaint() {   // contador grande na câmera: peças (etiquetas) do último item somado
  let el = $("invConta"); const rd = $("reader");
  const r = scanMode === "inv" ? invLastSum : null, n = r ? invEtqN(r.code, r.col) : 0;
  if (!n) { if (el) el.style.display = "none"; return; }
  if (!el) { if (!rd) return; el = document.createElement("div"); el.id = "invConta"; el.setAttribute("aria-live", "polite"); el.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:0 0 8px;padding:8px 14px;border-radius:14px;color:#fff"; rd.parentNode.insertBefore(el, rd); }
  const c = invMes()[r.code] || {};
  el.style.background = r.col === "e" ? "#6a4a12" : "#163a2a"; el.style.display = "flex";
  el.innerHTML = `<b style="font-size:48px;line-height:1">${n}</b><div style="min-width:0"><b style="display:block;font-size:16px">${n === 1 ? "peça" : "peças"} · ${esc(c[r.col] || "0")} ${esc(r.med)}</b><span style="display:block;font-size:13px;opacity:.85">${esc(r.nome)} · ${r.col === "l" ? "Loja" : "Estoque"}</span></div>` + (invRep && invSomado ? `<button type="button" id="invOutra" style="margin-left:auto;flex:0 0 auto;min-height:52px;max-width:130px;border:0;border-radius:12px;background:#f3d87a;color:#1a1408;font:800 14px/1.2 inherit;font-family:inherit;padding:8px 10px">É outra peça, somar</button>` : "") + `<button type="button" id="invUndo" style="flex:1 0 100%;min-height:44px;border:1px solid rgba(255,255,255,.4);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font:700 14px/1.2 inherit;font-family:inherit">↶ Desfazer +${esc(invFmt(r.n))} ${esc(r.med)}</button>`;
  $("invUndo").onclick = () => { const raw = invSomado; invDesfazRec(0); invPula = raw; invPulaT = Date.now(); invContaPaint(); };
  const bt = $("invOutra"); if (bt) bt.onclick = () => { const raw = invSomado; invRep = false; bt.remove(); invScan(raw, false, true); };
}
function invChips(code, col) { const c = invMes()[code] || {}, L = invPesagens(c, col); return L.length ? `<div class="invchips">${L.map((v, i) => `<button type="button" data-del="${code}|${col}|${i}" aria-label="Apagar ${esc(v)}">${esc(v)} <i>✕</i></button>`).join("")}</div>` : ""; }
function invMesPrev(k){ const m=String(k||invMesK()).match(/^(\d{4})-(\d{2})$/); if(!m) return ''; let y=+m[1], mo=+m[2]-1; if(mo<1){mo=12;y--;} return y+'-'+String(mo).padStart(2,'0'); }
function invArqList(){ return (store.get('validamais-inv-arq', []) || []); }
function invArqSave(list){ store.set('validamais-inv-arq', list.slice(0,12)); if (db) V.setDoc(V.doc(db,'sh_cfg','inv'), { arq: list.slice(0,12) }, { merge:true }).catch(e=>console.warn('inv arq',e)); }
// v1120: itens FORA DA LISTA, acrescentados «com ressalva» (não contam no total nem no progresso da lista)
const invXtra = () => Object.entries(((store.get("validamais-inv-x", {}) || {})[invMesK()]) || {}).map(([id, x]) => ({ id, ...x })).filter(x => !x.del && x.n).sort((a, b) => a.t - b.t);
function invXtraSalva(x) { const k = invMesK(), o = store.get("validamais-inv-x", {}) || {}; o[k] = { ...(o[k] || {}), ...x }; store.set("validamais-inv-x", o); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { x: { [k]: x } }, { merge: true }).catch(e => { console.warn(e); toast("Salvo só neste aparelho (a nuvem recusou)."); }); }
const invXtraOnde = x => x.col === "e" ? "Estoque" : "Loja";
function invXtraHtml(L, apaga) {
  if (!L.length) return "";
  return `<div class="invx"><b>⚠️ Fora da lista · com ressalva (${L.length})</b>${L.map(x => `<div class="invxl"><span><strong>${esc(x.n)}</strong><small>${esc(x.obs || "")}${x.cod ? " · cód. " + esc(x.cod) : ""} · ${esc(x.por || "")}</small></span><em>${esc(x.q)} ${esc(x.med || "KG")}<small>${invXtraOnde(x)}</small></em>${apaga ? `<button type="button" data-xdel="${esc(x.id)}" aria-label="Apagar ${esc(x.n)}">✕</button>` : ""}</div>`).join("")}</div>`;
}
function invXtraForm(raw) {
  const d = String(raw || "").replace(/\D/g, ""), sc = isScale(d) ? parseScale(d) : null, plu = sc ? String(Number(sc.item)) : "";
  const ant = invXtra().reverse().find(x => x.cod && (x.cod === d || (plu && x.plu === plu)));
  invFolha(`<b>➕ Acrescentar com ressalva</b><span>Item fora da lista. Soma em <b>${invCol === "l" ? "Loja" : "Estoque"}</b>.</span>
    <input id="invXn" class="invxin" placeholder="Nome do produto" autocomplete="off" value="${esc(ant ? ant.n : "")}">
    <div class="invxq"><input id="invXq" class="invxin" inputmode="decimal" placeholder="PESO da etiqueta" value="${sc && sc.kg > 0 ? invFmt(sc.kg) : ""}"><select id="invXm" class="invxin" aria-label="Medida"><option>KG</option><option>UNID</option></select></div>
    <input id="invXo" class="invxin" placeholder="Ressalva (ex.: sem cadastro)" autocomplete="off" value="Fora da lista">
    <div class="invbt"><button type="button" class="btn" id="invXok" data-cod="${esc(d)}" data-plu="${esc(plu)}">Acrescentar</button><button type="button" class="btn" id="invF0">Cancelar</button></div>`);
  const f = $(ant ? "invXq" : "invXn"); if (f) f.focus();
}
function invArquivar(){ const m=invMes(), itens={}; INV_ITENS.forEach(i=>{ const c=m[i[0]]; if(c && (invCont(c) || c.p || c.t)) itens[i[0]]={l:c.l||'',e:c.e||'',p:c.p||'',t:c.t||0}; }); const tl=INV_ITENS.reduce((a,i)=>a+invNum((m[i[0]]||{}).l),0), te=INV_ITENS.reduce((a,i)=>a+invNum((m[i[0]]||{}).e),0), n=invAtivos().filter(i=>invCont(m[i[0]])).length; const snap={ id:String(Date.now()), x:invXtra(), mes:invMesK(), fim:Date.now(), por:myName().slice(0,40), totalL:invFmt(tl), totalE:invFmt(te), n, itens }; const list=invArqList().filter(x=>x&&x.id!==snap.id); list.unshift(snap); invArqSave(list); }
function invPrevBase(code){ const pk=invMesPrev(invMesK()); const prev=(invC[pk]||{})[code]; if(prev && (invNum(prev.l)+invNum(prev.e)>0 || invCont(prev))) return prev; const arq=invArqList()[0]; if(arq && arq.itens && arq.itens[code]) return arq.itens[code]; return null; }
function invPrevTxt(code){ const prev=invPrevBase(code); if(!prev) return ''; const t=invNum(prev.l)+invNum(prev.e); if(!(t>0) && !invCont(prev)) return ''; const md=invMed(code); const cur=invNum((invMes()[code]||{}).l)+invNum((invMes()[code]||{}).e); const delta = (invCont(invMes()[code]||{}) ? cur - t : null); const d = delta===null? '' : (delta===0? ' (igual)' : ' (' + (delta>0?'+':'') + invFmt(Math.round(delta*1000)/1000) + ' ' + md + ')'); return '<small style="display:block;margin-top:4px;opacity:.8">Contagem anterior: <b>' + esc(invFmt(t)) + ' ' + esc(md) + '</b>' + esc(d) + '</small>'; }
function invTaraGet(code){ const t=store.get('validamais-inv-tara',{})||{}; return { item: t[code]||'', last: t.__last||'' }; }
function invTaraSet(code,val){ const t=store.get('validamais-inv-tara',{})||{}; if(val) { t[code]=val; t.__last=val; } store.set('validamais-inv-tara',t); }
// v1122: «Por CX» (caixa fechada): quantas caixas × kg de cada uma; caixas com outro peso entram em outra linha
const invCxBt = code => `<div class="invbt"><button type="button" class="btn invcxbt" data-cx="${esc(code)}">📦 Por CX (caixa fechada)</button></div>`;
const invCxLinha = md => `<div class="invcxl"><input class="cxq" inputmode="numeric" placeholder="Caixas" aria-label="Quantas caixas"><i>×</i><input class="cxk" inputmode="decimal" placeholder="${md} por caixa" aria-label="${md} por caixa"><b class="cxs">0</b></div>`;
function invCxForm(code) {
  const it = INV_ITENS.find(i => i[0] === code); if (!it) return; const md = invMed(code), c = invMes()[code] || {};
  invFolha(`<b>${esc(nomeBonito(it[1]))}</b><span>📦 Caixa fechada · já tem Loja <b>${esc(c.l || "0")}</b> · Estoque <b>${esc(c.e || "0")}</b> ${md}</span>
    <select id="invCxCol" class="invxin" aria-label="Somar em"><option value="l"${invCol === "l" ? " selected" : ""}>Somar na Loja</option><option value="e"${invCol === "e" ? " selected" : ""}>Somar no Estoque</option></select>
    <div id="invCxL" data-md="${md}">${invCxLinha(md)}</div>
    <div class="invbt"><button type="button" class="btn" id="invCxMais">➕ Caixa com outro peso</button></div>
    <div id="invCxT" class="invkg">Total: <b>0 ${md}</b></div>
    <div class="invbt"><button type="button" class="btn" id="invCxOk" data-ic="${esc(code)}">Somar</button><button type="button" class="btn" id="invF0">Cancelar</button></div>`);
  const q = $("invCxL").querySelector(".cxq"); if (q) q.focus();
}
function invCxCalc() {   // devolve as linhas preenchidas por inteiro; ruim = linha pela metade ou número quebrado de caixas
  const box = $("invCxL"); if (!box) return null; const md = box.dataset.md, L = []; let ruim = false, total = 0;
  box.querySelectorAll(".invcxl").forEach(l => { const a = l.querySelector(".cxq").value.trim(), b = l.querySelector(".cxk").value.trim(), q = invNum(a), k = invNum(b), v = Math.round(q * k * 1000) / 1000;
    l.querySelector(".cxs").textContent = v > 0 ? invFmt(v) : "0"; if (!a && !b) return; if (!(q > 0) || !(k > 0) || !Number.isInteger(q)) { ruim = true; return; } L.push({ q, k, v }); total += v; });
  total = Math.round(total * 1000) / 1000; $("invCxT").innerHTML = `Total: <b>${invFmt(total)} ${md}</b>`; return { L, total, ruim, md };
}
function invPesarFolha(code, aviso) {   // bipou (etiqueta sem preco): digitar o peso direto
  const it = INV_ITENS.find(i => i[0] === code); if (!it) return; const c = invMes()[code] || {}, col = invCol === "l" ? "Loja" : "Estoque", md = invMed(code);
  const tara = invTaraGet(code); const taraVal = tara.item || tara.last || '';
  const ant = invPrevTxt(code);
  invFolha(`<b>${esc(nomeBonito(it[1]))}</b><span>${esc(code)}${invBalTxt(code)} · soma em <b>${col}</b> · já tem <b>${esc(c[invCol] || "0")} ${md}</b>${invEtqSuf(code, invCol)}</span>${aviso || ""}${ant}${invChips(code, invCol)}
  <input id="invFq" inputmode="decimal" autocomplete="off" placeholder="${md}" data-ic="${code}">
  <details class="invbox" id="invBox"><summary>Peso da caixa (tara)</summary>
    <div class="invbox-g"><label><i>Bruto (${md})</i><input id="invBruto" inputmode="decimal" placeholder="0" data-ic="${code}"></label>
    <label><i>Tara caixa (${md})</i><input id="invTara" inputmode="decimal" placeholder="0" value="${esc(taraVal)}"></label></div>
    <div class="invbox-r" id="invLiq">Líquido: <b>0 ${md}</b></div>
    <div class="invbt"><button type="button" class="btn" id="invFsCaixa" data-ic="${code}">Somar líquido da caixa</button></div>
  </details>
  ${invCxBt(code)}
  <div class="invbt"><button type="button" class="btn" id="invFs" data-ic="${code}">Somar e bipar próximo</button><button type="button" class="btn" id="invF0">Fechar</button></div>`);
  const calc = () => { const b=invNum($("invBruto")&&$("invBruto").value), t=invNum($("invTara")&&$("invTara").value), liq=Math.max(0, Math.round((b-t)*1000)/1000); const el=$("invLiq"); if(el) el.innerHTML = `Líquido: <b>${invFmt(liq)} ${md}</b>` + (t>0&&b>0&&b<=t?` <span style="color:#b42318">(confira bruto/tara)</span>`:''); };
  const b1=$("invBruto"), t1=$("invTara"); if(b1) b1.addEventListener('input',calc); if(t1) t1.addEventListener('input',calc); calc();
  $("invFq").focus();
}
function invAchar(code) {   // acha o item do formulário pelo que foi bipado: número do item, EAN ou cadastro do app (EAN / código de balança → código interno)
  const d = String(code).replace(/\D/g, ""); if (!d) return null;
  const por = n => INV_ITENS.find(i => i[0] === String(n));
  const plu = invPluMap();
  if (isScale(d)) {   // etiqueta da balança: o cód. de balança vem dentro do código lido (com ou sem o último dígito do cadastro)
    const n = Number(parseScale(d).item), bal = invBalMapa(), acha = f => { const L = INV_ITENS.filter(i => bal[i[0]] && f(String(bal[i[0]])) === n); return L.length === 1 ? L[0] : null; };
    const m = plu[String(n)] || plu[String(Number(d))] || plu[d];
    const b = (m && por(m)) || acha(v => Number(v)) || por(n) || (n > 0 && acha(v => v.length > 1 ? Number(v.slice(0, -1)) : NaN)); if (b) return b;
  }
  const m2 = plu[d]; if (m2 && por(m2)) return por(m2);
  let r = por(Number(d)) || INV_ITENS.find(i => i[2] && i[2].replace(/\D/g, "") === d); if (r) return r;
  const P = products.concat(rawAllAtivos()), pk = isScale(d) ? P.find(p => pluIgual(p, Number(parseScale(d).item))) : P.find(p => p.barcode === d);
  if (pk) { r = por(pk.codigo_doacao) || INV_ITENS.find(i => i[2] && pk.barcode && i[2].replace(/\D/g, "") === String(pk.barcode)); if (r) return r;
    const nn = norm(pk.name || ""); r = INV_ITENS.find(i => norm(i[1]) === nn); if (r) return r; }
  return null;
}
function invPausa() {   // pausa o leitor contínuo enquanto aparece uma folha ou confirmação
  if (invContOn && scanMode === "inv" && !$("modal").classList.contains("hidden")) { stopScanner(); $("modal").classList.add("hidden"); invPausado = true; invLastScan = { code: "", t: 0 }; }
}
function invFolha(h) { invPausa(); let f = $("invF"); if (!f) { f = document.createElement("div"); f.id = "invF"; f.className = "invf"; $("invV").appendChild(f); } f.innerHTML = h; invMarcaSel(f); return f; }
// v1121: com a folha de um item aberta, mostra qual é: foto e selo na folha, e o cartão dele destacado na lista
function invMarcaSel(f) {
  const v = $("invV"), b = f.querySelector("#invEs, #invFs, #invFsoma, #invCxOk, [data-verif]"), code = b ? (b.dataset.ic || b.dataset.verif) : "";
  v.querySelectorAll("#list [data-ic].sel").forEach(el => el.classList.remove("sel"));
  const it = code && INV_ITENS.find(i => i[0] === code); if (!it) return;
  const card = v.querySelector(`#list article[data-ic="${code}"]`), nome = f.querySelector("b");
  const img = (card && card.querySelector(".pi-lead img")), src = invFotoDe(code) || (img && img.getAttribute("src")) || fotoDe({ name: it[1] }) || "";
  if (nome) { const cab = document.createElement("div"); cab.className = "invsel"; cab.innerHTML = `${src ? `<img src="${src}" alt="">` : ""}<div><small>✔ ITEM SELECIONADO</small></div>`; f.insertBefore(cab, f.firstChild); cab.lastChild.appendChild(nome); }
  if (card) { card.classList.add("sel"); card.scrollIntoView({ block: "start", behavior: "smooth" }); }
}
let invBanT = 0;
function invBanner(it, msg, sub, col) {
  const v = $("invV"); if (!v) return; let b = $("invBan");
  const foto = (invFotoDe && invFotoDe(it[0])) || ""; const pr = products.find(x => x.name && norm(x.name) === norm(it[1]));
  const img = foto ? `<img src="${foto}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:10px;flex:0 0 56px;background:#eee">` : (pr && fotoDe(pr) ? `<span style="width:56px;height:56px;flex:0 0 56px;display:flex;align-items:center;justify-content:center">${fotoLado(pr)}</span>` : `<span class="ico-tile ico-vazio" aria-hidden="true" style="width:56px;height:56px;flex:0 0 56px">${ico("cam","ic")}</span>`);
  const ac = col || invCol;
  const cor = ac === "e" ? "#6a4a12" : "#163a2a";
  const bord = ac === "e" ? "#e5c158" : "#2ea86a";
  if (!b) { b = document.createElement("div"); b.id = "invBan"; b.style.cssText = "position:sticky;top:0;z-index:40;margin:8px 0;padding:10px 12px;border-radius:14px;color:#fff7e6;box-shadow:0 6px 18px rgba(0,0,0,.22);display:flex;gap:10px;align-items:center"; v.insertBefore(b, v.firstChild && v.firstChild.nextSibling ? v.firstChild.nextSibling : null); }
  b.style.background = cor; b.style.border = "2px solid " + bord; b.style.color = ac === "e" ? "#fff7e6" : "#eafff3";
  const areaTag = `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(255,255,255,.18)">${ac === "e" ? "ESTOQUE" : "LOJA"}</span>`;
  const mover = invLastSum ? `<button type="button" id="invMove" style="margin-left:auto;flex:0 0 auto;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">Mover p/ ${invLastSum.col === "l" ? "Estoque" : "Loja"}</button>` : "";
  b.innerHTML = `${img}<div style="min-width:0;flex:1"><b style="display:block;font-size:16px;line-height:1.2;white-space:normal">${esc(nomeBonito(it[1]))}${areaTag}</b><small style="display:block;opacity:.85;margin-top:2px">${esc(it[0])}${invBalTxt(it[0])}</small><div style="margin-top:4px;font-size:15px"><b>${esc(msg)}</b>${sub ? ` <span style="opacity:.85">${esc(sub)}</span>` : ""}</div></div>${mover}`;
  b.style.display = "flex"; clearTimeout(invBanT); invBanT = setTimeout(() => { if (b) b.style.display = "none"; }, 4200);
}
const INV_PRECO_TESTE = 0;   // teste de preço fixo desligado (v1118): deu peso errado
async function invScan(code, fromManual, force) {
  invLido = String(code);
  const raw = String(code).replace(/\D/g, "");
  // proteção contra bip duplicado (leitor disparou 2x na mesma etiqueta ou câmera repetiu o quadro)
  const agora = Date.now(), cont = invContOn && scanMode === "inv" && !$("modal").classList.contains("hidden");
  if (!force && !fromManual && raw && raw === invPula && agora - invPulaT < 3000) { invPulaT = agora; return; }   // desfeita e ainda na câmera: não volta sozinha
  const _dupMesmo = !force && raw && (raw === invSomado || (raw === invLastScan.code && (cont || (agora - invLastScan.t) < 1800)));
  if (_dupMesmo) {
    stopScanner();
    if (raw === invSomado && !invRep && agora - invSomadoT >= 1800) { invRep = true; invContaPaint(); }
    const msg = (raw === invSomado && invRep)
      ? "Mesmo código/etiqueta já somado. Quer somar outra peça igual?"
      : "Mesma etiqueta/código lido de novo. Quer somar mesmo assim?";
    const jaMostrou = (agora - invDupT) < 1200;
    invDupT = agora;
    const retomar = () => { invLastScan = { code: "", t: 0 }; invDupT = 0; const ov=$("invDupOverlay"); if(ov){ ov.classList.remove("on"); ov.innerHTML=""; } const sm2=$("scanMsg"); if(sm2) sm2.textContent = "Aponte para a etiqueta. A leitura é contínua."; if (scanMode === "inv" && !invPausado && $("modal") && !$("modal").classList.contains("hidden")) openScan("inv"); };
    const somarMesmo = () => { const ov=$("invDupOverlay"); if(ov){ ov.classList.remove("on"); ov.innerHTML=""; } const sm2=$("scanMsg"); if(sm2) sm2.textContent = "Aponte para a etiqueta. A leitura é contínua."; invLastScan = { code: "", t: 0 }; invDupT = 0; invScan(code, fromManual, true); };
    if (!jaMostrou) {
      let ov = $("invDupOverlay");
      if (!ov) { ov = document.createElement("div"); ov.id = "invDupOverlay"; const sa=$("scannerArea"); if (sa) sa.appendChild(ov); }
      ov.innerHTML = '<b>⚠️ Código igual / etiqueta igual</b><p>' + esc(msg) + '</p><div class="row"><button type="button" class="btn sim" id="invDupSim">Sim, somar e continuar</button><button type="button" class="btn nao" id="invDupNao">Não, continuar</button></div>';
      ov.classList.add("on");
      const sm = $("scanMsg"); if (sm) sm.textContent = "Câmera pausada: código/etiqueta igual.";
      const bs = $("invDupSim"); if (bs) bs.onclick = somarMesmo;
      const bn = $("invDupNao"); if (bn) bn.onclick = retomar;
      toast("Código/etiqueta igual. Câmera pausada.");
    }
    return;
  }
  const invMesmoCod = !!(raw && raw === invLastScan.code);
  invLastScan = { code: raw, t: agora };
  if (!cont) { stopScanner(); closeModal(); }
  const it = invAchar(code); sinal(it ? "ok" : "erro");
  if (invMesmoCod) { try { sinal("erro"); } catch (e) {} toast("⚠️ Código igual ao anterior" + (it ? ": " + nomeBonito(it[1]) : ".")); }
  if (!it) {
    const plu = isScale(raw) ? String(Number(parseScale(raw).item)) : "";
    invFolha(`<div style="background:#7a1020;color:#fff;border:2px solid #ff5a6e;border-radius:12px;padding:12px 14px;margin-bottom:8px"><b style="display:block;font-size:18px;letter-spacing:.02em">⚠️ FORA DA LISTA</b><span style="display:block;margin-top:4px;font-size:14px">Este código não está na lista do inventário.</span></div><span>Código lido: <b>${esc(code)}</b></span>${plu ? `<span>⚖️ Cód. de balança na etiqueta: <b>${esc(plu)}</b> (nenhum item da lista tem esse código)</span>` : ""}${plu ? `<div class="invbt"><button type="button" class="btn" id="invVinc" data-plu="${esc(plu)}" data-raw="${esc(code)}">Vincular este PLU a um item</button></div>` : ""}<div class="invbt"><button type="button" class="btn" id="invXadd" data-raw="${esc(code)}">➕ Acrescentar com ressalva</button></div><div class="invbt"><button type="button" class="btn" id="invF2">Procurar pelo nome</button><button type="button" class="btn" id="invF1">Bipar outro</button></div>`);
    return; }
  const { c } = invSnap(it[0]), colNome = invCol === "l" ? "Loja" : "Estoque", d = String(code).replace(/\D/g, ""), outro = invCol === "l" ? "e" : "l", quem = (c.by && c.by[invCol]) || "";
  const aviso = (quem && quem !== myName()) ? `<small style="color:#a86b00;display:block;margin-top:4px">⚠️ ${esc(colNome)} já foi contado por ${esc(quem)}. Ao somar, você adiciona na mesma contagem.</small>` : "";
  if (isScale(d)) {   // etiqueta de balança
    const sc = parseScale(d), pr = store.get("validamais-inv-preco", {}) || {};
    let kg = sc.kg > 0 ? sc.kg : 0;
    let kgPreco = INV_PRECO_TESTE || Number(pr[it[0]]) || 0;
    if (!(kg > 0) && sc.total > 0 && !(kgPreco > 0)) { // tenta preço já salvo pelo nome (doação/cadastro)
      const pk = (typeof precoKg === "function" ? (precoKg(nomeBonito(it[1])) || precoKg(it[1])) : 0);
      if (pk > 0) kgPreco = pk;
    }
    if (!(kg > 0) && sc.total > 0 && kgPreco > 0) kg = Math.round(sc.total / kgPreco * 1000) / 1000;
    // auto-soma quando já dá para calcular o peso (sem perguntar)
    if (kg > 0) {
      invPausa();
      if (invUltCod && invUltCod !== it[0]) { const ant = INV_ITENS.find(i => i[0] === invUltCod); const ok = await askConfirm({ icon: "⚠️", title: "Produto diferente", text: `Bipou: ${nomeBonito(it[1])}.\nAnterior: ${ant ? nomeBonito(ant[1]) : invUltCod}.\nConfere?`, ok: "Sim, continuar", cancel: "Cancelar" }); if (!ok) { if (invContOn && invPausado) { invPausado = false; return openScan("inv"); } return; } }
      if (!(await invConfere(kg, it[0]))) { // valor alto: abre folha para confirmar/ajustar
        invEtq = { it: it[0], kg: sc.kg > 0 ? sc.kg : 0, total: sc.kg > 0 ? 0 : sc.total, kgPreco };
        invFolha(`<b>${esc(nomeBonito(it[1]))}</b><span>${esc(it[0])}${invBalTxt(it[0])} · soma em <b>${colNome}</b> · já tem <b>${esc(c[invCol] || "0")} KG</b>${invEtqSuf(it[0], invCol)}</span>${aviso}<div id="invFkg" class="invkg">Peso: <b>${invFmt(kg)} kg</b> <i>(confira — valor alto)</i></div><div class="invbt"><button type="button" class="btn" id="invFsoma" data-ic="${it[0]}">Somar e bipar próximo</button><button type="button" class="btn" id="invF0">Cancelar</button></div>`);
        invEtqCalc(); return;
      }
      invPesar(it[0], invCol, kg, code); invRegistra(it[0], invCol, kg); invUltCod = it[0];
      if (kgPreco > 0 && !INV_PRECO_TESTE) { const pr2 = store.get("validamais-inv-preco", {}) || {}; pr2[it[0]] = kgPreco; store.set("validamais-inv-preco", pr2); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { pr: { [it[0]]: kgPreco } }, { merge: true }).catch(e => console.warn("inv preço", e)); }
      const c2 = (invC[invMesK()] || {})[it[0]] || {};
      invBanner(it, `+ ${invFmt(kg)} kg`, `${INV_PRECO_TESTE && !(sc.kg > 0) ? "· TESTE R$ " + brl(INV_PRECO_TESTE) + "/kg " : ""}· ${colNome}: ${c2[invCol] || "0"} kg${invEtqSuf(it[0], invCol)}`);
      const f = $("invF"); if (f) f.remove();
      const paused = invPausado; invPausado = false; invLista(); toast("Somou " + invFmt(kg) + " kg."); if (invContOn && !paused && !$("modal").classList.contains("hidden")) return; return openScan("inv");
    }
    // não deu para calcular o peso (falta R$/kg): pergunta 1 vez e guarda
    invEtq = { it: it[0], kg: 0, total: sc.total, kgPreco };
    invFolha(`<b>${esc(nomeBonito(it[1]))}</b><span>${esc(it[0])}${invBalTxt(it[0])} · soma em <b>${colNome}</b> · já tem <b>${esc(c[invCol] || "0")} KG</b>${invEtqSuf(it[0], invCol)}</span>${aviso}${sc.kg > 0 ? "" : `<div class="invpk"><b>👇 DIGITE O PREÇO DO KG</b><img src="${INV_ETQ_IMG}" alt="Na etiqueta, o preço do kg é o número ao lado de R$/kg, acima do total"><small>É o número ao lado de <strong>R$/kg</strong>. Não é o TOTAL (R$ ${brl(sc.total)}).</small></div><input id="invFp" class="invpkin" inputmode="decimal" aria-label="Preço do KG" placeholder="Preço do KG (R$/kg)" value="${invEtq.kgPreco ? String(invEtq.kgPreco).replace(".", ",") : ""}">`}<div id="invFkg" class="invkg"></div>${invCxBt(it[0])}<div class="invbt"><button type="button" class="btn" id="invFsoma" data-ic="${it[0]}">Somar e bipar próximo</button><button type="button" class="btn" id="invF0">Cancelar</button></div>`);
    invEtqCalc(); const fp = $("invFp"); if (fp && !invEtq.kgPreco) fp.focus(); return;
  }
  invEtq = null;
  invPesarFolha(it[0], aviso);
}
let invEtq = null;
// v1119: foto de uma etiqueta real com o R$/kg marcado, mostrada quando o app pede o preço do KG
const INV_ETQ_IMG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAkGBwgHBgkIBwgKCgkLDRYPDQwMDRsUFRAWIB0iIiAdHx8kKDQsJCYxJx8fLT0tMTU3Ojo6Iys/RD84QzQ5Ojf/2wBDAQoKCg0MDRoPDxo3JR8lNzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzf/wAARCAEQAeADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCtHHVuKHdwBTE5rV0aDz7pVAzzjFcVjdlvSfD0t4wOPlHUngCult/CtlGuJSWP+yoFbkEK28SxIAFXqB61JWqikQYv/CNad/cf/vof4Uh8M6b/AHHH4j/CtrNLinZAYp8M6Z/cf8x/hTf+EX03+7J+Y/wrbxRRZAYh8L6Z/cf/AL6H+FA8L6aP4ZPzH+FbdAosgMP/AIRXTCCDG/5j/ClTwrpatnymI9CRityiiyAwf+EU0r/nm/8A30P8KP8AhFdKx/q3/Mf4VvUmKLIDDHhXS/8Anm/5j/Cl/wCEX0wf8s3/ADH+FbgpO9FkBi/8Ixpn/PJ/++qd/wAI1pn/ADyb/vqtjvS0aAY//CNaWRgwH67qaPDemA8Qt/31W1SGgRlDw/pwH+pP4tSNoGnHrAf++q1qMUDMj/hHtLPW2z/wI0n/AAjekkc2g/76Na+KKLgYx8L6MTk2Sk/7xo/4RfRf+fFPzNbNGKLhYx/+EZ0f/nxT8zTh4c0gdLGP8Sa1qAKAsjLHh7SQP+PCL9f8aT/hH9J/58Iv1rVxS4oCxljQdKHAsIv1pP7A0n/nxi/X/GtQYPSlAoAy/wCwtM/58YfyNKND0sf8uMP5Vp4pKBmedF00/wDLjD+VH9iaZ/z4w/lWjR3oAzv7G03/AJ8YP++aX+yNO6fYoP8AvitCkIpAUhpVh/z5wf8AfAoGlaeMj7HB/wB8Cr2KBxQBR/suwHH2OAf9sxTxp9mOlpB/37FWsc0uKAKv9n2eci1gH/bMU77DaD/l1h/79irFLTAr/Y7btbw/9+xTvslv/wA8Iv8Av2KnoxQBCbaH/njF/wB8ClWCIdIox9EFTUY9KAIhDGOkaD6KKcI1H8Kj6Cn4paAGGJD1RfyFGxcfdX8qfRQA3aP7o/KjYMdB+VPxRQAzYvdVP4UGNf7i/kKfRQBH5SZ+4mf90UGCNhho0I91FS0Gi4GXe6Hp94hWS3VSf4kGK8g+IfhUaPN9ohX92TzgcEZ617lXFfFlF/4RlnIG7dgH8qHsOLaZxijBrrPBdtvu1kIyEy35Vya53CvRPB1t5Vi8pHLYX+pqIrUTZ0GKQdaXI9KD7VoITA68g+oo3Ffv4x6igUooAD6jpRTSuDlDtPp2P4UB8EBxtPY9j+NACmloooABRRRQAUUUUAFFFFACUtJS0gEpQMUZpM0AHWijNGaADHFFHeloASilBFIetAwooooAKBQaQ8An05oAE+6MdDk0tIPuLg9qXpQAlHtQeaMZ6UgCgc0Z6UuQBQAlL2oz1oFABmkpTSYwOtAC0ueaO1JQAopaSnUAJRSnk0UwCl6UCkoAUmgUgoPtSAPaloooAWlFNpGYL1PXp70wFIzQWwcDk+gpoDv975V9O5/wp4AAwBgUgE2knLHPpjpTqSimAVxPxZI/4RpV6kyf4V21cZ8Txv0iCMd5CcflSew1uchAm6dF9TXqWjw+TpkC4wSu4/jXmWi/6RqEadckCvWVUIoQdFGKUNiQxRS0VYCUUUUAGKMcYxxRmigBmwr9w8f3T0/ChXDHacqw7GnmkYBwAwz6e1ABS0z5k9XX17j/ABpwYMu5TkUALSUtID1pAFLRRzQAHikzilNIaACjBoApfxoAbS0vJooATrRiiloAQUUtBoASlFFFACYzSN90n2p1Nl4jbFAxcYoxSnqaBQAlAHNFFIAIpCKXPFGeKAG4PTtS45pQKO9ACEGgdKXoKBzQAYpaTrS0AAo5pQKDQADpzS9qO1AoATFLS4opgJSd6XFISASByfQUgF9KQtjjqfQUYJ6nA9qUADhRgUANwx/2f1NKqqpJHJPc8mnUUwFzS02igBw6UUgooAU4rj/iMu6yth/tH+ldfXLeP0zpcTn+Fz/L/wCtSlsNbnC/DWUXutJnkKwP5DNewGvI/grAWuZpiPuqx/kK9cq2raGcddQpKKDSKCijrSEUALRigUUAAozRmkoAM00pk7kO1u5Hf606jNACb8EK/BPT0NOxjrSHDAhgCD1zTCGjHyZdf7pPP4GkApkQHBYD6mgSKTgMp/GuYutOh1XXbg7ihWJThgcHt0qxZeGktbiOfzlPlnIAB5A6Uh2RvNLGDy6j6mlVg3Qg9q5SHTbTV5ZpJpiGjmO3kfNnJ/KptHtzYa3cQxys8PlZPPHtmgLHTblBAJAJ6ZPWgsFGWIA965S7Da8JZ47gJFBnyR0JYf196nS+k1DwpKxbdOB5Tk9zkf0ouFjpOO1NlljiXMrqgzjLHAzUWnp5djbxnORGuefasvxannWEMXPzzqBj6GgDWS8tpG2pcRM3oHGakkkWJS8jhUHUscAVzN74Zt7ezmm89gypliq7c+laOnW5vfDcEE7kbo9u4D0PH8qLhZGil5bOQFuIjk4GHHNPMqCURll3kZCk8kfSuS8M6Wk19PNK7H7LLheMBjk4/CneJbo2uspcRhjJBGpGD9Tj6etK4WOrlnihAaaRUB4BZgKcJEZygYFhyQDzXO69LHf6fprggCaQOAfp0/WrFrdW8evagZWSIqqjLNjP/wBenfWwGu88UcqRvIqu/wBxWOC30p0zqkZLEBRjJPYZrntVuYp9e0pY3SUK+cowODn/AOtUn29dQ1K8tTJstooyhPGM5wWzRcLG8rrIodGDKwyCDkEUuawvDj/Z5bnTjKJFiO6M5zx/nFbtCDYXNVDqNkrFTdRBgcEFxTdXlMGl3MozlIyRjrWHpulQSaet9eT+WZBuJwAB9TSbGjojcwC388yp5XXfu4/OoxqNmVDfaYsHod4rCv7VLPRLz7NMJ42ePaqnOOeenSmJp+nTWqZvlBEYJX5QQ2M4pXYWR04lTyjLuXy8bt2eMetU11ewc4W6j/GqfhqPfo7xS8o0jDHsccVSt9Jjl1y5gJYQwgMMHrnHH86d2Fjopp449iySIrSHCAnG4+1TAepzWLroH9paSMf8tT/MVtdOlCERtNEkyQtIokfJVSeTUuPesu8iZtbsZgBhAQeeR1rT6gCncLDhQKKPSgBaU03NIzqi7nIA96AHCmtIqHBOWPRRyT+FICz9Movqep/DtTkjVPujk9T3P40ANCyPy52L6Dk/iaeqhRhRgUtFABRR3ooAO1FGKMUwAUtIKWgAooxRQAdq53x4ufD8rejg/wA66LFYnjRN/hu8GMkAH9aTV0C3OT+DVuE0ueb1AH5nP9K9DrivhNF5fhkt/ecD9P8A69drVy3IjsFFJS0hiUtFBoGGBRSUUAFFB4IooAQg5pRSZoNAC5pG+6aTvS0gOWgsm1HU9QlUhJEfarnPTOO30rZsLKSwjmLTNIWwcZOBik0qzltHu2lYHzpi4x6VflDNEwT72DjPrSsO9zzI2rsDdSQusTMctjjPf+ddZa2ttbaJNdRysyvblSFOQtaml200WniK9RC5ZiyryCD0qudH8q1vILVgI5lG1HzhTnmgdzOtfDdteWcUjsVDqCVA6en0qCArb6TfJ9mKoLhUUR8FvfmuptIzFbRRNjcigHFY91pF5Ppklr5sQlNxvDZOCnofzoFc3If9Un+6Ov0rK16RFm09HcqHm6Y+96Cs2Pw/qYkSVtRIP8aeYxFac2jC5tbWK5lLNBn5snnJoAm8RT/Z9Hun4yUwM9yTUmjAJpNngAfuQcD86zH0GV8QGcNak5IbJIPrzV3VbCafT47awkEWwqOWwNoHT+VAFLwc5ktbyRsAtcEn8qWONJ/FN3HIisptwDkZyMD/ABp+k6NNYzxSPOCQCGVGIVs+1T2mnSRa1dX7yqY5kCqncdP8KB3OakWey1eLTc4himDxcc4Yjv6VONKTXNY1Tc4iMU23O3Oef/rV0F/pzXOpWN2nljyG+fP3iM5AH60/TLFrS5vZXZD9ok3Lt9OeD+dAXMC20pNN8S2MSEurLvJxjkA9vwqHQdHOo2t05mMIMrJhRnIPOPpXRXOnvNrdtfhlCRRsuCeckH/Gjw/Yz6dYtBcFC/mFsocjHaiwNmRpFl9h8TS26tuSOIsGPYEDiuqPSs2LT2j1ufUC6FJYwigdR0/wrQBpITKPiBmTRbtkGWCcfmKrWlot/odnG5UYQZBHAP0rSvbdby1kgJKh1+8O3vXNjw5fJK5S5QBhxtdhz60MasR2xjTQ7jzm+VbpVYkYJx64qnc2P2O/xO22NsEOidFPf34rcl0SUaP9jjkSWUyhyzHA4HTNal1ZQXUHlTopO3aGxyv0NKw+YdYwQwWqLbkNGRuDA5DZ6ms6wdj4i1BCflCA4/KrFrYSWuktZRS5f5grnjGTWdb+H7iCXel2M7g2cnrn/CgSsT62C2q6UNyrhyTuPuK28g85rN1nTnv/ACmiaMNHu4cHnP0rLTw5cGYmV4lTIxtdiaeoWTRfncjxJbLv48o5GeDnPb1rWVvesjUdHa5kieJ1BjiCAsSDx05qCPQp/KIecFyf7xpbAb+aWkpaoQvFGBkcDjpSU7rQA4nFJmmk4pQaAHUUlGaAFz2pabnmloAXNJQKKAAcUtAooAKXFIKU0AFZfihS3h6+A/55f1rUrN8SDOg3w/6YmmIxfh1AIfC0GBjcxP8AIf0rps1i+DAF8MWHJOUJ5+prZPvVPclaIWgGkJ9qQUh2HUU3NBNAajqTNN70c0DHZopuKCaAHZpPrTT1ooAcKCaaODxRk0gHcUZptBoAfQOBTc03OepoAeOtGeabRmkA7qaDjNNzQDzQBj+JLqe2jtRbzNEZZgjMoycVVS8v7TWbqzlumnhjtmkyyAEEDI6UviyB7trGBH27pTn9Bn8M1X0y3WBtRtrhpDfRW7LlujIRwR79KRXQ0NElvNS0xbh7xldsqQsYIUjqfxpLjUG/tw2DXLQKIA+8gYJ/GqPh6zsFtbaaa5K3MbH5RPtXOf7tWddm0ma6NpqStFMi7o5mjyv0B70MOo7UJ9R0/SpHlmLSi4URyDGXU81o2kF0XimN87RsAxjaMdCOmfxrlw0kvhRRJubF0BGDzkdsVvWGhx2d0lyLm4kK9EduM4osDMq3vr25s9Ruvt80ZtpP9XtGMdh7VqTXl0/hdbyOUJceSrlyvvzXNWtrK0E986q1qspSVU5bbnkj1rptVe3g8OSLER5LRBYs/wAWcYFAMWyvJYPDxvrqRpyFaTPcjsKzV1i8t4rPULghre7bb5Kn7n0/LNWXZF8HttbaotsE5+6c/wBDWbqdmhsdLlG/zJHXdydvrnHb/wCvQCRoNPd3et6haQX0kIgTcoCAgdP8abH4gkXw9HcuDJcGUwFunzD+I/hVdb6K013WXmG3cGVcAksRjgVUmgkg8O2CSof3tyW2qOcEUgNjS7y/tdU/s3UZPPeVS6Sj+EdcfpW6fesFIIbfxLBHFuLiEklySeh6VvDgnnmmgY6gdKQmkU0xDs80oII96YDhulAPNAD+nU80inI5pM4zQMDgUAO4pTxTR15px5xzQAHmlozmlPagBrHigGloHFAACT2pTRRQAGkoNGaAHijvSdqBQA4UuKbS0AHTpRRnFFABVDXgW0W+A/54tV+qOuf8ge9/64N/KgCl4ZQx+HdPUc/uQePfJqMaxePLsXRboruwWLAfjir1ixfTbcoApMSkADgcVzdpqniRtabTp1tFwN4JTqvqMGqe5KOl8+fODaMOR/GOn+e1QveXizBU013U/wAfmqMfhUn2vdci3C5kCb5COi//AKzVPWdUezsDPb43CURncMgZOKQyV9Ruk3Z0u4IQ4O1wfy9aP7VYHIsLsr/e2gf1qGK+vYtRjtrtrd0lUlDGCrDA781Sm8Q3CzC5jthJpSv5ckwb5s5xkc9KANq+vXtlVktZpt3GIwM1Vj1aaSIyf2ZdDBIKnANTanqkGm2Yup97RkgDy13E56YFWLa4S5gjmiJKSKGUmgCh/bJ85Yjp94rHuycD6mnyalPGV36ZdZY4GCp/rWhn0JozQFzL/td/MKtp12AMc7QcZpja4wcKNOuzkZyAK19x7Ej8aTPoaAM2TVpFj3rYXD8A4XBPvTYNYaZN39n3aE9FdME1qA+9MdmAJyaBlRNQuGRmXT5yVOCpK5/nTRqVwU3HTLlfQEjJ/DtWdHrl19iuL6SKE28cm1Rkhuo61uxyCSNHUYDKG596QGUdelV9kmlXq/7W0EfpUg1W52lm0u6AAznK1LrF/wD2dYyXBP3cKuemScCqMeqXcN7YQXv2f/SgSPLVsg8Y5/GgC4+qTpGH/su7I7gYyB/k/pSQ6tNNhk0y82E9WAH6ZqvreujTbi1t1jLyTtwT0VcjP488Vdv7qWOaKKDyjLKSB5rYH+JoAU30x27bOYllzkkAZ9DSLfz/AGeWRrCcGM42bgS30qhBrNws2pQ3UURNlGHBjJG/jpg9K09Pujd2UNwVCGRclQ2cfjQBTnvZnMTvo08mOVYlcoT/AJFNe/dZnM2hzgyfI0gwSwx04rXLcUm7aMk4478cUBc5wz2kWQvhyU9+UByfr61PcamJ5Fa50O4do+FLKG25q7pl/LfzTyoE+xqdkThss7Dqfp0xWRrOra3Y6hHbQJbuLhysGR19O/X1oGWxe4treNtDlEW7cFHSM+pH41aGrzeaiDTLkhsHcCMD61N5l8NL3kR/bRHkjB2lu460ul6hHqdjFdw7gkgPyk8qR1BpCM9b6OzikgGjzpEzNwBlXP8A9ep7a6W9tWSfSpY40A2xyKDn04rUDHsSPfNBbj1oC5hSapAlu1uuk3Hlk7fK8vAbnqOKSbVlk2xyaNOyRkMox09COPaqZ17VpdGmv447ZVgkIZWzkjj39+tXLrVdRN/YQWccIFzB5pMuSFPXHBoKI21C1kkeVtGnLO4dmI7kdT+VPn1xJygk0e6dFYFSy9D6jirEt7qNhpV3d6gLeRok3IsBIB+pJ9xVO01fW2itLma1ha0nK5aNjuVTjnrQBZ/teDzTcvptwJFXCyNHgkHsKeddYOR/Zt1gE4Prx6VDe6pqJvbm2sIogtqhZ2nz8+P7uD0+tT6XrcV/oy6k5MSKG8zd/CR1oAcdYclQmn3BZhkAkD8KkttSmmcpJp80ODglyPz4pdK1a31W3aa1dyqttIYYIq6WP4elAih/apZWKWkx2nBypGPzFTwXcjMRLbGM4yPmzn9KnZ/Umk380AVLnUp4Jgn2F3BXIZWzn9Kc1/OCuyycljjBcAj36VYMmB3pwcjHPWgNCnHqdwzur6fKhRsEs3B+nrU9tfzTIXktHjAPUt/9apd/Hesq/wBSvV1eKwskiy8O/fLnB68cdOn60BuawuSWw0LAHj8alLvvAERK4+9urK0a/ublZ1vAiyxSY+TpitHzPc0XDYdJLIkiKIHdG/iVun1pxlYEfuzj1yKz7uXUF3m3a3CA5BcEkDH1qm2rzjSluQ0Zlkk2LxwOR70XCxt+c+SBCTj/AGhTTOwkAMLgHgHjFUY76caj9kl2v8m/coxgVBNqV2tu86LEsaPglj24/wAaVwsbIdicCM/XIpQ74H7s/mKoNqGy6gg25MwJDZ6Yq15x9aaAmDtuxtPTrmjzOSNrflUPmmlExp3AmEg/ut+VL5gzjDflVWG583cVHyg4B9aILxZw5TBCtg0XAuBvrS5qu0xVS2M47ChZw6hlwR60XAsDpzVTWf8AkEXv/XB/5VJ5p9apa1LjRr456QP/ACoEx2mAjTbUMSSIlyfwrJVZB4zDkHyza9cdDzWvY/8AHlCPRAKDZwC9F5sPnhNm7J6fTpVEmUfNfxNKgJjX7OpWRQOeuRWTcSu/hy98x/MeO72fMmMEHjGP8iuwCLv3bRuxjPfFNaCJlZWjUqxywx1NKw7nNeHIbwXzjVbh3vIk2ojjqh5BB6H+dUCs9x4ZuHinjiQXJDxmMYb5h37V2bQRGVJSgMiDCt6ComsbZoJIGiBjkbcy+p9f0oC5BNexWOkwz3KF0CJkKoOSQO1W7aeO4t45ohhHUMARjHtTyoCheMDjB5ooELmlzim/jRQMXODSZpKQ0AKG9KR2BBpPrQOuaQHFPz4LvdrrIGm6jv8AMMiuqt7gW2jQzMGKx2ysR0OAuar/ANhWYeQp5qRSnLwq+IyfXFaLRK0Ji5CFdvB7YxQMw/Ed2l14Xe7gUhJAjASDGBuFJc7F1XQy74YJhcd+B3/zmtl7OB7T7IYl8jZs8vHAFQx6XBHLFJ+8dolwnmOWC/TPQ0Bcy/F+THp6rjJu1xntx/Kp9XjL67pT7wAjscFc5/HtU9zoVlc3gu5Fk84HIYSHAPHIH4VNdabDdLEshkDRHKOjbSDQFzn5pImv/EqbMMtuAxx1GBUvh+7udlhpnmLBtiL7mGWkUHoufaty2062tllVAzmUYkaRtxb6k0+50+3ulg8xMGBw8TLwUI9DQO5Ve0l+13tw88kkbRbY4kYjZxnoD1qt4Umku/Diu8kkkj71y55B6Y5rUNlCJLiVAY5LgYkZT97jAODxnFFjZw2NssFuu2NffJJ9TQIy/BUEttoflXAYSCZ9wbqOlGtAt4g0XIJCyMSB29zWrHbJFcSzoX3Shdy7vl47gdjXP+Ldaj0XUdLnngaWMmTJRsMuNvI7Hr0NKTSV2a0aM60+SCu3/wAOdORhD/un+VYvg2AwaEoxhXld09we9Wba7stf0xjbT+ZBIArmNtrKeDg9wavxIsUaxxqFRQAoHQCjzIlFwbjJWZKPekY8E001lar4i0rSZhDfXipKRkxqpdgPcAcUNpbjp051JcsE2/I53R7DUdSs7iGKeOKweY+aAAWLcHjI6dK0tTEq+JNMtLeTy3+ykCXbnHB7dO1VtK8T+GtLtmgg1CZ1Zy+XhckE/hVbUtd8NX99FeHV7uCWKMorRQuD1znp7mp5o9zo+pYr/n3L7mdO9pJJplxb6tdLMjjmQKI9q4H9RmsJ5JfD91ZpDeeZp9y6xxR53emcenXsajtfEvh6G1lt59Xu7tZRhvtETtx+XFZltc+EIZ4pW1K5kETB1VoHGCDkc46cUc8e41gcV/z7l9zN3S3YeIPETSHhN2OegGam8LSwJ4Z86XasKtIzjGRjPpWRc634Zlvp7uLVbiBrhNsyRwOFk9zxV638WeGLe0W1S6Pkqm0qbZ/mHvxyaOaPcHgsV/z7l9zNrRrqwu7d20+Py0DYZfL2HPUHFXznNczb+L/DFtHsgufLXPRbZx/SpB448P8Ae9b/AL8P/hRzx7k/UcV/z7l9zOhPWkIrnz428P8A/P8AP/34f/Cg+N/D5H/H8/8A34f/AAo549x/UcV/z7l9zN/tSdDXP/8ACbeH8f8AH8//AH4f/Cl/4Tbw/wD8/rf9+H/wo549w+o4r/n3L7mdAKyQjt4oVtp2i2GWxxnkYqr/AMJt4f8A+f1v+/D/AOFZ974j8PXV1HcrrF5byIu0iGJwGHvlaHKPcawWKv8Aw5fczS8Myl7rWA3mZW6wS3TvjFay3iteSWu196KGJIGCOOnfvXPWninwxZ+Z9nu3HmuXcmGQlmPc8VKPGXh0Pv8AtZ3kY3fZ3zj06Uc8e4vqOK/59y+5mrrE0i2whgUmWdxHkH7oPU0t9bxSWkNucKA4CEcYI9PyrIPjDw8ZhKb5yQMAeQ/H6VHd+K/Dl0qb76VWRtyskLgg/lS5o9xrBYr/AJ9y+5mmj7NaMc0nmzGDIIXGAM8/jUN+UPh+5CNuViOV47iqEPijw5FO05v5pJmXaXkhcnHp0qJ/Enh51ZBqc6RsQSiwNjrz/DRzR7j+pYr/AJ9y+5mr53lXNmUXzSlpkIvU475q/DLcSWzSMEV2X5VU5A/GsIeLPDgnWX7Wd6psB+zvwPypy+L/AA8qsq3rqCTwIH4z+FHNHuL6liv+fcvuZsyPKI7dTJJG7MN/f6irkj4jYgZwOmetcufF2gs8bSag7CM5UfZ3HOPXFT/8Jp4f/wCfxv8Avw/+FHNHuH1HE/8APuX3M3NPZhaRFhg45H40WCeVG44xvJFYSeM9AUEfbnI7fuH/AMKhXxfo2edVYL6LbPn88Uc0e4vqOK/59y+5nVu3yk+1RWeEt0VDleorAfxpoDKAL5h65gfp+VOHjXw8owLxgB0HkP8A4Uc0e4fUcV/z7l9zOl3HFZfiibyvDuoMTgeUR+ZFP0nWdP1hXOn3SylPvLgqy+5B5x71R8cv5fhq5H99lUfn/wDWqkznnCUJcslZ+Zu2R/0WPPp/Wpiagsv+PZPx/nU5rQzDNGaQ5x8oB+pxTcyf88x/32KAHk0hNNy/dAP+BikJf+5/48KAHZopmX6+Wf8Avof40uX/AOeTf99D/GkAuaM035s/6p/zH+NId3/PNj9CP8aAHZooAoPFACD3paSloABS0gooAKM0maCc0gKWtanHpGmzX0sbyJFtyiEAnJA7/WuX/wCFk6f/ANA68/77T/GtTx7/AMinff8AbP8A9DWvIKwq1JRdkfR5Rl2HxNBzqq7vbfyR6V/wsiwz/wAg67/77T/Gl/4WTYf9A+8x/vp/jXmlFZ+2mep/YmD/AJfxZ6UfiRYH/mH3n/faf40v/CyLDH/IOu/++0/xrzSij20w/sTBfy/iz0s/EjT+2nXn/faf41zPjPxJb+Ifsf2e3mh8jfu8wqc7sdMfSuaopSqSkrM2oZXhqFRVILVebLWm6jd6Zci5sZ2ilAwSOhHoR3FekeHfHNpqBEGphLO4PRs/un/E/dPsfzry2j60oTcdi8Zl9DFr31r36nu+rXL2ml3lzGAZIYHkUN0yFJFec+C9BtfEIvr3VpJpnWQDAcqWYjJYnrV3QoNeh8Maj9vbZYfZJfKjnBMg4PTuB9fwFWfhX/yDdR/67p/6BW1+aSuj5+MHg8LX9nO7TSujDTRbY6HLqos42jjlCFTPIpxwM9fUitC+8O6XIkEOm2bpcyWf2uQzXLFY0x0Hqc1Usjd3emSWn2gQ2dxc+WN6gKHHP3jyOi11+q6VMLSOa0uVjubazMEjFMiSPHI9Qcjg1pyR7Hm/X8Uv+XkvvZnad4K0qSMpf2Usc6gEtHcsUYH0Pr6imaj4V0C1uLe1gsrma5mIIQXDfKmfmY/Tmt/TNQcy3tteyIZLII0kwG1drLuGfoOpqh4cM2oXl3rMx/dzfu7ZcYwgP/1h096OSPYX1/Ff8/JfezN0/wANeG77UdQs47O5U2bhS32piG9/0rR/4QTQMf6i4/8AAlqyY9dh0nX9ZWOF5rmWQ7Q3CjDdz6c1uXL6yukWjzBvtPnA3ItV5VCenvx1xRyR7D+vYv8A5+S+9kI8CeH84MFx/wCBLVQPhzwkNSGnmO5FwTtx57Y3YzjNaGnX87eLbmxF1cS2ywBws64OeOnA45rQe+03+2YrWQD7aCwjYx8btvI3euKOSPYX1/Ff8/JfezP/AOED8P4/1Fx/4EtR/wAIH4f/AOfe4/8AAlq6Tkmlzijkj2D6/iv+fkvvZzR8B+Hx/wAu9x/4EtQPAnh8/wDLvcf+BLV0gINJnmjkj2D6/iv+fkvvZzn/AAgfh/vBcf8AgQ1H/CB+H/8Anhcf+BLV0nPalzRyR7B9fxX/AD8l97Ob/wCED8Pf8+9x/wCBLUg8B+Hyf+Pe4/8AAlq6Yevagdc0ckewfX8V/wA/Jfezmv8AhAvD/wDzwuB/28tR/wAIF4f/AOeFx/4EtXT0UckewfX8V/z8l97OY/4QLw//AM+9x/4EtS/8ID4f/wCeFx/4EtXTClxmjkj2D6/iv+fkvvZylx4C0UR5traVnz0e6cCqkPg3Rvt4s7i0lDlS4ZLlyMV2zEKpZjgKMk1Xto0dpLtWLNIMKT2HtS5I32BY/Ff8/Jfezl5PBXh8TeRFBO0g5YG5b5B71MPAWg/88Lj/AMCGrVtllgtpLiOVJN0hDZXlu3JrUyBF5j/KAu457UKEew/r+K/5+P72cjdeCvD9tbyTPb3BCDOPtDc1VTwnom6ATaddR+ccL/pROK7WSGO6tyAQyOMg9R9ahFs7eSJwu5CCMZo5I9gWPxX/AD8l97OUk8HaKJ3jj066dUHzP9rI/Sp4PBOgTQrILa5GexuG4roxFJ50/lFWBPzFzyvsKsW8SiFBH93HFHJHsH1/Ff8APx/ezyvX7JfCXiayk0mSRVdVkCO2cDdtKk9wcV1HxGk2aIkefvzgfkDWJ8T12+INNH/TAf8Aow1r/FIbLC1X1mY/oKmGjaOvMZOph6FSWsmnd+jR1dif9FX2JqxVXTz/AKL/AMCNWM10HjDjSM6qCWYADqSelNJqrqUYmsJ4yAQyEYJxSAtiRWYqGUsvUA8ilLBRliAPUmsqzh8vVrh9y7JLeLjPPBIz+VUruOVfC00bKkjLu+WRsjAf1+lDA6HIIyCCPUUBh6jn3rM0Uk6PbjYq8EAK24dfWsDQFT+yrkqzq4ulZkznaQ2OPrQB2RI9RmkyvPI/OqMwk/tSB127NkgbLc9scVzVtEP+Em1qMHBeJ+AR3QfjmgLHZB1J2hlz6ZFGR2Oee1eLeG5mOs2oR2kCTJ8+eRyMj9K755CZ3LYXy9aGBnqMUBY6vcpONwz6ZoJAHJH4147r9pJDrd7MGuAPtLksoPBz03dq9Kv2B8LzMzMV+xZLA5ONnX3oCxsbge4/Okz61yPh6QTaXosluhKR3TBiecfKcn2q1pYKrZKXZtt/OMlunXj6Uh2OjBz0o7155oEco8YO8crPAs7ZCvnaTuyCO1dFq8sxGrJH8zJBE8agkHO7/wCtQBq6tYQ6rp8tldFxDLjcYzg8EHg49q53/hX2jdpb0/SVf/ia37fJv7lgDteONueucGuc+IksqWdiIVkYmcnKPtxgdCc+mfyqXFPdHTRxdejHlpyaRIfh9oo/5a3o+sq//E0n/Cv9Gzjzb3/v6v8A8TUplkl8DiWYMHVASDnJ2uOtYfiyLd4meVmkWRYo3jKNjPAzx35pezj2Nf7Rxf8Az8Zr/wDCv9G/563v181f/iaX/hX2jf8APW9/7+r/APE1v3XGo2JwPvOMkHP3elcT4vSc+HNLml3q0ckhYqxPVuATn0o5I9g/tHF/8/Ga/wDwr7Rv+el7/wB/V/8Aia5fxt4fstC+x/Ymmbzt+7zXDdNuMYA9a6O4NxcfDpjKZfOMechzux5nHPXp2rl9I0ibWYblrgyQxWcqYh5JcOQCFyeOAf0qZ001ojrwWZ1o10602463+7/MytJ0m91e48mxhLkfec8Kn1P9Otek+HvB9jpDCe4K3l0OjuuFT/dU/wAzzV8WcVhd6bDZAQWyGRDEgIDkrwT6njqeal0USrpkCzljIu5SX68MRRCko6sWOzetiLxh7sfxfr/kWr2Bby0ntpSQk0bIxHXBGK81stQ1TwPdXNpPaxzRSkEFsqrkdGVh7dq9PzVDXbuWy0m6uYFjaWJNyCQZXOQKqUb6rc5cJjFRjKnOPNCW6228zzT/AISYf2TdaaNPhEVxL5hPmtlTx049v1qxe+NLm6tEgS1SBli8oyRzHLpjGDkc+v1q1c+K/Edt8ktraHEu0MLfqMEnv147U638b6lJK0ZtrYMsRk/1BwQBnPX9KXJP+Y6freC/6B//ACZlWHxrMtpJBcWMVw0oCyyPKQzgcAHA6Y4q3D8QpYIlih0i0jjUYVVlYAfpVYeO9YkJ8q208kkAKYzgZ98+nNPi+Il22QbW0zs3YEbEZyRjr7UuSf8AMH1vBf8AQP8A+TMqnxXE5v8AztIt5BfNmTMzcemOO3XNLb+MrqC0s4FhJNo5aNzctkjptbj5hjjmtSx8dTXg3Nb20aSjMJ2HJ9eM9qibxzfpdRW0lrYAtndJIjKuB0PXvRyT/mD63g/+gf8A8mZVj8cTrqkmoPYQNK8Qix5rAAD+dWm+ILtKsraNZmRejmVsj8cVbTxtPIyRJDZeaQXOUYDGe3NSQeMLr7I009nbL8xC7Ub8P6mjln/MH1vBf9A//kzKn/Cybn/oGW//AH+b/Cg/Em5P/MMt/wDv83+Fa82v6hbRRm4tbNGlUuh2ttA96rN4k1hbl4/sNkyRuEZgjfn14o5ZfzB9bwX/AED/APkzKP8Awsi5/wCgZb/9/m/wpB8SLn/oGW//AH+b/CtqTW9VieJZdPs0SQj94c4OTwOvWrB1a9UXH+h2zvbtho0ByR2x/n1o5ZfzB9bwX/QP/wCTM54fEm5/6Blv/wB/m/wpf+FlXX/QMt/+/wA3+Far+JNQUrssLd2cgIEQnPXvnn6U+DxNLPGipZQtO27cv90j26/Wjll/MH1vBf8AQP8A+TMx/wDhZV1/0C7b/v8AN/hR/wALKuf+gXb/APf5v8K6BtfkhKLcWaI2QG44Oen0p8WvEsfNgiUdhtI+hzStL+YPreC/6B//ACZnO/8ACy7r/oF23/f9v8KP+FmXX/QLtv8Av+3+FdAfEEyMAbOA8n7pJ47VZXWJQCZbONV2ggnI69M0Wl/MH1vBf9A//kzOW/4WZdf9Au2/7/t/hSN8Sbljk6bGPZbpgP5V1j6ncRyAPZwhSNwIzyKRtXmXbts42HBPHqM0csv5g+t4L/oH/wDJmci/xFnkRkfTY2VuCrXTkH9KcnxHnjQImmRKgGAounxj8q6hddlJC/ZIiScBVUk1Ourz7DI1nEI1OCxBFHLL+YPreC/6B/8AyZnFp8QGSAwLpFuIi27aLl8Z/KpX+JE7xmNtMhKEYINy2CPyrsY9WncFhZx7QRnAyRT11uHB324BzjAA5FFpfzB9bwX/AED/APkzOMj+JM8Uaxx6XAqKMBRcNgfpRH8SbiN2ddMh3t94m4Y5/Su4XV4zIEFunJ6k8fyqcXwC7pLdE+bGD2/Sjll/N+AfW8F/0D/+TM8+X4jzoXK6ZADIcv8A6Q3P6VKnxOuUUKNJtuP+m7f4V3cWpCVGZLUEKcHkZ/lWioQqDsXkf3RQoy/mE8Zgv+gf/wAmZ5XbRal4+8QQ3k8At7KDaGZM7VUHJUMfvMTn6VufFY5tbAeruf5V3QxgAcD0FcF8VQfKsOe7/wBKtR5UzmxWL+sSiox5Yx0SOn0ohrdh6NVzvWdoz5hcehFaFaHCKR0qvqDFLK4Zc7liYjHrirGainGYnHP3T0+lAGZpxWW6t7n95ulsVxlsjgj9eaiKB9C1GFWkOHmHQbuueKNKMn/EtOF2mzYMe+RipXKta6shByGcsCexTj9M0mA3wsoXQ4ABgbmP3ccZ9O1cxo7y28PiHerpIrB2bHBIc9Me1dJ4TkSTREMTK0eflIB9B196xLAXDz+I7e4XMH7zaRjI5zj8jmn1A6O7A/tfTpMrkrIoy3JyoPHrXO+Yy+PLi3UkiWFiQOgHl9/yrdvPmuNGkx8vmD6jMfFZFzItv48t0TbuuYVD5XJxyBz26UDPP9Llht/EFvIswBDoNoycY49+PrzXoV7IHfUYWOFg1WBs46Z2k/r/ADrzBHjg119zxLN57BlBwGwxyR7dq9O1J0Q638qj95bStnPfApvYGcd4ivpl8W39mJx5TT/PHIuUA4P516FuDeDiQwYGwOGHIPyGvNfGVi6+Nrt43iUvIrEE5OCBzt7969Q05Y5/DsCMqiNrcoQo4xgqcUugGB4duGj0bTjEdoGorGR6KV5rQnjSK5sDG6grqzZEecZKnIPvjrVDRto0YM0bbY9QiOd3pgZ9h7VelKWUszSyyc6qhXaehYYA+lIZi6bp97F4tM0EUCwJct5rQ8Hn+8Pxrf1dRJJqUZyM2K5IGcfMa51L1z4+Mcj7QtyUwWwG7AY+ldFqol+33yrhUfS2/eHsQxoF1LFgdmt3MJOW+xwMfwyKxfiZNJBpFoY+hulDcZ7HFamjytLqiS4YpJpcJDcEZDH9az/iVtHh9Wd5VUTr/qjgng8fSgELp0zXHgeV7cFXxJtDrnaQ+cEd6yfFhtz4hXzV2ymBG81Oq/L39uOvar2gEj4e3GQSUinzt6k9ayPGcsqarZyQIvyWMckskmSCvpjp9aCkdreSqupaNnJLyOFIGeqZrivGflx6JpaG4WaH7VcLI2MZO7PHpiu1uAHfR5UYYE6EFRkYKEfgK4Pxkv8AxSVuzReUI9SnyhHOCTzQJG9JPC/w2nkhbbGtuRnOcYYZrnvCN6bvR9flMjnbDF8sgI5Vuo/z1ra0CbzfhtO8rcKkuSVzjDccHisfw5fR3mja+UQgJYjcVbjduPI/SgZ6FdO41DS1GdjysGI6fc6H/PaofDUjy6PG0rFn82UEn2dqhv5FW+8PFiQHuCv4mLip9AuWutPMjbQ3nyqdvs5H50C6GlmqGvLv0W8QR+YWj27fXJFXulZfiiQReHdRkLlNkBO4dulAI8puLiQrcEySyxRMhG3gLjIwPpmqlqskfnfO4WXBJIOD6fjVeKRoFuAsnyjazFuDyV59h9Kksbi4huxuXzITGTwQAeD/AJxQWOfUpX00RI0MjniQHH3eh4FRA3j2myBlRkUEELtJUZyc/Q9O9NEYaFZYkTbGMjBIPIxyT+v86h89rhlSBADhQiKDgj/HPrxTsBqTC5kkL5htXgRUQYyOQCCfXOTzUlxbTSCK5mMAaVV8wBzhiB7/AJ4HFNmuohY7NSGJzNkkqBjtj6DHWqdxKy3J2ysskkhaNQflUHHrSGW5IpXfMcvLkKu0ckY/vZx0HUe9eh+AtRguNJNmlnsWzhUtIzA+ack5xjtXAOY4rK0lgiXzRK0mSScjGPlA/l3Nd54JjCWt95MhcSQ7nXGSsnIP19PwoJZJpF/D4k1prySGREtbcMsW/KscnOf89qtyaqbrQRqyxJC8M+0puGMbgDye/vWJ4F1CS4vr2C5kAn+xjahABLAnPA6n+QxWqWiHhZIpYXtfNn+SGZwG4bP8Xbv9KQF+bXoF8PjVDaAqJFUQFxwS2OuMcdag0zVJptPvNauLbneY0tl4IVTjJP0OaxLxinw+n5Em67ABI2/x9j+HWrmn6g1n4KkurIvvjmIw6bscjPB/zzQB0kUSpcwtHEirIpd1J5Bxxj864/XNQni1SdoriJFVmTagAI54/P1/CuqScTXmluWVWlt2k2nhiCo7Vga9p9ybqa+WxkPlMS7qgO5eTke4/wAaQIxp9V1C5O1pFMxQklXCgdB+FW457u5kmkkZHIAz/dz0yvvVKxW2miLGGVlbcR5g+7xjHPatKVrOJrdihLNlE8s8EgZyfagY6Ga8Fxb+S0aOqYCtKQpGerDHJ967GGaQWImeJGkDYKqeMZxnNcXZ3krXUUQGxwSQEUZPHvXWWd5FbaXbPJkxs+wsoztyTyfYYpCZbmGb63Uhdro5YEdxiqWpX6xRgi3HzR70f0OeARS6ksz3ETxBRLHlkIYZI78GnaiRLZ3C3GNiwqwbGMNz0pgY0GszpLuEUTKRnp0A9/zq0muO8x3W8ZQj+9ziseG4iRXikUEFQFAUc/Wr9tJbI3mRqTKAQC33V4471Iy4usSrPIfKRoyBhMdOPXvSRantyVtY1O7dz16dKbptzarbuLoYlYfNuHX6Uk7xMfL24GcD5cgd8+tAGi2rRKoCWwLkjcG4AOKd/bPBP2cDp371RgS2WWQSyRkLg7lXJpr3Ns9yTEmURvmHOCeuPrQKxpxaqMAfZgGJ6LWyCCB71h211bHfNJ+7OAOegFbCsMD07U0TIlFcF8Vf9Vp/H9/n8q7oPzXCfFM7hYDPGH/pTew1ubHh+TcZR7A1s5rl/DM+bp0z1U10mauxmiTNNLcU3dSN0oGZEW9rrT5N7PslljYtxxg44/CrUQka4v4nK7G2lMHnlcHP4ishDOTjJ/0XVOOf4G5/9mrQjlca/PEfutaqw59GIP8AOgDO8BQvbaXcxvj/AF5IAH4VXtJLg+K9WgbbHA8Jxnu20c/rUvhdzFq2rWzyiQ79wPAbG4jkfjj8KrNeNH47e0kk+SWNdisPVSOD+FAzWlPm6bo8vmY8uWE5A+92rG8QRzp440qaNlVDsDZz2c/0NWid/hKBt5VraQfNwMFJKyviDcyWmu6LcR4KbyD+DA/1oQHFaxbzW3iK6aYI5+0ScOOfvEiu/wBVm3JqzqDtk0y3m2jrwR/SuE8Zo8Xi6/8AMkZFabMZAOCGANdtEq3MUG6T95c6CyZA5O2gDnfHUdwniU3aW4mSa0jA3MePl6jHXFd54Ml+0+ErM/NnY6Ek5OcmvPvHVzO0mnKAivLp8TbyOeMggGu78BmZfDUCXGN6SMuVOcjg5o6Ac14XmuP+Ef1SFlw0NzCy5b7wDYPP4VuapOIzrG/51j1C2lwMZGdtY2l7p9P1+2mUJJGx5UjGEk64rT1oxONcKlVb7Pa3GSMA4PBJ/CkMwtfuLpvGzoiIEt71G3DAJB28n1PuK7jVjJ/bChZCEawuBg8qD6kd6868aXEdt4zkkY4DrDIQMYY4B/pXoWo7ZdZ05i4/exTIFI+9uUHrTYhmhuTPpr4B8zSwGZc44YdPzqh8UDIPDcbQoHK3cRIIzxyP54qfRkaB9HVyqstrLFtUZBwcjn29KZ8QpWj8LzyJksksRwD/ALWKQdRmi3ZuPCGpeRCqGJJAiCM8ny89O/NYXiae7xpOoi2WSI2EYYu+1NzAgg+natXwKyjQr2JpWY+YWOcnaGTgZ7niue8Y6ibuw0RYx8s9oWIYkDg46D86Brc7iW5RrPQJwpVXlhIVccEocD8/T0rmfGbO+gToqyME1ZwS2BxtJz9Mmtv7asfhjSblImljJtxtPGBnGa5rxezSaFriTpkw6yByvOCMA/limCNDQLg3Xw41RZAoMaXCfKOOAO1YXgtgLDXLYswZtMLF8YwB0/StfwCnleC9SDfNGzysMjqPLBPSsTwfdzXx1ZFj8sNpckaRr0JA4x+GOtAzur2Zli8LycFjcwgn0zHg1Z8KjZZ3qk9NRuOv+/WVeS40nwzNJ8pW7tc57ZUitTw7uRdRR2QldQnICjoCQQD70hG3uFVtRt/tVhcW67N0sbKu8ZGT6+1P3c07dSEcXL4Kna8tWZrVoUX97syhzx0BzkYyfr1qLVPBF1Na25tvsrXUTZY5Kbh0+nArut1Jnmgq7PNI/h9qgkRz9mA3YdfOPzKOh+tXP+Ff3QZ5YngUnKhFbBA9c9M5rv8ANLuFAXZxA8JXRZ3msrWT5wQDJkkgHDZJ9ccVW1HwNdXl5FKLW3VNpEq+YACeoK47ce1eg5o3deaA5mcEvgu7e3XzbaJJRKrKI7n5UA/D0/kKmk8GXUE7PaupSST96BcMhZevX0z2rt91NeVY1LuwVFGWJ7CgLs4iTwddxmCS2SNJYydzRTEcdRg9jn36UkPhvWb8xS6yqyKhb5Gn3Oq56dcYI/lWfrfxDu3vkt9IhihRSWzdLzIuODjsD+dVofGfiWe7McNzZFI0DFXgAL+uKdh3Z01x4d1IJDa28wSyiwQgkwSc5Oc8cUk3hvUEll+zuj2ruG+yyTNtz3J565HWsrT/ABzdLdJHdrDPCT8zBdrAZ68cD8fSu7s7qC9t0ntpBJFIMqw/kR6+1IV2jm7zw/eXslpcztPFcJlR5FyR5Sn0yemAM465rSTSbpYyjXN3MGQAh58jJ6gjuKy9b8aRWdxNbafB57RA+ZOx/dq391f7xrJbxvqu1pFjtQnGA0ZyT6cHrQPVnSN4beS3eFpzEGO4tBhTn2znApJPDjRoTBiVlGE84859cjtWRJ4w1G3KNLBbMrYIGGXPqM/1rq9J1O31O282BhkY8yPOShPY0hakY0K3IDAbWIG7Hf1FE2hxy2P2R5JWhzkxh8Ac9RWjup27igLmculeWySb5JpUG1WkfJAHTGaq3WmX14sa3cjSY5+/hV4447mtrdWTrGtw6c3ljbJPjOwtjA7ZosF2JH4ct3ZWmZmC9FBx+dSx6HFGxVd23s3c1i2/iq/mdhHawNtUt/FwB+NOh8XTtMFlt4xH/eXPJ7D0osh6m/Ho0AX95mRgMBmpH0VC29HcEnJHan6bqMd/CZI9ykHDI3Vf8frV0MfWiwrszrjRhIy+XJs4Cnj9amXSV8ry3kZweeR0PrU91crbQPK54UZx6+1Y48TDcytbkY6fMef0oskNXZrQ6ckcWwktlcEnvV7nArMsNTNzL5Lw+W2M/fzWjk0Ilj8kVwnxMfdLYx54CM2PxH+FdyGzxXn/AMRWzqdunZYB+pNKWxUdx3hqfZqkYJOG4rtSa8+0ljHfQt6MP5131byRjFj80hOabmmk1BRzOqrPJPqcMCqWV7a4UZIJwef5Vp3QlXxHaShSYpIJY3OOh4I5qrqsBku7oeaQs1iylenKnIOfxpz3jmHRrhGISV4w47HcpA/WgDK8PMIfHGsxMX3MCVHUYODVfxLFJB440i9Vco21TyeCGI/k1TzvBbeP4CXYSzQgFSODkFf6Uzx6hFzpM+ZAkc53FD04BGfyoGaM8X/FOatbRqS0ck3HPruFZ3jqI6hpelTAqoLqxY8Yyn/1q2reVJrnVLbjJ2yYLdnT/EVgeJGe58C2svyF4/L3GTjoSp57UAcr8QLZ08RSTO+UlihKg5/u4JH5H867DQpbe5s9Cd3HmNDPbjacqRjkf5965Xxn5ktnpVwFDPJYqNobPKtgkHvXReFJoV0LTXjGDHfY4O7BYc80+gHP+Mmjj0LQ7iKWXAie2DBBztbkH0rrPhtqU19ocqzbSYZcKyrjII4z78Vz3jKBl8NRpCcLb6jJGfYEkjir3wqJW1vY3kDOdjYz06jOKXQZPY6eseveIoycCaKT5llBwCAw47YrQkSJopZ5U81bjR13AMMNs9vfIqgfItfiG6uo866iGw49UII/SrOmPJNFpLgLmS0nt3BPcdP5UgOW8Y/ZZ9Ss7p0fzJdOhkjCnGGBxz68V3F3OrTeHJ1VvnlUDnoGj7/lXAeMYZv7L8OugQz/AGdoz33bT/8AXrsxLJL4c0S7MfzxSQO6x4GBkqcfnT6ALp12EXSCo2g3txbsrAHqW5z26Vb8ZqZfDN8FUF1RXUHnkMDWbMkkMs20rmHWUk74AYdvzre1dBJpt4hUODC42nvwaQHK/DY7JNUt2BV9yM6jkA8g4rF8Vtv8PaTJGGJia4h9BkN0NX/hi0huryWaRwZEBSJgPug8kY7ZqHXFdPDjxyNtjg1WcORnBU5Iz+eKYdTZsroH4fWc0i5EXljA77ZcVB4qKtYeJo5YVKi6t5Sd2MqQPmPp0pdDAvPh/LHETjbIFyf9rcKXV0Rz4h+0/wCrn0+CY4x/Dxn8xQCKnwwKyaLrFsBtQtwFYnhkPSsX4ayRpqU0EYk8qa1lDMWz0Xitn4ZtH5mpiJwySmN1I6EHI6Vi+BSYvFqQFgQwmjwCPl4Pb04oGtzsLr974O0dlBk2TWpyevD4zWvoroL3Wo1DBkv2LZbOSVB49KwoRO/gSBICglTaAZMY+WXr+lbdgSuravlVCvLG4Knr8mOfQ8UgNncP0o3VWL89eKcr8UhFkMO1KGzVYPzR5nNAFndxRnNV/MpQ9AE+7mjINQF6TzO1AFkHnrXJ/Em6mt9HtfJmkiD3Sh/LGSwAJx+eK6XzB3Ncd8TJYhpViZhKU+1EYiGWzsOKAR5tcX3m3PniASEOSuE2hRjtn/8AVXtVl4e0lLSKL7JG7NFsMrfM+GHOG7de3SvHJLmBWeNYsssfMjsCFGORj3617ZbzjyIDnA8tD19hTkNnh0snk3kkNojiKNyjjd80igkda7Hwhqsq+HNb+xIBHbwgIued54zn6E/jUN14e1Oe/uzb2vlh3dlJHynkkcj+X0q2tnLY6Dr/AJ9itrE8abSikFzu56+9FxnMLHG2n28o8wbFDOMZBPuD0PrXpvhGCzuNEhuFgB3kj95hvuk49u5ry/zJ2vRGypBEGLSAnIYY65xnOMV6b4Ql2+HrQAqR82CowCNxpMGc74xulsteeCC13CNEcIpGDuGSxB6YxT/BeqQtrMVtBt8yXPn7Rx0Jx+dR+L3zrssjogXYi7j1YbelHg+7iTVo4lhVWfc2SvJwvr3oDoekgij19KpfaD2xSi4464oJJb+4FtZTz5x5cZbOM1wmp6ja3F2k8Qd2cfvAw9Dx/wDqrptfugujXhJHMe316nFcC0fnIz42bCAeMbj60FI9B8O29lPZ/aobcKWdhl+ScVX1b7Fp10saBFcgvtxnb6UeGrjZo8AIILFjyPUmsjxPc79T5GP3ahW25z1zj35oA0dAv4I74ozbmmYLG/POeoI7dK6wcGuB8PmMXULsCz7+DtwFwDXXG9ABJPA9aQmUfEt6vmQ2iuM/fkAI49Af51QU7bQTY3ByVI77vb8KpTStfX0vm+aJC2ccdO3P0q/qbfZ7ezSIZKbvlB7mgo09AZZbyRuAwUjrkkcVv5HrXL6JMiSzyKGBHy89Oea1Ted80bCZplgO9ecePpg2tFc/dhQf1rs/thrzHxlfiXX7s5+6wX8gBSa5gi7M2oV2yKRmu3gm3wRv/eUGuPRMEcV0umybrNAeqkiuiZzwLxfIpC1R5pCTWZoZerjGpadMQSvmNG30dcY/SqFsSfC6eSH3WrkAI3PyP0/+tV/Xdv2PznUnyXSXj2IplqpuDqVo/CF8ow4yrrnr9aAM/wAQhIvEOlXrAAHKlj25BH86f8QoXk0TzI8kwzK/4dD/ADq/qelf2hZwQySYkiwd44yQMGpdZsjqGmTWoba7pgNnoeKAK2mSKb2GXADXFihPOd20/wD16qG3im8MajZSBmWKWZSo5I+bcMVa0nS5rSOxE02Xt45EYK2QQ3IGe+KsJYyK1+rSgx3Jyg7oduDQM848URreeF9MurebP2aWSEdsjGcelXPCNxu8M3iO4zDLFccH0YZ/pXRDwzPLoA0+4niEiyB1ZFyF4x3/AJ1Fo/heawivoGaELcRbA8XGPTj+tFwKfi6Bp9K1xI3UCO5iuCSP4SOao/DGQxajLF5peOSFgvBAJGDgV097pF5LBeiGdVeeySHBPSRe+fTtUHg7RbzRYWS8cSyuxIVGDYz3zQDI9aiWPxlpdy2PmUDcT0wT/jU3lw2TWIhldkg1NlYjtvz8v05q9q1hcXk1tLHLGpik3FB6fXuaq3tpPa/bZ8x+XJdxTqCOmMBs0Ac54ojdvDKvFK0b2d5LEccgDPQ8fStfT5hN4EV0df3aH5gcdGB5qzcW893/AGrbWzxs/wBpRyrjgKV5HTrRoGk3dr4en069WNXcvs2HPBHGaQx8oAk1aRslH8idAGAPQc/pW9LiSNh2ZT+WKxJNOuJmljf5I5bBYWYMDiQHjitaEsIY1fG9VUNjpnFAjivBMYt9TwZ5HZ45AqkDaADn659jUvinY2h65DGmPLvEY7+h3AEkVa03wvLp/iE6is0Zh3SMEUkEbs8Ed6va5pk1/Y6lBEU/0mNAm49GHXNMZjeBWLeE7+Mu5XdJsPTgp2pb1TcpKVZme58Pn5uzFT1/WrnhDSNQ0ixubTUZI5I2I8rY2cLg5B9KuwafIkNqrxxjy7R4GCtwuRwB6igDjfhXJHHqd5EpfeYFZwcYBDDp+dVtGjls/iBCgH7trxgzBc8/Nxn8a6DwloF/pl19ovUhQtB5bBGyfY/pUdx4evl8Vx6jAC1uLnzifNAxkgnj86GMuW0ixeDNTUMT5ElwDzzw+etaenyx/wBvX4Gcy2tvKT2PBFVZ7BrbRdbhIG2YzzJjuGXP55BqPR8HVYZ8/wCu0mE/kcUgOmBBoVx0qINxikZioBA/iAOfSgRKZBmlD5qE9etL070ATFwo60B/eoTmgHApATGT1pvmc8GojzRnFAEvmiuU+I5L6JEVLB1uAylT0O0/0zXTEVyHxKLLotsyBDi5zhzgH5TxTGcNvgdk3p57MpjdFAILe59R611E/iXXb+1U6S0VpEkajmLeQRgfMx4/KuUjtJTEqJJHJliQz4RVBx0z9frXsFlDHDZw28SKsSoqhFGB054/z1pvcbPP4vFusw3W2W5V9jbWEioQwx14ro7jWYda8JX0pjKMFCSRHnHzDBHqDXD38dulzeW8E6MCzKH4bYPc1t+HrqD+wNWUqMRPEr+djDn+XNKwHP285lkCQ/Lt5BIIHHbj8K9S8PM40S1EhQtsIO0YHU9K82lED3DPHFt8vkHcNsfue/4V6RokZj0e0UlSRHklehySc0MGcn4ql3a9cIwwu0YYjAJ2jgVL4OUxaisbq0jBWcOxJKcf1zSeI2gN9cZUPcibaoIzghR2q94dspob77Q7RNE0ZXzUbhmOOD6H2NIOh1G84zTWl7ZpjKR1I/OmbaCStrkv/EtkG4DLKBnpnOa46K4KTyOrKHkBXp0rpfEbbNPAIzukUY+mTXKIIthkYD5ejAZP/wCqgpbHa6VIRpdrzk+WDmsTWbpJNTbez/uyAA3AGOuK27eLbbQqOPkXAH0rlr+TzbmZiBs8wgYOfoaBI1/D1wA2xXO0BmA7CrGs6oiYthg5wXOSNoz0+tZ+ksEW5nWEKEjAyARuPpVQiOSR3n8xucyAjBJPpQM39Lm3K7ByyKcAnnNR6ld/6dHGWKgLw27HWqY1SKKELDAxRRgBXHFU7i4F3MJHhPTjBzgehoA6PS7vfAxDHhiMk5zV0XB/vZrLsAht1VBtGM4q2sZ6jOKQiz9pwcnoOTXkWp3b3V/cXBOfMkZv1r0rWJfsmlXU/dYyB9Tx/WvLTyTW9GPUzmz15ErU09tqMv41UVBUsTbJBz14pz2M47jL2zvby6Gb+S1tUGQLY4dz7nsKS0a5s72KzNw11DIrNum5kTHv3FM1jUnsLUyxwSzMTgCNC2D6nHaotKu45RvY3Etw4wzvbNGAPQA9BWRqat8vnWsseMlkK49ciqGmPL9pjeWLYJrZdynOQ6np+VXw2eppc0ATBqz9SnkElvbxStCZ5NhlUAlBjPGe/FWt1V7uHzghUkNG4dcHuKAIZ2uNOHnm6muoRjzElCkgeoIxyPero81nfe2wA/JsbO4e9U57pbiFohDOrv8ALtaM8Z756Y70+4umgSNW3knGX2EgY6k4oGSLcSG4ktVZWkWPersDxzgBsf0qveXMtkDILl55TjFtgHd7DuPqasRyLtBUthzwzqRn8OtRySLHk+UxlYdVXJPsCOlAEtzex28sEcwdDM21BjnOM8+nHrVOPVoJrkRafcRTE/ehclCR3IJHJ9qg+xzyabEL1fOmik8xUJyTg5Ck+uOKl1IwXsSQSQTM7EbMRHMZ9c9Bj60APt55LzULqNJ3hjtWCFVUZckZzyDx6VDfz3IgvbSQGZvIaSGRVwTj+Fu2elTrG9rfvJsaSKZFV2UZKsvQn1BFIrNPqiPGsgSBGV2ZSA2ccDPXpQMZpkkj3ssrrtE1tC/TGD3FPtJri9M8nntAqyGNUVBkbT1OfWrrEY7dKoxs1rLMsisYmYyI6JnHqD796AGS6r9ktrv7ThpLVA27OBID0Ptz1oe8lRYz9tgW4KjNuwGzd1wGxmoXtmvJryQApFPbiIF1wSQTzj05qWGWMWkdvPbtH8u0xeXkHH0yMUASz3Nw1xb20aiJnQvKx+bYBxhfU5NQz3F1Yz229/tFvK/lOWUB0Y9DxwR60gt3t/szxl2WAMpj7lT/AIU3UlN0lvCqSkPKreag4j2nPOfyoAlt7iW9ludkzwxxSmIBFGSR1JyPen29y32qSzm+aSONXEgGAynI598iokAtJ5yUcxzyeZlRuwxHII6jpUyLvmaUZGU2gn656UgKerajLDDcLZAiSAK0kjLlRyPlHqfbtWpkVjPYXkWmXFuJYJt6OWPlEM5PPr1rRgLeRHv4OwZGMY4oAknG+CVQeWjYD8jWDoLLI2jTBD8+msnmDgcMOCK3iaaFRQAqqMdMDp9KAI9UvRp+nz3flGUxLkIDjJzjr+NNhF2Ike4njY4LOiRADsQAc9v1p1yiy28kbxiRWUgoTjd7VnabKiqiLPeR4O37LcDJU88E4/rQBqaffQ6hZQXlucxyruH8j+uasEjNZumwGzsYLY4/drjjp1z/AFq2WoAnJ/Ok3DHWoc9aDQBPkAcHNISDUO7HrSg0gJM9s8VzXj+CO40iHzAxVLgMQoz/AAkV0OaiuYIrqF4J03xvwynvTBM8lt2KQonlSKks6s5cjeQARj8favX0wqoOcbR+WK5G88LSqCYCJMH5cNtJyD1HbHTioYdO8SGyk8yaf5mOIHlB49CPT8aCjm71WjupFltN0M4LAqg+cZPU44PFbdpLE/hHUY4UJVbmNclCCykjGKt6ZoWoOPLvo1iXJDTb9zbSOQOT2xXRQabawWLWQRmibO7zG3M3vmgTdjgMWqSlIYJI5EGWfaG8wHrwePpXo2jY/siyyu0+Svy46cdK5bUfC7NIkVvEklqB0LHcDzjjPSpvsOuWFlH9gkMjPgNbt91MjnnPAHtQPRmXrdvdPrl1PtVVMrmMhckjgZIrY8HqVvbvcTu8pe2AefT/ABplh4dZ5ZJbsyoxcEoGOAQBnHPINdHBbxW5byhjOP09PQUBczfEFpFNsaSKVYkXiWNtwQ+6Ht9Km8PxCG0bc8ZjZ/kdD8rcc/Q+xpt3BqF1ebPNWK0XqMZ3/wCJ/StC3iW3i8uPgd/f60hGb4mA+ywrtdiXP3R0471gWwtVYrdRSkkfLsPfPpXYXFtHPA8J4Rhgr1H+IrMl0XMZQOqcAJ3U89c+tA1sbBWOOMyMwCgZznjFce1uZWkKWmN7ZCZ5/wD1VvLpl0kflJNlScks3A9sVLpmkvBJ5k8v0VTmgNiPRbXzbWRpIDGrMMK3fAq7/ZdsV2tChBOeRWiqgdAPpUgxSAzDpVqcf6OnAIHy9q5x7N4iX8oIcnAHQV3BUFGGcZHUVRttIiQ5kdmGc4z1+tADIdPREUJGAcDJAp5tZAeFrUAGOacoFAjg/HvmW+jojD/XSgfgK86xXpPxWkUWtggxks5/lXm2a66PwmM9z2S4uooVyWFZYvJJZwwJVAc4HeqS+ZO+6Xk1diiwB6VyTq3eh1U6FlqbKzbgCD19Kd5p7n9az0fYAM04TD1q1qYyVnYvCWnCTmqHm470omzTEXvMNLvNUlmPUDdS+cP97+VAFxXJPAzjr6Cl34PXd/Kqfnk4z0HYdKXzaQFsyEnJPNJvqqJaXzh60wLO+lElVfNo82gZZMnvR5h9aq+bR5negCwXo31X831oMtAE+7NJuxwOlQeb6Uhk9aQExOaTd/8ArqLeKTeKBk26jeah8yk8zNAE+/qabvqLzPemmQDvSAn30heoDIPWmmUetAFgyDpTWkO0/Sqxm+lN80EcmgCz5mfrSiWqgmGBzzQZQOaLAW/Mo801T84dqPP4oAueaDSiT0qn5oxSebx1oAvCU0ed7VRE3vQZhigC6Zqb51UzN6UhnzQBc809hQZfUVRM/pTTP70AXvNpRN6VnmegTmgC/wCfj604Tc5xWd51KLgZ5oA0fP8Aajz/AGrP88A9aDcj1oAvmf2pVuCOg69azjdAU37T70Aay3GOny+3Ufl2qQXQAyR+I5FYhuh6mj7YRyCfzoA3PtmOg4pftv1rCF57c+opfttIZvC89BThet6Vz/2xqBfEetAjohfN/dpwv89RiubN+xo+2se9KwGJ8SbsT31rGCDsiz+ZNcZ1rV8RXX2zVZnBG1SEX6DiszFd0FaJhJ6nqEMYAGRVjIAGBTI/elPevLPZSGSk4zUXme9SZyDUDockjitYT0szmq0W3dEgk96cJfqfrWfJcLEfnJFRHU7YdZD/AN81qmc7hJdDWM2cbjn+lO8ysb+1LTP+t/Sl/taz/wCe3/jpoJ5WbXmj1pPNrH/teyHW4H5GkGtWH/PwPyNAcrNvzB60vmD1rFGtWH/P0n5Gl/trT/8An8j/AFoHZmyJQO9Hm1i/21p4/wCXyL86Ua3p5/5fYvzoCzNnzfejzRWONXse17D/AN9UHV7A/wDL7B/31QFmbPm8dRTfNGayRqtj/wA/sH/fdOGp2R/5e4P++xSCxqiUUhlrMGo2na7hP/bQU/7bbn/l5i/77FAWNDzKPMFURdQHpPEf+Bil+0w/894v++xQBdEgzSGQDnNUxcQ55mj/AO+xSNcQf89o/wDvsUAWzKPWmmQetUHvbVRzcwj/ALaCoH1KyUc3kP8A33QFmaLS571GZcHg81lSaxYDreR/hzUTa5p3/Pxn6ITQOzNgzetJ5ue9Yp1/Th/y1c/SM1C3ibTEJG6Yn2j/APr0BY6ASADApfOrnR4p00/89/8Av3/9enjxPpp7T/8Afv8A+vQFmb4lzSiQVz48T6b2W4/79/8A16X/AISfT/8Ap4/79/8A16Aszf8AMz7UeZx1rBHifT8fduP++P8A69H/AAkun/3Z8f7n/wBekPlZvB80oesD/hJrDONlxj12D/Gj/hJrHP8Aq7g++wf40w5Wbxf3pN9YY8TWH/POf/vgf40n/CTWXaOc/wDAR/jSDlZuFqburDPiez7QXP5D/GmHxRa9ra4/8d/xoDlZv5FISBWB/wAJPbf8+s/5rR/wk0Ha1m/76FA+SXY3t9IXPasE+JoscWkhP++KB4mTtZN/38H+FAckjcLNRk1if8JIT/y5DHvJ/wDWpP8AhIpM8Wifi5oFys2iWpMNWMfEFwfu28Q+pJoOu3WM7IFHrg0Bys2trY7UBH71zUviS+3fu/KA9dn/ANeoT4g1I5xMgz6RitFSkzNzSOsEbetL5bVx51zUz/y9sP8AdUD+lMOsai3W9m/Oq9jIXtEdoIGpfIeuHOoXrHJu5+f+mhpjXVw/D3Ex+rmj2LD2iO5k2QqTLKiAd2bFYuo61CqmOzO9jx5mOB9K5wkscsST7mjvVxopbkudxx5OT1NJijpQK2IP/9k=";
function invEtqCalc() {
  if (!invEtq) return; const fp = $("invFp"); if (fp) invEtq.kgPreco = invNum(fp.value);
  const kg = invEtq.kg > 0 ? invEtq.kg : (invEtq.kgPreco > 0 ? Math.round(invEtq.total / invEtq.kgPreco * 1000) / 1000 : 0); invEtq.pesoCalc = kg;
  const el = $("invFkg"); if (el) el.innerHTML = kg > 0 ? `Peso: <b>${invFmt(kg)} kg</b> <i>(confira com o peso da etiqueta)</i>` : "<i>Falta o <b>preço do KG</b> (R$/kg)</i>";
}
function invArqHtml(){
  const L = invArqList();
  if (!L.length) return '<div class="invarq"><b>Contagens arquivadas</b><p class="invsub" style="margin:6px 0 0">Nenhuma ainda. Ao salvar/finalizar, a contagem fica arquivada aqui.</p></div>';
  return '<div class="invarq"><b>Contagens arquivadas</b><div class="invarq-list">' + L.map((a,i)=>`<div class="invarq-row"><div class="invarq-t"><b>${esc(invDia(a.fim||Date.now()))}</b><small>${esc(a.por||'')} · ${esc(String(a.n||0))} itens · Loja ${esc(a.totalL||'0')} / Est. ${esc(a.totalE||'0')} kg</small></div><button type="button" class="btn" data-arq="${i}">Baixar</button></div>`).join('') + '</div></div>';
}
async function invArqBaixar(i){
  const a = invArqList()[i]; if(!a) return toast('Arquivo não encontrado.');
  const m = a.itens || {};
  const cel = v => { let t = String(v == null ? "" : v); if (/^[=+@-]/.test(t)) t = "'" + t; return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const linhas = [["Código", "Descrição", "Medida", "Loja", "Estoque", "Total"]].concat(INV_ITENS.map(it => { const c = m[it[0]] || {}; return [it[0], it[1], invMed(it[0]), c.l || "", c.e || "", (invNum(c.l)+invNum(c.e))>0 ? invFmt(invNum(c.l)+invNum(c.e)) : ""]; }));
  if ((a.x || []).length) linhas.push([], ["FORA DA LISTA (com ressalva)"], ...a.x.map(e => [e.cod || "", e.n, e.med || "KG", e.col === "e" ? "" : e.q, e.col === "e" ? e.q : "", e.q, e.obs || ""]));
  linhas.push([], ["Salva em", invDia(a.fim||Date.now()), a.por||""]);
  const nome = `inventario-salsicharia-${invDia(a.fim||Date.now()).split('/').reverse().join('-')}.csv`, blob = new Blob(["\ufeff" + linhas.map(l => l.map(cel).join(";")).join("\r\n")], { type: "text/csv" });
  try { const f = new File([blob], nome, { type: "text/csv" }); if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], title: "Inventário salsicharia" }); } catch (e) { if (e.name === "AbortError") return; console.warn(e); }
  download(blob, nome); toast("Arquivo baixado.");
}
function invResumo() {
  const m = invMes(), L = invAtivos().filter(i => !INV_UNID.has(i[0])).map(i => m[i[0]] || {}), tl = L.reduce((a, c) => a + invNum(c.l), 0), te = L.reduce((a, c) => a + invNum(c.e), 0), n = invProg();
  const x = invIni() || {}, f = x.fim;
  return `<div class="invmet"><div><i>Contados</i><b>${n} de ${invAtivos().length}</b></div><div><i>Faltam</i><b>${invAtivos().length - n}</b></div><div><i>Total loja (KG)</i><b>${invFmt(tl)}</b></div><div><i>Total estoque (KG)</i><b>${invFmt(te)}</b></div><div class="g"><i>Total geral (KG)</i><b>${invFmt(tl + te)}</b></div></div>
  <div class="invst ${f ? "ok" : ""}" style="margin:10px 2px">${f ? "✅ Contagem salva em " + invDia(f) : "⏳ Contagem em andamento"}</div>
  <p class="invsub" style="margin:6px 2px 0">Cada bip pede o peso e soma. Toque numa pesagem (✕) para apagar. Quem contou fica registrado.</p>
  ${invXtraHtml(invXtra(), !f)}
  ${invArqHtml()}
  <div class="invbt"><button type="button" id="invPdfBt" class="btn">Criar PDF</button><button type="button" id="invXls" class="btn">Enviar Excel</button><button type="button" id="invCopia" class="btn">Copiar para planilha</button><button type="button" id="invOk" class="btn">${f ? "Reabrir contagem" : "Salvar contagem"}</button></div><div class="invlixlink"><button type="button" id="invLix">🗑 Lixeira (${invLixo().length})</button></div>`;
}
async function invPdf() {   // a mesma tabela do inventário, preenchida
  try {
    const m = invMes(), x = invIni() || {}, L = invAtivos(), pdf = V.jsPDF(), soma = col => L.filter(i => !INV_UNID.has(i[0])).reduce((a, i) => a + invNum((m[i[0]] || {})[col]), 0), tl = soma("l"), te = soma("e");
    pdf.setFontSize(15); pdf.text("Inventário — Salsicharia", 14, 16); pdf.setFontSize(9);
    pdf.text(`${x.t ? "Início: " + invIniTxt(x) + "   " : ""}${x.fim ? "Salva em: " + invIniTxt({ t: x.fim }) : "Gerado em: " + invIniTxt({ t: Date.now() })}   ·   ${L.filter(i => invCont(m[i[0]])).length} de ${L.length} itens`, 14, 22);
    V.autoTable(pdf, { startY: 27, styles: { fontSize: 8, cellPadding: 1.6 }, headStyles: { fillColor: [22, 101, 52] }, footStyles: { fillColor: [226, 238, 229], textColor: [20, 83, 45] }, showFoot: "lastPage",
      columnStyles: { 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right", fontStyle: "bold" } },
      head: [["Código", "Descrição", "Medida", "Loja", "Estoque", "Total", "Contado por"]],
      body: L.map(i => { const c = m[i[0]] || {}; return [i[0], i[1] + (invVer(i[0]) ? "  (VERIFICAR)" : ""), invMed(i[0]), c.l || "", c.e || "", invCont(c) ? invFmt(invNum(c.l) + invNum(c.e)) : "", c.p || ""]; }),
      foot: [["", "TOTAL (KG)", "", invFmt(tl), invFmt(te), invFmt(tl + te), ""]] });
    const X = invXtra(); if (X.length) V.autoTable(pdf, { startY: pdf.lastAutoTable.finalY + 8, styles: { fontSize: 8, cellPadding: 1.6 }, headStyles: { fillColor: [154, 103, 0] },
      head: [["FORA DA LISTA (com ressalva)", "Ressalva", "Quantidade", "Onde", "Código", "Contado por"]], body: X.map(e => [e.n, e.obs || "", `${e.q} ${e.med || "KG"}`, invXtraOnde(e), e.cod || "", e.por || ""]) });
    const nome = `inventario-salsicharia-${invDia(x.fim || Date.now()).split("/").reverse().join("-")}.pdf`, blob = pdf.output("blob");
    try { const f = new File([blob], nome, { type: "application/pdf" }); if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], title: "Inventário salsicharia" }); } catch (e) { if (e.name === "AbortError") return; console.warn(e); }
    download(blob, nome); toast("PDF baixado.");
  } catch (e) { console.warn("inv pdf", e); toast("Não consegui gerar o PDF."); }
}
let invFaltavam = null;   // quantos faltavam na última pintura: a festa só quando passa de «falta» para zero
function invFesta() {
  if (!$("invV") || $("invFesta")) return;
  if (!$("modal").classList.contains("hidden")) closeModal(); const f = $("invF"); if (f) f.remove(); invPausado = false;
  const m = invMes(), x = invIni() || {}, L = invAtivos(), soma = col => L.filter(i => !INV_UNID.has(i[0])).reduce((a, i) => a + invNum((m[i[0]] || {})[col]), 0), tl = soma("l"), te = soma("e"), nv = L.filter(i => invVer(i[0])).length;
  const cores = ["#f3d87a", "#2ea86a", "#e5484d", "#6ea8fe", "#f08ad0"], calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conf = calmo ? "" : Array.from({ length: 60 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${cores[i % 5]};animation-delay:${((i * 13) % 12) / 10}s;animation-duration:${2.2 + ((i * 7) % 14) / 10}s"></i>`).join("");
  const el = document.createElement("div"); el.id = "invFesta"; el.className = "invfesta"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Inventário completo");
  el.innerHTML = `<div class="conf" aria-hidden="true">${conf}</div><div class="cx"><div class="ok" aria-hidden="true">✓</div><h2>Inventário completo!</h2><p>${L.length} de ${L.length} itens contados</p>
    <div class="tt"><span>Loja<b>${invFmt(tl)} KG</b></span><span>Estoque<b>${invFmt(te)} KG</b></span><span class="g">Total<b>${invFmt(tl + te)} KG</b></span></div>
    ${nv ? `<p class="av">! ${nv} ${nv === 1 ? "item marcado" : "itens marcados"} para verificar</p>` : ""}
    <button type="button" class="pri" data-f="pdf">Criar PDF</button><button type="button" data-f="salvar"${x.fim ? " disabled" : ""}>${x.fim ? "Contagem salva ✓" : "Salvar contagem"}</button><button type="button" data-f="xls">Enviar Excel</button><button type="button" class="fim" data-f="x">Voltar ao inventário</button></div>`;
  document.body.appendChild(el); try { navigator.vibrate && navigator.vibrate([60, 60, 120]); } catch (z) {}
  el.onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; const a = b.dataset.f;
    if (a === "pdf") return invPdf(); if (a === "xls") return invExcel(); if (a === "x") return el.remove();
    const y = invIni() || {}; invArquivar(); invIniSalva({ t: y.t || 0, por: y.por || "", fim: Date.now(), fimPor: myName().slice(0, 40) }); invPaint(); b.disabled = true; b.textContent = "Contagem salva ✓"; toast("Contagem salva e arquivada."); };
}
async function invExcel() {
  const m = invMes(), cel = v => { let t = String(v == null ? "" : v); if (/^[=+@-]/.test(t)) t = "'" + t; return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const linhas = [["Código", "Descrição", "Medida", "Loja", "Estoque", "Total", "Contado por"]].concat(invAtivos().map(i => { const c = m[i[0]] || {}; return [i[0], i[1], invMed(i[0]), c.l || "", c.e || "", invCont(c) ? invFmt(invNum(c.l) + invNum(c.e)) : "", c.p || ""]; }));
  const X = invXtra(); if (X.length) linhas.push([], ["FORA DA LISTA (com ressalva)"], ...X.map(e => [e.cod || "", e.n, e.med || "KG", e.col === "e" ? "" : e.q, e.col === "e" ? e.q : "", e.q, e.por || "", e.obs || ""]));
  const x = invIni() || {}; if (x.t) linhas.push([], ["Início", invIniTxt(x), x.por || ""]); if (x.fim) linhas.push(["Salva em", invIniTxt({ t: x.fim }), x.fimPor || ""]);
  const nome = `inventario-salsicharia-${invDia(x.fim || Date.now()).split("/").reverse().join("-")}.csv`, blob = new Blob(["\ufeff" + linhas.map(l => l.map(cel).join(";")).join("\r\n")], { type: "text/csv" });
  try { const f = new File([blob], nome, { type: "text/csv" }); if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], title: "Inventário salsicharia" }); } catch (e) { if (e.name === "AbortError") return; console.warn(e); }
  download(blob, nome); toast("Planilha baixada. Anexe no WhatsApp.");
}
function invPaint() {
  const v = $("invV"); if (!v) return; const mes = new Date().toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "").replace(" de ", "/");
  const tb = (k, t, ic) => `<button type="button" data-aba="${k}" class="${invAba === k ? "on" : ""}"><svg class="ic" aria-hidden="true"><use href="#${ic}"/></svg><span class="tl">${t}</span></button>`;
  const fab = $("fabWrap") ? $("fabWrap").outerHTML.replace(/<div class="fabrow fabnew">.*?<\/div>/, "").replace('id="fabWrap"', "") : "";
  v.innerHTML = `<header class="topline"><span class="vertop" id="invProg"></span><button type="button" class="onchip" id="invOnChip"></button></header>
  <button type="button" id="invSair" class="invsair" aria-label="Voltar ao início do app">← Início</button>
  <input id="search" type="search" placeholder="Buscar nome ou código" autocomplete="off" aria-label="Buscar produto" value="${esc(invQ)}">
  <section class="panel"><div id="invIni" class="invini"></div>${invAba === "resumo" ? `<div class="invprog"><div class="invbar"><span></span></div><small><span id="invProgT"></span><span class="invpct"></span></small></div>` : `<div class="invtopline"><small id="invProgT"></small></div>`}<div id="invQuem" class="invquem"></div>${invAba === "resumo" ? invResumo() : `<div id="list"></div><p class="listtotal"></p>`}</section>
  <div class="top"><nav class="tabbar invtabs">${tb("todos", "Contar", "i-inv")}${tb("faltam", "Faltam", "i-bus")}${tb("inventariantes", "Usuários", "i-pessoa")}${tb("resumo", "Resumo", "i-val")}</nav></div>${fab}`;
  invLista(); invIniPaint();
  invProg(); invOnPaint();
}
function invLogHtml(code) {
  const c = invMes()[code] || {}, log = c.log || {};
  const sec = (col, label) => {
    const L = Array.isArray(log[col]) ? log[col] : [];
    if (!L.length) return '';
    return `<div class="invlog-sec"><b>${label}</b>` + L.slice().reverse().map(e => {
      const h = e && e.t ? new Date(e.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) : '';
      const raw = e && e.raw ? String(e.raw) : '';
      const v = e && e.v ? invFmt(invNum(e.v)) : '';
      const por = e && e.por ? String(e.por) : '';
      return `<div class="invlog-row"><span class="invlog-h">${esc(h)}</span><span class="invlog-v">+${esc(v)} ${esc(invMed(code))}</span>${raw?`<span class="invlog-raw">${esc(raw)}</span>`:''}${por?`<span class="invlog-p">${esc(por)}</span>`:''}</div>`;
    }).join('') + `</div>`;
  };
  const a = sec('l','Loja') + sec('e','Estoque');
  return a ? `<div class="invlog"><div class="invlog-title">Bips registrados</div>${a}</div>` : '';
}
function invEditar(code) {   // tocar no cartao: digitar Loja e Estoque do item
  const it = INV_ITENS.find(i => i[0] === code); if (!it) return; const c = invMes()[code] || {}, by = c.by || {};
  const quem = (by.l && by.e && by.l !== by.e) ? `<small style="color:#a86b00;display:block;margin-top:4px">Loja contado por ${esc(by.l)} / Estoque por ${esc(by.e)} (confira se cada área foi contada no lugar certo).</small>` : ((by.l || by.e) ? `<small style="display:block;margin-top:4px;opacity:.75">Contado por ${esc(by.l || by.e)}.</small>` : "");
  invFolha(`<b>${esc(nomeBonito(it[1]))}</b><span>${esc(it[0])}${invBalTxt(code)}</span>${quem}${invPrevTxt(code)}<div class="invq2"><label><i>Loja (${invMed(code)})${invEtqSuf(code, "l")}</i><input id="invEl" inputmode="decimal" placeholder="0" value="${esc(c.l || "")}">${invChips(code, "l")}</label><label><i>Estoque (${invMed(code)})${invEtqSuf(code, "e")}</i><input id="invEe" inputmode="decimal" placeholder="0" value="${esc(c.e || "")}">${invChips(code, "e")}</label></div>${invLogHtml(code)}${invCxBt(code)}<div class="invbt"><button type="button" class="btn" id="invEs" data-ic="${esc(code)}">Salvar</button>${invCont(c) ? `<button type="button" class="btn" data-limpar="${esc(code)}">Apagar contagem</button>` : `<button type="button" class="btn" data-naotem="${esc(code)}">Não tem</button>`}<button type="button" class="btn" id="invF0">Cancelar</button></div>`);
}
function invFotoMenu(code) {   // segurar na foto: trocar ou remover
  const it = INV_ITENS.find(i => i[0] === code); if (!it) return;
  invFolha(`<b>${esc(nomeBonito(it[1]))}</b><span>Foto do produto</span><div class="invbt"><button type="button" class="btn" data-foto="${code}">📷 Câmera ou galeria</button><button type="button" class="btn" data-netfoto="${code}">🌐 Da internet</button>${invFo()[code] ? `<button type="button" class="btn" data-semfoto="${code}">Remover foto</button>` : ""}<button type="button" class="btn" id="invF0">Cancelar</button></div>`);
}
function invSegurar(v) {
  let tm = null, x = 0, y = 0, engole = 0; const para = () => { clearTimeout(tm); tm = null; };
  v.addEventListener("pointerdown", e => { para(); engole = 0; const l = e.target.closest("[data-lead]"), card = !l && !e.target.closest("button") && e.target.closest("article[data-ic]"); if (!l && !card) return; x = e.clientX; y = e.clientY; tm = setTimeout(() => { tm = null; engole = Date.now(); try { navigator.vibrate && navigator.vibrate(15); } catch (z) {} l ? invFotoMenu(l.dataset.lead) : invItemMenu(card.dataset.ic); }, 500); });
  v.addEventListener("pointermove", e => { if (tm && Math.hypot(e.clientX - x, e.clientY - y) > 10) para(); });
  v.addEventListener("pointerup", para); v.addEventListener("pointercancel", para);
  v.addEventListener("contextmenu", e => { if (e.target.closest("[data-lead], article[data-ic]")) e.preventDefault(); });
  v.addEventListener("click", e => { if (engole && Date.now() - engole < 1500) { engole = 0; e.stopPropagation(); e.preventDefault(); } }, true);
}
let invOnl = [], invUn = null, invTm = null;
function invOnPaint() { const c = $("invOnChip"); if (!c) return; const eu = myName(), outros = invOnl.filter(n => n && n !== eu), todos = [eu].concat(outros); c.classList.toggle("on", true); c.textContent = "● " + todos.length + " contando" + (outros.length ? ": " + todos.map(n => n === eu ? "você" : n).join(", ") : ""); }
function invPresenca(on) {
  if (!db) { invOnl = []; return invOnPaint(); }
  const ref = V.doc(db, "devices", myId), beat = () => V.setDoc(ref, { nome: myName(), invAt: on ? Date.now() : 0 }, { merge: true }).catch(() => {});
  beat(); clearInterval(invTm); if (invUn) { try { invUn(); } catch (e) {} invUn = null; }
  if (!on) return;
  invTm = setInterval(beat, 30000);
  try { invUn = V.onSnapshot(V.query(V.collection(db, "devices"), V.where("lastSeen", ">", V.Timestamp.fromMillis(Date.now() - 6 * 3600000))), sn => { invOnl = sn.docs.filter(d => d.id !== myId).map(d => d.data()).filter(d => d.invAt && Date.now() - d.invAt < 90000).map(d => d.nome || "Aparelho"); invOnPaint(); }, e => console.warn("inv online", e)); } catch (e) { console.warn(e); }
}
const INV_AB = "validamais-inv-aberto";   // fica no inventário (mesmo se o app recarregar) até tocar em «Início»
let invHist = false;
addEventListener("popstate", () => {   // botão voltar do celular: fecha a folha/câmera e continua no inventário
  if (!document.body.classList.contains("invOn")) { invHist = false; return; }
  history.pushState({ inv: 1 }, "");
  if (!$("modal").classList.contains("hidden")) return closeModal(); const f = $("invF"); if (f) f.remove(); });
function invAbrir() {
  logAcesso("Inventário");
  try { localStorage.setItem(INV_AB, "1"); } catch (e) {}
  if (!invHist) { history.pushState({ inv: 1 }, ""); invHist = true; }
  let v = $("invV"); if (!v) { v = document.createElement("div"); v.id = "invV"; v.className = "escv invv invL"; document.body.appendChild(v);
    v.oninput = e => { const t = e.target; if (t.id === "invFp") return invEtqCalc(); if (t.matches(".cxq, .cxk")) return invCxCalc(); if (t.id === "invVq") return invVincLista(t.value); if (t.id === "search") { invQ = t.value; if (invAba === "resumo") { invAba = "todos"; invPaint(); const b = v.querySelector("#search"); b.focus(); b.setSelectionRange(invQ.length, invQ.length); return; } return invLista(); } };
    v.onclick = async e => { const g = s => e.target.closest(s);
      if (g("#invSair")) { invFaltavam = null; invSomado = ""; invRep = false; invPausado = false; invLastScan = { code: "", t: 0 }; document.body.classList.remove("invOn"); invPresenca(false); try { localStorage.removeItem(INV_AB); } catch (z) {} return v.remove(); }
      const pe = g("[data-pessoa]"); if (pe) { const n = pe.dataset.pessoa; invAberto.has(n) ? invAberto.delete(n) : invAberto.add(n); return invLista(); }
      const arq = g("[data-arq]"); if (arq) return invArqBaixar(Number(arq.dataset.arq));
      const ab = g("[data-aba]"); if (ab) { invAba = ab.dataset.aba; return invPaint(); }
      const sc = g("[data-scan-col]"); if (sc) { invCol = sc.dataset.scanCol; const sa=$("invScanArea"); if(sa){ sa.querySelectorAll("[data-scan-col]").forEach(b=>b.classList.toggle("on", b.dataset.scanCol===invCol)); sa.style.background = invCol === "e" ? "rgba(138,90,18,.18)" : "rgba(31,106,69,.18)"; sa.style.borderRadius = "10px"; sa.style.padding = "6px 8px"; } return; }
      const cb = g("[data-col]"); if (cb) { invCol = cb.dataset.col; return invPaint(); }
      if (g("#fab") || g("#invF1")) { invPausado = false; const f = $("invF"); if (f) f.remove(); return openScan("inv"); }
      if (g("#invF0")) { const f = $("invF"); if (f) f.remove(); if (invContOn && invPausado) { invPausado = false; return openScan("inv"); } return; }
      if (g("#invMove")) { invMoveUltimo(); const b = $("invBan"); if (b && invLastSum) { const it = INV_ITENS.find(i => i[0] === invLastSum.code); const c2 = (invC[invMesK()] || {})[invLastSum.code] || {}; if (it) invBanner(it, `Movido: + ${invFmt(invLastSum.n)} ${invLastSum.med}`, `· ${(invLastSum.col === "l" ? "Loja" : "Estoque")}: ${c2[invLastSum.col] || "0"} ${invLastSum.med}${invEtqSuf(it[0], invLastSum.col)}`, invLastSum.col); } return; }
      const rr = g("[data-rmrec]"); if (rr) { return invDesfazRec(Number(rr.dataset.rmrec)); }
      const vc = g("#invVinc"); if (vc) { invPendPlu = { plu: vc.dataset.plu, raw: vc.dataset.raw }; invFolha(`<b>Vincular PLU ${esc(vc.dataset.plu)}</b><span>Busque e toque no item certo. Depois disso, esse PLU será reconhecido.</span><input id="invVq" type="search" placeholder="Buscar item pelo nome ou código" autocomplete="off" style="margin-top:8px"><div id="invVlist"></div><div class="invbt"><button type="button" class="btn" id="invF0">Cancelar</button></div>`); setTimeout(() => { const iq = $("invVq"); if (iq) { iq.focus(); } invVincLista(""); }, 50); return; }
      const vi = g("[data-vincitem]"); if (vi) { if (!invPendPlu) return; const codeItem = vi.dataset.vincitem; invPluSave(invPendPlu.plu, codeItem); const raw = invPendPlu.raw; invPendPlu = null; invPausado = false; invLastScan = { code: "", t: 0 }; const f = $("invF"); if (f) f.remove(); toast("PLU vinculado."); if (raw) return invScan(raw, true, true); return; }
      const cx = g("[data-cx]"); if (cx) return invCxForm(cx.dataset.cx);
      if (g("#invCxMais")) { const box = $("invCxL"); box.insertAdjacentHTML("beforeend", invCxLinha(box.dataset.md)); return box.lastElementChild.querySelector(".cxq").focus(); }
      const co = g("#invCxOk"); if (co) { const r = invCxCalc(), code = co.dataset.ic, col = $("invCxCol").value; if (r.ruim) return toast("Confira as linhas: caixas inteiras e o peso de cada caixa."); if (!r.L.length) return toast("Digite quantas caixas e o peso de cada uma.");
        if (!(await invConfere(r.total, code))) return; if (!$("invCxOk")) return;
        r.L.forEach(x => { invPesar(code, col, x.v, `${x.q} cx × ${invFmt(x.k)} ${r.md}`); invRegistra(code, col, x.v); }); invUltCod = code;
        $("invF").remove(); invAba === "resumo" ? invPaint() : invLista(); toast(`Somou ${invFmt(r.total)} ${r.md} (${r.L.reduce((a, x) => a + x.q, 0)} cx) ${col === "l" ? "na Loja" : "no Estoque"}.`); if (invContOn && invPausado) { invPausado = false; return openScan("inv"); } return; }
      const xa = g("#invXadd"); if (xa) return invXtraForm(xa.dataset.raw);
      const xo = g("#invXok"); if (xo) { const n = $("invXn").value.trim().slice(0, 60), q = invNum($("invXq").value), med = $("invXm").value; if (!n) return toast("Digite o nome do produto."); if (!(q > 0)) return toast("Digite o peso ou a quantidade.");
        if (q > 100 && !(await askConfirm({ icon: "⚠️", title: `Tem certeza? ${invFmt(q)} ${med}`, text: `${n}: esse valor está alto.`, ok: "Sim, está certo", cancel: "Corrigir" }))) return;
        invXtraSalva({ ["x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)]: { n, q: invFmt(q), med, col: invCol, obs: $("invXo").value.trim().slice(0, 80) || "Fora da lista", cod: xo.dataset.cod, plu: xo.dataset.plu, por: myName().slice(0, 40), t: Date.now() } });
        if (xo.dataset.cod) { invSomado = xo.dataset.cod; invSomadoT = Date.now(); invRep = false; }
        $("invF").remove(); invAba === "resumo" ? invPaint() : invLista(); toast("Acrescentado com ressalva: " + n); if (invContOn && invPausado) { invPausado = false; return openScan("inv"); } return; }
      const xd = g("[data-xdel]"); if (xd) { const x = invXtra().find(y => y.id === xd.dataset.xdel); if (!x || !(await askConfirm({ icon: "🗑", title: "Apagar o item fora da lista?", text: `${x.n} · ${x.q} ${x.med}`, ok: "Sim, apagar", cancel: "Voltar" }))) return; invXtraSalva({ [x.id]: { del: Date.now() } }); return invAba === "resumo" ? invPaint() : invLista(); }
      if (g("#invF2")) { const f = $("invF"); if (f) f.remove(); const b = v.querySelector("#search"); if (b) b.focus(); return; }
      if (g("#invComecar")) { if (!(invIni() || {}).t) invIniSalva({ ...(invIni() || {}), t: Date.now(), por: myName().slice(0, 40) }); return toast("Inventário iniciado."); }
      if (g("#invCancela")) return invCancelar();
      const nf = g("[data-netfoto]"); if (nf) return invFotoNet(nf.dataset.netfoto);
      const ft = g("[data-foto]"); if (ft) return invFotoTirar(ft.dataset.foto);
      const sf = g("[data-semfoto]"); if (sf) { const code = sf.dataset.semfoto; delete invImg[code]; invFotoMarca(code, 0); const f = $("invF"); if (f) f.remove(); invLista(); return toast("Foto removida."); }
      const lp = g("[data-limpar]"); if (lp) { invLimpar(lp.dataset.limpar); const f = $("invF"); if (f) f.remove(); invLista(); return toast("Contagem apagada."); }
      const zr = g("[data-zerar]"); if (zr) return invZerar(zr.dataset.zerar);
      const tf = g("[data-trocafoto]"); if (tf) return invFotoMenu(tf.dataset.trocafoto);
      const vf = g("[data-verif]"); if (vf) { const cv = vf.dataset.verif; invVerSalva({ [cv]: invVer(cv) ? 0 : Date.now() }); const f = $("invF"); if (f) f.remove(); return invLista(); }
      const tr = g("[data-tirar]"); if (tr) { if (tr.closest("#invF")) $("invF").remove(); return invTiraItem(tr.dataset.tirar); }
      const vt = g("[data-volta]"); if (vt) { const naFolha = !!vt.closest("#invF"); invVolta(vt.dataset.volta); if (naFolha) invLixeira(); return toast("Voltou para a contagem."); }
      if (g("#invLix")) return invLixeira();
      const nt = g("[data-naotem]"); if (nt) { invNaoTem(nt.dataset.naotem); const f = $("invF"); if (f) f.remove(); invLista(); return toast("Marcado como zero. Para voltar, abra o item e apague a contagem."); }
      const dl = g("[data-del]"); if (dl) { const [code, col, i] = dl.dataset.del.split("|"); invTirar(code, col, Number(i)); invLista(); if ($("invFq")) { const tv = $("invFq").value; invPesarFolha(code); $("invFq").value = tv; } else invEditar(code); return toast("Pesagem apagada."); }
      const so = g("#invFsoma"); if (so) { invEtqCalc(); if (!invEtq || !(invEtq.pesoCalc > 0)) return toast("Falta o R$/kg da etiqueta."); if (!(await invConfere(invEtq.pesoCalc, so.dataset.ic))) return; invPesar(so.dataset.ic, invCol, invEtq.pesoCalc, invLido); invRegistra(so.dataset.ic, invCol, invEtq.pesoCalc); invUltCod = so.dataset.ic;
        if (invEtq.kgPreco > 0 && !INV_PRECO_TESTE) { const pr = store.get("validamais-inv-preco", {}) || {}; pr[so.dataset.ic] = invEtq.kgPreco; store.set("validamais-inv-preco", pr); if (db) V.setDoc(V.doc(db, "sh_cfg", "inv"), { pr: { [so.dataset.ic]: invEtq.kgPreco } }, { merge: true }).catch(e => console.warn("inv preço", e)); try { const itN = INV_ITENS.find(i => i[0] === so.dataset.ic); if (itN && typeof window.vmPk !== "undefined" && window.vmPk.set) window.vmPk.set(itN[1], invEtq.kgPreco); } catch (e) {} }
        const itB = INV_ITENS.find(i => i[0] === so.dataset.ic); const c2 = (invC[invMesK()] || {})[so.dataset.ic] || {}; if (itB) invBanner(itB, `+ ${invFmt(invEtq.pesoCalc)} kg`, `· ${(invCol === "l" ? "Loja" : "Estoque")}: ${c2[invCol] || "0"} kg${invEtqSuf(so.dataset.ic, invCol)}`);
        { const paused = invPausado; invPausado = false; $("invF").remove(); invLista(); toast("Somou " + invFmt(invEtq.pesoCalc) + " kg."); if (invContOn && !paused && !$("modal").classList.contains("hidden")) return; return openScan("inv"); } }
      const fc = g("#invFsCaixa"); if (fc) { const bruto = invNum($("invBruto") && $("invBruto").value), tara = invNum($("invTara") && $("invTara").value); const n = Math.round((bruto - tara) * 1000) / 1000; if (!(bruto > 0)) return toast("Digite o peso bruto."); if (!(n > 0)) return toast("Líquido inválido (confira tara)."); invTaraSet(fc.dataset.ic, $("invTara") ? $("invTara").value : ""); if (!(await invConfere(n, fc.dataset.ic))) return; invPesar(fc.dataset.ic, invCol, n, "caixa"); invRegistra(fc.dataset.ic, invCol, n); invUltCod = fc.dataset.ic; const itB = INV_ITENS.find(i => i[0] === fc.dataset.ic); const c2 = (invC[invMesK()] || {})[fc.dataset.ic] || {}; if (itB) invBanner(itB, `+ ${invFmt(n)} ${invMed(fc.dataset.ic)}`, `· ${(invCol === "l" ? "Loja" : "Estoque")}: ${c2[invCol] || "0"} ${invMed(fc.dataset.ic)} (caixa)`); const f = $("invF"); if (f) f.remove(); const paused = invPausado; invPausado = false; invLista(); if (invContOn && !paused && !$("modal").classList.contains("hidden")) return; return openScan("inv"); }
      const fs = g("#invFs"); if (fs) { const n = invNum($("invFq").value); if (!(n > 0)) return toast("Digite a quantidade."); if (!(await invConfere(n, fs.dataset.ic))) return; invPesar(fs.dataset.ic, invCol, n, invLido); invRegistra(fs.dataset.ic, invCol, n); invUltCod = fs.dataset.ic; const itB = INV_ITENS.find(i => i[0] === fs.dataset.ic); const c2 = (invC[invMesK()] || {})[fs.dataset.ic] || {}; if (itB) invBanner(itB, `+ ${invFmt(n)} ${invMed(fs.dataset.ic)}`, `· ${(invCol === "l" ? "Loja" : "Estoque")}: ${c2[invCol] || "0"} ${invMed(fs.dataset.ic)}${invEtqSuf(fs.dataset.ic, invCol)}`);
        { const paused = invPausado; invPausado = false; $("invF").remove(); invLista(); toast("Somou " + invFmt(n) + " " + invMed(fs.dataset.ic) + "."); if (invContOn && !paused && !$("modal").classList.contains("hidden")) return; return openScan("inv"); } }
      const es = g("#invEs"); if (es) { const code = es.dataset.ic, antes = invMes()[code] || {}; for (const [col, id] of [["l", "invEl"], ["e", "invEe"]]) { const v = $(id).value.trim(); if (v !== (antes[col] || "") && !(await invConfere(invNum(v), code))) return; } const c = invGuarda(code); [["l", "invEl"], ["e", "invEe"]].forEach(([col, id]) => { const v = $(id).value.trim(); if (v === (c[col] || "")) return; c[col] = v; c.ls = c.ls || {}; c.ls[col] = invNum(v) > 0 ? [v] : []; c.by = c.by || {}; c.by[col] = v === "" ? "" : myName(); }); c.p = myName(); c.t = Date.now(); invCloud(code); $("invF").remove(); invLista(); return toast("Salvo."); }
      if (g("#invXls")) return invExcel();
      if (g("#invCopia")) { const m = invMes(), tsv = ["Código\tDescrição\tLoja\tEstoque\tTotal\tContado por\tMedida"].concat(invAtivos().map(i => { const c = m[i[0]] || {}; return [i[0], i[1], c.l || "", c.e || "", invCont(c) ? invFmt(invNum(c.l) + invNum(c.e)) : "", c.p || "", invMed(i[0])].join("\t"); })).concat(invXtra().map(e => [e.cod || "", e.n + " (FORA DA LISTA: " + (e.obs || "") + ")", e.col === "e" ? "" : e.q, e.col === "e" ? e.q : "", e.q, e.por || "", e.med || "KG"].join("\t"))).join("\n");
        return (navigator.clipboard ? navigator.clipboard.writeText(tsv) : Promise.reject()).then(() => toast("Copiado. Cole na planilha."), () => toast("Não consegui copiar.")); }
      if (g("#invPdfBt")) return invPdf();
      if (g("#invOk")) { const x = invIni() || {}, salvar = !x.fim; if (salvar) invArquivar(); invIniSalva({ t: x.t || 0, por: x.por || "", fim: salvar ? Date.now() : 0, fimPor: salvar ? myName().slice(0, 40) : "" }); invPaint(); return toast(salvar ? "Contagem salva e arquivada." : "Contagem reaberta."); }
      const cd = g("article[data-ic]"); if (cd) return invEditar(cd.dataset.ic); }; invSegurar(v); }
  document.body.classList.add("invOn"); invPaint(); invPresenca(true);
}
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "inv"), sn => { const c = (sn.exists() && sn.data().c) || {}; Object.keys(c).forEach(k => { invC[k] = { ...(invC[k] || {}), ...c[k] }; }); store.set("validamais-inv-cont", invC); const pr = sn.exists() && sn.data().pr; if (pr) store.set("validamais-inv-preco", { ...(store.get("validamais-inv-preco", {}) || {}), ...pr }); const fo = sn.exists() && sn.data().fo; if (fo) store.set("validamais-inv-fo", { ...invFo(), ...fo }); const rm = sn.exists() && sn.data().rm; if (rm) { const o = store.get("validamais-inv-rm", {}) || {}; Object.keys(rm).forEach(k => { o[k] = { ...(o[k] || {}), ...rm[k] }; }); store.set("validamais-inv-rm", o); } const ver = sn.exists() && sn.data().ver; if (ver) { const o = store.get("validamais-inv-ver", {}) || {}; Object.keys(ver).forEach(k => { o[k] = { ...(o[k] || {}), ...ver[k] }; }); store.set("validamais-inv-ver", o); } const xx = sn.exists() && sn.data().x; if (xx) { const o = store.get("validamais-inv-x", {}) || {}; Object.keys(xx).forEach(k => { o[k] = { ...(o[k] || {}), ...xx[k] }; }); store.set("validamais-inv-x", o); } const ini = sn.exists() && sn.data().ini; if (ini) { store.set("validamais-inv-ini", { ...(store.get("validamais-inv-ini", {}) || {}), ...ini }); invIniPaint(); } const plu = sn.exists() && sn.data().plu; if (plu) store.set("validamais-inv-plu", { ...(store.get("validamais-inv-plu", {}) || {}), ...plu }); const arq = sn.exists() && sn.data().arq; if (Array.isArray(arq) && arq.length) { const loc = store.get("validamais-inv-arq", []) || []; const ids = new Set(loc.map(x=>x&&x.id)); const merged = [...loc]; arq.forEach(x=>{ if(x && x.id && !ids.has(x.id)) merged.push(x); }); merged.sort((a,b)=>(b.fim||0)-(a.fim||0)); store.set("validamais-inv-arq", merged.slice(0,12)); } const a = document.activeElement; if ($("invV") && !$("invF") && !(a && a.id === "search")) (invAba === "resumo" ? invPaint() : invLista()); }, e => console.warn("inv", e)); } catch (e) { console.warn(e); } }
$("mnInv").onclick = () => { try { $("moreMenu").classList.add("hidden"); $("moreBg").classList.add("hidden"); } catch (e) {} invAbrir(); };
setTimeout(() => { try { if (SETOR === PER && localStorage.getItem(INV_AB)) invAbrir(); } catch (e) { console.warn(e); } }, 0);
if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", "ocorr-fiscal"), sn => { ocMapa = (sn.exists() && sn.data().i) || {}; ocConta(); if (ocRedesenha) ocRedesenha(); }, e => console.warn("ocorr", e)); } catch (e) { console.warn(e); } } else { ocMapa = store.get(OC_K, {}) || {}; ocConta(); }
async function labelScan(code, foto) {
  stopScanner(); closeModal();
  const scale = isScale(code), item = scale ? Number(parseScale(code).item) : 0;
  let p = scale ? products.find(x => pluIgual(x, item)) : products.find(x => x.barcode === code);
  sinal(p ? "ok" : "novo");
  if (!p) { const r = await askNewProduct(code, scale, scale ? String(item) : ""); if (!r) return;
    p = registerProduct({ name: r.nome, barcode: scale ? "" : code, codigo_balanca: scale ? String(item) : "" }); }
  labelPick(p, scale ? "" : code, foto);
}
$("eScan").onclick = () => openScan("etiqueta");

// ---------- aba Pesáveis (Perecíveis): consulta pelo nome, com o PLU e o código interno à vista ----------
function pesaveis() {   // inclui quem só tem código interno, porque alguns produtos são consultados por ele
  const g = new Map();   // v1033: o mesmo produto com vários lotes/validades aparece uma vez só
  products.filter(p => !p.retirado && p.category === PER && (p.codigo_balanca || p.codigo_doacao || (/^\d+$/.test(String(p.barcode || "")) && String(p.barcode).length < 8))).forEach(p => {
    const k = [norm(p.name || ""), p.codigo_balanca || "", p.codigo_doacao || "", p.barcode || ""].join("|"), a = g.get(k);
    if (!a) g.set(k, { p, fora: pesForaTem(p.id) }); else { a.fora = a.fora || pesForaTem(p.id); if (!fotoDe(a.p) && fotoDe(p)) a.p = p; }
  });
  return [...g.values()].filter(x => !x.fora).map(x => x.p);
}
// busca inteligente: ignora acento e maiúscula, aceita várias palavras em qualquer ordem, início de palavra, trecho do PLU/código interno/EAN (começo, fim ou meio), pequenos erros de digitação e as abreviações do cadastro (QJ → queijo, MUSS → mussarela, PC → peça…)
function pesBusca(all, qraw) {
  const q = norm(qraw).trim(); if (!q) return { rows: all, toks: [] };
  const toks = q.split(/\s+/).filter(Boolean), sc = [];
  all.forEach(p => {
    const nm = norm(p.name || ""), pal = nm.split(/[^a-z0-9]+/).filter(Boolean);
    const cpal = [...new Set(pal.map(pesCanon))], cods = [p.codigo_balanca, p.codigo_doacao, p.barcode].map(c => norm(String(c || "")));
    let total = 0, ok = true;
    for (const t of toks) {
      let s = 0;
      for (const c of cods) { if (!c) continue; if (c === t) s = Math.max(s, 100); else if (/^\d+$/.test(t)) { if (c.startsWith(t)) s = Math.max(s, 70); else if (c.endsWith(t)) s = Math.max(s, 60); else if (c.includes(t)) s = Math.max(s, 40); } }
      if (!s) { const ct = pesCanon(t);   // “queijo” também acha “QJ”, “mussarela” acha “MUSS”, “peça” acha “PC”
        if (cpal.includes(ct)) s = 80; else if (cpal.some(w => w.startsWith(ct))) s = 70; else if (ct.length >= 3 && cpal.some(w => w.includes(ct))) s = 50;
        else if (nm.includes(t)) s = 45;
        else if (t.length >= 4 && !/^\d+$/.test(t)) { if (cpal.some(w => lev(w, ct) <= (ct.length >= 7 ? 2 : 1))) s = 25; else if (cpal.some(w => lev(w.slice(0, ct.length), ct) <= 1)) s = 18; } }
      if (!s) { ok = false; break; } total += s;
    }
    if (ok) sc.push({ p, s: total / toks.length + (nm.startsWith(q) ? 20 : 0) });
  });
  sc.sort((a, b) => b.s - a.s || String(a.p.name || "").localeCompare(String(b.p.name || ""), "pt-BR", { sensitivity: "base" }));
  return { rows: sc.map(x => x.p), toks };
}
function pesHl(name, toks) {   // destaca no nome o que foi digitado — inclusive a abreviação (“queijo” acende “QJ”)
  name = String(name || ""); const nm = norm(name); if (!toks.length || nm.length !== name.length) return esc(name);
  const mk = new Array(name.length).fill(false), marca = (i, n) => { for (let k = i; k < i + n; k++) mk[k] = true; };
  toks.forEach(t => {
    if (/^\d+$/.test(t)) return;
    const ct = pesCanon(t), i = nm.indexOf(t);
    if (i >= 0) marca(i, t.length);
    else { const re = /[a-z0-9]+/g; let m; while ((m = re.exec(nm))) { const w = pesCanon(m[0]); if (w === ct || (ct.length >= 3 && w.startsWith(ct))) marca(m.index, m[0].length); } }
  });
  let out = "", open = false; for (let i = 0; i < name.length; i++) { if (mk[i] && !open) { out += "<mark>"; open = true; } if (!mk[i] && open) { out += "</mark>"; open = false; } out += esc(name[i]); } return out + (open ? "</mark>" : "");
}
// v553: «Mais consultados» no alto dos Pesáveis: conta quantas vezes cada pesável foi aberto (todos os usuários, sh_cfg/pes-uso) e mostra os 6 primeiros
var PUK = "validamais-pes-uso", pesUsoLoc, pesUsoGlob, pesUsoOuvindo, pesUsoUlt;
var pesFora;
function pesForaTem(id) { if (!pesFora) pesFora = store.get("validamais-pes-fora", {}) || {}; return !!pesFora[id]; }
function pesForaOuve() { if (!db) return;
  try { V.onSnapshot(V.doc(db, "sh_cfg", "pes-fora"), sn => { const i = (sn.exists() && sn.data().i) || {}; pesFora = Object.assign({}, i); store.set("validamais-pes-fora", pesFora); try { renderPesaveis(); } catch (e) {} }, e => console.warn("pes-fora", e)); } catch (e) { console.warn(e); } }
function pesForaSoma(id) { pesForaTem(id); pesFora[id] = true; store.set("validamais-pes-fora", pesFora);
  if (db) try { V.setDoc(V.doc(db, "sh_cfg", "pes-fora"), { i: { [id]: true } }, { merge: true }).catch(e => { console.warn("pes-fora", e); toast("Não consegui salvar para a equipe"); }); } catch (e) {} }
function pesUsoIni() { if (pesUsoLoc) return; pesUsoLoc = store.get("validamais-pes-uso", {}) || {}; pesUsoGlob = {}; pesUsoOuvindo = false; pesUsoUlt = {}; }
function pesUsoOuve() { pesUsoIni(); if (!db || pesUsoOuvindo) return; pesUsoOuvindo = true; pesForaOuve();
  try { V.onSnapshot(V.doc(db, "sh_cfg", "pes-uso"), sn => { const i = (sn.exists() && sn.data().i) || {}; pesUsoGlob = {}; Object.keys(i).forEach(k => { pesUsoGlob[k] = (i[k] && i[k].n) || 0; }); if ($("pesLista") && !(($("pesBusca") || {}).value || "").trim() && document.body.dataset.tab === "Pesaveis") { try { renderPesaveis(); } catch (e) {} } }, e => console.warn("pes-uso", e)); } catch (e) { console.warn(e); } }
function pesUsoSoma(id) { pesUsoIni(); if (!id || Date.now() - (pesUsoUlt[id] || 0) < 30000) return; pesUsoUlt[id] = Date.now(); pesUsoLoc[id] = (pesUsoLoc[id] || 0) + 1; store.set("validamais-pes-uso", pesUsoLoc);
  if (db) try { V.setDoc(V.doc(db, "sh_cfg", "pes-uso"), { i: { [id]: { n: V.increment(1) } } }, { merge: true }).catch(e => console.warn("pes-uso", e)); } catch (e) {} }
function pesTop(todos, n) { pesUsoIni(); const sc = []; todos.forEach(p => { const v = Math.max(pesUsoGlob[p.id] || 0, pesUsoLoc[p.id] || 0); if (v > 0) sc.push([p.id, v]); });
  const ids = sc.sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, n), tem = new Set(ids);
  if (ids.length < n) { try {
    try { pesHCarrega(); pesGlobOuve(); } catch (e) {}
    const termos = (db && pesGlob.length ? pesGlob.map(x => x[0]) : [...pesHist].sort((a, b) => b[1] - a[1]).map(x => x[0])).concat(PES_SUG0);
    for (const tm of termos) { if (ids.length >= n) break; const r = pesBusca(todos, tm).rows[0]; if (r && !tem.has(r.id)) { ids.push(r.id); tem.add(r.id); } }
    } catch (e) {} }
  const m = new Map(todos.map(p => [p.id, p])); return ids.map(i => m.get(i)).filter(Boolean); }
function pesPrev(l) { if (!iconesOn()) return ""; const com = l.filter(p => fotoDe(p)).slice(0, 5); if (!com.length) return "";
  const th = com.map((p, i) => { const d0 = fotoDe(p), d = silPronto(d0), sl = d !== d0, sw = !sl && silEspera(d0); return `<div class="pgt${sl ? " sil" : ""}${sw ? " silw" : ""}" style="--s:${56 - i * 4}px"><img src="${d}" alt="" decoding="async"></div>`; }).join("");
  return `<div class="pgp" aria-hidden="true">${th}${l.length > com.length ? `<div class="pgm">+${l.length - com.length}</div>` : ""}</div>`; }
function renderPesaveis() {
  const box = $("pesLista"); if (!box) return;
  const inp = $("pesBusca"), termo = (inp || {}).value || "", q = norm(termo).trim();
  const todos = pesaveis().sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "pt-BR", { sensitivity: "base" }));
  const base = todos, { rows, toks } = pesBusca(base, termo);
  if ($("pesInfo")) $("pesInfo").textContent = q ? `${rows.length} de ${todos.length} pesáveis` : `${todos.length} pesáveis`;
  const linha = p => {
    const plu = p.codigo_balanca || "", itn = p.codigo_doacao || "";
    const bc = String(p.barcode || ""), esq = plu ? `<span class="pesc plu"><i>CÓD. BALANÇA</i><b>${esc(pluSem(plu, p.name))}</b></span>` : bc ? `<span class="pesc cod"><i>CÓD</i><b>${esc(bc)}</b></span>` : `<span class="pesc plu vz"><i>PLU</i><b>—</b></span>`;
    const cmp = plu && String(plu) !== pluSem(plu, p.name) ? String(plu) : "";   // v1023: código completo separado, sem vermelho
    const cods = esq + (cmp || itn || plu ? `<span class="pesub">${cmp ? `<span>Completo <b>${esc(cmp)}</b></span>` : ""}<span class="${itn ? "" : "vz"}">Interno <b>${itn ? esc(itn) : "—"}</b></span></span>` : `<span class="pesc itn vz"><i>INTERNO</i><b>—</b></span>`);
    const etq = !!labelCode(p).code, lead = icoHtml(p);
    return `<div class="pesrow${pesOpen === p.id ? " open" : ""}" data-pes="${esc(p.id)}"><div class="pes-main">${lead ? `<span class="pes-lead">${lead}</span>` : ""}<div class="pesn"><div class="pesl"><b class="pesnome">${pesHl(p.name, toks)}</b></div><span class="pescods">${cods}</span></div></div><div class="pesact">${etq ? `<button type="button" class="pesb primary" data-etq="${esc(p.id)}">${ico("etq")}Lançar etiqueta</button>` : ""}<button type="button" class="pesb secondary" data-pedit="${esc(p.id)}">${ico("lapis")}Editar</button><button type="button" class="pesb secondary" data-ptira="${esc(p.id)}">Não é pesável</button></div></div>`;
  };
  if (!rows.length) box.innerHTML = `<div class="pesvazio"><b>${q ? "Nada encontrado." : "Nenhum pesável por aqui."}</b>${q ? "Tente outro nome ou código." : "Cadastre em Perecíveis um produto com código de balança ou código interno curto para ele aparecer aqui."}</div>`;
  else if (q) box.innerHTML = rows.map(linha).join("");   // buscando: lista direta, sem grupos
  else {   // v465: agrupa pela 1ª palavra do nome (BACON, QUEIJO…); grupos de 1 item vão para «Outros»; abre sempre recolhido
    const gs = pesAgrupa(rows); pesUsoOuve(); const top = pesTop(todos, 6);
    const tAb = pesAb.has("★top");   // v1024: «Mais consultados» também recolhe e começa recolhido
    const topo = top.length ? `<div class="pgtop pgh gp${tAb ? "" : " rec"}" data-g="★top" role="button" tabindex="0" aria-expanded="${tAb}"><span>🔥 Mais consultados</span><i>${top.length}</i><em class="pgc" aria-hidden="true"></em></div>` + (tAb ? top.map(linha).join("") : "") : "";
    const nAb = pesAb.has("★nomes");   // v1025: só duas linhas no alto — «Mais consultados» e «Por nome» (que abre a lista de nomes: Bacon, Queijo…)
    const porNome = `<div class="pgtop pgh gp pgnom${nAb ? "" : " rec"}" data-g="★nomes" role="button" tabindex="0" aria-expanded="${nAb}"><span>🔤 Por nome</span><i>${gs.length}</i><em class="pgc" aria-hidden="true"></em></div>`;
    box.innerHTML = topo + porNome + (!nAb ? "" : gs.map(([w, l]) => { const ab = pesAb.has(w); return `<div class="pgh gp${ab ? "" : " rec"}" data-g="${esc(w)}" role="button" tabindex="0" aria-expanded="${ab}"><span>${esc(w)}</span><i>${l.length}</i><em class="pgc" aria-hidden="true"></em></div>` + (ab ? l.map(linha).join("") : ""); }).join(""));
  }
}
document.addEventListener("click", e => {
  if (!e.target.closest("#pesBolha")) return;
  document.documentElement.classList.remove("busca-oculta"); window.scrollTo({ top: 0, behavior: "smooth" });
  setTimeout(() => { try { $("pesBusca").focus(); } catch (x) {} }, 280);
});
// v1030 — primeira vez nos Pesáveis (Perecíveis): seta apontando a lupa; «OK» e não aparece mais neste aparelho
function dicaLupa(mostrar) {
  let d = $("dicaLupa"), vista = false; try { vista = localStorage.getItem("validamais-dica-lupa") === "1"; } catch (e) {}
  if (!mostrar || vista || SETOR !== PER) { if (d) d.hidden = true; return; }
  if (!d) {
    d = document.createElement("div"); d.id = "dicaLupa"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Dica da busca");
    d.innerHTML = '<p>Agora você não precisa subir até a barra. É só tocar na <b>lupa</b> aqui embaixo para pesquisar.</p><button type="button" id="dicaLupaOk">OK</button><i class="seta" aria-hidden="true"></i>';
    document.body.appendChild(d);
    $("dicaLupaOk").onclick = () => { try { localStorage.setItem("validamais-dica-lupa", "1"); } catch (e) {} d.hidden = true; };
  }
  d.hidden = false;
}
// ----- buscas dos Pesáveis: histórico de cada usuário («na conta», vale em qualquer aparelho) + os mais pesquisados -----
const PES_SUG0 = ["mussarela", "minas", "bacon", "salame", "fracionado", "parmesão"];   // só enquanto o histórico ainda é pequeno
let pesHist = [], pesHKey = "", pesHTimer = 0, pesHSnap = false;   // [[termo, vezes, última]]
let pesGlob = [], pesGlobOuvindo = false;   // [[termo, vezes]] — buscas de TODOS os usuários (sh_cfg/pbh-global)
const pesGK = t => norm(t).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
function pesGlobOuve() {
  if (pesGlobOuvindo || !db) return; pesGlobOuvindo = true;
  try { V.onSnapshot(V.doc(db, "sh_cfg", "pbh-global"), sn => { const t = (sn.exists() && sn.data().t) || {};
      pesGlob = Object.entries(t).filter(([, o]) => o && o.w && o.n > 0).map(([k, o]) => [o.w, o.n, k]).sort((a, b) => b[1] - a[1]); pesSugRender(); }, e => { console.warn("buscas", e); pesGlobOuvindo = false; }); } catch (e) { console.warn(e); pesGlobOuvindo = false; }
}
function pesGlobSoma(t) {   // soma 1 na busca geral (todos os usuários); termos novos param de entrar se o documento já tem muitos
  if (!db) return; const k = pesGK(t); if (!k || k.length < 3) return; if (pesGlob.length > 300 && !pesGlob.some(x => x[2] === k)) return;
  try { V.setDoc(V.doc(db, "sh_cfg", "pbh-global"), { t: { [k]: { n: V.increment(1), w: t.slice(0, 40), u: Date.now() } } }, { merge: true }).catch(e => console.warn("buscas", e)); } catch (e) { console.warn(e); }
}
const pesHId = () => "pbh-" + icKey(myName());
function pesHCarrega() {
  const id = pesHId(); if (id === pesHKey) return; pesHKey = id; pesHSnap = false;
  pesHist = (store.get("validamais-" + id, []) || []).filter(x => Array.isArray(x) && x[0]);
  if (db) { try { V.onSnapshot(V.doc(db, "sh_cfg", id), sn => { if (id !== pesHKey || !sn.exists()) return; const l = sn.data().l; if (!Array.isArray(l)) return;
      const m = new Map(); [...pesHist, ...l].forEach(x => { const k = norm(x[0]); const o = m.get(k); if (!o) m.set(k, [x[0], x[1] || 1, x[2] || 0]); else { o[1] = Math.max(o[1], x[1] || 1); o[2] = Math.max(o[2], x[2] || 0); } });   // junta o que está no aparelho com o da nuvem
      pesHist = [...m.values()].sort((a, b) => b[2] - a[2]).slice(0, 60); store.set("validamais-" + id, pesHist); pesSugRender(); }, () => {}); } catch (e) { console.warn(e); } }
}
function pesHSalva() { store.set("validamais-" + pesHId(), pesHist); clearTimeout(pesHTimer); if (db) pesHTimer = setTimeout(() => { try { V.setDoc(V.doc(db, "sh_cfg", pesHId()), { l: pesHist, em: Date.now(), n: myName().slice(0, 40) }).catch(() => {}); } catch (e) {} }, 1500); }
function pesHRegistra(termo) {
  const t = String(termo || "").trim().toLowerCase(); if (norm(t).length < 3) return; pesHCarrega();
  const k = norm(t), o = pesHist.find(x => norm(x[0]) === k);
  // a mesma busca em sequência (abrir o resultado + sair do campo) conta uma vez só
  if (o) { if (Date.now() - o[2] > 30000) { o[1]++; pesGlobSoma(t); } o[2] = Date.now(); o[0] = t; } else { pesGlobSoma(t); pesHist.unshift([t, 1, Date.now()]); if (pesHist.length > 60) { pesHist.sort((a, b) => b[1] - a[1] || b[2] - a[2]); pesHist.length = 60; } }
  pesHist.sort((a, b) => b[2] - a[2]); pesHSalva();
}
function pesSugRender() {   // v1029: nada ao tocar na busca; só depois de digitar aparece uma lista curta de buscas parecidas
  const box = $("pesSug"), inp = $("pesBusca"); if (!box || !inp) return;
  box.classList.add("hidden"); return;   // v1031: sem sugestões — só os produtos, direto
  const q = norm(inp.value.trim());
  if (!q || document.activeElement !== inp) { box.classList.add("hidden"); return; }
  pesHCarrega(); pesGlobOuve();
  const vistos = new Set([q]), out = [];
  [...pesHist].sort((a, b) => b[2] - a[2]).map(x => x[0]).concat(pesGlob.map(x => x[0]), PES_SUG0).forEach(t => { const n = norm(t); if (out.length < 4 && n.includes(q) && !vistos.has(n)) { vistos.add(n); out.push(t); } });
  if (!out.length) { box.classList.add("hidden"); return; }
  box.innerHTML = out.map(t => `<button type="button" class="pschip pslin" data-pst="${esc(t)}"><svg class="ic" aria-hidden="true"><use href="#i-bus"/></svg><span>${esc(t)}</span></button>`).join("");
  box.classList.remove("hidden");
}
const pesX = () => { $("pesX").classList.toggle("hidden", !$("pesBusca").value); $("pesMic").classList.toggle("hidden", !!$("pesBusca").value || !(window.SpeechRecognition || window.webkitSpeechRecognition)); };
$("pesBusca").oninput = () => { pesX(); renderPesaveis(); pesSugRender(); };
$("pesX").onclick = () => { const i = $("pesBusca"); i.value = ""; pesX(); renderPesaveis(); i.focus(); pesSugRender(); };   // v470: limpar com um toque e já voltar a digitar
$("pesMic").onclick = () => {   // v470: buscar falando
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return toast("Busca por voz não é suportada neste navegador.");
  const r = new R(); r.lang = "pt-BR"; r.interimResults = false; const b = $("pesMic");
  r.onresult = e => { const t = e.results[0][0].transcript.trim().replace(/[.!?]+$/, ""); $("pesBusca").value = t; pesX(); renderPesaveis(); if (t.length >= 3 && $("pesLista").querySelector("[data-pes]")) pesHRegistra(t); };
  r.onerror = e => toast(e.error === "not-allowed" ? "Permita o microfone para buscar falando." : "Não entendi, tente de novo.");
  r.onend = () => b.classList.remove("on"); b.classList.add("on"); toast("Fale o nome do produto…"); try { r.start(); } catch {} };
pesX();
$("pesBusca").onfocus = pesSugRender;
$("pesBusca").onblur = () => { const v = $("pesBusca").value; setTimeout(() => { $("pesSug").classList.add("hidden"); if (v.trim().length >= 3 && $("pesLista").querySelector("[data-pes]")) pesHRegistra(v); }, 200); };
$("pesBusca").onkeydown = e => { if (e.key === "Enter") { pesHRegistra($("pesBusca").value); $("pesBusca").blur(); } };
$("pesSug").onpointerdown = e => e.preventDefault();   // não deixa a caixa de busca perder o foco antes do toque
$("pesSug").onclick = e => {
  const x = e.target.closest("[data-psx]"); if (x) { const k = norm(x.dataset.psx); pesHist = pesHist.filter(h => norm(h[0]) !== k); pesHSalva(); pesSugRender(); return; }
  const g = e.target.closest("[data-psg]"); if (g) { const k = g.dataset.psg; pesGlob = pesGlob.filter(x => x[2] !== k); pesSugRender(); try { V.updateDoc(V.doc(db, "sh_cfg", "pbh-global"), { ["t." + k]: V.deleteField() }).catch(e => console.warn(e)); } catch (e) {} return; }
  if (e.target.closest("[data-psclr]")) { pesHist = []; pesHSalva(); pesSugRender(); return; }
  const c = e.target.closest("[data-pst]"); if (c) { const inp = $("pesBusca"); inp.value = c.dataset.pst; pesHRegistra(c.dataset.pst); renderPesaveis(); pesSugRender(); inp.blur(); }
};
$("pesLista").onclick = e => {
  const gh = e.target.closest(".pgh[data-g]"); if (gh) { const w = gh.dataset.g; pesAb.has(w) ? pesAb.delete(w) : pesAb.add(w); const y = window.scrollY; renderPesaveis(); window.scrollTo(0, y); return; }
  
  const b = e.target.closest("[data-etq]"); if (b) { const p = products.find(x => x.id === b.dataset.etq); if (p) labelPick(p); return; }
  const tr = e.target.closest("[data-ptira]"); if (tr) { const q = products.find(x => x.id === tr.dataset.ptira); if (!q) return;
    askConfirm({ title: "Tirar dos Pesáveis?", text: `${nomeBonito(q.name)} deixa de aparecer nesta aba. Continua nos Perecíveis.`, ok: "Tirar" }).then(r => { if (!r) return;
      pesForaSoma(q.id); renderPesaveis(); toast("Tirado dos Pesáveis"); }); return; }
  const ed = e.target.closest("[data-pedit]"); if (ed) { edit(ed.dataset.pedit); return; }
  const r = e.target.closest("[data-pes]"); if (r) { if (pesOpen !== r.dataset.pes) { pesHRegistra($("pesBusca").value); pesUsoSoma(r.dataset.pes); } pesOpen = pesOpen === r.dataset.pes ? "" : r.dataset.pes; document.querySelectorAll("#pesLista .pesrow").forEach(x => x.classList.toggle("open", x.dataset.pes === pesOpen)); }
};
$("pesBipar").onclick = () => openScan("etiqueta");
$("pesNovo").onclick = () => { openForm(); semValObrig = true; toggleCodes(); };

// ---------- histórico de etiquetas já impressas (3 dias) ----------
let EHK = chaveSetor("validamais-etqhist");
const ehLoad = () => (store.get(EHK, []) || []).filter(e => Date.now() - (e.t || 0) < HIST_MS);
function ehAdd(lista) {
  if (!lista.length) return;
  const log = ehLoad(); log.unshift({ t: Date.now(), por: myName(), n: lista.length, q: lista.reduce((s, l) => s + (Number(l.qtd) || 0), 0), it: lista.slice(0, 300).map(l => ({ n: l.nome, c: l.code || "", tam: l.tam || "M", q: Number(l.qtd) || 0, ok: !!l.ok })) });
  store.set(EHK, log.slice(0, 60));
}
function ehDraw() {
  const log = ehLoad(); store.set(EHK, log);
  $("ehList").innerHTML = log.length ? log.map(e => `<div class="phe add"><b>🏷️ ${e.n} produto(s) · ${e.q} etiqueta(s)</b><small class="muted">${phWhen(e.t)} · ${esc(e.por || "")}</small>${e.it.slice(0, 40).map(x => `<div>• ${esc(x.n)} <small class="muted">${x.q}× ${esc(x.tam)}${x.c ? " · " + esc(x.c) : ""}${x.ok ? " · ✓ colocada" : ""}</small></div>`).join("")}${e.n > 40 ? `<div class="muted">… e mais ${e.n - 40}</div>` : ""}</div>`).join("") : '<p class="muted">Nada guardado. Ao usar «Remover todos (já imprimi)» na aba Etiquetas, a lista aparece aqui por 3 dias.</p>';
}
window.ehOpen = () => { ehDraw(); $("ehModal").classList.remove("hidden"); };
$("ehClose").onclick = () => $("ehModal").classList.add("hidden");
store.set(EHK, ehLoad());
$("eLimpa").onclick = async () => { if (!labels.length) return;
  const ok = await askConfirm({ icon: "🗑", title: SETOR === FIS ? "Limpar a lista?" : "Remover todas as etiquetas?", text: SETOR === FIS ? labels.length + " produtos (com as fotos)" : labels.length + " produtos · " + labels.reduce((t, l) => t + (Number(l.qtd) || 0), 0) + " etiquetas", sub: SETOR === FIS ? "A lista e as fotos das etiquetas serão apagadas para todos os fiscais." : (labels.filter(l => l.ok).length ? labels.filter(l => l.ok).length + " já marcadas. " : "") + "Use depois de imprimir. A lista ficará vazia.", ok: "Remover todos", cancel: "Cancelar" });
  if (!ok) return; if (SETOR === FIS) etqImgApaga(labels); ehAdd(labels); labels = []; store.set(EK, labels); pend = null; renderLabels(); toast("Lista de etiquetas limpa e guardada no histórico (3 dias)."); };
$("eBusca").oninput = () => { const q = limpaCodigo(norm($("eBusca").value)); if (q.length < 2) { $("eRes").innerHTML = ""; return; }
  const seen = new Set();
  const base = SETOR === FIS   // v948: no Fiscal a busca de etiquetas varre FLV + Perecíveis + Fiscal, com a busca inteligente (últimos dígitos, palavra errada…)
    ? products.map(p => { const c = fisCod({ p, plu: p.codigo_balanca || "", don: p.codigo_doacao || "", barcode: p.barcode || "" }); return { p, sc: fisScore(norm(p.name || ""), [c.plu, String(p.codigo_doacao || "").toLowerCase(), c.ean, p.barcode].filter(Boolean), q) }; }).filter(o => o.sc > 0).sort((x, y) => y.sc - x.sc).map(o => o.p)
    : products.filter(p => norm(p.name || "").includes(q) || (p.barcode || "").includes(q));
  eHits = base.filter(p => { const k = p.barcode || p.codigo_balanca || norm(p.name); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, SETOR === FIS ? 15 : 8);
  $("eRes").innerHTML = eHits.length ? eHits.map((p, i) => `<div class="pick" data-pick="${i}"><b>${esc(p.name)}</b> <small class="muted">${esc(p.category || "")}</small></div>`).join("") : '<p class="muted">Nada encontrado.</p>'; };
$("eRes").onclick = e => { const b = e.target.closest("[data-pick]"); if (b) labelPick(eHits[Number(b.dataset.pick)]); };
$("eTam").onclick = e => { const b = e.target.closest("button"); if (!b || !pend) return; pend.tam = b.dataset.t; { const m = store.get(TK, {}); m[pkey(pend.src)] = pend.tam; store.set(TK, m); } document.querySelectorAll("#eTam button").forEach(x => x.classList.toggle("sel", x === b)); };
$("eMenos").onclick = () => { $("eQtd").value = Math.max(1, (Number($("eQtd").value) || 1) - 1); }; $("eMais").onclick = () => { $("eQtd").value = (Number($("eQtd").value) || 0) + 1; };
$("eCodSave").onclick = () => { if (!pend) return; const v = saveCode(pend.src, "codigo_balanca", $("eCodBal").value); if (v === null) return;
  pend.src = { ...pend.src, codigo_balanca: v }; const c = labelCode(pend.src); pend.code = c.code; pend.kg = c.kg; $("eCod").textContent = codeText(c); $("eCodBal").value = v; };
$("eCancela").onclick = () => { pend = null; $("ePend").classList.add("hidden"); };
$("eAdd").onclick = () => {
  if (!pend) return; if (!pend.tam) return toast("Escolha o tamanho: P, M ou G."); buzz(); logAtv("etiqueta", `${pend.nome} · ${pend.tam} × ${Math.max(1, Math.round(Number($("eQtd").value) || 1))}`);
  labels.push({ nome: pend.nome, code: uniCode(pend.code), orig: pend.code, kg: pend.kg, tam: pend.tam || "M", key: pkey(pend.src), qtd: Math.max(1, Math.round(Number($("eQtd").value) || 1)) }); store.set(EK, labels);
  pend = null; $("ePend").classList.add("hidden"); $("eBusca").value = ""; $("eRes").innerHTML = ""; renderLabels(); { const tgt = labels[labels.length - 1], q = () => document.querySelector('#eLista .crw[data-li="' + labels.indexOf(tgt) + '"]'); vmOk(q); setTimeout(() => etqEscrever(q()), 120); } toast("Item adicionado à lista.");
};
function labelDup(i) { const l = labels[i]; if (!l) return; const ord = ["P", "M", "G"], atual = l.tam || "M", novo = ord[(ord.indexOf(atual) + 1) % 3];
  labels.splice(i + 1, 0, { ...l, tam: novo, qtd: 1, ok: false, dup: true }); store.set(EK, labels); renderLabels(); lmOpen(i + 1); toast("Duplicado: escolha o tamanho e a quantidade."); }
$("eFilt").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; eFiltro = eFiltro === b.dataset.f ? "" : b.dataset.f; renderLabels(); };
$("eLista").onclick = e => {
  const fo = e.target.closest("[data-efo]"); if (fo) { etqFotoVer(Number(fo.dataset.efo)); return; }   // v955: foto da etiqueta (Fiscal)
  if (SETOR === FIS && !e.target.closest("[data-ldrop],[data-dupi],[data-lchk],[data-ldup]")) { const r = e.target.closest(".crw"); if (r) { etqAbreCartao(Number(r.dataset.li)); return; } }   // v957: toque no produto abre o cartão dele
  const di = e.target.closest("[data-dupi]"); if (di) { const l = labels[Number(di.dataset.dupi)]; if (l) toast("⚠ " + dupTxt(dupLabel(l))); return; }
  const dd = e.target.closest("[data-ldrop]"); if (dd) { const l = labels[Number(dd.dataset.ldrop)]; if (l) labelDropMany([l]); return; }   // ✕: remove já, com «Desfazer»
  const dp = e.target.closest("[data-ldup]"); if (dp) { labelDup(Number(dp.dataset.ldup)); return; }
  const pv = e.target.closest("[data-pv]"); if (pv) { e.stopPropagation(); pvEditar(pv.dataset.pv); return; }
  const k = e.target.closest("[data-lchk]"); if (k) { const l = labels[Number(k.dataset.lchk)]; if (l) { l.ok = !l.ok; store.set(EK, labels); renderLabels(); } return; }
  // edição da etiqueta agora abre apenas ao segurar o item (ver long-press abaixo); clique simples não abre mais
};
$("lmRev").onclick = () => { const l = labels[lmI]; if (!l) return; const on = !revOn(l.nome); revSet(l.nome, on); $("lmRev").textContent = on ? "🚩 Tirar a marca de revisar" : "🚩 Marcar para revisar"; renderLabels(); toast(on ? "Marcado para revisar (também aparece nos Cadastros)." : "Marca de revisão removida."); };
$("lmDel").onclick = () => { const l = labels[lmI]; $("lModal").classList.add("hidden"); if (l) labelDropMany([l]); };
function labelDrop(x) { const it = labels.splice(x, 1)[0]; if (!it) return; store.set(EK, labels); renderLabels();
  toast("Etiqueta removida.", "Desfazer", () => { labels.splice(Math.min(x, labels.length), 0, it); store.set(EK, labels); renderLabels(); }); }
renderLabels();

// segurar o CÓDIGO do item abre "unificar com o código do sistema" (vale só para a lista de etiquetas)
function labelUnify(i) {
  const l = labels[i]; if (!l) return; if (navigator.vibrate) navigator.vibrate(40);
  const orig = l.orig || l.code || "", bg = document.createElement("div"); bg.className = "askbg";
  bg.innerHTML = `<div class="ask" style="text-align:left;max-height:88dvh;overflow:auto"><div class="ai" style="text-align:center">🔗</div><h3 style="text-align:center">Unificar código</h3><p style="text-align:center"><b>${esc(l.nome)}</b></p><p style="text-align:center">Código bipado: <b>${esc(orig || "—")}</b></p>` +
    `<label style="display:block;margin-top:8px;font-weight:700">Código do sistema da loja</label><input id="unCod" maxlength="25" autocomplete="off" value="${esc(l.code || "")}" style="width:100%;font-size:22px;font-weight:700;text-align:center">` +
    `<label style="display:block;margin-top:12px;font-weight:700">Ou buscar o produto no sistema</label><input id="unBusca" type="search" autocomplete="off" placeholder="Nome ou código" style="width:100%"><div id="unRes" class="lkres"></div>` +
    `<div class="arow" style="flex-wrap:wrap"><button type="button" data-a="0">Cancelar</button>${orig && l.code !== orig ? '<button type="button" data-a="r">Voltar ao original</button>' : ""}<button type="button" class="ok" data-a="1">Unificar</button></div></div>`;
  let hits = []; const cod = () => bg.querySelector("#unCod");
  bg.onclick = e => { const k = e.target.closest("[data-k]"); if (k) { const c = labelCode(hits[Number(k.dataset.k)]).code; if (c) cod().value = c; return; }
    const b = e.target.closest("[data-a]"); if (!b) { if (e.target === bg) bg.remove(); return; } if (b.dataset.a === "0") return bg.remove();
    const m = store.get(EUK, {}), v = b.dataset.a === "r" ? "" : cod().value.replace(/\s+/g, "").toUpperCase();
    if (v && !/^[A-Z0-9]{1,25}$/.test(v)) return toast("Use só letras e números (até 25).");
    if (v && v !== orig) m[orig] = v; else delete m[orig]; store.set(EUK, m);
    labels.forEach(x => { if ((x.orig || x.code) === orig) { x.orig = orig; x.code = m[orig] || orig; } }); store.set(EK, labels); renderLabels(); bg.remove();
    toast(m[orig] ? `Unificado: ${orig} → ${m[orig]}` : "Código original restaurado."); };
  const bu = bg.querySelector("#unBusca"); bu.oninput = () => { const q = norm(bu.value), seen = new Set(); if (q.length < 2) { bg.querySelector("#unRes").innerHTML = ""; hits = []; return; }
    hits = products.filter(p => norm(p.name || "").includes(q) || (p.barcode || "").includes(q) || String(p.codigo_balanca || "").includes(q)).filter(p => { const k = pkey(p); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
    bg.querySelector("#unRes").innerHTML = hits.length ? hits.map((p, n) => `<div class="pick" data-k="${n}"><b>${esc(p.name)}</b> <small class="muted">${esc(labelCode(p).code || "sem código")}</small></div>`).join("") : '<p class="muted">Nada encontrado.</p>'; };
  document.body.appendChild(bg); setTimeout(() => { const c = cod(); c.focus(); c.select(); }, 80);
}
// segurar o item da lista abre tamanho (P/M/G) e quantidade
let lmI = -1;
function lmDraw() { const l = labels[lmI]; if (!l) return; const flv = flvLike(); document.querySelectorAll("#lmTam button").forEach(b => { b.classList.toggle("sel", b.dataset.t === (l.tam || (flv ? "P" : "M"))); if (b.dataset.t === "P") b.textContent = flv ? "P serrilhado" : "P"; }); $("lmQtd").value = l.qtd; }
// v826: Admin coloca/troca a foto do produto direto da lista de etiquetas do FLV (segurar o item): câmera, galeria ou buscar na internet. A foto é guardada pelo nome (vale para todos os lotes e para as Validades)
const lmFotoOk = () => SETOR === "FLV" && (PERFIL === "Admin" || ehRenato());
function lmFotoPinta() { const bx = $("lmFoto"); if (!bx) return; const l = labels[lmI]; if (!l || !lmFotoOk()) { bx.classList.add("hidden"); bx.innerHTML = ""; return; }
  const d = balFoto(l.nome), s = d ? silPronto(d) : "", tem = !!d;
  bx.innerHTML = `<label>Foto do produto</label><div class="lmfrow"><span class="lmfimg${s && s !== d ? " sil" : ""}">${d ? `<img src="${s}" alt="">` : ico("cam", "ic")}</span><div class="lmfbt"><button type="button" class="secondary" data-lmf="cam">${ico("cam")}${tem ? "Trocar" : "Tirar foto"}</button><button type="button" class="secondary" data-lmf="gal">${ico("img")}${tem ? "Outra imagem" : "Escolher imagem"}</button><button type="button" class="secondary" data-lmf="net">${ico("bus")}Buscar na internet</button></div></div><p class="note" id="lmFmsg"></p>`;
  bx.classList.remove("hidden"); }
$("lmFoto").addEventListener("click", e => { const b = e.target.closest("[data-lmf]"); const l = labels[lmI]; if (!b || !l) return; const a = b.dataset.lmf;
  if (a === "net") { window.open("https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(((l.kg ? "" : (l.code || "")) + " " + l.nome).trim()), "_blank", "noopener"); $("lmFmsg").textContent = "Segure a imagem escolhida › Baixar imagem. Depois toque em «" + (balFoto(l.nome) ? "Outra imagem" : "Escolher imagem") + "»."; return; }
  const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; if (a === "cam") i.setAttribute("capture", "environment");
  i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return; const nome = l.nome, tinha = !!balFoto(nome); $("lmFmsg").textContent = "Salvando a foto…";
    const ok = await fotoGravaNome(nome, f); if (!ok) { $("lmFmsg").textContent = "Não consegui salvar a foto."; return; }
    try { logAtv("foto", `${nome} · ${a === "cam" ? "tirada na câmera" : "imagem da galeria/internet"}${tinha ? " (trocou a existente)" : " (foto nova)"} · pelas etiquetas`); } catch (x) {}
    fotoVer++; try { fotoIcones(); } catch (x) {} renderLabels(); lmFotoPinta(); const m = $("lmFmsg"); if (m) m.textContent = "Foto salva para todos os lotes deste produto."; };
  i.click(); });
function lmOpen(i) { const l = labels[i]; if (!l) return; lmI = i; $("lmNome").textContent = l.nome; $("lmCod").textContent = (l.code ? (l.kg ? "Código de balança: " : "EAN: ") + l.code : "Sem código") + (dupLabel(l).length ? " · ⚠ " + dupTxt(dupLabel(l)) : ""); $("lmRev").textContent = revOn(l.nome) ? "🚩 Tirar a marca de revisar" : "🚩 Marcar para revisar"; lmDraw(); lmFotoPinta(); $("lModal").classList.remove("hidden"); if (navigator.vibrate) navigator.vibrate(40); }
const lmSave = () => { store.set(EK, labels); renderLabels(); };
$("lmTam").onclick = e => { const b = e.target.closest("button"); const l = labels[lmI]; if (!b || !l) return; l.tam = b.dataset.t; if (l.key && !l.dup && SETOR !== "FLV") { const m = store.get(TK, {}); m[l.key] = l.tam; store.set(TK, m); } lmSave(); lmDraw(); };
const lmQ = n => { const l = labels[lmI]; if (!l) return; l.qtd = Math.max(1, Math.round(n) || 1); lmSave(); lmDraw(); };
$("lmMenos").onclick = () => lmQ((labels[lmI] || {}).qtd - 1); $("lmMais").onclick = () => lmQ((labels[lmI] || {}).qtd + 1); $("lmQtd").onchange = () => lmQ(Number($("lmQtd").value));
$("lmOk").onclick = $("lmClose").onclick = () => $("lModal").classList.add("hidden");
$("lmDup").onclick = () => { const i = lmI; $("lModal").classList.add("hidden"); labelDup(i); };
$("lmUni").onclick = () => { const i = lmI; $("lModal").classList.add("hidden"); labelUnify(i); };
// ---------- Etiquetas compartilhadas: todos os aparelhos veem a mesma lista (coleção "sh_etiquetas" no Firestore) ----------
(function () {
  if (typeof db === "undefined" || !db || !V.setDoc || !V.deleteDoc || !V.onSnapshot || !V.doc || !V.collection) return;   // sem nuvem: segue só local
  const COL = "sh_etiquetas", FLAG = "validamais-etq-cloud", baseSet = store.set.bind(store);
  const last = new Map();                 // id -> conteúdo que a nuvem já tem (para só enviar o que mudou)
  let ready = false, warned = false;
  const newId = () => "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const body = l => { const o = JSON.parse(JSON.stringify(l)); delete o.id; return o; };
  const canon = o => JSON.stringify(Object.keys(o).sort().reduce((a, k) => (a[k] = o[k], a), {}));
  const fail = e => { console.error(e); if (!warned) { warned = true; toast("Etiquetas: não consegui sincronizar com a nuvem (confira as regras da coleção «sh_etiquetas»). Ficou só neste aparelho."); } };
  const L = () => SETOR === "FLV" ? labels : (etqFlv || (etqFlv = store.get(EK_FLV, [])));   // a nuvem só sincroniza a lista do FLV, mesmo com outro setor aberto
  const setL = v => { if (SETOR === "FLV") labels = v; else etqFlv = v; };
  function ensure() {                     // todo item precisa de id próprio e de posição (ord) para ficar na mesma ordem em todos os aparelhos
    const labels = L();
    labels.forEach(l => { if (!l.id) l.id = newId(); });
    for (let i = 0; i < labels.length; i++) {
      if (typeof labels[i].ord === "number" && isFinite(labels[i].ord)) continue;
      let prev = 0, next = null;
      for (let j = i - 1; j >= 0; j--) if (typeof labels[j].ord === "number") { prev = labels[j].ord; break; }
      for (let j = i + 1; j < labels.length; j++) if (typeof labels[j].ord === "number") { next = labels[j].ord; break; }
      labels[i].ord = next === null ? prev + 1 : (prev + next) / 2;
    }
  }
  function push() {
    ensure(); if (!ready) return;
    const ids = new Set();
    L().forEach(l => {
      ids.add(l.id); const j = canon(body(l));
      if (last.get(l.id) === j) return;
      last.set(l.id, j); V.setDoc(V.doc(db, COL, l.id), JSON.parse(j)).catch(fail);
    });
    [...last.keys()].forEach(id => { if (!ids.has(id)) { last.delete(id); V.deleteDoc(V.doc(db, COL, id)).catch(fail); } });
  }
  store.set = (k, v) => { baseSet(k, v); if (k === EK_FLV) push(); };
  function adopt(snap) {
    if (!ready && snap.metadata.fromCache && !snap.docs.length) return;      // ainda sem resposta do servidor
    const remote = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    if (!ready) {
      ready = true;
      if (!remote.length && L().length && !localStorage.getItem(FLAG)) {  // nuvem vazia e este aparelho tem lista: sobe a dele
        baseSet(FLAG, 1); push(); return;
      }
      baseSet(FLAG, 1);
      if (L().length && remote.length) baseSet(EK_FLV + "-bkp", L());       // guarda cópia da lista antiga deste aparelho
    }
    remote.sort((a, b) => ((a.ord || 0) - (b.ord || 0)) || (a.id < b.id ? -1 : 1));
    last.clear(); remote.forEach(r => last.set(r.id, canon(body(r))));
    const sig = a => a.map(x => x.id + canon(body(x))).join("|");
    if (sig(remote) === sig(L())) return;                                     // nada mudou (eco da nossa própria escrita)
    if (SETOR !== "FLV") { setL(remote); baseSet(EK_FLV, remote); return; }    // outro setor aberto: só atualiza a lista do FLV guardada
    const modal = $("lModal"), aberto = modal && !modal.classList.contains("hidden"), cur = aberto && labels[lmI] ? labels[lmI].id : null;
    labels = remote; baseSet(EK, labels);
    if (aberto) { const ni = cur ? labels.findIndex(l => l.id === cur) : -1; if (ni < 0) modal.classList.add("hidden"); else lmI = ni; }
    renderLabels(); if (aberto && lmI >= 0 && labels[lmI]) lmDraw();
  }
  try { V.onSnapshot(V.collection(db, COL), { includeMetadataChanges: true }, adopt, fail); } catch (e) { fail(e); }
})();
// ---------- v952: Etiquetas dos fiscais compartilhadas (documento sh_cfg/etq-fiscal, campo i = { id: item }); não precisa de regra nova ----------
(function () {
  if (typeof db === "undefined" || !db || !V.setDoc || !V.onSnapshot || !V.doc || !V.deleteField) return;   // sem nuvem: segue só local
  const KEY = "validamais-etiquetas-fis", FLAG = "validamais-etq-fis-cloud", ref = V.doc(db, "sh_cfg", "etq-fiscal"), prevSet = store.set.bind(store);
  const last = new Map(); let ready = false, warned = false;
  const newId = () => "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const body = l => { const o = JSON.parse(JSON.stringify(l)); delete o.id; return o; };
  const canon = o => JSON.stringify(Object.keys(o).sort().reduce((a, k) => (a[k] = o[k], a), {}));
  const fail = e => { console.error(e); if (!warned) { warned = true; toast("Etiquetas do Fiscal: não consegui sincronizar. Ficou só neste aparelho."); } };
  const cur = () => SETOR === FIS ? labels : store.get(KEY, []);
  function ensure(L) {
    L.forEach(l => { if (!l.id) l.id = newId(); });
    for (let i = 0; i < L.length; i++) {
      if (typeof L[i].ord === "number" && isFinite(L[i].ord)) continue;
      let prev = 0, next = null;
      for (let j = i - 1; j >= 0; j--) if (typeof L[j].ord === "number") { prev = L[j].ord; break; }
      for (let j = i + 1; j < L.length; j++) if (typeof L[j].ord === "number") { next = L[j].ord; break; }
      L[i].ord = next === null ? prev + 1 : (prev + next) / 2;
    }
  }
  function push() {
    const L = cur(); ensure(L); if (!ready) return;
    const upd = {}, ids = new Set(); let n = 0;
    L.forEach(l => { ids.add(l.id); const j = canon(body(l)); if (last.get(l.id) === j) return; last.set(l.id, j); upd[l.id] = JSON.parse(j); n++; });
    [...last.keys()].forEach(id => { if (!ids.has(id)) { last.delete(id); upd[id] = V.deleteField(); n++; } });
    if (n) V.setDoc(ref, { i: upd }, { merge: true }).catch(fail);
  }
  store.set = (k, v) => { prevSet(k, v); if (k === KEY) push(); };
  function adopt(snap) {
    if (!ready && snap.metadata.fromCache && !snap.exists()) return;
    const m = (snap.exists() && snap.data().i) || {};
    const remote = Object.entries(m).filter(([, v]) => v && typeof v === "object").map(([id, v]) => ({ ...v, id }));
    if (!ready) {
      ready = true;
      if (!localStorage.getItem(FLAG)) {   // 1ª vez neste aparelho: junta a lista local com a da nuvem (só uma vez)
        prevSet(FLAG, 1); const L = cur(); ensure(L);
        const ids = new Set(remote.map(r => r.id)); const extra = L.filter(l => !ids.has(l.id));
        if (extra.length) { remote.forEach(r => last.set(r.id, canon(body(r)))); const u = {}; extra.forEach(l => { u[l.id] = body(l); last.set(l.id, canon(body(l))); remote.push({ ...l }); }); V.setDoc(ref, { i: u }, { merge: true }).catch(fail); }
      }
    }
    remote.sort((a, b) => ((a.ord || 0) - (b.ord || 0)) || (a.id < b.id ? -1 : 1));
    last.clear(); remote.forEach(r => last.set(r.id, canon(body(r))));
    const sig = a => a.map(x => x.id + canon(body(x))).join("|");
    if (sig(remote) === sig(cur())) return;   // eco da nossa própria escrita
    if (SETOR !== FIS) { prevSet(KEY, remote); return; }
    const modal = $("lModal"), aberto = modal && !modal.classList.contains("hidden"), c = aberto && labels[lmI] ? labels[lmI].id : null;
    labels = remote; prevSet(KEY, labels);
    if (aberto) { const ni = c ? labels.findIndex(l => l.id === c) : -1; if (ni < 0) modal.classList.add("hidden"); else lmI = ni; }
    renderLabels(); if (aberto && lmI >= 0 && labels[lmI]) lmDraw();
  }
  try { V.onSnapshot(ref, { includeMetadataChanges: true }, adopt, fail); } catch (e) { fail(e); }
})();
(function () { const box = $("eLista"); let t = null, x0 = 0, y0 = 0;
  const stop = () => { clearTimeout(t); t = null; };
  box.addEventListener("pointerdown", e => { if (SETOR === FIS) return; const r = e.target.closest(".crw"); if (!r || e.target.closest("[data-ldrop],[data-lchk],[data-ldup]")) return; x0 = e.clientX; y0 = e.clientY;
    const i = Number(r.dataset.li); t = setTimeout(() => { t = null; lmOpen(i); }, 800); });
  box.addEventListener("pointermove", e => { if (t && (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10)) stop(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(n => box.addEventListener(n, stop));
  box.addEventListener("contextmenu", e => { if (e.target.closest(".crw")) e.preventDefault(); }); })();

// (apagar etiqueta: ✕ em cada linha, direto e com «Desfazer»; também na folha da etiqueta)

if (db) startPresence(); else localStats();

// v552: efeito «TV desligando» ao retirar deslizando: chiado, piscada, vira uma linha branca, vira um ponto e some; depois a lista fecha o espaço
function efeitoTV(el) { return new Promise(res => {
  if (!el || !el.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return res();
  const r = el.getBoundingClientRect(), cv = document.createElement("canvas"); cv.className = "crt-noise"; cv.width = Math.max(40, Math.round(r.width / 4)); cv.height = Math.max(20, Math.round(r.height / 4));
  el.classList.add("tvoff"); el.appendChild(cv); const g = cv.getContext("2d"), im = g.createImageData(cv.width, cv.height);
  const ruido = () => { const d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } g.putImageData(im, 0, 0); }; ruido(); const iv = setInterval(ruido, 40);
  try { navigator.vibrate && navigator.vibrate([10, 25, 10]); } catch (e) {}
  cv.animate([{ opacity: 0 }, { opacity: .8, offset: .25 }, { opacity: .3, offset: .5 }, { opacity: .9, offset: .75 }, { opacity: 0 }], { duration: 230, fill: "forwards" });
  el.animate([{ filter: "brightness(1)" }, { filter: "brightness(2.2) contrast(1.4)", offset: .3 }, { filter: "brightness(.35)", offset: .55 }, { filter: "brightness(1.8)", offset: .8 }, { filter: "brightness(1)" }], { duration: 230 });
  setTimeout(() => { clearInterval(iv); cv.remove();
    const h = el.offsetHeight; el.style.maxHeight = h + "px";
    const linha = el.animate([{ transform: "scale(1,1)", filter: "brightness(1)", opacity: 1 }, { transform: "scale(1,.02)", filter: "brightness(5)", opacity: 1, offset: .6 }, { transform: "scale(.03,.02)", filter: "brightness(8)", opacity: 1, offset: .88 }, { transform: "scale(0,0)", filter: "brightness(8)", opacity: 0 }], { duration: 330, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    linha.onfinish = () => { el.style.transition = "max-height .2s ease, margin .2s ease, border-width .2s"; void el.offsetHeight; el.style.maxHeight = "0px"; el.style.marginTop = el.style.marginBottom = "0px"; setTimeout(res, 210); }; }, 235); }); }
// v551: Perecíveis — deslizar o cartão só para a DIREITA tira o item da loja (soltando depois de passar do ponto; «Desfazer» no aviso).
// Para a esquerda não faz nada aqui: é o gesto que troca de aba, e na primeira aba o deslize para a direita nunca troca de aba.
(function swipeRetirar() { const L = $("list"); if (!L) return; let el = null, id = "", x0 = 0, y0 = 0, dx = 0, on = false, pid = -1, w = 300;
  const livre = e => !e.target.closest("input,textarea,select,.pi-act,.pi-foto"), lim = () => Math.min(150, w * .42), mainDe = c => c.querySelector(".pi-main");
  const volta = c => { const m = mainDe(c); if (m) m.style.transform = ""; c.classList.remove("swp", "swgo"); const b = c.querySelector(".sw-ret"); if (b) setTimeout(() => { if (!c.classList.contains("swp")) b.remove(); }, 220); };
  L.addEventListener("pointerdown", e => { if (selOn || document.body.dataset.setor !== "Perecíveis" || (e.pointerType === "mouse" && e.button !== 0)) return; const c = e.target.closest(".pitem"); if (!c || c.classList.contains("saindo") || !livre(e)) return;
    const p = products.find(x => x.id === c.dataset.id); if (!p || p.retirado || retLoc[p.id]) return; el = c; id = p.id; x0 = e.clientX; y0 = e.clientY; dx = 0; on = false; pid = e.pointerId; w = c.getBoundingClientRect().width || 300; });
  L.addEventListener("pointermove", e => { if (selOn) el = null; if (!el || e.pointerId !== pid) return; const mx = e.clientX - x0, my = e.clientY - y0;
    if (!on) { if ((Math.abs(my) > 12 && Math.abs(my) > Math.abs(mx)) || mx < -12) { el = null; return; } if (mx < 12 || mx < Math.abs(my) * 1.4) return; on = true; el.classList.add("swp"); try { L.setPointerCapture(pid); } catch (x) {}
      if (!el.querySelector(".sw-ret")) { const b = document.createElement("span"); b.className = "sw-ret"; b.setAttribute("aria-hidden", "true"); b.textContent = "Retirar"; el.appendChild(b); } }
    dx = Math.max(0, mx); const m = mainDe(el); if (m) m.style.transform = `translateX(${dx}px)`; const go = dx > lim(); if (go !== el.classList.contains("swgo")) { el.classList.toggle("swgo", go); if (go) try { navigator.vibrate && navigator.vibrate(12); } catch (x) {} } });
  const fim = async e => { if (!el || (e && e.pointerId !== pid)) return; const c = el, meu = id, go = on && e && e.type === "pointerup" && dx > lim(); el = null;
    if (on) { const calar = ev => { ev.stopPropagation(); ev.preventDefault(); }; L.addEventListener("click", calar, { capture: true, once: true }); setTimeout(() => L.removeEventListener("click", calar, true), 400); try { L.releasePointerCapture(pid); } catch (x) {} }
    if (!go) { volta(c); return; }
    const m = mainDe(c); if (m) { m.style.transition = "none"; m.style.transform = ""; } c.classList.remove("swp", "swgo"); { const b = c.querySelector(".sw-ret"); if (b) b.remove(); }
    await efeitoTV(c);
    await retirar(meu, true, true); const ainda = products.find(x => x.id === meu); if (c.isConnected && ainda && !ainda.retirado && !retLoc[meu]) { c.classList.remove("tvoff"); c.style.cssText = ""; if (m) { m.style.transition = ""; m.style.opacity = ""; } volta(c); } };
  L.addEventListener("pointerup", fim); L.addEventListener("pointercancel", fim); })();
// v549: dica única (por aparelho) mostrando o deslizar para retirar, nos Perecíveis
(function dicaDeslizar() { const K = "validamais-dica-deslizar"; let n = 0;
  const visto = () => { try { return localStorage.getItem(K) === "1"; } catch (e) { return false; } }, marca = () => { try { localStorage.setItem(K, "1"); } catch (e) {} };
  if (visto()) return;
  const tm = setInterval(() => { if (visto() || ++n > 180) { clearInterval(tm); return; }
    if (document.body.dataset.setor !== "Perecíveis" || (document.body.dataset.tab || "Loja") !== "Loja") return;
    const sp = $("splash"); if (sp && !sp.classList.contains("hidden") && getComputedStyle(sp).display !== "none") return;
    if (document.body.classList.contains("invOn") || document.querySelector(".askbg,.modal:not(.hidden),.dica-ov")) return;
    const c = [...document.querySelectorAll("#list .pitem")].find(e => e.getClientRects().length && !e.classList.contains("saindo")); if (!c) return;
    clearInterval(tm); marca();
    const nome = (c.querySelector(".pi-nome") || {}).textContent || "Produto", im = c.querySelector(".ico-img"), ov = document.createElement("div"); ov.className = "dica-ov";
    ov.innerHTML = `<div class="dica-card" role="dialog" aria-modal="true" aria-label="Dica: deslizar para retirar"><b class="dica-t">Novo: deslize para retirar</b>
      <div class="dica-demo" aria-hidden="true"><div class="dica-fundo">Retirar</div><div class="dica-row">${im ? `<img src="${esc(im.src)}" alt="">` : '<span class="dica-ph"></span>'}<span>${esc(nome.replace(/NOVO$/, "").trim())}</span></div><i class="dica-dedo"></i></div>
      <p>Arraste o cartão do produto para a <b>direita</b> e solte para <b>tirar o item da loja</b>.<br>Foi sem querer? Toque em <b>Desfazer</b> logo depois.</p><button type="button" class="primary big dica-ok">Entendi</button></div>`;
    const fecha = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest(".dica-ok")) fecha(); }; document.body.appendChild(ov); try { ov.querySelector(".dica-ok").focus({ preventScroll: true }); } catch (e) {} }, 700); })();
// v637: apresentação única da barra de rolagem rápida (aparece sozinha na 1ª vez que a barra existe neste aparelho)
(function dicaScrub() { const K = "validamais-dica-scrub"; let n = 0; return;   /* v744: a rolagem rápida agora é escondida (toque longo na borda), sem dica automática */
  const visto = () => { try { return localStorage.getItem(K) === "1"; } catch (e) { return false; } }, marca = () => { try { localStorage.setItem(K, "1"); } catch (e) {} };
  if (visto()) return;
  const tm = setInterval(() => { if (visto() || ++n > 300) { clearInterval(tm); return; }
    const b = document.getElementById("scrub"); if (!b || !b.classList.contains("on")) return;
    const sp = document.getElementById("splash"); if (sp && !sp.classList.contains("hidden") && getComputedStyle(sp).display !== "none") return;
    if (document.querySelector(".askbg,.modal:not(.hidden),.dica-ov")) return;
    clearInterval(tm); marca();
    const ov = document.createElement("div"); ov.className = "dica-ov";
    ov.innerHTML = `<div class="dica-card" role="dialog" aria-modal="true" aria-label="Novo: barra de rolagem rápida"><b class="dica-t">Novo: barra de rolagem rápida</b>
      <div class="dsc-demo" aria-hidden="true"><div class="dsc-lista"><i></i><i></i><i></i><i></i><i></i></div><div class="dsc-barra"><u class="dsc-alca"></u></div><div class="dsc-bolha">Produto 050</div><s class="dsc-dedo"></s></div>
      <p>Com muitos produtos, use a <b>barra amarela na lateral direita</b>: <b>encoste o dedo e arraste</b> para cima ou para baixo e percorra a lista toda de uma vez.<br>Uma etiqueta mostra o produto em que você está.</p>
      <div class="dsc-bt"><button type="button" class="secondary big dsc-ver">Mostrar onde fica</button><button type="button" class="primary big dica-ok">Entendi</button></div></div>`;
    ov.onclick = e => { if (e.target === ov || e.target.closest(".dica-ok")) ov.remove(); else if (e.target.closest(".dsc-ver")) { ov.remove(); b.classList.add("dsc-pisca"); setTimeout(() => b.classList.remove("dsc-pisca"), 3200); } };
    document.body.appendChild(ov); try { ov.querySelector(".dica-ok").focus({ preventScroll: true }); } catch (e) {} }, 700); })();
// ---------- PWA ----------
// v622: a checagem de atualização do service worker vai para depois da abertura, para não disputar rede com a lista e as fotos
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").then(r => { setTimeout(() => r.update().catch(() => {}), 4000); }).catch(console.error));

// ---------- versão do app + aviso de atualização ----------
// >>> a cada envio de atualização, troque este número (ex.: 2026.10.04-2) <<<
const APP_VERSION = window.APP_VERSION;   // definido em js/version.js, gerado por tools/build.mjs
window.vmVersion = APP_VERSION;
$("appVer").textContent = "v" + APP_VERSION.split("-").pop(); $("verTop").textContent = $("appVer").textContent; $("fisVer").textContent = $("appVer").textContent; $("fisVer").onclick = () => $("verTop").click();
$("rodVer").textContent = "VERSÃO " + APP_VERSION;
$("rodOn").onclick = () => $("onChip").click(); chipOnline(1);
// ---------- backup (arquivo .json) + lembrete semanal ----------
(function () {
  const BK = "validamais-bkp", BI = "validamais-bkp-ini", BS = "validamais-bkp-soneca", DIA = 864e5, SEMANA = 7 * DIA;
  const rd = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, wr = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const skip = k => k === "validamais-device" || k.indexOf("validamais-bkp") === 0;
  if (!rd(BI)) wr(BI, String(Date.now()));
  function pack() {
    const dados = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^valida/.test(k) && !skip(k)) dados[k] = localStorage.getItem(k); } } catch (e) {}
    return { app: "Valida+", versao: APP_VERSION, em: new Date().toISOString(), dados, produtosNuvem: db ? products.map(({ id, ...p }) => p) : undefined };
  }
  function fazer() {   // abre um quadro com 2 caminhos (cada botão é um toque direto: funciona em qualquer celular) e mostra o motivo se algo falhar
    const b = pack(), txt = JSON.stringify(b), blob = new Blob([txt], { type: "application/json" }), nome = `valida-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const bg = document.createElement("div"); bg.className = "askbg";
    bg.innerHTML = `<div class="ask" style="text-align:left"><div class="ai" style="text-align:center">💾</div><h3 style="text-align:center">Fazer backup</h3><p style="text-align:center">${Object.keys(b.dados).length} grupos de dados${b.produtosNuvem ? " · " + b.produtosNuvem.length + " produtos" : ""}</p>
      <div class="arow" style="flex-direction:column;gap:8px"><button type="button" class="ok" data-a="baixar">📥 Salvar arquivo no aparelho</button><button type="button" data-a="enviar">📤 Enviar (WhatsApp, Drive, e-mail…)</button><button type="button" data-a="fechar">Fechar</button></div>
      <p id="bkMsg" style="margin-top:10px;font-size:14px;text-align:center"></p></div>`;
    const msg = (t, bad) => { const m = bg.querySelector("#bkMsg"); m.textContent = t; m.style.color = bad ? "#ff8a80" : ""; };
    const feito = () => { wr(BK, String(Date.now())); document.querySelectorAll(".bkpbanner").forEach(x => x.remove()); };
    bg.onclick = async e => {
      if (e.target === bg) return bg.remove(); const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "fechar") return bg.remove();
      if (a.dataset.a === "baixar") { try { download(blob, nome); feito(); msg("✓ Arquivo " + nome + " salvo (veja em Downloads / Arquivos do celular)."); } catch (err) { msg("Não consegui salvar: " + (err && err.message || err), true); } return; }
      try {
        const file = new File([blob], nome, { type: "application/json" });
        if (!navigator.share) throw new Error("este aparelho não tem compartilhamento. Use «Salvar arquivo».");
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ title: "Backup Valida+", files: [file] });
        else await navigator.share({ title: "Backup Valida+ " + nome, text: txt });   // alguns celulares não aceitam arquivo .json: envia como texto
        feito(); msg("✓ Enviado.");
      } catch (err) { if (err && err.name === "AbortError") return; msg("Não deu para enviar (" + (err && (err.message || err.name) || "erro") + "). Use «Salvar arquivo no aparelho».", true); }
    };
    document.body.appendChild(bg);
  }
  function restaurar() {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = async () => { const f = inp.files[0]; if (!f) return; let b;
      try { b = JSON.parse(await f.text()); if (b.app !== "Valida+" || !b.dados) throw 0; } catch (e) { return toast("Arquivo de backup inválido."); }
      const n = Object.keys(b.dados).length, quando = b.em ? new Date(b.em).toLocaleString("pt-BR") : "data desconhecida";
      const ok = await askConfirm({ icon: "♻️", title: "Restaurar backup?", text: quando, sub: `${n} grupos de dados serão restaurados neste aparelho. Os dados atuais serão substituídos.`, ok: "Restaurar", cancel: "Cancelar" });
      if (!ok) return;
      Object.keys(b.dados).forEach(k => { if (/^valida/.test(k) && !skip(k)) wr(k, b.dados[k]); });
      toast("Backup restaurado. Recarregando…"); setTimeout(() => location.reload(), 900);
    };
    inp.click();
  }
  function lembrar() {
    if (document.querySelector(".bkpbanner") || location.hash.indexOf("#conf=") === 0) return;
    const ult = Number(rd(BK)) || Number(rd(BI)) || Date.now(), ate = Number(rd(BS)) || 0;
    if (Date.now() - ult < SEMANA || Date.now() < ate) return;
    const dias = Math.floor((Date.now() - ult) / DIA), b = document.createElement("div"); b.className = "bkpbanner"; b.setAttribute("role", "alert");
    b.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(96px + var(--tb-h,0px) + env(safe-area-inset-bottom));z-index:99990;background:#7a5200;color:#fff;border-radius:16px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.45);font:600 15px system-ui,sans-serif";
    b.innerHTML = `<div style="margin-bottom:10px">💾 ${rd(BK) ? `Faz ${dias} dias do último backup.` : `Você ainda não fez backup (${dias} dias de uso).`} Seus dados ficam só neste aparelho.</div><div style="display:flex;gap:8px"><button data-a="later" style="flex:1;min-height:46px;border:0;border-radius:12px;background:rgba(255,255,255,.2);color:#fff;font-weight:700;font-size:15px">Depois</button><button data-a="now" style="flex:1.4;min-height:46px;border:0;border-radius:12px;background:#fff;color:#7a5200;font-weight:800;font-size:15px">Fazer backup</button></div>`;
    b.onclick = e => { const a = e.target.closest("[data-a]"); if (!a) return; if (a.dataset.a === "later") { wr(BS, String(Date.now() + DIA)); b.remove(); } else fazer(); };
    document.body.appendChild(b);
  }
  window.vmBackup = fazer; window.vmRestaurar = restaurar;
  // v822: lembrete de backup desligado (o backup manual segue no menu ⋮). Para religar: descomentar as 2 linhas abaixo.
  // window.addEventListener("load", () => setTimeout(lembrar, 4000));
  // document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(lembrar, 1500); });
})();
// ---------- modo mão única ----------
(function () {
  const K = "validamais-mao1", root = document.documentElement;
  function med() { const tb = document.querySelector(".tabbar"), nb = $("dNow");
    root.style.setProperty("--tb-h", (tb ? tb.offsetHeight : 72) + "px"); root.style.setProperty("--nb-h", (nb && nb.offsetHeight ? nb.offsetHeight : 150) + "px"); }
  function build() {
    const h = document.querySelector("header"); if (!h || $("maoBtn")) return;
    const b = document.createElement("button"); b.id = "maoBtn"; b.type = "button"; b.textContent = "🖐️";
    b.style.cssText = "color:#fff;font-size:20px;min-width:44px;padding:0;line-height:1;border-radius:12px";
    const t = $("temaBtn"); t ? h.insertBefore(b, t) : h.appendChild(b);
    const ap = on => { document.body.classList.toggle("mao1", on); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Desligar modo mão única" : "Ligar modo mão única"); b.style.background = on ? "rgba(255,255,255,.4)" : "rgba(255,255,255,.14)"; med(); setTimeout(med, 60); };
    let on = false; try { on = localStorage.getItem(K) === "1"; } catch (e) {}
    ap(on);
    b.onclick = () => { on = !on; try { localStorage.setItem(K, on ? "1" : "0"); } catch (e) {} ap(on); toast(on ? "Modo mão única ligado: lançamento embaixo e botões maiores. Deslize para trocar de aba." : "Modo mão única desligado."); };
    if (window.ResizeObserver) { const ro = new ResizeObserver(med); [document.querySelector(".tabbar"), $("dNow")].forEach(el => el && ro.observe(el)); }
    window.addEventListener("resize", med);
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", build) : build();
})();
(function () {
  let shown = false;
  function banner(nova, nota) {
    if (shown) return; shown = true;
    nota = String(nota || "").split("\n").filter(itemSetorOk).join("\n");   // v946: novidades de um setor só aparecem para quem é do setor
    const b = document.createElement("div");
    b.setAttribute("role", "alert");
    b.style.cssText = "position:fixed;left:12px;right:12px;top:12px;z-index:99999;background:#166534;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.45);font:600 15px system-ui,sans-serif";
    b.innerHTML = `<span style="flex:1">Nova versão disponível${nova ? " (v" + esc(nova.split("-").pop()) + ")" : ""}${nota ? `<small style="display:block;font-weight:500;font-size:13px;opacity:.92;margin-top:3px;line-height:1.35;white-space:pre-line">${esc(nota)}</small>` : ""}</span><button style="background:#fff;color:#166534;border:0;border-radius:10px;padding:9px 14px;font-weight:800;font-size:15px">Atualizar</button>`;
    b.querySelector("button").onclick = async () => {
      b.firstChild.textContent = "Atualizando…";
      try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } catch (e) {}
      try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) {}
      location.reload();
    };
    document.body.appendChild(b);
  }
  async function check(manual) {   // v600: manual = toque na versão (cabeçalho do Admin ou rodapé): diz o resultado, inclusive quando já está atualizado
    try {
      const v = await (await fetch("./version.json?chk=" + Date.now(), { cache: "no-store" })).json();
      if (v && v.versao && v.versao !== APP_VERSION) {
        banner(v.versao, v.nota || ""); if (manual) toast("Nova versão disponível (v" + String(v.versao).split("-").pop() + "). Toque em «Atualizar».");
      } else if (manual) toast("Você já está na versão mais recente (v" + APP_VERSION.split("-").pop() + ").");
    } catch (e) { if (manual) toast("Não consegui verificar agora. Confira a internet e tente de novo."); }
  }
  { const vt = $("verTop"), go = () => { toast("Verificando atualização…"); check(true); }; if (vt) { vt.addEventListener("click", go); vt.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }); } }   // v600: versão do cabeçalho (só Admin) também confere
  // v629: botão no menu «Mais» + faixa fixa enquanto estiver no modo normal
  { const mb = $("mnVerComo");
    if (mb) { const pode = PERFIL_REAL === "Admin" && ehRenatoReal(); mb.classList.toggle("hidden", !pode);
      mb.querySelector("span").textContent = VER_COMO ? "Voltar ao modo Admin" : "Ver como usuário normal";
      mb.onclick = () => { try { if (VER_COMO) localStorage.removeItem(VER_K); else localStorage.setItem(VER_K, SETOR);   // v928: mantém o setor atual (FLV/Perecíveis/Fiscal) no modo normal
      } catch (e) {} location.reload(); }; }
    if (VER_COMO) { const f = document.createElement("button"); f.type = "button"; f.id = "verComoFaixa"; f.textContent = "👁 Modo normal · voltar"; f.setAttribute("aria-label", "Modo normal (" + VER_COMO + "). Toque para voltar ao Admin");
      f.onclick = () => { try { localStorage.removeItem(VER_K); } catch (e) {} location.reload(); }; document.body.appendChild(f); } }
  // v743: puxar o dedo para baixo NÃO recarrega mais a página (o que apagava a tela e mostrava silhuetas): atualiza por trás, com um aviso pequeno no topo
  { const el = document.createElement("div"); el.id = "ptr"; el.setAttribute("aria-live", "polite"); document.body.appendChild(el);
    let y0 = 0, pull = 0, on = false, busy = false, ultRol = 0;
    // v852: o gesto vale na tela principal inteira (lista incluída) quando a página está parada no topo; fica de fora se o dedo começa dentro de uma área que rola sozinha (janelas, listas internas) ou logo depois de uma rolagem (inércia)
    addEventListener("scroll", () => { ultRol = Date.now(); }, { passive: true });
    const rolaDentro = t => { for (let n = t; n && n !== document.body && n !== document.documentElement; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) return true; } return false; };
    const modalAberto = () => { const m = document.getElementById("modal"); return m && !m.classList.contains("hidden"); };
    const mostra = (t, p) => { el.textContent = t; el.style.opacity = p > 0 ? Math.min(1, p / 50) : 0; el.style.transform = "translate(-50%," + Math.round(p * 0.6) + "px)"; };
    document.addEventListener("touchstart", e => { on = false; pull = 0; if (busy || e.touches.length !== 1 || window.scrollY > 0 || modalAberto() || Date.now() - ultRol < 350 || e.target.closest("input,textarea,select,.topdo,#reader,.modal,.sheet,[role=dialog],#scrubAlca") || rolaDentro(e.target)) return; y0 = e.touches[0].clientY; on = true; }, { passive: true });
    document.addEventListener("touchmove", e => { if (!on) return; const dy = e.touches[0].clientY - y0; if (dy <= 0 || window.scrollY > 0) { if (pull) mostra("", 0); pull = 0; return; } pull = Math.min(dy * 0.5, 80); mostra(pull >= 44 ? "Solte para atualizar" : "Puxe para atualizar", pull); }, { passive: true });
    document.addEventListener("touchend", async () => { if (!on) return; on = false; const ok = pull >= 44; pull = 0;
      if (!ok) { mostra("", 0); return; }
      busy = true; el.classList.add("rodando"); mostra("Atualizando…", 56);
      try { render(); await check(false); } catch (x) {}
      await new Promise(r => setTimeout(r, 700)); mostra("Atualizado ✓", 56); el.classList.remove("rodando");
      await new Promise(r => setTimeout(r, 700)); mostra("", 0); busy = false; }, { passive: true });
    document.addEventListener("touchcancel", () => { on = false; pull = 0; mostra("", 0); }, { passive: true }); }
  window.addEventListener("load", () => setTimeout(check, 1500));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  { let vt = 0, vtm = 0;   // 10 toques seguidos na versão (rodapé) abrem a troca de perfil; toques espaçados > 2 s recomeçam a contagem
  $("appVer").onclick = () => { clearTimeout(vtm); vt++; vtm = setTimeout(() => { vt = 0; }, 2000);
    if (vt >= 10) { vt = 0; perfilEscolher(true, true); return; }
    if (vt <= 2) { toast("Versão " + APP_VERSION + " · verificando…"); check(true); } }; }
})();
let deferred; const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; $("installBtn").hidden = false; });
window.addEventListener("appinstalled", () => { $("installBtn").hidden = true; });
$("installBtn").onclick = async () => { if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; $("installBtn").hidden = true; } };
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) $("iosHint").classList.remove("hidden");
})();

// v584: se a página escapar para o lado (zoom/arrasto), volta para a esquerda
// v605: botão «Voltar ao topo» na aba Validades: com a lista longa (Perecíveis), no fim não precisa deslizar de volta com o dedo. Aparece depois de ~1,2 tela de rolagem; toque sobe suave ao início
{ const b = document.createElement("button"); b.type = "button"; b.id = "toTop"; b.className = "totop"; b.setAttribute("aria-label", "Voltar ao topo da lista"); b.title = "Voltar ao topo";
  b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; document.body.appendChild(b);
  let on = false; const upd = () => { const quer = document.body.dataset.tab === "Loja" && window.scrollY > window.innerHeight * 1.2; if (quer !== on) { on = quer; b.classList.toggle("on", on); b.tabIndex = on ? 0 : -1; } };
  b.tabIndex = -1; b.onclick = () => { try { window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } catch (e) { window.scrollTo(0, 0); } };
  window.addEventListener("scroll", upd, { passive: true }); document.addEventListener("click", () => setTimeout(upd, 60), true); window.addEventListener("resize", upd); }
window.addEventListener("scroll", () => { if (window.scrollX > 0) window.scrollTo(0, window.scrollY); }, { passive: true });
// v633: barra de rolagem rápida na lateral — arraste o dedo para percorrer a lista toda (mais de ~25 itens)
(function scrubBarra() {
  const IT = "#list article.pitem, #list article.product", MIN = 10;
  const $ = id => document.getElementById(id), esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bar = document.createElement("div"); bar.id = "scrub"; bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = '<i class="scrub-th"></i>'; const bolha = document.createElement("div"); bolha.id = "scrubBolha"; bolha.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar); document.body.appendChild(bolha);
  const th = bar.firstChild; let arrasta = false, ultimo = null, ocupado = false;
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const nomeNo = y => { const els = [...document.querySelectorAll(IT)]; if (!els.length) return ""; const topo = (($("top") || document.querySelector(".top") || {}).offsetHeight || 108) + 10; let f = els.find(e => e.getBoundingClientRect().top >= topo - 12) || els[els.length - 1];
    const n = f.querySelector(".pi-nome, h3, .pname, b"); const tx = n ? ((n.firstChild && n.firstChild.nodeType === 3 ? n.firstChild.textContent : n.textContent) || "") : ""; return tx.replace(/\s+/g, " ").trim().slice(0, 40); };
  const grupoNo = () => { const topo = 140; const gs = [...document.querySelectorAll("#list .pgh")].filter(g => g.getBoundingClientRect().top <= topo); const g = gs[gs.length - 1]; return g ? g.textContent.replace(/\s+/g, " ").trim().slice(0, 28) : ""; };
  let pos = () => { const r = bar.getBoundingClientRect(), t = r.height - th.offsetHeight; th.style.transform = `translateY(${Math.round(Math.min(1, Math.max(0, window.scrollY / maxScroll())) * Math.max(0, t))}px)`; };
  const mostra = () => { const lista = $("list"), n = document.querySelectorAll(IT).length, ver = !!lista && lista.offsetParent !== null && n >= MIN && !document.body.classList.contains("dfocus") && !document.querySelector(".askbg, .modal:not(.hidden)");
    bar.classList.toggle("on", ver); document.documentElement.classList.toggle("scrubOn", ver); if (!ver) bolha.classList.remove("on"); return ver; };
  const upd = () => { if (ocupado) return; ocupado = true; requestAnimationFrame(() => { ocupado = false; if (mostra()) pos(); }); };
  const vai = ev => { const r = bar.getBoundingClientRect(), f = Math.min(1, Math.max(0, (ev.clientY - r.top - th.offsetHeight / 2) / Math.max(1, r.height - th.offsetHeight)));
    window.scrollTo({ top: f * maxScroll(), behavior: "instant" }); pos();
    const nm = nomeNo(), gp = grupoNo(); bolha.innerHTML = (gp ? `<small>${esc(gp)}</small>` : "") + `<b>${esc(nm)}</b>`; bolha.style.top = Math.min(window.innerHeight - 70, Math.max(r.top, ev.clientY - 28)) + "px"; bolha.classList.add("on");
    if (nm !== ultimo) { ultimo = nm; try { navigator.vibrate && navigator.vibrate(4); } catch (e) {} } };
  bar.addEventListener("pointerdown", ev => { arrasta = true; bar.classList.add("drag"); try { bar.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); vai(ev); });
  bar.addEventListener("pointermove", ev => { if (arrasta) { ev.preventDefault(); vai(ev); } });
  const fim = () => { arrasta = false; ultimo = null; bar.classList.remove("drag"); bolha.classList.remove("on"); };
  bar.addEventListener("pointerup", fim); bar.addEventListener("pointercancel", fim); bar.addEventListener("lostpointercapture", fim);
  // v746: alça grande e visível na borda direita, sempre na posição em que a lista está; só ela é tocável (o resto da borda não faz nada)
  const alca = document.createElement("div"); alca.id = "scrubAlca"; alca.setAttribute("aria-hidden", "true"); document.body.appendChild(alca);
  const AH = 72; let off = 0, seg = false, tSome = 0, y0 = 0, s0 = 0, gan = 1, pidA = -1, mov = false;   // v964: arrasto relativo com ganho limitado (antes a lista pulava ~50 px por px de dedo)
  const trilho = () => bar.getBoundingClientRect();
  const posAlca = () => { const r = trilho(), t = Math.max(0, r.height - AH), f = Math.min(1, Math.max(0, window.scrollY / maxScroll())); alca.style.top = Math.round(r.top + f * t) + "px"; };
  const vaiAlca = ev => { if (!isFinite(ev.clientY) || !isFinite(gan)) return; const rt = trilho(); alca.style.top = Math.round(Math.min(rt.top + Math.max(0, rt.height - AH), Math.max(rt.top, ev.clientY - off))) + "px";   // v966: a alça fica SEMPRE debaixo do dedo
    if (!mov) { const d0 = ev.clientY - y0; if (Math.abs(d0) < 6) return; mov = true; y0 += d0 > 0 ? 6 : -6; }   // v965: parado não rola; só depois de mexer 6 px
    const r = trilho(); window.scrollTo({ top: Math.min(maxScroll(), Math.max(0, s0 + (ev.clientY - y0) * gan)), behavior: "instant" });
    const nm = nomeNo(), gp = grupoNo(); bolha.innerHTML = (gp ? `<small>${esc(gp)}</small>` : "") + `<b>${esc(nm)}</b>`; const at = parseFloat(alca.style.top) || r.top; bolha.style.top = Math.min(window.innerHeight - 70, Math.max(r.top, at + AH / 2 - 28)) + "px"; bolha.classList.add("on");
    if (nm !== ultimo) { ultimo = nm; try { navigator.vibrate && navigator.vibrate(4); } catch (e) {} } };
  const solta = () => { if (!seg) return; seg = false; ultimo = null; alca.classList.remove("drag"); alca.style.transition = "top .3s cubic-bezier(.2,.8,.2,1)"; posAlca(); setTimeout(() => { if (!seg) alca.style.transition = ""; }, 340); clearTimeout(tSome); tSome = setTimeout(() => bolha.classList.remove("on"), 400); };
  alca.addEventListener("pointerdown", ev => { if (seg) return; alca.style.transition = "none"; seg = true; mov = false; pidA = ev.pointerId; off = ev.clientY - alca.getBoundingClientRect().top; { const r = trilho(), nat = maxScroll() / Math.max(1, r.height - AH); gan = nat <= 4 ? nat : Math.max(4, Math.min(8, nat * 0.25)); y0 = ev.clientY; s0 = window.scrollY; } alca.classList.add("drag"); try { alca.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); vaiAlca(ev); });
  alca.addEventListener("pointermove", ev => { if (seg && ev.pointerId === pidA) { ev.preventDefault(); vaiAlca(ev); } });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => alca.addEventListener(n, ev => { if (ev.pointerId === pidA) solta(); }));
  alca.addEventListener("contextmenu", e => e.preventDefault());
  const posOrig = pos; pos = () => { posOrig(); if (!seg) posAlca(); };
  window.addEventListener("scroll", upd, { passive: true }); window.addEventListener("resize", upd); setTimeout(upd, 800);
})();
/* v726: tocar na aba já ativa volta ao topo (no lugar da seta de subir) */
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".tabbar button.active"); if (b) { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (x) { window.scrollTo(0, 0); } } }, true);
/* v734: seta «Voltar» no topo da tela Cadastros (aberta pelo menu ⋮) */
{ const b = document.createElement("button"); b.type = "button"; b.id = "cadVoltar"; b.setAttribute("aria-label", "Voltar"); b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Voltar</span>';
  b.onclick = () => { try { document.getElementById("navLoja").click(); window.scrollTo(0, 0); } catch (e) { console.error(e); } }; document.body.appendChild(b); }
/* v747: a busca (fixa no topo) some ao rolar para baixo e volta ao rolar para cima */
(function buscaAuto() { let ult = window.scrollY, acum = 0; const R = document.documentElement;
  window.addEventListener("scroll", () => { const y = window.scrollY, d = y - ult; ult = y;
    if (y <= 12) { R.classList.remove("busca-oculta"); acum = 0; return; }
    if ((d > 0) !== (acum > 0)) acum = 0; acum += d;
    const foco = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (acum > 14 && !foco) R.classList.add("busca-oculta"); else if (acum < -8) R.classList.remove("busca-oculta"); }, { passive: true });
})();
/* v750: nome do produto sempre inteiro em UMA linha — se não couber, abrevia as palavras mais longas (Queijo → QJ, Mussarela → Muss. …); só em último caso corta com … */
(function nomesAbreviados() {
  const ABR = { queijo: "QJ", mussarela: "Muss.", muçarela: "Muss.", mucarela: "Muss.", parmesao: "Parm.", gorgonzola: "Gorg.", provolone: "Prov.", catupiry: "Catu.", requeijao: "Req.", manteiga: "Mant.", margarina: "Marg.",
    presunto: "Pres.", cozido: "Coz.", defumado: "Def.", fatiado: "Fat.", fatiada: "Fat.", linguica: "Ling.", calabresa: "Cal.", mortadela: "Mort.", salame: "Sal.", peito: "Pt.", iogurte: "Iog.", natural: "Nat.", tradicional: "Trad.",
    integral: "Int.", desnatado: "Desn.", desnatada: "Desn.", lactose: "Lact.", embalagem: "Emb.", resfriado: "Resf.", resfriada: "Resf.", congelado: "Cong.", congelada: "Cong.", bandeja: "Band.", pacote: "Pct.", unidade: "Un.",
    tempero: "Temp.", sabor: "Sab.", especial: "Esp.", premium: "Prem.", extra: "Ext.", artesanal: "Art.", importado: "Imp.", importada: "Imp.", pasteurizado: "Past.", pasteurizada: "Past.", semidesnatado: "Semi.", cremoso: "Crem.", cremosa: "Crem.",
    morango: "Mor.", chocolate: "Choc.", baunilha: "Baun.", coco: "Coco", grego: "Greg.", bebida: "Beb.", lactea: "Lác.", empanado: "Emp.", hamburguer: "Hamb.", salsicha: "Sals.", bacon: "Bacon", peru: "Peru", frango: "Fgo." };
  const SEL = "#list .pi-nt, #pesLista .pesnome";
  const nz = t => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  let pend = false, mo = null;
  const cabe = el => { try { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width <= el.clientWidth - 0.5; } catch (e) { return el.scrollWidth <= el.clientWidth; } };   // mede o texto de verdade (sem folga de arredondamento)
  const fontesOk = new Set();
  const memo = new Map();   // «nome|largura» → resultado: nomes repetidos não medem de novo
  const cv = document.createElement("canvas").getContext("2d");
  // mede com canvas (sem forçar layout da página inteira): só precisa da fonte e da largura do elemento
  const extraCache = new Map();   // espaçamentos fixos do pai (padding, gap, ícones) — iguais para todos os cartões: calcula 1 vez
  const livre = el => { const p = el.parentNode; if (!p || p.id === "pesLista") return el.clientWidth; let u = 0, n = 0; for (const c of p.children) if (c !== el) { u += c.offsetWidth; n++; }
    const key = p.className; let x = extraCache.get(key);
    if (!x) { const pc = getComputedStyle(p), g = parseFloat(pc.columnGap) || 0; let ps = 0; for (const q of ["::before", "::after"]) { const b = getComputedStyle(p, q); if (b.content !== "none" && b.display !== "none" && b.position !== "absolute") ps += (parseFloat(b.width) || 0) + (parseFloat(b.marginLeft) || 0) + (parseFloat(b.marginRight) || 0) + g; } x = { g, ps, pad: (parseFloat(pc.paddingLeft) || 0) + (parseFloat(pc.paddingRight) || 0) }; extraCache.set(key, x); }
    return p.clientWidth - x.pad - u - x.g * n - x.ps; };
  function fit(full, W, fam, wgt, ls, fs0) {
    const mede = (t, fs) => { cv.font = `${wgt} ${fs}px ${fam}`; return cv.measureText(t).width + ls * t.length; };
    const cab = (t, fs) => mede(t, fs) <= W - 3;
    const w = full.split(" "), ord = w.map((x, i) => [x, i]).filter(([x]) => ABR[nz(x.replace(/[^\p{L}]/gu, ""))]).sort((a, b) => b[0].length - a[0].length);
    for (const fs of [fs0, 15.5, 14.5]) if (cab(full, fs)) return { fs: fs === fs0 ? 0 : fs, t: full };
    for (const fs of [14.5, 13.5, 12.5]) { const ww = w.slice();
      for (const it of ord) { ww[it[1]] = ABR[nz(it[0].replace(/[^\p{L}]/gu, ""))]; const t = ww.join(" "); if (cab(t, fs)) return { fs, t }; } }
    const ww = w.slice(); ord.forEach(([x, i]) => { ww[i] = ABR[nz(x.replace(/[^\p{L}]/gu, ""))]; }); return { fs: 12.5, t: ww.join(" ") };
  }
  function ajusta() { pend = false;
    const els = [...document.querySelectorAll(SEL)].filter(el => !el.children.length);
    if (!els.length) return;
    // 1ª passada só lê (largura e fonte), 2ª só escreve — sem alternar leitura/escrita
    const info = []; for (const el of els) { const full = el.dataset.full || (el.dataset.full = el.textContent), w = Math.round(livre(el)); if (el.dataset.ok === w + "|" + full) continue; info.push({ el, full, w }); }
    if (!info.length) return;
    const gr = {}; for (const x of info) { const g = x.el.closest("#pesLista") ? "p" : "l"; if (!gr[g]) { const c = getComputedStyle(x.el); gr[g] = { fam: c.fontFamily, wgt: c.fontWeight, ls: parseFloat(c.letterSpacing) || 0, fs0: parseFloat(c.fontSize) || 17 }; } x.g = g; }
    // o canvas mede com a fonte de reserva se a Inter ainda não carregou: espera carregar e mede de novo
    for (const g in gr) { const f = gr[g].wgt + " " + gr[g].fs0 + "px " + gr[g].fam; if (!fontesOk.has(f) && document.fonts && !document.fonts.check(f)) { fontesOk.add(f); document.fonts.load(f).then(() => { memo.clear(); document.querySelectorAll(SEL).forEach(e => delete e.dataset.ok); agenda(); }, () => {}); return; } fontesOk.add(f); }
    info.forEach(({ el, full, w, g }) => { if (w <= 0) return; const mg = Number(el.dataset.mg) || 0, key = full + "|" + (w - mg) + "|" + g; let r = memo.get(key);
      if (!r) { const c = gr[g]; r = fit(full, w - mg, c.fam, c.wgt, c.ls, c.fs0); if (memo.size > 800) memo.clear(); memo.set(key, r); }
      if (el.textContent !== r.t) el.textContent = r.t;
      if (!r.fs) el.style.removeProperty("font-size"); else el.style.setProperty("font-size", r.fs + "px", "important");
      if (r.t !== full) el.title = full; el.dataset.ok = w + "|" + full; });
    if (mo) mo.takeRecords();
    // conferência: se a medição por canvas errou (fonte ainda carregando), o texto fica cortado → refaz com folga maior
    requestAnimationFrame(() => { let again = false; for (const { el } of info) { if (!el.isConnected || el.scrollWidth <= el.clientWidth + 1) continue; const m = Number(el.dataset.mg) || 0; if (m >= 36) continue; el.dataset.mg = m + 12; delete el.dataset.ok; again = true; } if (again) agenda(); }); }
  const agenda = () => { if (!pend) { pend = true; requestAnimationFrame(ajusta); } };
  mo = new MutationObserver(agenda);
  for (const id of ["list", "pesLista"]) { const e = document.getElementById(id); if (e) mo.observe(e, { childList: true, subtree: true, characterData: false }); }
  window.addEventListener("resize", agenda); window.addEventListener("scroll", agenda, { passive: true }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { memo.clear(); extraCache.clear(); document.querySelectorAll(SEL).forEach(e => delete e.dataset.ok); agenda(); }); agenda();
})();
// v770: giroflex só nos 3 primeiros vencidos da lista (economiza bateria e não distrai)
(function giroflex() { const l = document.getElementById("list"); if (!l) return; let pend = false, mo;
  const marca = () => { pend = false; mo.disconnect(); try { l.querySelectorAll(".pi-badge[data-venc]").forEach((b, i) => { if (i < 3) { if (!b.hasAttribute("data-gir")) b.setAttribute("data-gir", "1"); } else b.removeAttribute("data-gir"); }); } catch (e) {} mo.observe(l, { childList: true, subtree: true }); };
  mo = new MutationObserver(() => { if (!pend) { pend = true; requestAnimationFrame(marca); } }); mo.observe(l, { childList: true, subtree: true }); marca(); })();
// v777: diagnóstico de velocidade — segure o número da versão por ~1 s: mostra tempos reais deste aparelho (abertura, travadas, toques lentos)
(function diagnostico() { const D = { lt: [], ev: [], ini: Math.round(performance.now()) };
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { D.lt.push(Math.round(e.duration)); if (D.lt.length > 200) D.lt.shift(); })).observe({ type: "longtask", buffered: true }); } catch (e) {}
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.interactionId) { D.ev.push(Math.round(e.duration)); if (D.ev.length > 200) D.ev.shift(); } })).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch (e) {}
  const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0, mx = a => a.length ? Math.max(...a) : 0;
  function mostra() { document.getElementById("diagBox")?.remove();
    const nav = performance.getEntriesByType("navigation")[0] || {}, fcp = (performance.getEntriesByName("first-contentful-paint")[0] || {}).startTime || 0;
    const linhas = [["Versão", (document.getElementById("verTop") || {}).textContent || "?"], ["Primeira tela (ms)", Math.round(fcp)], ["Página pronta (ms)", Math.round(nav.domContentLoadedEventEnd || 0)], ["Produtos na lista", document.querySelectorAll("#list .pitem").length],
      ["Travadas >50 ms (qtd)", D.lt.length], ["Pior travada (ms)", mx(D.lt)], ["Toques medidos", D.ev.length], ["Toque típico (ms)", med(D.ev)], ["Pior toque (ms)", mx(D.ev)], ["Memória (MB)", performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : "n/d"]];
    const box = document.createElement("div"); box.id = "diagBox"; box.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:18px";
    const txt = linhas.map(l => l.join(": ")).join("\n");
    box.innerHTML = `<div style="background:#14121f;color:#fff;border:1px solid #f3d87a;border-radius:16px;padding:16px;width:100%;max-width:340px;font:600 15px/1.5 system-ui,sans-serif"><b style="font-size:17px;color:#f3d87a">⏱ Diagnóstico de velocidade</b><div style="margin:10px 0">${linhas.map(l => `<div style="display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(255,255,255,.1);padding:3px 0"><span>${l[0]}</span><b>${l[1]}</b></div>`).join("")}</div><div style="font-size:12px;opacity:.7;margin-bottom:10px">Toque típico abaixo de 100 ms e pior travada abaixo de 300 ms é o ideal.</div><div style="display:flex;gap:8px"><button type="button" data-c style="flex:1;min-height:44px;border-radius:12px;border:1px solid #f3d87a;background:#241b00;color:#f3d87a;font-weight:800">Copiar</button><button type="button" data-x style="flex:1;min-height:44px;border-radius:12px;border:0;background:#f3d87a;color:#241b00;font-weight:900">Fechar</button></div></div>`;
    box.onclick = e => { if (e.target.closest("[data-x]") || e.target === box) box.remove(); else if (e.target.closest("[data-c]")) { try { navigator.clipboard.writeText(txt); e.target.textContent = "Copiado ✓"; } catch (x) {} } };
    document.body.appendChild(box); }
  let tm = 0; const v = () => document.getElementById("verTop");
  document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("#verTop, #appVer")) { clearTimeout(tm); tm = setTimeout(() => { tm = -1; mostra(); }, 900); } }, true);
  ["pointerup", "pointercancel", "pointermove"].forEach(n => document.addEventListener(n, () => { if (tm > 0) { clearTimeout(tm); tm = 0; } }, true));
  document.addEventListener("click", e => { if (tm === -1 && e.target.closest && e.target.closest("#verTop, #appVer")) { e.stopImmediatePropagation(); e.preventDefault(); tm = 0; } }, true);
})();

// v800: «Voltar ao início» — limpa a busca e os filtros de uma vez, sem precisar apagar o texto
(() => { const bv = document.getElementById("buscaVolta"); if (!bv) return;
  bv.addEventListener("click", () => { const si = document.getElementById("search"); si.value = ""; { const t = document.querySelector("[data-etfil=\"\"].qtf:not(.on)"); if (t) t.click(); } { const e = document.getElementById("statusFilter"); if (e) e.value = ""; } si.dispatchEvent(new Event("input", { bubbles: true })); si.blur(); window.scrollTo({ top: 0 }); });
  document.getElementById("search").addEventListener("input", () => { bv.classList.toggle("hidden", !(document.getElementById("search").value.trim() || document.getElementById("statusFilter").value)); }); })();
