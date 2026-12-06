/* Valida+ service worker: rede primeiro (sempre pega a versao nova), cache so como reserva offline */
const CACHE = "valida-v6-swr";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== "vm-cfg").map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* v740: abertura rápida. Arquivos com ?v=NNN nunca mudam (cache primeiro); vendor/imagens/fontes: cache e atualiza por trás;
   página e version.json: rede primeiro, mas com limite de 1,5 s (depois usa o cache) — antes TODO arquivo era revalidado na rede a cada abertura. */
const guarda = (req, res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); } return res; };
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return; // Firebase etc. passam direto
  const u = new URL(req.url);
  const doc = req.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname);
  if (doc) {   // v819: a página abre na hora do cache e se atualiza por trás (a nova versão é avisada pelo banner «Atualizar», que limpa o cache); sem cache ainda, vai à rede
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
      const rede = fetch(req, { cache: "no-cache" }).then(r => { guarda(req, r); return r; });
      if (hit) { rede.catch(() => {}); return hit; }
      return rede.catch(() => caches.match("./index.html").then(r => r || Response.error()));
    }));
    return;
  }
  const pagina = /\/(version\.json|manifest\.webmanifest)$/.test(u.pathname);
  if (pagina) {
    e.respondWith(new Promise(ok => {
      let feito = false; const usa = r => { if (!feito && r) { feito = true; ok(r); } };
      const t = setTimeout(() => caches.match(req).then(r => usa(r || null)), 1500);
      fetch(req, { cache: "no-cache" }).then(r => { clearTimeout(t); guarda(req, r); if (!feito) { feito = true; ok(r); } })
        .catch(() => caches.match(req).then(r => usa(r || (req.mode === "navigate" ? null : undefined))).then(() => { if (!feito) caches.match("./index.html").then(r => ok(r || Response.error())); }));
    }));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const fixo = u.search.includes("v=") || u.pathname.includes("/ml/");   // versão fixa (?v=) e a IA (pasta ml/): nunca precisam ser baixadas de novo
    if (hit) { if (!fixo) fetch(req).then(r => guarda(req, r)).catch(() => {}); return hit; }
    return fetch(req).then(r => guarda(req, r)).catch(() => Response.error());
  }));
});

