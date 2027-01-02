# CONTEXTO — ValidaMais / controle-validade (leia primeiro)

**Dono/Admin:** Renato (loja). Pedidos curtos em português, muitas vezes com print do celular.
**Como responder:** português, curto, direto. Quantidades simples e arredondadas (principalmente em receitas). Quando ele pedir ideias de visual, mostrar imagens (mockups) antes de aplicar e deixá-lo escolher. Ele costuma pedir reverter coisas — manter versões pequenas e fáceis de desfazer.

**Publicação:** correções pedidas pelo Renato devem ser publicadas direto, sem perguntar (pedido em 01/01/2027). Ideias de visual continuam sendo mostradas antes de aplicar.

## O app
PWA em JavaScript puro (sem framework). Setores: **Perecíveis** (padrão do Admin) e **FLV**; também Pesáveis, Plantas, Doação, Etiquetas, Histórico.
- Código-fonte: `fonte/src` — `js/app.js` (enorme, uma IIFE), `js/menu.js`, `js/tema.js`, `css/app.css` (camadas de `!important` acrescentadas por versão, as últimas vencem), `index.html`, `data/updates.json`, `version.json`.
- Publicado na raiz do repositório: `index.html`, `version.json`, `js/`, `css/`, `sw.js`, `vendor.js` (vendor.js só existe na raiz, não no `dist`).
- Dados: Firestore (coleções como `acessos` para o histórico; `sh_cfg/*` para configurações: `plantas`, `histvis`, `histrel`).
- `NOTAS.md`: uma linha por versão — **fonte da verdade do que já foi feito**.

## Publicar uma versão (rotina)
1. Editar em `fonte/src`. Adicionar item no topo de `fonte/src/data/updates.json` (`{"t":ISO,"itens":["…"]}`; `t` é sobrescrito no `--bump`).
2. `cd fonte && BUILD_DATE=AAAA.MM.DD node tools/build.mjs --bump` (rodar `--bump` **uma vez** por versão; sem `--bump` só reconstrói; `NOMIN=1` desliga a minificação para depurar).
3. Da raiz: copiar `fonte/dist/index.html`, `fonte/dist/version.json`, `fonte/dist/js/*.js` → `js/`, `fonte/dist/css/*.css` → `css/`.
4. Acrescentar linha em `NOTAS.md`. Commit + push (checar `git rev-parse HEAD origin/main`).
5. No celular o app só atualiza quando o usuário abre/aceita "Nova versão disponível".

## Regras de ouro / armadilhas
- A sandbox **não alcança o Firestore** (proxy 403): dados reais e banco não podem ser lidos nem editados daqui. Testar só com dados simulados e dizer isso ao Renato.
- Testes: Playwright (`/opt/pw-browsers/chromium`), servir uma pasta com raiz + arquivos do `dist`, trocar `login:{…}` por `login: null`, simular `window.V` (Firestore). `window.__VM_TESTE` expõe `window.__t` (render, products, setDb…). `store.get/set` gravam JSON.
- `ehRenatoReal()` = é o Renato de verdade (vale também no "Ver como usuário normal"); `PERFIL==="Admin"` deixa de valer nesse modo. Edição do histórico usa `podeEd = ehRenatoReal()`.
- CSS: sempre prefixar `html:root body …` e usar `!important` para ganhar das camadas antigas.
- Conferir variáveis `const` (TDZ) ao mover código dentro de funções grandes.

