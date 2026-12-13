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

/* menu ⋮: visual OLED minimal (lista limpa, preto puro) — liga/desliga por aparelho */(function(){
var g=function(i){return document.getElementById(i)},K="validamais-estilo",H=document.documentElement;
function lab(){var on=H.dataset.estilo==="oled",b=g("mnOled");if(b){var u=b.querySelector(".mi");if(u)u.textContent=on?"🔳":"⬛";b.lastChild.textContent=on?"Voltar ao visual padrão":"Visual OLED minimal"}}
var b=g("mnOled");if(b)b.onclick=function(){var on=H.dataset.estilo==="oled";try{if(on){delete H.dataset.estilo;localStorage.removeItem(K)}else{H.dataset.estilo="oled";localStorage.setItem(K,"oled")}}catch(e){}
var m=g("moreMenu"),bg=g("moreBg");if(m)m.classList.add("hidden");if(bg)bg.classList.add("hidden");lab()};
var mb=g("moreBtn");if(mb)mb.addEventListener("click",lab);lab();setTimeout(lab,500);
})();
