/* menu ⋮: exportar, importar, backup, duplicados, instalar */(function(){
var g=function(i){return document.getElementById(i)},m=g("moreMenu"),bg=g("moreBg");
function fecha(){m.classList.add("hidden");bg.classList.add("hidden")}
function abre(){m.scrollTop=0;m.classList.remove("hidden");bg.classList.remove("hidden")}
function msg(t){var e=g("toast");e.textContent=t;e.classList.remove("hidden");clearTimeout(msg.t);msg.t=setTimeout(function(){e.classList.add("hidden")},7000)}
var h=document.querySelector("header");
if(h&&!g("moreBtn")){var b=document.createElement("button");b.id="moreBtn";b.type="button";b.textContent="⋮";b.setAttribute("aria-label","Mais opções");b.setAttribute("aria-haspopup","menu");h.appendChild(b);
b.onclick=function(){m.classList.contains("hidden")?abre():fecha()};}
bg.onclick=fecha;document.addEventListener("keydown",function(e){if(e.key==="Escape")fecha()});
if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)g("mnInstall").classList.add("hidden");
g("mnCad").onclick=function(){fecha();g("navCadastros").click();window.scrollTo(0,0)};

g("mnInstall").onclick=function(){fecha();var b=g("installBtn");
if(b&&!b.hidden){b.click();return}
if(/iphone|ipad|ipod/i.test(navigator.userAgent)){var h=g("iosHint");if(h){h.classList.remove("hidden");window.scrollTo(0,0)}msg("No iPhone: toque em Compartilhar e depois em Adicionar à Tela de Início.");return}
msg("Para instalar: menu do navegador (⋮) e depois Instalar app ou Adicionar à tela inicial.")};
/* altura do topo (abas + subabas) para os elementos fixos logo abaixo */
var top=document.querySelector(".top");function alt(){document.documentElement.style.setProperty("--top-h",top.offsetHeight+"px")}
alt();if(window.ResizeObserver)new ResizeObserver(alt).observe(top);
})();
/* menu ⋮: tema (claro/escuro; o escuro é sempre preto OLED) */(function(){
var g=function(i){return document.getElementById(i)};
function lab(){var dk=document.documentElement.dataset.tema==="dark",b=g("mnTema");
if(b){var u=b.querySelector(".mi");if(u)u.textContent=dk?"☀️":"🌙";b.lastChild.textContent=dk?"Mudar para tema claro":"Mudar para tema escuro"}}
function clk(id){var m=g("moreMenu"),bg=g("moreBg");if(m)m.classList.add("hidden");if(bg)bg.classList.add("hidden");var e=g(id);if(e)e.click();setTimeout(lab,80)}
var b=g("mnTema");if(b)b.onclick=function(){clk("temaBtn")};
var mb=g("moreBtn");if(mb)mb.addEventListener("click",lab);
lab();setTimeout(lab,500);
})();

/* v569: cabeçalho sempre no tamanho compacto (não muda ao rolar) */
document.body.classList.add("hs");

/* menu ⋮: personalização do visual (padrão, OLED minimal, café & cobre) — por aparelho */(function(){
var g=function(i){return document.getElementById(i)},K="validamais-estilo",H=document.documentElement;
var OP=[["","Padrão","Visual atual, com brilho e cores vivas","linear-gradient(135deg,#3b1d6e,#0d0a1f)"],["oled","1 · OLED minimal","Preto puro, lista limpa com linhas finas","#000"],["cafe","2 · Café & cobre","Marrom-grafite quente com detalhes em cobre","linear-gradient(135deg,#d9946a,#141210 60%)"],["cal","3 · Calendário da semana","Semana no topo, com quantos vencem em cada dia","linear-gradient(135deg,#e6c157 40%,#16171e 40%)"]];
function cur(){return H.dataset.estilo||""}
function set(v){try{if(window.vmLogPerso&&v!==cur())window.vmLogPerso(v);if(v){H.dataset.estilo=v;localStorage.setItem(K,v)}else{delete H.dataset.estilo;localStorage.removeItem(K)}window.dispatchEvent(new Event("vm-estilo"))}catch(e){}}
function abre(){var m=document.createElement("div");m.className="modal";m.style.zIndex=9999;
var vis=(g("list")||{dataset:{}}).dataset.visao==="compacto"?"compacto":"lista";
var modo=document.body.dataset.setor==="FLV"?"":'<h3 class="perso-h">Lista de validades</h3><div class="perso-vis" role="group" aria-label="Modo da lista">'+[["lista","Normal"],["compacto","Compacto"]].map(function(o){return '<button type="button" data-vs="'+o[0]+'"'+(vis===o[0]?' class="on"':'')+'>'+o[1]+'</button>'}).join("")+'</div><h3 class="perso-h">Visual</h3>';
m.innerHTML='<section class="sheet" role="dialog" aria-modal="true" aria-label="Personalização"><div class="sheethead"><h2>🎨 Personalização</h2><button type="button" class="secondary" data-x aria-label="Fechar">✕</button></div><p class="note">Escolha o visual deste aparelho. Os outros usuários não são afetados.</p>'+modo+OP.map(function(o){return '<button type="button" class="perso-op'+(cur()===o[0]?" on":"")+'" data-v="'+o[0]+'"><i style="background:'+o[3]+'"></i><span><b>'+o[1]+'</b><small>'+o[2]+'</small></span><em>'+(cur()===o[0]?"✓":"")+'</em></button>'}).join("")+'</section>';
document.body.appendChild(m);
m.onclick=function(e){if(e.target===m||e.target.closest("[data-x]")){m.remove();return}var v=e.target.closest("[data-vs]");if(v){window.dispatchEvent(new CustomEvent("vm-visao",{detail:v.dataset.vs}));m.querySelectorAll("[data-vs]").forEach(function(x){x.classList.toggle("on",x===v)});return}
var b=e.target.closest(".perso-op");if(!b)return;set(b.dataset.v);m.querySelectorAll(".perso-op").forEach(function(x){var on=x===b;x.classList.toggle("on",on);x.querySelector("em").textContent=on?"✓":""})}}
var b=g("mnOled");if(b){b.lastChild.textContent="Personalização";var u=b.querySelector(".mi");if(u)u.textContent="🎨";b.onclick=function(){var mm=g("moreMenu"),bg=g("moreBg");if(mm)mm.classList.add("hidden");if(bg)bg.classList.add("hidden");abre()}}
})();