## Estado atual (v1127)
- Saúde do app: «FLV sem preço» com digitação direta.
- Etiquetas: lista do mais novo ao mais antigo.
- FLV: preço do dia manual com data (`validamais-pvenda`), só nas Etiquetas (o Renato não quer na Doação).
- Inventário: botão «Por CX» na folha do item (caixas × peso).
- Inventário: itens fora da lista entram «com ressalva» (`sh_cfg/inv.x`).
- Etiquetas: foto do produto em FLV e Perecíveis.
- FLV: ícone + «ValidaMais» no topo (`.marca`).
- FLV: atalhos da Doação = 6 grupos fixos (`DGRUPOS`): Maçãs, Cítricos, Tropical, Melões, Legumes, Raízes (sem verduras, o Renato não usa).
- Inventário: tela de 100% e «Criar PDF».
- Inventário: menu do item também troca a foto.
- Inventário: segurar no item = Verificar / Não entra na contagem.
- Inventário, Faltam: compacta, contado fica marcado (opção A escolhida pelo Renato).
- Inventário: «Desfazer» na câmera.
- Inventário: «← Início» tem id `invSair` (`moreBtn` é só o ⋮).
- Inventário: a última etiqueta somada não soma de novo sozinha; «É outra peça, somar».
- Inventário: contador de peças na câmera (confere com as etiquetas na mão).
- Inventário: mostra quantas etiquetas formam a soma.
- Validades: etiqueta «ACABOU/até» mostra só dia/mês.
- Inventário permanece aberto até «← Início».
- Inventário reconhece cód. de balança na etiqueta bipada.
- Inventário mostra cód. de balança (vem do cadastro).
- Fotos guardam `em`, `por`, `tr` (trocada); aparecem na Saúde.
- Perecíveis: cadastro sem leitura de rótulo.
- Inventário: abas Contar, Faltam, Usuários, Resumo.
- Inventário: ✕ remove item da contagem, com lixeira.
- Inventário: uma contagem só, sem prazo, salva com data.
- Inventário: cancelar contagem (início + itens do mês).
- Inventário: toque = contar; segurar na foto = trocar.
- Inventário: foto da internet no item.
- Inventário: apagar contagem por item.
- Inventário: foto por item, compartilhada.
- Inventário: % de cada pessoa nos itens contados.
- Inventário: botão «Começar inventário» com horário.
- Inventário: pesagens separadas, «Não tem», R$/kg na nuvem, Enviar Excel (CSV).
- Inventário: só a lista da salsicharia (109); 3 materiais em UNID; busca vale em qualquer aba.
- Inventário: bip soma +1 (v1048); contagem exibida em KG (v1049).
- Validades: modos Normal/Compacto/Grade; compacto com etiquetas em colunas fixas, foto inteira, vencimento miúdo.
- ⋮ → **Personalização**: Padrão, 1 · OLED minimal, 2 · Café & cobre, 3 · Calendário da semana (chave `validamais-estilo`, `html[data-estilo]`).
- ⋮ → **Histórico** (único): usuários veem só o próprio setor e só os tipos liberados; Admin vê tudo ("visão Admin"), pode escolher o que os usuários veem (⚙️), copiar para colar no chat, editar/apagar linhas (lápis ✏️, inclusive linhas 🚀 de versão publicada). Tipos só-Admin por padrão: `hist`, `modo`, `perso`. Atualização do app de um usuário vira **aviso (toast)** só para o Admin, não entra no histórico.
- Ao bipar: nome do produto em cartão dourado grande (`bipBanner`).
- Fiscal (v954): no formulário de editar/cadastrar (`#cForm.fisopen`) o «Mais códigos» (PLU) abre sozinho (`cFormMostra`) e os botões Salvar/Cancelar ficam abaixo dos campos, com divisória tracejada; o quadro tem borda dourada e margem antes da busca. A regra antiga `#cMais:not([open])+.toolbar{margin-top:-40px}` (FLV/Perecíveis) não vale no Fiscal.
- Fiscal (v955) Etiquetas: sem tamanho/quantidade/marcação de impressão (CSS `body[data-setor="Fiscal"] #tabEtiquetas` + JS `SETOR === FIS`); lista com o mais novo primeiro. No leitor da aba Etiquetas (`openScan("etiqueta")`, fab quando `curTab === "Etiquetas"`) `onCode` tira o quadro do vídeo (`etqFrame`, JPEG até 800 px, ~140 KB no máx.) ANTES do `stopScanner` e `labelPick(p, ean, foto)` grava em `sh_cfg/etqf-<id>` (campo `img`, não `d`, para a busca de fotos `d>="data:"` não puxar) — o item da lista só leva `fo:1` e `id` (lista compartilhada em `sh_cfg/etq-fiscal`). Remover item apaga a foto; «Desfazer» regrava da memória. Toque na miniatura abre `etqFotoVer` (tirar outra / remover). Sem regra nova no Firebase.
- Fiscal (v956): menu ⋮ mostra «Saúde do app» (`#mnSaude`) só para o Admin (regra no fim do app.css; antes escondido na v911).
- Fiscal (v957): em Etiquetas, tocar na linha abre o cartão do produto (`etqAbreCartao` → `cadCodigos`); «Editar» do cartão troca para a aba Cadastros antes de abrir o formulário.
- Fiscal (v958): linha de Etiquetas mostra a foto do PRODUTO (`etqProdFoto`, com 📷 amarelo se há foto da etiqueta); a foto da etiqueta abre pelo botão «Ver foto da etiqueta» no cartão (`cadCodigos(x, li)` → `etqFotoVer`).
- Fiscal (v959): ocorrências. Cartão do produto tem «Relatar problema» (`ocReportar`: tipo, foto opcional, nota) → grava em `sh_cfg/ocorr-fiscal` (campo `i` = {id: {n,e,tp,nt,em,por,st a/r,fo,rEm,rPor}}); foto em `sh_cfg/ocorrf-<id>` (campo `img`). Admin vê no menu ⋮ «Ocorrências (n)» (`ocAbrir`: abertas/todas, ver foto, abrir cartão, resolvida/reabrir, apagar). Sem regra nova no Firebase.
- Fiscal (v960): barra inferior em grade 2 colunas — «Buscar produto» (`#tbDoacao`) ocupa a 1ª linha inteira, grande e dourado; embaixo o leitor (`.fabwrap`, fixo à esquerda) e «Etiquetas» (`#tbEtiquetas`, à direita). `main` ganha 160 px de respiro embaixo. Conferido por captura de tela no Chrome (390x844) com dados simulados. Obs.: `.etqinfo{display:none!important}` (linha ~512) esconde o «Como usar» em todos os setores.
- Fiscal (v961): produto de balança com PLU ≤ 5 dígitos ganha no cartão o campo «Total R$» (`fisPrix`) que gera o UPC-A PRIX completo: 2 + item(5) + centavos(5) + dígito (pesos 3,1,3,1… sobre os 11 primeiros). Conferido com etiqueta real: ABOBORA JAPONESA, item 307, R$ 7,09 → 2 00307 00709 6. O desenho usa `ean13Svg("0"+código)`. O `.fabwrap` some enquanto um cartão/modal do Fiscal está aberto.
- Fiscal (v962): código gerado para o caixa com margem branca de 10 módulos (`ean13Svg(code, q)`) e largura em pixels inteiros por módulo (`ean13Fit`), antes eram 4 módulos de margem e 8,34 px por módulo (borrão). Botão «Tela cheia para o caixa» (`fisCodTela`: fundo branco, wake lock, toque fecha). Etiqueta real 2 01111 02953 3 (QUEIJO ESTRADEIRO, R$ 29,53) confere com a conta. Decodificado com zxing em teste; laser antigo pode não ler tela de celular — o número fica à mostra para digitar.
- Busca (v963): na ordenação dos resultados (`render`, ramo `q && !retView`) o desempate agora é nota → VALIDADE (mais próxima primeiro) → nome. Antes era nota → nome, e lotes de mesmo nome (ex.: dois «Sanduíche Fgo. Temperado») ficavam na ordem de lançamento, mostrando 26/12 antes de 19/12. Erro de digitação («sansuich») dá a mesma nota (30) a todos, por isso o desempate manda. «Últimos lançados» continua ordenando pela hora do lançamento (de propósito).
- Alça amarela (v964, `#scrubAlca`, fim do app.js): arrasto RELATIVO com ganho limitado — `gan = nat <= 4 ? nat : clamp(nat*0.25, 4, 8)` (nat = rolagem total ÷ trilho). Antes a lista ia direto para a posição proporcional ao dedo: com 200 itens eram ~52 px de lista por px de dedo (≈2,5 cartões); agora 8 px (≈16 px de dedo por cartão). Listas curtas seguem naturais. Medido no Chrome com toque simulado; não testado em iPhone real.
- Alça amarela (v965): `nav.js` (troca de aba por deslize) e o puxar-para-atualizar passam a ignorar toques em `#scrubAlca` (antes só `#scrub`, que é invisível e sem toque desde a v746): com o dedo escorregando ≥70 px para o lado o app trocava de aba (Loja→Pesáveis) e voltava o scroll a 0. Alça também só rola depois de 6 px de movimento (zona morta; segurar parado não faz nada), aceita só o dedo que começou o toque (`pidA`) e ignora coordenadas inválidas. Regra: toda nova peça fixa tocável deve entrar na lista `blocked` do nav.js.
- Alça amarela (v966): a alça fica COLADA no dedo durante o arrasto (`alca.style.top = dedo - off`, preso ao trilho) e a lista anda com o ganho calmo (`gan`, ≤ 8 px por px de dedo); ao soltar (`solta`) a alça desliza (`transition: top .3s`) para a posição real da lista (`posAlca`), e `pointerdown` corta a animação. Durante o arrasto a posição da alça NÃO representa a posição na lista. Medido no Chrome: diferença dedo↔alça 0 px; lista 7,9 px por px; sem pulo ao tocar de novo.
- Plantas: cartão com resumo de como regar; padrão do Admin = Perecíveis.
- Fotos: "Tirar fundo" (varinha), Refazer contorno (IA) com contorno manual de reserva.