/* ---- Avisos de vencimento com o app fechado (Chrome/Android, app instalado: periodic background sync) ---- */
const DIA = 864e5;
const hoje0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const diaKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const fv = f => !f ? undefined : f.stringValue !== undefined ? f.stringValue : f.integerValue !== undefined ? Number(f.integerValue) : f.booleanValue !== undefined ? f.booleanValue : f.doubleValue;
const quando = d => d < 0 ? "vencido há " + (-d) + " dia" + (d < -1 ? "s" : "") : d === 0 ? "vence hoje" : d === 1 ? "vence amanhã" : "vence em " + d + " dias";
// docs: documentos do Firestore (REST). Devolve {title, body} ou null quando não há nada no prazo.
function montaAviso(docs, cfg, ref) {
  const out = [], vistos = new Set(), base = ref || hoje0();
  (docs || []).forEach(d => { const f = d.fields || {}, name = fv(f.name), cat = fv(f.category), exp = fv(f.expiry);
    if (!name || fv(f.retirado) === true || f.lixo || !/^\d{4}-\d\d-\d\d$/.test(exp || "")) return;
    if (!cfg.setores.includes(cat === "Perecíveis" ? "Perecíveis" : "FLV")) return;
    const dl = Math.round((new Date(exp + "T00:00:00") - base) / DIA); if (dl > cfg.dias) return;
    const k = name.toLowerCase() + "|" + exp; if (vistos.has(k)) return; vistos.add(k); out.push({ name, dl }); });
  if (!out.length) return null;
  out.sort((a, b) => a.dl - b.dl || a.name.localeCompare(b.name, "pt-BR"));
  const n = f => out.filter(f).length, ven = n(x => x.dl < 0), hj = n(x => x.dl === 0), px = n(x => x.dl > 0), total = out.length, plural = total > 1;
  const titulo = ven === total ? total + " produto" + (plural ? "s" : "") + " vencido" + (plural ? "s" : "") : total + " produto" + (plural ? "s" : "") + " para vencer";
  const partes = [];
  if (ven) partes.push(ven + " vencido" + (ven > 1 ? "s" : ""));
  if (hj) partes.push(hj + (hj > 1 ? " vencem hoje" : " vence hoje"));
  if (px) partes.push(px + " em até " + cfg.dias + " dia" + (cfg.dias > 1 ? "s" : ""));
  const resumo = partes.length > 1 ? partes.join(" · ") : "";
  const itens = out.slice(0, 3).map(x => (x.name.length > 32 ? x.name.slice(0, 31) + "…" : x.name) + " — " + quando(x.dl));
  const resto = total > 3 ? "+ " + (total - 3) + " produto" + (total - 3 > 1 ? "s" : "") : "";
  return { title: titulo, body: [resumo].concat(itens, resto ? [resto] : []).filter(Boolean).join("\n") };
}
async function cfgGet() { try { const c = await caches.open("vm-cfg"), r = await c.match("vm-cfg.json"); return r ? await r.json() : null; } catch (e) { return null; } }
async function cfgSet(o) { try { const c = await caches.open("vm-cfg"); await c.put("vm-cfg.json", new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } })); } catch (e) {} }
async function verificaVenc() {
  return;   // v693: aviso de validade desligado
  const cfg = await cfgGet(); if (!cfg || !cfg.on || !cfg.pid || cfg.ultimo === diaKey() || new Date().getHours() < 8) return;   // todo dia, a partir das 08h
  let docs = [], tok = "";
  for (let i = 0; i < 6; i++) {
    const r = await fetch("https://firestore.googleapis.com/v1/projects/" + cfg.pid + "/databases/(default)/documents/products?pageSize=300&key=" + encodeURIComponent(cfg.key) + (tok ? "&pageToken=" + encodeURIComponent(tok) : ""));
    if (!r.ok) return; const j = await r.json(); docs = docs.concat(j.documents || []); tok = j.nextPageToken || ""; if (!tok) break;
  }
  const a = montaAviso(docs, cfg); if (!a) return;
  await self.registration.showNotification(a.title, { body: a.body, tag: "vm-venc", icon: "icon-192.png", badge: "icon-192.png", data: { url: "./" } });
  await cfgSet({ ...cfg, ultimo: diaKey() });
}
self.addEventListener("periodicsync", e => { if (e.tag === "vm-venc") e.waitUntil(verificaVenc().catch(() => {})); });
/* ---- Plantas (só liga quem se identifica como Renato no app): aviso de rega com o app fechado ---- */
const plFv = f => !f ? undefined : f.stringValue !== undefined ? f.stringValue : f.integerValue !== undefined ? Number(f.integerValue) : f.doubleValue;
const plLista = doc => ((((doc.fields || {}).l || {}).arrayValue || {}).values || []).map(v => { const f = (v.mapValue || {}).fields || {}; return { n: plFv(f.n) || "", e: plFv(f.e) || "", i: plFv(f.i), u: plFv(f.u) || "" }; });
function plDiasSw(p, base) {   // mesma conta do app: intervalo × estação do mês da última rega (dez–mar ×0,85; jun–ago ×1,3)
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(p.u || ""); if (!m) return 0;
  const u = new Date(+m[1], +m[2] - 1, +m[3]), mes = u.getMonth(), f = 1;   // v610: sem ajuste por estação (rotina fixa da loja)
  u.setDate(u.getDate() + Math.max(1, Math.round((Number(p.i) || 7) * f))); return Math.round((u - base) / DIA);
}
async function verificaPlantas() {
  const ch = await caches.open("vm-cfg"), r = await ch.match("vm-plantas.json"); if (!r) return;
  const cfg = await r.json(); if (!cfg || !cfg.on || !cfg.pid || cfg.ultimo === diaKey() || new Date().getHours() < 8) return;
  const rs = await fetch("https://firestore.googleapis.com/v1/projects/" + cfg.pid + "/databases/(default)/documents/sh_cfg/plantas?key=" + encodeURIComponent(cfg.key)); if (!rs.ok) return;
  const base = hoje0(), dev = plLista(await rs.json()).filter(p => p.n || p.e).map(p => [plDiasSw(p, base), p]).filter(x => x[0] <= 0).sort((a, b) => a[0] - b[0]);
  if (!dev.length) return;
  const nome = p => p.n || p.e, itens = dev.slice(0, 4).map(([d, p]) => nome(p) + " — " + (d < 0 ? "atrasada " + (-d) + " dia" + (d < -1 ? "s" : "") : "hoje"));
  await self.registration.showNotification(dev.length === 1 ? "1 planta para regar" : dev.length + " plantas para regar", { body: itens.concat(dev.length > 4 ? ["+ " + (dev.length - 4) + " plantas"] : []).join("\n"), tag: "vm-plantas", icon: "icon-192.png", badge: "icon-192.png", data: { url: "./" } });
  await ch.put("vm-plantas.json", new Response(JSON.stringify({ ...cfg, ultimo: diaKey() }), { headers: { "content-type": "application/json" } }));
}
self.addEventListener("periodicsync", e => { if (e.tag === "vm-plantas") e.waitUntil(verificaPlantas().catch(() => {})); });
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => "focus" in x); return c ? c.focus() : self.clients.openWindow(self.registration.scope); }));
});