## Ideias aceitas mas ainda não feitas
- Do estudo do Ronaldo: lançamento rápido em sequência (marca), motivo de retirada com um toque (hoje é sempre "Outro"), "retirar hoje" em lote, desfazer depois de lançar, atalho para alternar Pesáveis/Validades.
- Filtrar por setor a antiga tela "Atividade dos usuários" (hoje o item do menu está oculto; a função `atvAbrir()` ainda existe).
- Outras sugestões visuais: cartão aberto mais leve, fotos padronizadas.
- Problema do Juliano ao lançar: não resolvido.

- v967: fotos de plantas (`sh_cfg/planta-<id>`): `plFotosInicia` mescla com a cópia local `PL_FK`, reenvia à nuvem o que faltar; erros mostram `er.code`.
- v968: `dupOk` (sh_cfg/dup-ok, chave = nomes normalizados ordenados); `dupGroups(todos)` filtra os marcados.
- v969: `data-scok="todos"` marca todos da lista em SCI_OK.
- v970: Saúde: `.shc` cartões, estado em localStorage `validamais-saude-aberto`.
- v971: memCalc lista as 5 maiores chaves; `data-liberar` limpa validamais-atv (+ fotos locais se há nuvem); PL_FK só guarda fotos não confirmadas.
- v972: `#qChips` soma; flag `#quantity.dataset.mexeu` marca que a pessoa já mexeu.
- v973: `.pi-lanc` no cartão (createdAt + `por`).
- v974: `fmF` (filtro ativo), `fmOk(p)` no render, `fmBarra()`, `fmAbrir()`; favoritos `fmFav[SETOR]` em sh_cfg/filtros-fav. Funções/consts do filtro ficam no topo (TDZ no minificado se declarados depois do render).
- v975: logAtv("filtro") via fmLog ao fechar o Filtrar/usar/salvar favorito; tipo «filtro» em histOc (só Admin).
- v976: `fmPergunta` (toque longo 550 ms); `fmF.v`=N dias, `fmF.l`="dN", `fmF.qn`=limite de quantidade.
- v977: `fmOk` compara `dl === Number(v)` (dia exato).
- v978: `fmF.v` = lista "x,0,3,7" (fmVs/fmVsSet).
- v979: Fiscal nunca cria lote (onCode força scanMode cadastro; save() recusa; CSS esconde saveLote/saveNext/manualOpen). Limpeza: Saúde › Fiscal: lotes criados por engano (category Fiscal com validade).
- v980: bloco CSS v960 (grade 2 colunas do Fiscal) removido; vale o layout padrão do tabbar.
- v981: #fcPrc/#fcPeso → #fcTot (round centavos); listener input no bg do cartão (cadCodigos).
- v982: `loteQtd(id,n)` + listeners em #loteInfo (`.ltq`).
- v983: loteLista usa `.lcq` + loteQtd (mesma função da tela de Novo lote).
- v984: #qPlus5 / #qPlus10 no stepper de quantidade.
- v985: `.cq` dentro de .pi-act; listeners de captura em #list (data-cqd / change).
- v986: botões data-lqd=5/10 em .lcq e .ltq.
- v988: `balBanca(w, itens)` + `bqFotos`: slots por regex (BQ_SLOTS); fotos via balFoto(nome do item); círculos `.bqf` no CSS. Prévia de SVGs realistas ficou só no scratchpad (não aplicada).
- v989: fotos dos 6 atalhos sem círculo: `bqFoto` usa `silPronto` (recorte), `<i class="bqf sil|silw">`; `silPatch` troca quando o recorte fica pronto; sem recorte aparece a foto crua com cantos leves.
