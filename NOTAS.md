# NOTAS DO PROJETO — Valida+

> Leia este arquivo no começo de toda conversa nova. Sem dados pessoais de propósito (o repositório é público).
> Última atualização: 02/01/2027 · versão 1129.
## v1129 — Plantas: zerar datas de rega

- Botão na ficha da planta e no fim da lista (todas), com confirmação e «Desfazer». Marca `zr` para o preenchimento antigo de 25/11 não voltar.
- Testado com dados simulados (sem acesso ao Firebase).

## v1128 (02/01/2027) — códigos na lista «FLV sem preço»
Pedido do Renato (interpretado como essa lista). `pvBarras` desenha EAN-13/UPC-A/EAN-8 válidos; código de balança em letra fina. Testado com dados simulados; leitura com leitor real não testada.

## v1127 (02/01/2027) — Saúde do app: FLV sem preço
Pedido do Renato. Seção em `saudeCalc` (só Admin): produtos do FLV + nomes das etiquetas sem `pvenda`; salva ali (`pvGrava`, publica `flv-cfg` mesmo fora do setor FLV). Testado com dados simulados (sem Firebase).

## v1125 (02/01/2027) — Etiquetas: último em primeiro
Pedido do Renato. Sai a ordem P→M→G; `renderLabels` ordena do mais novo ao mais antigo, e bipar de novo leva o item ao topo. Testado com dados simulados.

## v1124 (02/01/2027) — preço só nas Etiquetas
Pedido do Renato: sai o preço das variedades da Doação. Testado com dados simulados.

## v1123 (02/01/2027) — FLV: preço do dia
Pedido do Renato. `pvLinha`/`pvEditar` (app.js): `validamais-pvenda` = {nome: {p, d}}, sincroniza por `sh_cfg/flv-cfg` (só o Admin publica); p=0 apaga. Aparece nas variedades da Doação e na lista de Etiquetas; não entra em cálculo de peso. Testado com dados simulados (sem Firebase).

## v1122 (02/01/2027) — «Por CX» (caixa fechada)
Pedido do Renato. `invCxForm`/`invCxCalc`: uma linha por peso de caixa (caixas × peso), Loja ou Estoque; cada linha vira uma pesagem com `raw` «2 cx × 20 KG». Testado com dados simulados (2×20 + 1×18,5 = 58,5 KG).

## v1121 (02/01/2027) — item selecionado visível
Pedido do Renato. `invMarcaSel` (chamada por `invFolha`): selo + foto na folha e cartão `.sel` rolado para a vista. Testado com dados simulados (sem Firebase).

## v1120 (02/01/2027) — fora da lista, com ressalva
Pedido do Renato. Botão no aviso FORA DA LISTA; dados em `sh_cfg/inv.x` (`invXtra*`). Separado do total e do progresso; entra em Contar, Resumo, PDF, Excel, Copiar e arquivo; «Cancelar contagem» apaga. Testado com dados simulados (sem Firebase).

## v1119 (02/01/2027) — pedido do preço do KG bem claro
Pedido do Renato. `.invpk` na folha do inventário, com `INV_ETQ_IMG` (recorte da foto que ele mandou, R$/kg marcado). Testado com dados simulados (total 60,04 ÷ 76,98 = 0,78 kg).

## v1118 (02/01/2027) — teste de preço fixo desligado
No aparelho o peso saiu errado (peso = total ÷ R$/kg). `INV_PRECO_TESTE = 0`.

## v1117 (02/01/2027) — TESTE: R$ 69,98/kg no inventário
Pedido do Renato. `INV_PRECO_TESTE = 69.98` (app.js) vale para etiquetas que trazem só o total; preços salvos não são lidos nem gravados. Para desligar: `INV_PRECO_TESTE = 0`. Pesos somados no teste ficam na contagem até serem apagados. Testado com dados simulados (R$ 10,00 → 0,143 kg).

## v1116 (02/01/2027) — fotos nas Etiquetas
`etqFoto` agora vale também em Perecíveis (só foto do nome exato); `fotoIcones` e `tab("Etiquetas")` repintam a lista (antes, foto que chegava depois do 1º desenho não aparecia). Testado com dados simulados (sem Firebase).

## v1115 (02/01/2027) — FLV: marca no topo
Pedido do usuário: `header.topline .marca` (ícone + «ValidaMais»), só com `data-setor=FLV`, alinhada ao ⋮; muda a decisão da v925 só no FLV. Testado com dados simulados.

## v1114 (02/01/2027) — «voltar» legível nos atalhos
`.dt6 .dback`: a cor clara com `!important` vencia o texto escuro sobre o dourado. Testado com dados simulados.

## v1113 (02/01/2027) — FLV: atalhos sem Verduras
Pedido do usuário. Sai Verduras; Legumes (tomate, pimentão, pepino, abobrinha…) separa de Raízes (batata, cebola, alho, cenoura, mandioca…). Marca de atalho editado agora é `g:7`. Testado com dados simulados (sem Firebase).

## v1112 (02/01/2027) — FLV: atalhos da Doação em 6 grupos
Pedido do usuário. `DGRUPOS`/`dGrupos` (app.js): Maçãs (com peras, uvas, frutas pequenas), Cítricos, Tropical, Melões, Legumes (com tomate), Verduras, pelo começo do nome. Atalhos editados antes deixam de valer no FLV; editar continua funcionando (itens salvos levam `g:6`). Nome fora das regras só aparece na busca. Testado com dados simulados (sem Firebase). v1104–v1111 foram publicadas por outra sessão (ver `git log`).

## v1103 (01/01/2027)
- Inventário: `invFesta` (confete e tela ao passar de «falta» para zero) e `invPdf` (jsPDF + autoTable, também no Resumo). Testado no Chrome com dados simulados; compartilhamento nativo não testado; sem acesso ao Firebase.

## v1102 (01/01/2027)
- Inventário: «Trocar foto (não condiz)» no menu de segurar o item (abre `invFotoMenu`). Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1101 (01/01/2027)
- Inventário: segurar no item (fora da foto) abre `invItemMenu`: Verificar (`sh_cfg/inv.ver`, marca `.invex`) ou Não entra na contagem (`invTiraItem`). Segurar na foto continua trocando a foto. Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1100 (01/01/2027)
- Inventário, aba Faltam: `invLinha` (linha compacta); lista todos os itens ativos, contado com `.feito` (cinza, riscado, ✓). Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1099 (01/01/2027)
- Inventário: `#invUndo` na câmera (desfaz o último lançamento; a etiqueta desfeita não volta sozinha enquanto estiver na frente, `invPula`). Testado no Chrome com leituras simuladas, sem câmera real; sem acesso ao Firebase.

## v1098 (01/01/2027)
- App aberto direto no inventário não criava o ⋮: o «← Início» usava o mesmo id `moreBtn` (agora `invSair`). Reproduzido e testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1097 (01/01/2027)
- Inventário: bug grave: `invPausa` zerava o anti-repetição e a mesma etiqueta na câmera somava de novo a cada reabertura. Agora `invSomado` bloqueia a última etiqueta somada até outra ser lida; botão «É outra peça, somar» (`#invOutra`). Reproduzido e testado no Chrome com leituras simuladas, sem câmera real; sem acesso ao Firebase.

## v1096 (01/01/2027)
- Inventário: contador grande na câmera (`#invConta`, `invContaPaint`): peças e soma do último item somado, por área. Testado no Chrome com bips simulados, sem câmera real; sem acesso ao Firebase.

## v1095 (01/01/2027)
- Inventário: contagem de etiquetas (`invEtqN`, Loja/Estoque) no aviso do bip, na folha de pesar, no cartão e na edição. Não conta caixa nem valor digitado no cartão.
- Corrigido `code is not defined` em «Somar e bipar próximo» (agora `invLido`). Testado no Chrome com bips simulados; sem acesso ao Firebase.

## v1094 (01/01/2027)
- Validades: etiqueta «ACABOU/até» sem o ano e «ACABOU» menor, para não cortar no cartão. Testado no Chrome com produtos simulados; sem acesso ao Firebase.
- v1079 a v1093: ver `updates.json` (não registradas aqui).

## v1078 (31/12/2026)
- Inventário: fica aberto (validamais-inv-aberto) até tocar em «← Início»; reabre ao recarregar; botão voltar do celular não sai. Botão «← Voltar ao inventário» na câmera. Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1077 (31/12/2026)
- Inventário: etiqueta de balança bipada é reconhecida pelo cód. de balança do cadastro (completo, número do item ou sem o último dígito, se único). Testado com etiquetas simuladas; sem acesso ao Firebase.

## v1076 (31/12/2026)
- Inventário: mostra o cód. de balança do cadastro (cartão, folha de contagem e busca). Sem cadastro, não mostra.
- Saúde: cartão continua aberto quando a contagem no título muda (trocar foto não perde o lugar). Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1075 (31/12/2026)
- Cadastros: salvar ou cancelar a edição volta ao mesmo ponto da lista (`cadGuardaPos`/`cadVoltaPos`). Testado no Chrome com 30 produtos simulados; sem acesso ao Firebase.

## v1074 (31/12/2026)
- Saúde: só mostra foto TROCADA (seção «Fotos trocadas»; nada se não houve troca). Testado com dados simulados; sem acesso ao Firebase.

## v1073 (31/12/2026)
- Saúde do app: data/autor da foto e se foi trocada (campo `tr` no documento da foto, a partir desta versão); seção «Fotos: quando foram salvas» (30 mais recentes, Perecíveis e FLV) e data na lista «sem recorte». Testado com dados simulados; sem acesso ao Firebase.

## v1072 (31/12/2026)
- Lista «foto sem recorte»: tocar na foto amplia. Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1071 (31/12/2026)
- Cadastro: tocar na foto (ao editar) amplia. Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1070 (31/12/2026)
- Perecíveis: cadastro sem leitura de rótulo (OCR); nome digitado. Foto e leitura do código de barras na foto continuam; FLV sem mudança. Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1069 (29/12/2026)
- Inventário: valor acima de 50 KG ou 100 UNID pede confirmação (bip, etiqueta e edição; `invConfere`). Testado com dados simulados; sem acesso ao Firebase.

## v1068 (29/12/2026)
- Inventário: confirmação «Tem certeza disso?» antes de tirar item (✕ em Faltam). Testado com dados simulados; sem acesso ao Firebase.

## v1067 (29/12/2026)
- Inventário: ✕ em Faltam tira o item da contagem (Lixeira); ✕ em Contar apaga só a contagem, com confirmação (`invZerar`). Testado com dados simulados; sem acesso ao Firebase.

## v1066 (29/12/2026)
- Inventário: barra da aba Usuários simples (8 px, cor única, sem animação). Testado com dados simulados; sem acesso ao Firebase.

## v1065 (29/12/2026)
- Inventário: aba «Inventariantes» renomeada para «Usuários», sem medalhas. Testado com dados simulados; sem acesso ao Firebase.

## v1064 (29/12/2026)
- Inventário: aba «Contados» virou «Inventariantes» (`invPartes`/`invPessoas`: posição, %, barra animada, itens de cada um). Testado com dados simulados; sem acesso ao Firebase.

## v1063 (29/12/2026)
- Inventário: Lixeira saiu do topo e ficou pequena no fim do Resumo. Testado com dados simulados; sem acesso ao Firebase.

## v1062 (29/12/2026)
- Inventário: ✕ «não precisa contar» (`sh_cfg/inv.rm`), barra «Desfazer» e «Lixeira» (2 dias ou até salvar; depois fica fora até a nova contagem, que traz todos de volta; bipar também traz). Testado com dados simulados; sem acesso ao Firebase.

## v1061 (29/12/2026)
- Inventário: uma contagem só, sem prazo (chave fixa «2026-12», preserva o que já foi contado; fim da virada do mês). «Salvar contagem» grava data e nome para todos (`ini.fim/fimPor`); depois vira «Nova contagem» (apaga a anterior). Datas vão no CSV. Testado com dados simulados; sem acesso ao Firebase.

## v1060 (29/12/2026)
- Inventário: «Cancelar contagem» no topo (confirma; apaga início e contagens do mês para todos; fotos e R$/kg ficam); substitui «Apagar início». Testado com dados simulados; sem acesso ao Firebase.

## v1059 (29/12/2026)
- Inventário: tocar no produto/foto abre a contagem (campo da área já em foco, Salvar em destaque); foto só muda segurando 500 ms (`invSegurar`, `invFotoMenu`). Testado com dados simulados e mouse; sem teste de toque no celular e sem acesso ao Firebase.

## v1058 (29/12/2026)
- Inventário: removido «Desfazer último» (item e Resumo). Testado com dados simulados; sem acesso ao Firebase.

## v1057 (29/12/2026)
- Inventário: «Da internet» no item (reusa `fotoNetPicker`; nome sem abreviações). Testado com respostas simuladas; sem acesso ao Firebase.

## v1056 (29/12/2026)
- Inventário: «Apagar contagem» no item contado (volta para Faltam; desfaz no Resumo). Testado com dados simulados; sem acesso ao Firebase.

## v1055 (29/12/2026)
- Inventário: foto por item (`sh_cfg/invf-<item>`, marcas em `sh_cfg/inv.fo`; câmera ou galeria; trocar/remover no item). Testado com dados simulados; sem acesso ao Firebase.

## v1054 (29/12/2026)
- Inventário: abaixo da barra, nome e % dos itens contados por pessoa (`invQuemPaint`; duas pessoas no item = meio cada). Testado com dados simulados; sem acesso ao Firebase.

## v1053 (29/12/2026)
- Inventário: botão «Começar inventário» grava início (`sh_cfg/inv.ini[mês]`), aparece para todos e vai no CSV; «Apagar início» no Resumo. Testado com dados simulados; sem acesso ao Firebase.
- Preferência do Renato: publicar direto, sem mandar imagens.

## v1052 (29/12/2026)
- Inventário: item não contado não tem mais o selo «FALTA» (atropelava o nome). Testado com dados simulados; sem acesso ao Firebase.

## v1051 (29/12/2026)
- Inventário: bip pede o peso (fim do +1 e +1/-1); pesagens separadas em `ls.{l,e}` com ✕; «Não tem» (zera) na aba Faltam e no item; R$/kg compartilhado em `sh_cfg/inv.pr`; «Enviar Excel» (CSV com `;`, ordem do formulário). Testado com dados simulados, sem câmera; sem acesso ao Firebase.
- Pendente (sugestão 1): a contagem troca sozinha na virada do mês (`invMesK`).

## v1050 (29/12/2026)
- Inventário: 135258, 132092 e 137303 em UNID (`INV_UNID`); totais do Resumo só em KG; planilha com coluna «Medida»; busca em qualquer aba (inclusive Resumo) procura na lista inteira. Testado com dados simulados; sem acesso ao Firebase.

## v1049 (29/12/2026)
- Inventário em KG: selo do cartão «KG» (era «TOTAL»), folha de contagem/bip e campos Loja/Estoque em KG. Resumo e planilha mantêm os totais. Dica «deslize para retirar» não abre por cima do Inventário. Testado no Chrome com dados simulados; sem acesso ao Firebase.

## v1048 (29/12/2026)
- Inventário: bip soma +1, +1/-1, desfazer, contagem separada Loja/Estoque com nome de quem contou, lista atualizada.

## v1047 (28/12/2026)
- Inventário, aba Contar: mostra só o que já foi contado (último em cima); com texto na busca mostra qualquer item para contar. A lista completa de pendentes fica em Faltam.

## v1046 (28/12/2026)
- Inventário: barra de progresso (%), cada item mostra «por Fulano · hora» em letra fina (campos `p` e `t` em `sh_cfg/inv`), e ficha «● N contando» com os nomes de quem está na aba agora (campo `invAt` no documento do aparelho em `devices`, batimento de 30 s; vale 90 s). Contagem já era simultânea pelo `onSnapshot` de `sh_cfg/inv`. «Copiar para planilha» ganhou a coluna «Contado por».

## v1045 (28/12/2026)
- Inventário com o visual da tela inicial: busca no topo, cartões `.pitem` (verde = contado, cinza = falta), barra de baixo própria (`.invtabs`) com abas Contar / Faltam / Contados / Resumo e o botão de bipar no meio. Toque no cartão abre Loja/Estoque (`invEditar`). Resumo: totais, copiar para planilha, marcar como feito. Usa ids repetidos de propósito (`#list`, `#search`, `#fab`, `#moreBtn`) só para herdar o CSS; os eventos ficam no `#invV`.

## v1044 (28/12/2026)
- Inventário: etiqueta de balança (código traz o PREÇO, não o peso) → peso = total ÷ R$/kg digitado (guardado por item em `validamais-inv-preco`), soma na coluna Loja/Estoque (`invEtq`, `invEtqCalc`).

## v1043 (28/12/2026)
- Inventário: botão «Bipar produto» (scanMode `inv`), escolha Loja/Estoque (`invCol`), `invAchar` acha o item por número do item, EAN ou cadastro (EAN/balança → código interno `codigo_doacao`, ou mesmo nome). Folha `#invF` para digitar a quantidade; item fora da lista avisa. Falta: somar peso da etiqueta de balança (depende de a etiqueta trazer peso).

## v1042 (28/12/2026)
- Perecíveis › Inventário: lista do formulário «Estoque salsicharia» (109 itens, `INV_ITENS` no app.js) com Loja + Estoque = Total, busca, filtro «só os que faltam», copiar para planilha. Contagem por mês em `validamais-inv-cont` e na nuvem `sh_cfg/inv` (regra precisa permitir).

## v1041 (28/12/2026)
- Perecíveis: item **Inventário** no menu ⋮ (balanço mensal). Tela inicial com mês atual e botão «Marcar como feito» (guardado no aparelho, `validamais-inv-feitos`). Tópico em construção.

## v1040 (28/12/2026)
- Cadastros (`row0`): `codTxt` gera `.ccodes`, linha própria no fim do cartão com 3 colunas fixas Completo · Balança (`pluSem`) · Interno, «—» quando falta, sem vermelho; some se não há PLU nem interno.

## v1039 (28/12/2026)
- Cadastros (`row0`): sob o nome só os códigos (`codTxt`, cada um em `.cdn` sem quebrar palavra); removidos o texto de código repetido, o botão «Resolver código repetido» e a linha do autor (Admin). Repetido virou botão ⚠ (`.cdupb`, mesmo `data-cres`).

## v1038 (28/12/2026)
- Cadastros: miniatura usa `icoHtml` (foto/ícone/câmera vazia) e `fotoIcones()` agora repinta `cadPaint()` também com `curTab==="Cadastros"` (antes só no Fiscal), então as fotos que chegam da nuvem depois aparecem. Não repinta com campo em foco.

## v1037 (28/12/2026)
- Cadastros (não-Fiscal): `#cForm` recolhido (`.cmin`) mostrando só o botão dourado «Novo cadastro»; `cadForm(abrir)` abre ao tocar no título, ao editar (`cadEdit`) e ao ler código (`cadScan`); `cadReset` recolhe (após salvar/cancelar). Fiscal inalterado.

## v1036 (28/12/2026)
- Produtos cadastrados: o EAN não aparece mais na lista (`codTxt` vazio quando não há balança/interno); a busca ainda acha por EAN.

## v1035 (28/12/2026)
- Produtos cadastrados (`row0`, Admin/FLV/Perecíveis): miniatura (foto ou ícone) + nome; com código de balança/interno mostra só «Balança N · Interno N» (função `codTxt`), sem EAN; sem eles mostra o EAN. Teste simulado.

## v1034 (27/12/2026)
- Admin (`ehRenato()`): botão `#excluirProd` no formulário de edição de produto de Perecíveis; apaga todos os registros iguais (nome+PLU+interno+EAN), com confirmação e «Desfazer»; registra `logAtv("excluiu")`. Outros usuários não veem o botão. Regra do Firestore `products` precisa permitir delete (já é usada por `remover`).

## v1033 (27/12/2026)
- Pesáveis: `pesaveis()` agrupa por nome+PLU+interno+EAN, então produto com vários lotes/validades aparece uma vez (antes uma linha por lote). «Não é pesável» em qualquer lote tira o grupo todo. Mantém o registro que tem foto.

## v1032 (27/12/2026)
- Pesáveis: contagem `#pesInfo` («N pesáveis / X de Y») escondida (atrapalhava a busca); `#pesLista` com margem de 38px abaixo da barra e 18px entre as linhas Mais consultados / Por nome.

## v1031 (27/12/2026)
- Pesáveis: painel de sugestões da busca desligado (`pesSugRender` retorna escondendo `#pesSug`); ao digitar só aparecem os produtos. Código das sugestões fica no arquivo, inativo.

## v1030 (27/12/2026)
- Dica de primeira vez nos Pesáveis (Perecíveis): balão `#dicaLupa` com seta para a bolha da lupa; «OK» grava `validamais-dica-lupa=1` no aparelho e não volta (`dicaLupa()` chamada em `tab()`). Para rever: apagar essa chave do localStorage.

## v1029 (27/12/2026)
- Pesáveis: sugestões da busca (`pesSugRender`) refeitas — nada ao tocar; só ao digitar, lista curta (até 4) de buscas parecidas (histórico, globais e PES_SUG0) em linhas simples (`.pslin`), no fluxo da página (não cobre os resultados). Removidos chips grandes com × e «limpar» (funções de apagar histórico ficam no código, sem UI). Opção 4 escolhida pelo usuário.

## v1028 (27/12/2026)
- Menu ⋮ (só Perecíveis): item `#mnPesNovo` «Cadastrar pesável» (vai à aba Pesáveis e aciona `#pesNovo`, escondido).

## v1027 (27/12/2026)
- Pesáveis: botões «Bipar etiqueta» e «Cadastrar pesável» escondidos (`#pesTools`, handlers mantidos); sugestões `#pesSug` agora `absolute` logo abaixo da barra (antes `fixed` e cobria a barra grande); bolha com lupa grossa (o usuário trocou a balança pela lupa). Cadastrar pesável fica sem atalho na aba — avisar o usuário.

## v1026 (27/12/2026)
- Pesáveis (Perecíveis): busca grande (58px) dentro da página (não mais fixa no cabeçalho) e bolha `#pesBolha` com ícone de balança no canto direito, acima das abas (visível só com `body.tab-pes` + setor Perecíveis); toque rola ao topo e foca a busca. Escolhido pelo usuário: ícone 2 (balança).

## v1025 (27/12/2026)
- Pesáveis (Perecíveis): só duas linhas recolhíveis no alto — «Mais consultados» e «Por nome» (`data-g="★nomes"`, abre a lista de nomes Bacon/Queijo/Outros, cada um ainda recolhe). Ambas começam recolhidas. Busca digitada segue com lista direta.

## v1024 (27/12/2026)
- Pesáveis (Perecíveis): «Mais consultados» virou grupo recolhível (`data-g="★top"` em `pesAb`), começa recolhido como os outros grupos.

## v1023 (27/12/2026)
- Perecíveis > Pesáveis (`linha` em app.js): código de balança grande/fino à direita via `pluSem` (sem o último dígito, exceto queijo minas frescal), «Completo» e «Interno» pequenos no meio, sem vermelho (`.pesub`). Só a aba Pesáveis; Etiquetas/Cadastros de Perecíveis e FLV seguem com o dígito vermelho (`pluH`). Teste simulado.

## v1022 (27/12/2026)
- Fiscal (opção D): código de balança grande, dourado e fino (sem último dígito, `pluBase`); abaixo, pequenos: «Completo» (com o último dígito, sem cor, só se for diferente) e «Interno». Função `fisSub`, usada na lista (`rowF`) e no cartão (`cadCodigos`). Interno antes só aparecia na lista para Perecíveis; mantido. Teste simulado.

## v1021 (27/12/2026)
- Correção da v1020: o chip CÓD. BALANÇA do cartão do Fiscal agora usa de fato `pluBase` (sem o último dígito e sem cor); a v1020 só tinha tirado a cor.

## v1020 (27/12/2026)
- Fiscal: cartão do produto (chip CÓD. BALANÇA) ainda usava `ultVm` (último dígito vermelho); agora mostra `pluBase` sem cor. Teste só de build.

## v1019 (25/12/2026)
- Fiscal: tópicos da aba Etiquetas saíram da Busca e aparecem na própria aba Etiquetas quando a lista está vazia (`fisHomeHtml(all, "etq")`, `fisHomeDesenha` em `renderLabels`). Busca fica só com tópicos da busca.

## v1018 (25/12/2026)
- Fiscal: tópicos da tela principal separados em «Na aba Buscar produto» e «Na aba Etiquetas» (guardar etiqueta com foto, ver foto). Aviso «Funciona ao vivo»: lista de etiquetas/fotos compartilhada entre fiscais; ocorrências chegam na hora ao setor responsável. Texto «Tudo é simultâneo» removido (confuso).

## v1017 (25/12/2026)
- Fiscal: busca vazia mostra tópicos de leitura fácil (`fisHomeHtml`): buscar, bipar, ver cadastro, gerar etiqueta, ocorrência (setor avisado na hora), cadastrar, aviso «Tudo é simultâneo» e contagem FLV/Perecíveis/Outros em linha pequena. Só leitura; some ao pesquisar. Teste com dados simulados.

## v1016 (25/12/2026)
- Tela de bipar (câmera): removida a linha vermelha (`#reader::before`) e câmera maior (`max-height:68dvh`). Só CSS; câmera não testável sem aparelho. Opção «A» escolhida pelo usuário.

## v1015 (25/12/2026)
- Fiscal: o bloco de botões da v1014 saiu (usuário não gostou). Busca vazia agora mostra só informativo «Cadastros no app» (contagem FLV / Perecíveis / Outros setores, `fisHomeHtml(all)`), somente leitura, some ao pesquisar. Aba Etiquetas volta ao original. Perecíveis = salsicharia (sem carne). Teste com dados simulados.

## v1014 (25/12/2026)
- Fiscal: espaço vazio da Busca (`cLista` sem pesquisa) e da aba Etiquetas (lista vazia) ganha `.fishome`: 4 atalhos (Bipar, Buscar, Ocorrência, Etiqueta) + «Vistos por último» (`validamais-fis-vistos`, até 4, gravado em `cadCodigos`). Fiscal não cuida de validade, então nada de vencimento. Funções `fisHomeHtml`/`fisHomeDesenha`. Teste com dados simulados.

## v1013 (25/12/2026)
- Ranking (v1001) removido a pedido: função `rankAbrir`, botão `#mnRank` e handler. Histórico segue igual. CSS `.rk*` ficou (o filtro Semana das ocorrências reaproveita `rkh4`).

## v1012 (24/12/2026)
- Fiscal: bipar etiqueta de balança (código começa com 2) abre o cartão do produto pelo PLU (`pluIgual`) em `cadScan`; se não achar, avisa e pesquisa pelo código. Antes só preenchia o campo PLU escondido. Teste só com build (dados simulados).

## v1011 (2026-12-24)
- `pluBase` e `pluH` só tiram o último dígito no setor Fiscal (`SETOR === FIS`); FLV e Perecíveis voltam ao código completo com o último dígito em vermelho (aba Etiquetas pede esse número). Exceção queijo minas frescal segue completo no Fiscal.

## v1010 (2026-12-24)
- PLU sem vermelho: `pluH(v, nome)` agora devolve texto normal via `pluBase` (sem o último dígito; queijo minas frescal completo) em cadastros, Fiscal, Pesáveis, Saúde; cartão do Fiscal idem. Dados do cadastro continuam completos (o campo de edição mostra o PLU inteiro). Reverter: `PLU_SEM_VM = false` + `pluH` antigo.

## v1009 (2026-12-24)
- Código de balança sem o último dígito (o vermelho) ao gerar etiquetas: `pluBase(plu, nome)` em `labelCode` (aba Etiquetas) e `fisPrix` (etiqueta de balança do Fiscal); exceção queijo minas frescal (`pluExc`). Leitura de etiqueta usa `pluIgual` (aceita o código completo ou sem o dígito). Dados NÃO foram alterados: o cadastro mantém o PLU completo e o vermelho continua na tela. Para desfazer: `PLU_SEM_VM = false`.

## v1008 (2026-12-24)
- Busca do Cadastros/Fiscal (`#cBusca`) dentro de `.cbwrap` sticky (top 64px), botão ✕ `#cBuscaX` limpa, foca e rola ao topo; foco seleciona o texto; ✕ nativo do navegador escondido.

## v1007 (2026-12-24)
- Fiscal: removida a legenda «o mais comum» do botão Preço divergente.

## v1006 (2026-12-24)
- Cartão aberto (Perecíveis): removido o campo `.cq` «Quantidade» (duplicava o número ao lado da foto). Quantidade se edita na janela dos lotes.

## v1005 (2026-12-24)
- Ocorrências do Fiscal chegam ao setor: tipos preco/venc(GRAVE)/etr/psem + campo `sa` (FLV ou Perecíveis), `pg`/`pc` opcionais; `ocLista` filtra por setor (Admin e Fiscal veem tudo); vencido sempre no topo, atrasa após 30 min; botão de resolver por tipo (`OC_OK`); filtro 📊 Semana; bolinha vermelha (`body.ocab`). Mesmo doc `sh_cfg/ocorr-fiscal` e fotos `sh_cfg/ocorrf-ID`. Antigos tipos mantidos para registros velhos. `__t.ocReportar` exposto só em teste.

## v1004 (2026-12-24)
- Plantas: com dias para regar > 0 o cartão usa a classe `plneu` (cinza, sem cor, badge discreto) em vez de `plPrCls`; atrasada/hoje continuam coloridas.

## v1003 (2026-12-24)
- Etiquetas: código `.ccode` volta grande (27px, branco), nome menor, cápsula da quantidade pequena (CSS v1003). Substitui o código pequeno da v1002.

## v1002 (2026-12-24)
- Etiquetas: `.cqty` virou cápsula «× N etiqueta(s)» (spans `cq-x`, `cq-n`, `cq-l`); código `.ccode` menor e apagado, nome `.cname` em destaque (CSS v1002 no fim do app.css).

## v1001 (2026-12-23)
- Ranking saiu do Histórico: tela própria `rankAbrir()` (menu ⋮ `#mnRank`, visível para todos). Setor (chips FLV/Perecíveis/Fiscal) x período (semana, passada, 30 dias); KPIs, dia e hora de pico, gráficos por dia/hora, ranking completo, tipos de ação. Lê até 2500 registros de `acessos` (um onSnapshot, cancelado ao fechar). Exclui Admin/Renato.

## v1000 (2026-12-23)
- Piscar do cartão refeito: camada `.pisca-ov` (i dentro do `.pitem`) com animação `vm-pisca-ov` 3x, criada 750 ms depois da rolagem, procurando o cartão de novo. Substitui a classe `pisca3` da v999 (CSS do cartão a anulava).

## v999 (2026-12-23)
- `loteAbre`: cartão do lote pisca 3x (classe `pisca3`, keyframes `vm-pisca3`) depois do scroll.

## v998 (2026-12-23)
- Janela dos lotes: tocar na quantidade abre o teclado numérico direto (campo + OK, Enter salva). Removidos −/＋ e o segurar.

## v997 (2026-12-23)
- Segurar −/＋ (lotes) no celular: removida a checagem `:active` (não vale no toque), contextmenu do botão bloqueado, touch-action:none. Testado com toque emulado.

## v996 (2026-12-23)
- Cartão aberto: `.cq` sem botões, só o campo de quantidade. Janela dos lotes: segurar −/＋ acelera em degraus (5, 10, 25, 50) com intervalo caindo de 260 para 70 ms.

## v995 (2026-12-23)
- Correção: repetição ao segurar −/＋ nos lotes podia ficar presa (soltar fora, toque cancelado). Agora para em pointerup/cancel/touchend/scroll/blur e confere `:active` e se a janela ainda existe.

## v994 (2026-12-23)
- Janela dos lotes: sem arrastar. Toque em `.lc-qt` abre editor `.lcq` («− input + OK»); segurar −/+ repete de 5 em 5 (10 após ~2 s). Removidos −10/−5/＋5/＋10 só desta janela.

## v993 (2026-12-23) (arrastar, substituído pela v994)
- Janela dos lotes limpa: `.lcq` escondido (abre com `.lcw.open`); número `.lc-qt` arrastável (pointer events, curva (dx/16)^1.5, grava no soltar via `loteQtd`); toque no número ou segurar 520 ms abre teclado e −10…＋10. Cartão aberto e Novo lote seguem como antes.

## v992 (2026-12-22)
- Ranking da semana (`#atvRank`, dentro de `atvAbrir`/`desenha`): top 5 por setor atual, visível para todos; conta cadastrou, editou, retirou, devolveu, removeu, doação, etiqueta, oferta, foto, importou; exclui Admin/Renato; segunda a domingo + «Passada»; leitura do histórico agora 800 docs para todos.

## v991 (2026-12-22)
- Perecíveis: −5 e −10 nos lotes (`data-lqd`/`data-cqd` negativos) na janela dos lotes, cartão aberto e Novo lote; botões compactos no CSS v991.

## v990 (2026-12-22)
- FLV: «voltar» dos atalhos (`.dt6 .dback`) dourado e sólido, sticky por cima dos itens.

## v989 (2026-12-22)
- FLV: fotos dos 6 atalhos sem círculo em volta (recorte via silPronto; classes sil/silw em `.bqf`).

## v931 (2026-12-18)
- Fiscal: `#cadVoltar` (seta «Voltar» fixa no topo) escondido — no Fiscal a tela principal já é Cadastros e não há tela anterior para voltar (o botão levava à aba Loja).
- Nos demais setores o «Voltar» do topo de Cadastros continua igual.

## v930 (2026-12-18)
- Fiscal ganha a mesma barra inferior do FLV/Perecíveis: «Buscar produto» | leitor de código de barras | «Cadastros».
- `pintaSetor()` relabela `#tbDoacao` (ícone de lupa) no Fiscal; `#fab` volta a aparecer e já abre `openScan("fiscal")`.
- «Buscar produto» zera `fisTodos`, vai para Cadastros e foca `#cBusca`; «Cadastros» liga `fisTodos` e mostra todos os cadastros.
- CSS: removida a regra que escondia `.tabbar` inteira no Fiscal; visíveis só as duas abas, com `margin-left:68px` na direita para centralizar o leitor.

## v929 (2026-12-17)
- Causa do «layout do setor anterior» ao trocar de setor no Admin encontrada: `fisPlLoad()` chamava `V.getDoc()`, que `vendor.js` não exporta. A exceção ocorria dentro de `cadPaint()` na troca para Fiscal, antes de `tab(tabInicial())`, deixando a aba antiga na tela.
- `fisPlLoad()` agora lê `sh_cfg/plantas` com `V.onSnapshot()` e cancela a escuta na primeira resposta — API realmente disponível no `window.V`.
- Validado localmente com Admin/Renato/FLV: ⋮ → Fiscal agora mostra `#fisHead` e `#tabCadastros`, esconde `#tabDoacao`, com `body.dataset.setor="Fiscal"`, sem erro de `getDoc`.

## v928 (2026-12-17)
- Corrigido o layout ao trocar de setor no Admin: `PERFIL_REAL` (Admin) deixa de ser confundido com o perfil simulado; `SETOR`, `body.dataset.setor/perfil` e `adm-on` são sincronizados e a tela é repintada depois da troca de aba.
- «Ver como usuário normal» agora guarda o setor atual (inclusive Fiscal), em vez de cair no FLV; trocar de setor sai do modo simulado.
- `perfilEscolher()` limpa `validamais-ver-como` e o setor salvo de Admin quando o aparelho vira outro perfil.
- Últimos rótulos visíveis de código «Doação» viraram «Interno»/«INTERNO» (campos `codigo_doacao` mantidos).

## v925 (2026-12-17)
- UI: "código de doação" renomeado para "código interno" em todos os lugares (campo `codigo_doacao` mantido).
- Topo: removida a marca/ícone Valida+ do cabeçalho; app começa nas abas (header só aparece para admin/online).

## O que é
App PWA de controle de validade de loja. JavaScript puro + Firebase Firestore, publicado no GitHub Pages
(`rdouradovisciano-cyber/controle-validade`). Setores: FLV, Perecíveis, KÓRIN, Fiscal de loja. Perfis do aparelho: FLV, Perecíveis, Fiscal, Admin.

## Onde fica o quê
- Código-fonte: `fonte/src/` (principal: `fonte/src/js/app.js`, uma IIFE grande; `fonte/src/index.html`; `fonte/src/css/app.css`; `fonte/src/js/menu.js`).
- Avisos de versão: `fonte/src/data/updates.json` — **toda versão ganha um item novo no começo** (`{"t": ISO, "itens": [...]}`).
- Site publicado = raiz do repositório (`index.html`, `js/`, `css/`, `version.json`, `ocr/`); cópia do fonte em `fonte/src` e testes em `fonte/tools`.
- Leitor de texto das fotos (OCR): Tesseract.js 5.1.1 hospedado junto em `ocr/`.

## Como compilar e publicar (a ordem importa)
1. `BUILD_DATE=2026.11.06 node tools/build.mjs --bump` → gera `dist/` e sobe o número da versão.
2. Copiar `dist/index.html`, `dist/version.json`, `dist/js/*.js`, `dist/css/*.css` (e `dist/ocr` se mudou) para o repositório publicado.
3. `rm -rf fonte/src && cp -r src fonte/src`; copiar testes novos para `fonte/tools/`.
4. `git add -A`, commit (com as linhas Co-Authored-By e Claude-Session), `git push` (tentar de novo se falhar).
5. Conferir: `git fetch` e `git rev-parse HEAD origin/main` deve mostrar **uma linha só**.
6. **Antes de começar, rode `git fetch` e veja se há commits novos no GitHub** (já aconteceu de outra sessão ter publicado versões; nesse caso, partir do `fonte/src` do GitHub).
7. Avisar o usuário: fechar e abrir o app duas vezes para atualizar (o GitHub Pages demora um pouco).

## Testes
Playwright com o Chromium em `/opt/pw-browsers/chromium`, scripts em `tools/*.mjs` (ex.: `esc8-test`, `saude3-test`, `fl-test`, `acs-test`, `ben2-test`). O servidor de teste remove a chave da API. Dados de teste entram pelo `localStorage`
(`validamais-perfil`, `validamais-operador`, `validamais-tema` = `light`/`dark`, `validamais-escala-vista` como JSON). Capturas de tela vão para a pasta de rascunho da sessão.

## Dados (Firestore)
Coleções: `products`, `doacoes`, `acessos` (Atividade dos usuários), `devices`, `scans`, `fotos`, `sh_etiquetas`, `sh_cfg` (configurações: `escala`, `flores`, …). As regras estão **abertas** (sem login) — por isso nada sensível nem pessoal deve ir para o banco sem antes fechar as regras. `firestore.rules` no repositório precisa ser publicado pelo usuário no console do Firebase quando mudar.
O app guarda tudo também no aparelho (`store.get/set`, chaves `validamais-*`) e sincroniza com a nuvem.

## Regras combinadas com o usuário
- **Preferência:** quantidades simples e arredondadas, principalmente em receitas.
- **Perecíveis não têm «código de doação»:** o mesmo campo aparece como **«Código interno»**; em FLV continua «Doação».
- **Cadastro:** o usuário deve bipar; «Cadastro manual» fica nos três pontinhos (só a bolinha de escanear fica no canto). EAN digitado é conferido pelo dígito verificador; nome parecido já existente gera aviso.
- **Foto no cadastro:** a mesma foto vira foto do produto e lê o nome do rótulo (OCR).
- **Atividade dos usuários:** registra entradas e também **acessos às telas** (Validades, Doação, Pesáveis, Etiquetas, Inventário, Cadastros, Contagem, Escala 5x2, Flores), no máximo 1× a cada 5 min por tela; filtro «👁️ Acessos».
- **Modo claro:** sempre conferir contraste das letras (usar `var(--ink)` e cores escuras; sobrescrever com `html[data-tema="light"]`).

## Escala 5x2 (menu ⋮ → «Escala 5x2»)
- Quem vê: perfil **Admin** e qualquer usuário cujo nome contenha «Benassi» (em qualquer perfil). **Não existe perfil BENASSI.** Os dois podem configurar.
- Duas pessoas (1 e 2), com fotos e nomes configuráveis no app (⚙️). Início da escala nova: segunda 09/11/2026. 42 h semanais, 8h24 por dia, 60 min de intervalo.
- Ciclo (D S T Q Q S S), duas semanas que se repetem: pessoa 1 folga sempre na quarta, pessoa 2 sempre na quinta; domingo alterna; quem folga no domingo já fecha as duas folgas; quem trabalha no domingo folga também na terça. Nunca os dois folgam no mesmo dia. **Máximo de 5 dias seguidos trabalhando**, mesmo entre semanas (o app avisa).
- Ciclos antigos salvos no aparelho migram sozinhos (lista `ESC_CICLOS_ANTIGOS` em `app.js`); ao mudar o padrão, acrescentar o anterior a essa lista.
- v429: corrige o ciclo de 2027 que estava salvo trocado na nuvem (`r` e `y` invertidos, os dois folgavam quase toda semana) e destaca os **feriados de 2027** no calendário e na lista (`ESC_FER` em `app.js`): nacionais, o estadual de SP (09/07) e os facultativos (Carnaval 08–09/02, Cinzas 10/02 e Corpus Christi 27/05). Célula/linha com `fer`/`fac`, ponto `.efhol`, texto `.ferl`, bloco «Feriados do mês» (`.efer`) e ★/☆ na imagem do WhatsApp. O `cfg.ciclo` da nuvem já foi corrigido; ajustes de 2027 existentes coincidem com o padrão e podem ficar.
- v430: acrescenta os feriados de **novembro e dezembro de 2026** (`ESC_FER`) e reforça o destaque: célula com tarja vermelha/amarela no topo, número do dia em selo colorido e ★/☆; na lista, dia com fundo tingido, barra lateral e selo no número; bloco «Feriados do mês» com cartão e estrelas. Conserta a imagem do WhatsApp, que usava `fer`/`fac` sem definir no laço do calendário.
- Calendário com total de horas da semana (✓42h) no fim de cada linha; modo lista, tela cheia (painel do app), imagem horizontal para WhatsApp (1600×900), troca de dia com mais de um toque.
- Fotos e nomes completos ficam só no Firestore (`sh_cfg/escala`) e no aparelho, nunca no repositório.

## Flores (REMOVIDA na v494 — veja «Plantas» abaixo; os dados antigos em `sh_cfg/flores` ficam sem uso)
Setor da loja. Cadastra planta com foto, espécie (catálogo `FL_CAT` em `app.js`, ~41 espécies com intervalo de rega e cuidados), apelido, local, intervalo e última rega. Lista «Atrasadas / Regar hoje / Próximas», botão 💧 Reguei (com Desfazer). Intervalo ajustado pela estação (dez–mar ×0,85; jun–ago ×1,3). Dados em `sh_cfg/flores`.
**Não reconhece planta pela foto** (opção escolhida: só catálogo). Os cuidados do catálogo vieram de conhecimento geral, não de busca na internet.

## Plantas (menu ⋮ → «Plantas», só o operador «Renato»; v609)
Setor novo, pedido para uso pessoal do Renato (substitui a antiga área Flores). Aparece em «Ferramentas» só quando `ehRenato()` é verdadeiro (nome do operador contém «renato», em qualquer perfil); o item e a tela se reavaliam ao abrir o ⋮. Não há registro em «Atividade dos usuários» (`logAcesso` não é chamado) e **não há entrada em `updates.json`** (ninguém mais vê a mudança, como na v596).
- Código: bloco «Plantas» em `app.js` (antes de «atalhos do ícone»), CSS no fim de `app.css` (`.plv`, `.plc`, `.plsheet`…), item `#mnPlantas` (+ `#mnPlN`, número em vermelho) e ícone `i-gota` no `index.html`, aviso com o app fechado em `sw.js` (`verificaPlantas`, tag `vm-plantas`). **`sw.js` fica igual na raiz e em `fonte/src`** (editar os dois).
- Dados (Firestore, regras já abertas em `sh_cfg`, sem mudar `firestore.rules`): `sh_cfg/plantas` = `{l:[{id,n,e,loc,q,i,u,o,f}], em, por}` (n nome/apelido, e espécie, loc local, q vasos, i rega a cada N dias, u última rega AAAA-MM-DD, o anotação, f=1 com foto). Fotos em `sh_cfg/planta-<id>` = `{pl:1,id,img,em}` — o campo é `img` (e **não** `d`) porque `fotosTodas` lê todo `sh_cfg` com `d` ≥ "data:". Local: `validamais-plantas`, `validamais-plantas-fotos` (sem nuvem), `validamais-pl-aviso-on`, `validamais-pl-aviso` (último dia avisado).
- **Rotina da loja (orientação da encarregada, v610):** orquídea e zamioculca 1×/semana (orquídea sempre no mesmo dia, ex. segunda; regar mais mata); poinsétia vermelha 2×/semana (ex. sexta), água só na terra; pinheiro de Natal 3×/semana, água só na terra; plantas de balde grande ou penduradas (jiboia, samambaia) 3×/semana; demais plantas «rotina normal» (dia de exemplo: quarta — ainda sem regra exata). O modelo é por intervalo em dias, então 2×/semana = 3 dias e 3×/semana = 2 dias (aproximação; não há dia fixo da semana).
- **Campos novos da v615** em `sh_cfg/plantas.l[]` (mesmo documento, sem mexer em `firestore.rules`): `v` tamanho do vaso (P/M/G), `h` últimas regas (AAAA-MM-DD, até 12), `ad` adiada até, `c` cadastrada em, `z` vezes por semana (1/2/3; v619).
- Catálogo `PL_CAT` (~29 espécies: dias entre regas, luz e cuidados) veio de conhecimento geral, não de busca na internet; os dias são ponto de partida (o campo é editável por planta). Escolher a espécie no cadastro preenche o intervalo (até o usuário mexer nele).
- Rega: dias = intervalo da planta, **sem ajuste por estação desde a v610** (`plFator` devolve 1; a loja segue rotina fixa) (`plInt`); `plDias` <0 atrasada, 0 hoje, >0 próximas. Tela: resumo (atrasadas/hoje/próximas), busca (nome, espécie, local), grupos, botão «Reguei» com «Desfazer», toque no cartão abre detalhes (cuidados, «Regou em outro dia», editar, apagar). Cor só significa urgência (vermelho atrasada, dourado hoje).
- Aviso: o botão «Ativar aviso» (na tela) pede a permissão e liga `validamais-pl-aviso-on`. Notificação «N plantas para regar» uma vez por dia a partir das 08h (`plAvisa`, app aberto: ao abrir, ao voltar e a cada 15 min) e, no Chrome/Android com o app instalado, também com o app fechado (periodic sync `vm-plantas`, lendo `sh_cfg/plantas` pela API REST; cópia da config em `caches` `vm-cfg` › `vm-plantas.json`). iPhone não tem sync em segundo plano: lá o aviso só sai com o app aberto. Ponto vermelho no ⋮ e número no item do menu quando há planta para regar.
- Testado só no Chromium sem nuvem (`fonte/tools/plantas-test.mjs`: Maria não vê; Renato cadastra, rega, desfaz, edita, apaga, busca; claro/escuro; sem erro de JS). **Não testado:** Firebase real, notificação real, câmera real, sincronização entre aparelhos.
- Ideias ainda não feitas: importar plantas do antigo `sh_cfg/flores`, histórico de regas, adubo/poda com lembrete próprio, agrupar por bancada, reconhecer a espécie pela foto (Pl@ntNet).

## Pendências e ideias ainda não escolhidas
- Usuário precisa: publicar o `firestore.rules` atualizado; criar a senha do Admin; testar com Firebase real, câmera real, compartilhar imagem e tela sempre acesa no celular.
- Ideias abertas: tela «Usuários» (último acesso e perfil), Flores (plantas à venda com data de chegada, registro de perdas, agrupar por bancada), reconhecimento de planta com Pl@ntNet (chave gratuita), Escala (card «Hoje» com fotos, próxima folga de cada um, cor de cobertura, barras de horas, lembretes, histórico de trocas), «Produtos novos» agrupados por dia, perfil Gestor, restaurar produtos apagados, «Ver na loja» em Cadastros parecidos, KÓRIN na nuvem, aviso diário de validade.
- Revisar contraste do modo claro nas telas Atividade e Cadastros parecidos.
- Saúde do app › Códigos repetidos tem 3 botões: «Unir neste» (uniformiza nome, não apaga), «Tirar daqui» (tira só o código) e «Excluir cadastro» (lixeira, 3 dias; v395). Desde a v396 «Unir neste» funciona também em produto de outro setor (passa o setor para `dupUnirCore`): o nome escolhido fica e os lotes dos dois passam para ele.
- v397: lista de Validades mostra o nome inteiro (até 2 linhas, `nomeBonito()` só na exibição; o dado salvo não muda) e a linha de baixo ficou «Qtd 28 · vence 17/11». Operador (👤) só para Admin. Ideias ainda não feitas: agrupar por data, busca/filtros por tipo, cores por urgência, modo compacto.
- v398: Perecíveis com foto mostram a miniatura no lugar do emoji (Validades: coluna à esquerda; Pesáveis: inline). Uma consulta só em `sh_cfg` (campo `d` ≥ "data:") traz todas as fotos e fica ouvindo mudanças (`fotosTodas`). Se a consulta falhar, o emoji continua e a foto só carrega ao abrir o item, como antes. Não testado com o Firebase real.
- v399: efeitos na lista de Validades: pulso de borda em `.pitem.pra/.prh` (fechados), anel da foto na cor `--tc`, entrada escalonada (`entradaLista`, classe `.ent`, só quando muda setor/visão e depois do #splash). Tudo desligado com prefers-reduced-motion. Ideias que sobraram: deslizar ao retirar, contador rolando, esqueleto da foto, brilho quando zera o grupo urgente.
- v400: o efeito de saída ao retirar (`efeitoSai`, classe `.saindo`) já existia; adicionei vibração curta (se «efeitos» ligado), sem pulso na saída e foto em cinza. Sobram: contador rolando, esqueleto da foto, brilho quando zera o grupo urgente.
- v401: área de bip (modal do scanner) ganhou busca por nome discreta (`#nmBusca`/`nmBusca()`): só produtos com EAN, sem retirados, até 6 resultados; tocar chama `onCode(ean)` (mesmo caminho do bip, vale para todos os modos). Produtos só com código de balança (sem EAN) não aparecem ali.
- v402: a busca por nome da área de bip usa `cadGroups()` (todos os cadastros do SETOR atual: sem EAN, retirados, EAN repetido com nomes diferentes) e sem limite de 6 (lista rola). No modo «loja» abre o lote do cadastro exato (`nmEscolhe`); nos outros modos usa o EAN e, sem EAN, avisa. Não busca em outro setor.
- v403: Saúde do app ganhou «Perecíveis sem foto» (lista completa, `todos:true`, botão `data-foto` → `fotoGravaNome`). Só conta quando as fotos já vieram da nuvem (`fotosPronto`); antes disso mostra «Carregando as fotos…». Considera todos os produtos dos Perecíveis, mesmo estando em outro setor, e ignora retirados.
- v404: corrigido «Perecíveis sem foto» mostrando ✓ antes de as fotos chegarem. `fotosTodas` agora escuta com `includeMetadataChanges` (antes `fotosPronto` podia nunca virar true se o cache já estivesse igual ao servidor), tem prazo de 7 s e a Saúde repinta sozinha (`saudeRepinta`). Não verificado com o Firebase real.
- v405: «Perecíveis sem foto» mostra o EAN (toque copia, `data-copia`) e o botão 🔎 (Google Imagens com EAN + nome). Sem EAN mostra o PLU de balança ou «sem código de barras».

- v408: removida a ferramenta «Mesma foto em vários produtos» do Saúde do app (o usuário não usa mais). «Perecíveis sem foto» (com EAN, copiar e 🔎) continua.
- v409: aba Pesáveis virou consulta de códigos: seletor «Consultar por» (PLU · Interno · Nome), lista numérica crescente agrupada por faixa (100–199…), atalhos para pular de faixa, código escolhido em primeiro e destacado, escolha guardada em `validamais-pes-ord`. Entram também os Perecíveis que só têm código interno; produto sem código de etiqueta mostra só «Editar».
- v410: corrigido erro de inicialização da v409 (`Cannot access 'pesOrd' before initialization`): `PES_ORD_K`, `PES_ORDS`, `pesOrd` e `labelCode` subiram para junto de `store` (~linha 88), antes de qualquer `render()`; a aba Pesáveis voltava vazia/travada. Verificado no teste local: PLU, Interno e Nome ordenam e agrupam certo.
- v411: a pedido do usuário, a aba Pesáveis voltou à lista simples **por nome** (v408): sai o seletor «Consultar por», as faixas e os atalhos; a busca continua por nome/PLU/interno/EAN. Mantidos: quem só tem código interno aparece na lista e, sem código de etiqueta, mostra só «Editar». `labelCode` fica declarado no topo (~linha 88) para a lista poder ser desenhada já na abertura.
- v412: busca dos Pesáveis entende as abreviações do cadastro (`PES_ABREV`/`pesCanon`, no topo do arquivo, antes de qualquer render): QJ/QJO → queijo, MUSS → mussarela, PC/PECA → peça, FRAC/FRACAO → fracionado, FAT → fatiado, DEF → defumado. Funciona nas duas direções (digitar «queijo» acha «QJ MUSS…» e digitar «qj» acha «QUEIJO…») e o destaque acende a abreviação no nome. Novos atalhos `#pesTipos` filtram por tipo (Todos, Queijos, Mussarela, Minas, Fracionados, Salame, Bacon) com contagem calculada na hora; tocar de novo no atalho volta a Todos. As contagens reais (307 Perecíveis): Queijos 186, Mussarela 41, Minas 29, Fracionados 35, Salame 18, Bacon 12. Sem mudança nas regras do Firestore.
- v413: ajuste interno dos atalhos: os botões de tipo só são redesenhados quando as contagens mudam, então digitar na busca ou tocar num atalho não perde a rolagem horizontal da fileira. Nada muda na tela.
- v414: corrigido o deslize na fileira de atalhos dos Pesáveis: `nav.js` (função `blocked`) passou a ignorar toques que começam em `.pestipos`, então o deslize rola os atalhos em vez de trocar de aba. A troca de aba por deslize continua no resto da tela.
- v415: removida a aba «Perdas» da Atividade dos usuários (`perdasHtml` e controles). O motivo ao retirar (Vencido/Quebra…) continua sendo registrado; só não há mais tela de resumo.
- v416: Pesáveis sem os botões de tipo (`PES_TIPOS`/`pesTipoOK` removidos). Busca vazia em foco mostra `#pesSug`: «Mais pesquisados» (termos com ≥2 buscas; completa com `PES_SUG0` enquanto o histórico é pequeno) e «Suas últimas buscas». Histórico por usuário: localStorage `validamais-pbh-<operador>` + nuvem `sh_cfg/pbh-<operador>` (`pesHCarrega/pesHRegistra`). Registra ao abrir um resultado, Enter ou sair do campo com resultado; a mesma busca em 30 s conta uma vez. Não testado com o Firebase real.
- v417: formulário de produto novo ganhou «Foto do produto (opcional)» (`#fotoNovo`, `fnFile`, `fnVis`): só Perecíveis, só produto novo (não lote nem edição) e só se o nome ainda não tem foto. Ao salvar chama `fotoGravaNome(nome, arquivo)`. Edição continua usando `#fotoEd`.
- v418: «Mais pesquisados» dos Pesáveis agora é GERAL (todos os usuários): doc `sh_cfg/pbh-global` com `t: { chave: { n (increment), w (termo), u } }`; `pesGlobSoma` soma 1 quando a busca conta como nova (mesma regra de 30 s), `pesGlobOuve` escuta. Máx. ~300 termos (novos param de entrar). Admin tem × (`data-psg`, updateDoc + deleteField). Sem nuvem usa o histórico local. «Suas últimas buscas» segue por usuário. Teste com Firestore simulado: `tools/pes-global-test.mjs` (injeta `window.__t` no app.js só no servidor de teste).
- v419: (1) `#search` da lista de Validades voltou a aparecer, discreto (antes era `display:none`); (2) `loteMode(k)` agora avisa ao bipar produto que já tem validade: caixa `.lotebox` com «Lote 1, Lote 2…» (ordem de validade, `lotesDe`), toast, sinal e vibração, e diz qual será o próximo lote. Vale para bip, busca por nome e balança. Não renumera os lotes na lista principal.
- v420: o 👤 de quem lançou a validade (`p.por`, `.pi-op`) na lista de Validades agora aparece para TODOS os perfis (antes só Admin).
- v421: autoria na lista: `por` guarda quem lançou; ao EDITAR um lote (função `save` com id) vira «Ronaldo (Renato ajustou)» (`porAjustado`; reedição troca só o ajustador; o próprio autor não muda nada). `porHtml` desenha e `semAdmin` tira «(Admin)» do nome. Foi feito dentro do campo `por` (já permitido nas regras, ≤40 caracteres) de propósito: um campo novo seria recusado pelo `hasOnly` do firestore.rules até as regras serem publicadas. Só edição pelo formulário conta como «ajustou».
- v422: data de hoje em destaque no topo (`#hojeTop`, `hojeTop()` em `app.js`, formato 08/11/26, atualiza a cada minuto) e os atalhos de setor saíram do `<header>` para o menu ⋮ (`#mnSetorBox` › `#setorChip`, só Admin; `pintaSetor` fecha o menu ao trocar). `menu.js` volta a rolagem do menu ao topo ao abrir.
- v423: formato da data no topo mudou (escolha do usuário): `hojeTop()` monta «DOM · 08 NOV» com `weekday:'short'` e `month:'short'` em maiúsculas; `.hojeTop` virou texto branco em negrito, sem a pílula dourada. O `aria-label` e o `title` continuam com a data completa.
- v424: etiquetas do **FLV** entram sempre como **P (serrilhado)**: `tamOf(p)` devolve "P" quando `SETOR === "FLV"` (não lê nem grava o tamanho lembrado em `validamais-tam`). Na lista aparece o selo «serrilhado» (P), «M» ou «G»; na folha que abre ao segurar o item, o botão P vira «P serrilhado» e é ali que se escolhe M ou G. Outros setores seguem como antes (padrão M, lembrando o último tamanho). Itens já na lista não mudam. Teste: `tools/etq-tam-test.mjs`.
- v425: **saiu a tela de abertura** (`#splash`: «Bom dia, nome» + data + VALIDA+, que ficava no mínimo 3,2 s). O app abre direto. Removidos o bloco no `index.html` e o script dele; `entradaLista` já tratava a ausência do `#splash`. Teste: abre em ~0,3 s no navegador de teste.
- v426: o selo do P no FLV mostra «P serrilhado» (não só «serrilhado»).
- v427: **Perecíveis: aviso diário obrigatório.** Para `PERFIL === PER`, `notifCfg()` devolve sempre `{on:true, dias:3 (NOTIF_DIAS_PER), setores:[PER]}` (ignora o que estiver salvo). Ao abrir o app, `notifPerObrig()` (1,5 s depois) pede a permissão do navegador uma vez por abertura (`sessionStorage vm-notif-pedido`); se o navegador não perguntar sem toque (iPhone), pergunta no primeiro toque. Com a permissão, grava a config e o cache do service worker (`notifSalva`) e o aviso das 08h sai todo dia. ⋮ › Notificações para Perecíveis (`notifAbrirPer`) só mostra o estado, «Permitir notificações» (se ainda não deu) e «Testar agora»; sem chave nem prazo. FLV, Fiscal e Admin seguem com as opções de antes. Se o usuário **bloquear** no navegador, o app não consegue pedir de novo (só pelas configurações do celular). Teste: `tools/notif-per-test.mjs`.
- v428: **FLV com fotos, como os Perecíveis.** A foto por nome (`sh_cfg/foto-<nome>`, `fotoK`) agora vale para qualquer produto: `fotoDe`/`fotoCarrega`, campo de foto no Editar (`#fotoEd`), no produto novo (`#fotoNovo`) e no cadastro (`cFotoFile`) deixaram de exigir `category === PER`. Doação: `balIco`/`balIcoTop` mostram a foto (`balFoto`: nome exato; senão a de qualquer produto da mesma família = 1ª palavra, `famFotos` com memo por `fotoVer`) no lugar do emoji nos balões, sugestões (`#dSug`) e linhas lançadas (`dIco`); sem foto continua o emoji/desenho. `fotoIcones` também repinta a Doação (`renderDon`). Saúde do app › «FLV sem foto» (mesmo molde do «Perecíveis sem foto»: 🔎 Google Imagens + 📷 Foto) — `[PER, "FLV"].forEach(SS => …)`. O app **não baixa fotos sozinho da internet**: o usuário escolhe a imagem (galeria/câmera) e ela vai para a nuvem. A chave ⋮ › Visual › «Ícones nos produtos» também liga/desliga as fotos. Teste: `tools/foto-flv-test.mjs`.
- v431: **Escala 5x2: feriados nacionais e de SP piscam** (calendário e lista; keyframes `escFerBrilho` na célula e `escFerPisca` no número). Facultativos (`fac`) e dias fora do mês ficam fixos; `prefers-reduced-motion` desliga a animação. Legenda do mês (`.efer`) enxuta, numa linha: «dia Nome» (só os facultativos levam «(facultativo)»); saiu «★ feriado · ☆ facultativo» do rodapé da tela (a imagem do WhatsApp mantém, pois não pisca). Teste: `/tmp` esc-fer (conferir animationName em `.ec.fer`).
- v432: **Escala 5x2: «✔ Está certo do jeito que está»** no aviso «Para corrigir neste mês» (só quem pode editar). Guarda por mês (`escOk["AAAA-MM"]` = assinatura dos avisos do mês: dias em que os dois folgam, semanas fora da meta e 6º dia seguido) em `validamais-escala-ok` e na nuvem (`sh_cfg/escala`, campo `ok`). Enquanto a assinatura for a mesma o aviso fica oculto e aparece «✔ Mês conferido» + «Voltar a avisar»; se a escala mudar e surgir aviso novo, a assinatura muda e o aviso volta sozinho. Não altera a escala nem a imagem do WhatsApp.
- v433: etiquetas do FLV: o selo de tamanho («P serrilhado»/M/G) saiu da coluna da direita (`.crr`, que não encolhe e espremia/cortava o código) e foi para baixo do nome (`.ctam` dentro de `.crl`). Os outros setores seguem com o selo ao lado da quantidade.
- v434: **Atividade dos usuários › «🔎 Buscas» (só Admin).** Lê os docs `sh_cfg/pbh-<nome>` (campo `n` = nome, `l` = [[termo, vezes, última]], até 60 por pessoa) com `onSnapshot(query(sh_cfg, where("n", ">=", "")))` — sem índice novo e sem tocar nas fotos. Lista por pessoa (mais recente primeiro), com filtro «Pessoa»; esconde «Limpar histórico» nessa aba. Só mostra buscas dos Pesáveis, e só de quem pesquisou depois do histórico «na conta» (v416). As regras do Firestore precisam permitir ler `sh_cfg` (hoje abertas).
- v435: **Fiscal com fotos.** Cadastros do Fiscal (`row` em `cadPaint`) mostra a miniatura (`.cfoto`, `fotoDe(x.p)`) antes dos códigos; `fotoIcones()` repinta Cadastros (`cadPaint`) quando as fotos chegam/mudam. No item aberto da lista de Validades o bloco `.pi-foto` (adicionar/trocar foto) deixou de ser só dos Perecíveis (vale para tudo que não é KÓRIN, `!isKor(p)`). Fiscal continua sem editar produto; a foto se adiciona pelo Admin/setor/Saúde do app.

- v437: removido o botão «🌐 Buscar na internet pelo EAN» da Saúde do app (v436): o usuário não quis. As fotos seguem só pelo 🔎 (Google Imagens) e 📷 de cada produto.
- v438: Cadastros › Editar mostra a **foto atual** do produto (`cadAbrir`, lida de `fotoCache[fotoK(nome)]`) e o botão vira «📷 Trocar foto do produto»; a nova foto só é gravada em «Salvar alterações» (`fotoGravaNome`, já existia). O texto «a foto só é guardada em Perecíveis» saiu (desde a v428 vale para todos). `cadFotoZera` restaura o texto do botão. Lugares onde se troca foto: Cadastros › Editar, item aberto da lista de Validades, e ⋮ › Saúde do app › «sem foto».
- v439: Cadastros (novo e editar) ganhou «🖼️ Galeria» (`#cFotoGal`, sem `capture`: o botão da câmera abre direto a câmera no Android) e «🔎 Buscar na internet» (`#cFotoNet`: abre o Google Imagens com EAN + nome; o usuário segura a imagem, baixa e escolhe na galeria). Não há download automático de imagem da internet (a busca por EAN automática da v436 foi removida na v437).
- v440: Validades › **Últimos lançados**: lote novo grava `createdAt` (no modo local também); item lançado há <30 min ganha selo «NOVO» (`.pi-novo`, `lancMs`, `NOVO_MS`), efeito dourado de chegada `.chega` uma vez por lote por aparelho (`novoEfeito`, `novoVisto`; a abertura do app não pisca) e, se fui eu que lancei, rola até o item e vibra (`meuNovo`). Botão «🆕 Últimos lançados» (`#novoBtn`, contador dos últimos 30 min) liga o filtro `novoF`: 15 mais recentes, ordem do mais novo, «há X min» (`haQuanto`) e quem lançou. Lotes antigos sem `createdAt` ficam de fora do filtro. Teste: `fonte/tools/novo-test.mjs`.
- v441: «N lotes» no cartão da Validades (`cnt` em `render`) agora ignora lotes `retirado` — antes um produto com 1 lote na loja e 2 retirados mostrava «3 lotes».
- v442: Escala 5x2 › «Hoje» (embaixo do calendário) virou `escHojeCards`: cartões `.hc` com foto 56px. Trabalha = cor da pessoa + horário (+ anel verde pulsando `.agora` dentro do turno; «Ainda não chegou» / «Turno encerrado»). Folga = foto em preto e branco respirando, 😴 e «z z Z» subindo (`.zz`), «Folga hoje» e «Volta amanhã/dia». Férias 🏖️. Respeita `prefers-reduced-motion`. Teste: `fonte/tools/esc-hoje-test.mjs` (usa o perfil Admin e a data de hoje).
- v443: (substituída pela v444) «quem lançou» em linha própria abaixo de «Qtd · vence».
- v444: (substituída pela v445) «quem lançou» embaixo do quadrado de dias — deixou o cartão mais alto e o 👤 azul chamava atenção demais.
- v445: Validades: quem lançou (`.pi-op`) voltou para a linha «Qtd · vence …», **sem o ícone 👤**, em negrito dourado discreto (`#d8cfae`; claro `#5a4a1c`) e só se houver `por`. Decisão do usuário: «analise onde fica melhor». Motivo: manter a altura do cartão (a lista tem 50+ itens).
- v446: Data de hoje no topo (`hojeTop`) virou mini calendário `.ht-cal` (mês em cima, dia grande) + `.ht-tx` (dia da semana por extenso e mês). Sábado/domingo: faixa vermelha (`.fds`); feriado de `ESC_FER`: faixa verde e «🎉 nome» (`.fer`; `hojeTop()` roda de novo logo depois de `ESC_FER` existir). Teste com data falsa: `fonte/tools/topo-data-test.mjs`.
- v447: Visual do mini calendário do topo refeito (o quadrado branco da v446 destoava): `.ht-cal` escuro com borda e mês dourados (`--ac`), argolinhas `::before/::after`, dia em creme `#f6efd6`; fim de semana coral, feriado verde; tema claro usa dourado mais escuro.
- v448: mini calendário do topo reduzido para 32×32 px (mesmo tamanho do ícone `h1::before`; 26 px com `body.hs`, que esconde o mês); antes (40×42) ficava maior que o logo. Regra: o que entra no topo deve respeitar a altura do ícone (32 px), o header tem 56 px fixos.
- v449: Data do topo no **estilo desenhado pelo usuário**: caixa dourada `.ht-d` com «dd/mm/aa» (19px, 40px de altura) entre duas linhas douradas `.ht-l` (6px, flex:1) que ligam o ícone ao menu ⋮. Cor via `--ac`: dourado; sábado/domingo coral (`.fds`); feriado verde (`.fer`). Dia da semana e nome do feriado só em `title`/`aria-label`. Substituiu o mini calendário das v446–448 (não repetir). `body.hs` reduz a caixa para 30px.
- v450: Data do topo (mesma estrutura da v449) mais estilosa: caixa `.ht-d` com degradê (`--ac2/--ac/--ac3`) e moldura interna, «/» esmaecidas (`<em>`), barras `.ht-l` que desvanecem para as pontas com losango (`::after`) perto da caixa e brilho diagonal (`htBrilho`, só com `data-fx=on` e sem `prefers-reduced-motion`).
- v452: Topo redesenhado de novo (usuário achou a v450 «muito feia»): `hojeTop` agora desenha uma **faixa dos próximos 7 dias** (`.hd`): hoje = pastilha dourada com «HOJE» (`.hd.hoje`), demais dias com sigla e número; sábado/domingo coral (`.fds`), feriado verde (`.fer`); pontinho `u` embaixo do dia quando há lote não retirado vencendo nele (`.on` dourado; em «hoje» conta também os já vencidos e fica vermelho `.od`). `render()` chama `hojeTop()` para atualizar os pontinhos. Com `body.hs` só a pastilha de hoje fica. Nunca voltar às versões «caixa com barras» (v449–450) nem ao mini calendário (v446–448). Teste com data falsa e produtos: `fonte/tools/faixa-7dias-test.mjs`.
- v453: **Data do topo = texto simples** «Terça-feira, 10 de novembro» (`hojeTop`, `.hojeTop.ht`, 16px branco, reticências se faltar espaço). Pedido final do usuário: «só quero uma data de hoje simples». As versões enfeitadas (mini calendário v446–448, caixa com barras v449–450, faixa de 7 dias v452) foram removidas — **não reintroduzir enfeites no topo**; os testes delas (`topo-data-test`, `faixa-7dias-test`) foram apagados.
- v454: Doação › **romaneio na ordem de lançamento** (pedido do usuário): removidos todos os `.sort(byName)` (finalizeDon, finalizaCont, edição `reSave`, `addToRom`, `showRomaneio`) e o sort da prévia `dFinOpen`; novo `Nº` (coluna `.rn`) na tela e no PDF. Item repetido mantém a posição do 1º lançamento; item acrescentado na edição vai para o fim. A lista ao vivo (`dLista`) continua com o mais novo em cima. Romaneios antigos já foram salvos em ordem alfabética e ficam assim. Teste: `fonte/tools/romaneio-ordem-test.mjs` (o PDF não gera offline no teste: jsPDF vem da rede).
- v455–v456: **emojis de interface → ícones de linha profissionais** (pedido "1" da lista de layout): helper `ico(n)` + sprite `i-*` no `index.html`; títulos de grupos, menu, botões, fotos, "Últimos lançados" e avisos usam SVG; o selo de status dentro do cartão (`.pitem.pra/prh/prv .pi-nome::before`) agora é ícone SVG (data-URI) em vez de ⚠/🚨/⛔ — removidos os overrides de `background` que pintavam o ::before. Emojis de comida dos produtos continuam. Restam emojis em Doação, Kórin e toasts (próxima passada).
- v457: **regra de cores** (item 2 do layout): a cor só significa urgência. Fundo dos cartões `.pitem.pr*` neutro (#12161a escuro / #fff claro), cor só na barra lateral, no selo de dias e no ícone de status (amarelo ganhou ampulheta); bloco `v457` no fim do `app.css`.
- v458: **cartão padronizado** (item 4 do layout): emoji do produto vai para um quadrado lateral (`icoLado`, `.ico-tile` 46px, igual à foto) em vez de ficar dentro do nome, então os nomes alinham; itens retirados usam o mesmo cartão (`.pitem.prret`, selo RETIRADO + data, botão "Voltar para a loja" sempre visível); esqueleto de carregamento tem a forma do cartão (`.pitem.skelc`).
- v459: **Validades mais organizada**: foto/emoji lateral de 60px; visualizador de foto em tela cheia (`fotoZoom(src, legenda)` com nome/qtd/validade, duplo toque amplia, botão fechar); linha de detalhe em duas (`.pi-sub` Qtd+vence, `.pi-sub2` etiquetas de lotes/hora/quem lançou); grupos de urgência recolhíveis (`gRec`, `#list[data-rec~=…]`, `.pgh[data-g]`). Teste: `fonte/tools/foto-test.mjs`.
- v460: **selo de lote** em `.pi-sub2`: cada cartão de um produto com mais de uma validade mostra `1/3`, `2/3`, `3/3` com uma barrinha (`.plb i`, acesa = posição), no lugar de «N lotes». Agrupamento igual ao `lotesDe` (por código de barras ou, sem código, pelo nome, sem retirados) e ordem pela validade (vence primeiro = Lote 1). `loteMode` também numera «Lote 1/3», «Lote 2/3»…
- v461: **grade nas Validades como opção** (Configurações → Cores e prazos → "Visualização da lista de Validades"): `visaoDe()` lê `validamais-visao` (lista|grade), `#list[data-visao=grade]` em 2 colunas, foto/emoji grande, selo de dias sobre a foto, cartão aberto ocupa a linha toda. Padrão continua Lista. Teste: `fonte/tools/grade-test.mjs`.
- v462: **Buscas (Atividade dos usuários, Admin) não aparecia**: a consulta `where("n", ">=", "")` ignorava docs `sh_cfg/pbh-*` sem o campo `n`. Agora são duas consultas (`n` e `em`) juntadas, mais o histórico local (`pesHist`) do próprio aparelho; erro de leitura mostra aviso. `V.documentId` não é exportado pelo vendor.js, por isso não usei consulta por id.
- v463: **abre sempre com os grupos recolhidos**: `gRec` começa com v/h/a/y/ok; `recOn` (só com `cat` e sem busca/filtro/tier/novo/retirados) controla `#list[data-rec]` e a classe `.rec` dos títulos — sem títulos nada fica escondido (corrige também o v459, que escondia cartões com filtro ligado). Títulos `.pgh[data-g]` viram barras de 54px (contagem + seta à direita); texto do grupo 1–3 dias encurtado para «1 a N dias · agir já». Lote lançado por este aparelho abre o grupo dele (`novoEfeito`). Teste: `fonte/tools/h-test.mjs`.
- v464: «Últimos lançados»: o balão amarelo inteiro (`#novoBar`, role=button) volta ao normal ao toque; «Ver tudo» continua funcionando (o clique sobe até o balão).
- v465: **Pesáveis organizados** (`renderPesaveis`): sem busca, agrupa pela 1ª palavra do nome (grupos com 1 item → «OUTROS»), barras `.pgh.gp` recolhidas por padrão (`pesAb`, declarado no topo por causa da TDZ); com busca, lista direta. Cartão `.pesrow` com `.pes-lead` (foto/emoji 52px), nome em até 2 linhas e chips PLU/INTERNO lado a lado; botões com ícone de linha. Teste: `fonte/tools/pes-test.mjs`.
- v466: grupos dos Pesáveis por `pesGrupo(nome)`: 1ª palavra sem pontuação; `q`, `qj`, `qjo`, `qjeo`, `q.j`, `queijos`… → QUEIJO; abreviações de `PES_ABREV` (muss→MUSSARELA…) também unem.
- v467: `pesAgrupa(rows)` junta mais: (1) `pesGrupo` 1ª palavra; (2) nomes parecidos (prefixo comum ≥5 letras e ≥80% da menor) viram um grupo, o maior dá o nome (SALAME+SALAMINHO, PROVOLONE+PROVOLONETE); (3) item sozinho entra no grupo do mesmo tipo via `pesTipo` (emoji de `ICONES`); o resto vai para OUTROS.
- v468: `pesGrupo`: minas, kit, parmes*, provolon*, requeij* também viram QUEIJO (mussarela fica separada).
- v469: corrige o v468 (entendi o print ao contrário): minas, kit, parmes*, provolon*, requeij* vão para OUTROS, não para QUEIJO. `pesAgrupa` agora tem um único OUTROS, sempre por último.
- v470: **busca dos Pesáveis acessível**: `.pesbar` sticky sob o topo (campo 58px, borda dourada), botão X (`#pesX`) que limpa e mantém o foco, microfone (`#pesMic`, SpeechRecognition pt-BR, só aparece se o navegador suportar e o campo estiver vazio), foco automático ao abrir a aba (`tAnt !== "Pesaveis"`). Teste: `fonte/tools/busca-test.mjs`.
- v471: **emojis dos produtos removidos, só fotos**: `iconeDe` devolve "" (o seletor de emoji `iconePicker` e `ICONES` ficam só para agrupar Pesáveis por tipo via `pesTipo`); sem foto aparece `.ico-vazio` (câmera, quadrado tracejado) em `icoLado`/`icoHtml` para manter o alinhamento; opção em Configurações renomeada «Fotos nos produtos».
- v472: cartão aberto das Validades não repete mais a foto grande (`fotoHtml` devolve "" com foto e fora do Editar; `.pi-foto:empty{display:none}`); sem foto continuam «Tirar foto»/«Escolher imagem», agora com ícones de linha.
- v473: nota = balão amarelo no canto da foto (`leadNota`, `.pi-lead` + `.pi-bal`, símbolo `i-balao`); sem foto/quadrado o ícone `pi-nt` continua ao lado do nome.
- v474: a nota virou balão grande com a frase (`.pi-bubble`, ponta apontando para a foto, até 3 linhas) entre a linha principal e as ações; some no cartão aberto; a bolinha `.pi-bal` do v473 ficou escondida (`display:none`) e `pi-nt` saiu do nome.
- v475: foto do produto: toque = abre/fecha o cartão (sem ampliar); segurar 0,5 s = tela cheia (`fotoSegurar`, pointer events; o clique seguinte é engolido; contextmenu bloqueado). Vale para Validades (#list) e Pesáveis (#pesLista). Teste: `fonte/tools/lp-test.mjs`.
- v476: **notas mais usadas** (`notasTop`, `notaUso`, chaves `validamais-notas-freq` + sugestões `NT_PRONTAS`): atalhos `.nt-chip` abaixo do campo de nota no cartão aberto; ranking = repetições nas notas atuais (aparelho + nuvem) + contador local; toque aplica, toque de novo remove. Teste: `fonte/tools/n476-test.mjs`.
- v477: botão «Remover» (`.nt-rem`, `data-ntx`) ao lado do campo de nota apaga a nota/balão; cada atalho de nota mais usada tem × (`data-ntd`) que o esconde (`validamais-notas-ocultas`, zera o contador) e o link «Restaurar atalhos» (`data-ntr`) traz de volta. Teste: `fonte/tools/r477-test.mjs`.
- v478: o × dos atalhos de nota só aparece no modo «Editar atalhos» (`ntEdit`, `data-nte`); «Restaurar atalhos» aparece nesse modo quando há ocultos; «Concluir» sai do modo.
- v479: balão da nota (`.pi-bubble`) vai para o TOPO do cartão, acima da foto, com a ponta apontando para baixo (desenho do usuário); a faixa larga de baixo saiu; some com o cartão aberto.
- v480: nota vira post-it amarelo inclinado (`.pi-bubble` restilizado, mesmo markup), colado sobre a foto.
- v481: tour de boas-vindas — REMOVIDO na v482 a pedido do usuário (não recriar sem ele pedir).
- v531: tour do cartão (`js/tour.js` recriado a pedido; só os passos do cartão). Admin liga/desliga em ⋮ › «Tour da equipe» (Firestore sh_cfg/tour {on,id}); cada aparelho Perecíveis vê 1× por id; «Ver o tour do cartão» para o Admin rever.
- v581: só a foto do produto na lista: maior (100px), com sombra, como na v568; layout igual ao da v580.
- v580: chip de lote (1/3) mais forte: fundo amarelo sólido e texto escuro.
- v579: promoção: explosão simétrica (estrela redonda), sem o balão "Já na promoção"; selo vermelho PROMOÇÃO acima da foto.
- v578: nota "Já na promoção" desenha uma explosão amarela com contorno vermelho atrás da foto do produto na lista; a nota já sincroniza, então todos veem.
- v577: iPhone com zoom: campos com <16px (busca 15, nota 15, select 14) faziam o Safari dar zoom ao focar; agora 16px no iOS, viewport com maximum-scale=1, touch-action manipulation no html e gesturestart bloqueado (exceto visualizador de foto).
- v587: «Cadastrar pesável» agora salva de verdade sem validade (a v585 só tirou o asterisco; o salvar ainda recusava).
- v586: novo lote sem bipar: botão «＋ Novo lote» na lista de lotes e «＋ Novo lote deste produto» no cartão aberto; abre o cadastro do lote já com o produto.
- v585: «Cadastrar pesável» (aba Pesáveis) não exige mais a data de validade.
- v584: página não pode rolar para os lados (lista fugia para a direita no Android): overflow-x clip no html/body e volta para x=0 se escapar.
- v583: promoção mais leve: estrela menor e mais suave, selo PROMOÇÃO pequeno.
- v582: promoção e notas não chegavam aos outros aparelhos: o app só gravava na nuvem e não ouvia mais sh_cfg/notas (o ouvinte sumiu na v494). Ouvinte de volta.
- v576: volta a caixa de nota e os atalhos amarelos («Já na promoção», «Gôndola 3», …) no cartão aberto (tinha sido escondida na v547).
- v575: estilo vidro opção D (substitui a B): faixa suave na cor do prazo, cantos retos, etiqueta de prazo escura.
- v574: estilo vidro opção B (substitui a A): sem moldura, brilho redondo na cor do prazo atrás da foto, sem barra/linha.
- v573: estilo vidro opção A: sem moldura/oval (barra de cor lateral + linha fina), foto 92px dentro da linha.
- v572: recorte: o fechamento só devolve pixels cercados de produto em ≥3 dos 4 lados (some os blocos brancos nos cantos); cache de silhuetas v4.
- v571: recorte: produto branco (iogurte, cottage) não perde mais partes brancas da embalagem: fechamento morfológico no recorte (raio 7%) devolve os pixels originais; removida a erosão da v570; cache de silhuetas v3.
- v570: vidro: foto sem recorte fica dentro do cartão (não salta); vidro visível também no tema claro (fundo degradê); recorte tira halo claro da borda (cache de silhuetas v2, refaz sozinho); botão ⋮ não invade as abas.
- v569: cabeçalho fixo no tamanho compacto (classe hs sempre ligada, não muda ao rolar); aba Etiquetas escondida só nos Perecíveis (swipe de abas ajustado).
- v568: vidro mais translúcido (fundo degradê + blur), foto 116px, cabeçalho maior (78px, logo 48px, data 46px, abas 56px). Só com «Estilo vidro» ligado.
- v567: estilo «vidro» na lista (cartões translúcidos, foto saltando, prazo em etiqueta); liga/desliga em Mudar layout (validamais-vidro, padrão ligado). Voltar de versão: git revert deste commit (v567).
- v566: corrige círculos vazios na escolha «Cebola — qual?» (Doação FLV): fotos esperando recorte agora aparecem quando o recorte termina (silPatch).
- v565: FLV: fotos dos balões, da Doação e das Etiquetas em silhueta, sem o quadrado (mesmo recorte dos Perecíveis).
- v564: lista de lotes (toque no selo 1/2): cada lote é tocável e abre o cartão daquele lote com as ações.
- v563: evita cadastro duplicado: ao salvar com EAN/PLU/código de doação que já é de outro produto, pergunta «Usar o existente» / «Manter os dois» / «Corrigir».
- v562: Admin vê a versão (vNNN) no cabeçalho, depois do online.
- v561: data do topo encostada ao logo, na mesma altura (34px), com moldura dourada.
- v560: data do topo vira ícone + «17/11» dourado (como nos cartões); ao tocar abre o calendário do mês (hoje em destaque, vencimentos marcados, toque no dia lista os produtos).
- v559: Admin vê «● N online» no cabeçalho ao lado da data (some do rodapé só para o Admin); demais perfis sem mudança.
- v558: (substituída pela v560) data do topo centralizada.
- v557: Limpar histórico com uma pessoa selecionada apaga só o histórico dela (corte por pessoa em sh_cfg/atividade.p).
- v556: Atividade dos usuários: abre mais rápido (lê 250, desenha no máx. 150, repinta em lote) e «Limpar histórico» some na hora (corte local + sh_cfg/atividade) e apaga no servidor em segundo plano.
- v555: corrige «Não é pesável»: o servidor recusava o campo novo; agora a lista fica em sh_cfg/pes-fora (vale para a equipe toda).
- v554: Pesáveis: fotos dos grupos removidas; botão «Não é pesável» em cada item (lista em sh_cfg/pes-fora; a regra de products não aceita campo novo) tira o produto da aba.
- v553: Pesáveis: «🔥 Mais consultados» fixo no alto (6 itens; contagem de aberturas por item em sh_cfg/pes-uso + local; na largada completa com o 1º resultado das buscas mais feitas); grupos fechados mostram fotinhas (silhueta); fotos das linhas também recortadas.
- v552: efeito «TV desligando» (efeitoTV) ao retirar deslizando: chiado + piscada, vira linha branca, ponto e some, lista fecha o espaço (~0,8s). Só no deslizar; o botão Retirar mantém a foto voando (efeitoSai ignora .tvoff). Respeita prefers-reduced-motion. Sem som.
- v551: deslizar só para a DIREITA retira o item (solto depois de ~42% da largura/150px; aviso com Desfazer). Não há mais botão Retirar revelado. Esquerda volta a trocar de aba (nav.js não bloqueia mais #list .pitem); na 1ª aba a direita nunca troca de aba. Dica atualizada.
- v550: o deslizar (Perecíveis) agora só MOSTRA o botão «Retirar» (96px, fecha sozinho em 6s ou ao tocar fora/rolar); só o toque no botão retira (direto, toast com Desfazer). Pedido do usuário: evitar retirada sem querer. Dica da v549 atualizada.
- v549: dica única do deslizar para retirar (`dicaDeslizar` no fim do app.js, flag localStorage validamais-dica-deslizar, só Perecíveis/aba Loja). Foi pedida pelo usuário (não é o tour antigo); não recriar o tour geral sem pedido.
- v548: o deslizar retira direto, sem perguntar o motivo (registra «Outro»; toast com «Desfazer»). O botão Retirar continua perguntando.
- v547: cartão aberto sem a caixa de nota e os atalhos (CSS esconde .pi-nota/.nt-fav; a nota antiga ainda aparece no balão). Perecíveis: deslizar o cartão para o lado (>38% da largura ou 130px) abre o «Retirar» com motivo; nav.js não troca de aba quando o gesto começa num `#list .pitem`.
- v546: Perecíveis (visão lista): cartão sem moldura — só faixa fina de cor na lateral, degradê suave da cor da urgência, linha fina entre itens, foto recortada maior (78px). Grade e FLV não mudam.
- v545: silhueta virou o padrão oficial (opção removida de Mudar layout; silOn() sempre true; foto que não recorta continua quadrada e aparece na Saúde). Recortes ficam no IndexedDB `validamais-sil` (chave = tamanho:hash da foto), carregados antes do 1º render; a splash espera. Enquanto o recorte não está pronto a foto fica escondida (classe `.silw`), sem piscar o quadrado.
- v544: Saúde › «foto sem recorte» ignora os pesáveis (produtos com código de balança). Sem entrada no popup.
- v543: Saúde › «foto sem recorte»: mostra a miniatura da foto atual; ao trocar a foto confere o recorte na hora e avisa («Deu certo» ou «ainda não deu»); o produto trocado fica na lista com ✓ verde nesta sessão.
- v542: corrige a Saúde piscando sem parar: o recorte repintava a tela a cada foto terminada; agora repinta uma vez só quando a fila de recortes acaba. Sem entrada no popup (correção do v541).
- v541: Saúde do app ganhou «foto sem recorte» (por setor): lista os produtos cuja foto o recorte da silhueta (v540) não conseguiu; confere todas as fotos em segundo plano (silPronto(d,true)) e repinta sozinha. Botão 📷 Foto para trocar e 🔎 para achar imagem com fundo branco.
- v540: foto só com o produto (silhueta). `silRecorta` tira o fundo claro ligado às bordas no próprio aparelho (cache em memória `silCache`); só aceita se o fundo é claro/uniforme e sobra 1 bloco de produto, senão mantém a foto quadrada. Classe `.sil` em `.pgt` e `.ico-lado`. Opção em Mudar layout (localStorage validamais-silhueta, padrão ligado). Foto original no Firestore não é alterada.
- v539: Perecíveis abre com a lista inteira (sem grupos, só a cor por urgência, ordenada por validade). Menu ⋮ › «Agrupar por urgência» / «Mostrar lista inteira» (localStorage validamais-grupos, por aparelho). FLV continua agrupado.
- v538: o aviso «Nova versão disponível» mostra todos os itens da novidade (antes só o 1º; versão sem entrada mostrava a nota da anterior). Regra: toda versão visível ao usuário ganha entrada em updates.json. v537 passa a ser anunciada aqui.
- v537: cores dos grupos de Validades mais fortes (fundo 24%→11% degradê, borda 62%, faixa 7px, sombra colorida, miniaturas com borda 3px). Sem novidade no popup.
- v536: Saúde › Códigos repetidos: «Unir neste» passa a unir também entre setores (antes só dentro do setor e nada mudava); mesmo nome em setores diferentes não conta como repetido. Popup de novidades reúne v533–536.
- v535: Escala 5x2: 25/01/2027 (Aniversário de São Paulo, feriado municipal) adicionado a ESC_FER com t:"m". Os feriados de 2026 anteriores a nov. não estão na lista (a escala começa em nov/2026); em 2028 incluir 25/01 de novo.
- v534: «Cores e prazos» virou «Mudar layout»: só fotos nos produtos, estilo (lista/grade) e tamanho da letra. Removidos prazos, conjuntos/seletores de cor e sirene do menu (valores salvos continuam valendo).
- v533: miniaturas dos grupos fechados em onda (vencido/hoje 72px, 1–3 dias 60, 4–7 dias 48; cada item 5px menor que o anterior). Sem novidade no popup.
- v532: removidos o «Histórico da equipe» (v530) e o tour do cartão (v531), a pedido. Não recriar sem ele pedir.
- v528–530: `equipeAbrir()` «Histórico da equipe» (link `#verEq` abaixo de «Retirados da loja»): por pessoa, acordeão, período hoje/ontem/7 dias, sem emoji; toque na ação abre o item (`abreItem`). Lê `acessos` (precisa de regra de leitura para todos). Sem emoji/parabéns por pedido do usuário.
- v527: Atividade: corrigido choque de classe (`.atvf` era do filtro e da foto → foto virou `.atvfoto`); linhas com barra colorida por ação (`a-cadastrou` etc.), motivo em pílula, foto 56px. Sem entrada em updates.json (usuário não quer aviso).
- v526: volta ao visual anterior à v525 (sem resumo do dia). Sem entrada em updates.json.
- v525: (desfeito na v526, a pedido do usuário) resumo do dia `#vHero` no topo de Validades. Não recriar sem ele pedir.
- v523/524: `fitCodigos()` encolhe `.ccode` da lista de etiquetas até caber (antes cortava 13 dígitos); refaz via ResizeObserver quando a aba aparece.
- v522: `pluH(v)` destaca o último dígito do PLU (`.plu-u`, vermelho) em Pesáveis, cartão, Cadastros, duplicados.
- v521: Atividade: verbos claros (lançou uma validade / corrigiu um lançamento / apagou da lista), nome em destaque, validade com dias, quantidade, motivo e foto (`atvItem`/`atvFoto`). Sem entrada em updates.json (pedido do usuário: não mostrar nas novidades).
- v520: tela de abertura sem o texto «Carregando as fotos…».
- v519: `#splash` (index.html + `splashAbertura` em app.js): fecha quando lista + fotos prontas (FIDB.n>0 ou fotosPronto) ou em 5 s; toque fecha na hora.
- v517: fotos em IndexedDB `validamais-fotos-cache` (`fidbCarrega`/`fidbGrava`): carregadas ao iniciar o Firebase, gravadas a cada mudança vinda de `fotosTodas`.
- v516: tela de Cadastros (`cSalvar`) também chama `fotoMove` ao renomear (era o caminho que faltava).
- v515: Saúde: `fotoCasar(SS)` acha fotos órfãs (nome sem produto) cujo conjunto de palavras ⊆/⊇ o nome de um produto sem foto; botão «Recuperar» chama `fotoMove`.
- v512: `fotoDe` usa a foto do nome sem gramagem (`semGram`) quando o nome novo não tem foto (recupera renomeações antigas).
- v511: botão ✓ OK em «Nomes sem gramagem» (`nomesOk`, Firestore sh_cfg/nomes_ok + localStorage `validamais-nomes-ok`); também some do aviso ao salvar.
- v510: pesáveis (codigo_balanca/plu) fora do aviso e da lista «Nomes sem gramagem».
- v509: `nomeSemGramagem` ignora nomes com KG/fracionado/granel/pesável (`POR_KG_RE`).
- v508: `fotoMove(de, para)` leva a foto para o nome novo ao renomear (save, Saúde «ren», unir/nomes parecidos). Foto é guardada por nome (`fotoK`).
- v506: Admin lembra o último setor (localStorage `validamais-setor-adm`, gravado em trocaSetor).
- v505: aviso ao salvar nome sem gramagem nos Perecíveis (`nomeSemGramagem`, só nome novo/alterado, não em lote) + seção «Nomes sem gramagem» na Saúde do app.
- v503: caixa de lote (#loteInfo) mostra a foto do produto (`loteFoto`/`lotePinta`, espera a foto chegar da nuvem).
- v502: `efeitoSai` faz a foto do item voar (clone `.foto-voa`, WAAPI) ao retirar; some com reduced-motion.
- v501: FLV: linhas da lista de Etiquetas mostram foto (`etqFoto`, usa `balFoto`: foto exata ou da família).
- v500: foto (.pgt[data-id]) da prévia do grupo recolhido abre o grupo e o card do item (openId).
- v499: toque no selo de lote (.pi-lotes) abre `loteLista(id)` com todos os lotes do produto (sem local).
- v498: tocar em «ONLINE» (`#rodOn`/`#onChip`) mostra a lista de nomes só para o Admin; os outros perfis veem só o número em um aviso.
- v497: Admin escondido — `perfilEscolher(troca, comAdmin)`: a opção Admin só aparece com `comAdmin` (10 toques na versão) ou se o aparelho já é Admin; primeira escolha mostra só FLV e Perecíveis.
- v496: REMOVIDO o perfil/setor Fiscal (consulta de cadastros/códigos, modal de códigos, filtro/seletor de setor em Cadastros, scanner modo fiscal, CSS). Perfil «Fiscal» salvo em aparelhos cai na escolha de perfil.
- v495: REMOVIDO o setor KÓRIN (aba Contagem, recebimento/vendas, relatórios, escolha de itens, chip do menu, CSS `.k*`). `KOR`/`isKor`/`sh_cfg/korin` não existem mais; cadastros com categoria "KÓRIN" viram FLV na leitura. Fotos na contagem (v484/v485) saíram junto.
- v494: removida a área Flores (código ~110 linhas do app.js, CSS `.fl*` e item de menu `#mnFlores`). Dados antigos em `sh_cfg/flores` e `validamais-flores` ficam sem uso.
- v493: Atividade enxuta: filtro «Pessoa» + botão «Entradas e telas» (filtro "@tudo"); por padrão só ações; sem linha perfil/setor; nomes via `semAdmin`.
- v492: menu ⋮ sem «Produtos novos» (`#mnHist` e handler em menu.js removidos; o modal `#phModal` e `phOpen` continuam no código, sem acesso).
- v491: Validades em acordeão (abrir um grupo fecha os outros, rola a barra ao topo); barra do grupo aberto `position:sticky` abaixo do topo; post-it maior (16px, 3 linhas, sem sobrepor a foto).
- v490: nomes da prévia `.pgn` com min-width:0/overflow hidden para não vazar da barra.
- v489: prévia na barra de grupo fechado (`.pgp`: até 4 miniaturas `.pgt` com dias, `+N`, nomes); `prevHtml(g)` usa as linhas já ordenadas; some com o grupo aberto; não aparece em «Dentro do prazo», com busca ou filtros.
- v488: aviso de validade muito longa no `save()` (>180 dias; FLV >60), só quando a data foi alterada; `askConfirm` com «Corrigir a data» devolve o foco ao `#expiry`.
- v487: Pesáveis não foca mais a busca ao abrir a aba (removido o foco automático da v470).
- v486: Atividade dos usuários sem abas «Buscas» e «Erros» (e sem linhas de erro na lista); removidas as consultas `pbh-*`. O registro de erros/`pesHist` continua gravando, só não é exibido.
- v485: foto na contagem do KÓRIN restrita ao perfil Admin (`kFotoN` checa `PERFIL === "Admin"`), a pedido — personalização exclusiva do Admin.
- v484: KÓRIN com foto na contagem (`kFotoN(nome)`: `.krow` e sugestões `.kpk`; segurar amplia via `fotoSegurar` em `#kLista`; repinta em `fotoIcones` com `SETOR === KOR`). Vendeu (tabela `.kvr`) ficou sem foto.
- v483: menu ⋮ sem «Cadastro manual» e sem «Perfil deste aparelho»; trocar perfil = 10 toques seguidos (≤2 s entre eles) em `#appVer` (rodapé) → `perfilEscolher(true)`.
- v482: tour removido (tour.js, item de menu e CSS).
- v588: `silRecorta` descasca até 3 px de branco colado no fundo e recusa o recorte (→ `false`, lista «foto sem recorte» da Saúde do app) se sobrar branco nos cantos do contorno ou na borda (>50%). `silKey` prefixo «5:» (recalcula o cache).
- v589: Saúde do app, «foto sem recorte»: botão «✓ OK» (`data-a="fok"`) guarda `f:<nome>` em `nomesOk` (sh_cfg/nomes_ok, compartilhado) e some da lista.
- v590: Saúde do app: `.shimg` com o mesmo tamanho/corte/borda da lista (60px cover + borda; recortada 100px contain + sombra).
- v591: `silRecorta` recusa o recorte quando >50% do produto é quase branco (Muai Mel); `silKey` prefixo «6:».
- v592: `silRecorta` = 1ª tentativa normal (T=24); se recusar ou for produto branco, 2ª tentativa `silRecorta1(src,6)` («apertado»: sem descascar/sem checagens de branco) + contorno cinza nas bordas. `silKey` «7:».
- v593: fotos recortadas na lista: caixa 100px com padding 9px (produto ≤82px, centralizado); estrela da promoção 128% sempre visível.
- v594: `saudeCalc` não exclui mais quem tem `codigo_balanca` da lista «foto sem recorte» — pesáveis com foto quadrada também aparecem na Saúde do app, com o PLU na linha. Validades e Pesáveis continuam usando `silPronto`/`.sil` (silhueta) para todas as fotos; as que falham no recorte ficam quadradas e são avisadas na Saúde.
- v596: **só para o operador «Renato»** (`ehRenato()`: nome salvo em `validamais-operador` contém a palavra «renato», qualquer perfil): no cartão aberto da Validades (`.pi-foto`) e no Editar aparece «🔎 Buscar na internet» (`data-fnet`, abre o Google Imagens com EAN + nome, em `fotoClique`) e, mesmo com foto já existente, «Trocar» / «Outra imagem» (antes só o Admin). Depois de baixar a imagem, o fluxo é o de sempre: «Escolher imagem» → `fotoSalva`. Sem download automático (decisão da v437). Apagar foto continua só do Admin. Sem entrada em `updates.json` (ninguém mais vê a mudança). Teste de lógica: operador/perfil × foto sim/não × cartão/Editar.
- v597: **recorte da silhueta entende fundo xadrez**: `silXadrez(px,w,h)` (chamada no começo de `silRecorta1`) vê se as bordas têm dois cinzas neutros que se alternam (≥6 saltos, 2 picos de luminância) — é a falsa transparência que o Google/prints salvam como pixels — e pinta de branco o xadrez ligado às bordas; o resto do recorte segue como fundo branco e o que era xadrez nunca volta como produto (`xzm`). Vale também para fotos já salvas (sem reenviar). `fotoReduz` agora enche o canvas de branco antes de desenhar: PNG com transparência de verdade não vira fundo preto no JPEG. `silKey` prefixo «8:» (recalcula o cache). Fundo liso (branco ou cinza) não mudou. Teste: Chromium + foto do Ninho (xadrez 77/128), fundo branco, cinza liso, xadrez claro e PNG transparente.
- v598: `silXadrez` ajustada para o JPEG real do app (foto reduzida a 360 px, q 0,65 espalha os dois cinzas): pico com janela ±8 e tolerância ±16. Com xadrez, depois do recorte: (1) `xzm` (pixels de xadrez) nunca volta como produto, nem entre dois potes (fim dos pedaços brancos); (2) franja cinza neutra colada no fundo sai (2 px, `xzm.lo`..205); (3) só o maior bloco é produto (pontinhos soltos do ruído do JPEG viram fundo). Teste: reproduzir o caminho `fotoReduz` → `silRecorta` com a foto do Ninho (PNG com xadrez 77/128) no Chromium.
- v599: **cantos brancos entre as peças** (ex.: 6 potes de iogurte sobre fundo branco liso): o «fechamento» das v571/572 devolvia como produto os cantos de fundo cercados por 3 lados. Agora só roda se o produto tem ≥10% de pixels brancos (`branca`; o Ninho tem 2,3%; caixa/pote branco ficam IGUAIS ao antes no teste A/B). `silKey` prefixo «9:» (sem isso o recorte antigo ficava no cache IndexedDB). Reproduzido com a foto do Ninho sobre fundo branco no Chromium (`fotoReduz` → `silRecorta`).
- v600: **tocar na versão confere atualização**: o `#verTop` (versão no cabeçalho, só Admin/`body.adm-on`) virou botão (`role=button`, Enter/Espaço) e chama `check(true)`; o do rodapé (`#appVer`, 1º e 2º toque) também. `check(manual)` agora diz o resultado em toast: «Você já está na versão mais recente (vNNN)», «Nova versão disponível…» (e mostra o banner verde «Atualizar») ou «Não consegui verificar agora…». A conferência automática (ao abrir e ao voltar ao app) continua silenciosa. Sem entrada em `updates.json` (só o Admin vê o cabeçalho). Teste no Chromium com `version.json` simulado (igual/nova/falha) e teclado.
- v601: estrela da promoção atrás da foto: 128% → 116% da caixa de 100 px (`.pi-lead.promo::before`, regra v593 em `app.css`); espaço entre duas promoções seguidas (v595) de 28 px → 20 px para acompanhar. Se quiser mexer de novo, é só esse `width`.
- v602: estrela da promoção 116% → 106% da caixa da foto (pedido: «diminuir um pouquinho mais»); espaço entre promoções seguidas 20 px → 14 px. Histórico do tamanho: 136% (v578) → 112% (v583) → 128% (v593) → 116% (v601) → 106% (v602).
- v603: `promoSeloOn()/promoAplica()` usam `validamais-promo-selo` (padrão 1) → `body.promoselo`. CSS esconde `.pi-lead.promo::before` (estrela) e transforma `::after` em selinho vermelho «PROMO» no canto superior direito da foto (rotação 6°, anel branco no tema claro / escuro no escuro). Checkbox `#vsPromo` em `visAbrir()` desliga → volta à estrela (com o tamanho 106% da v602 e o espaço de 14 px da v595/v602); por isso a regra de espaçamento virou `body.vidro:not(.promoselo)`. Sem campo novo no Firestore, sem tocar em `firestore.rules`. Teste: Chromium, selinho padrão → desliga → recarrega → estrela volta; vidro ligado, margem 8 px no selinho e 14 px na estrela.
- v604: nota do produto (`.pi-bubble`, «Rebaixa feita» etc.) deixa de ser post-it inclinado de 16,5 px e vira **etiqueta reta e pequena** (12,5 px, 1 linha com «…», fundo âmbar claro `#fff3c4`, borda `#e6c34a` e filete esquerdo `#e0a800`; legível no claro e no escuro), alinhada à foto com 10 px de respiro em cima. Regras novas no fim de `app.css` com `html body .pi-bubble` (as antigas v480/v48x ficam por baixo). Nota completa aparece ao abrir o cartão. Teste no Chromium: nota curta e longa, sem rotação/clip-path.
- v605: **botão «Voltar ao topo»** (`#toTop`, `.totop`, criado em `app.js` perto do listener de `scroll`): só na aba Validades (`body.dataset.tab === "Loja"`), aparece depois de ~1,2 tela de rolagem, canto inferior esquerdo (48 px, fundo escuro + filete dourado, igual ao botão de bipar), toque sobe suave (`auto` se o aparelho pede menos movimento); some com o teclado numérico (`body.np-open`). Pedido: na lista longa de Perecíveis era preciso deslizar muito para voltar ao início. Nota: `curTab` não é visível naquele ponto do arquivo, por isso usa `body.dataset.tab`. Medido no Chromium (40 itens): sobram ~254 px em branco abaixo do último item (listTotal 20 + panel 14+12 + tabLoja ~34 + `.app` 110 + rodapé); não mexi nisso.
- v606: **3 dias = laranja** (`.pitem.pd3`, classe posta em `app.js` quando `daysLeft(p.expiry) === 3` e há prioridade): antes 3 dias saía do mesmo vermelho de hoje/amanhã/2 dias (`visCfg().red` = 3). Agora a escala é vermelho (0–2 dias) → laranja `#ff7a00` (3) → amarelo (4+). Regras no fim de `app.css`: `--tc` (via `--c3`), fundo mais carregado (55% → 12%) e o ícone de alerta (SVG do `.pi-nome::before`) em laranja. Só a lista; os chips de filtro e os cabeçalhos de grupo não mudaram. Testado no Chromium, tema claro e escuro, com itens de 0, 1, 2, 3, 3, 4 e 6 dias.
- v607: **escala de urgência com degraus** (a v606 só pintava o 3 dias e ficava abafada no tema escuro). `app.js` põe `pd1/pd2/pd3` (dias restantes 1–3) no `.pitem`; `app.css` (fim): hoje `#e11d2e` → amanhã `#f0352b` → 2 dias `#f4601a` → 3 dias `#ff9500` → 4+ amarelo `#f2c200`. A **etiqueta de dias passa a ter a cor do prazo** (antes branca no escuro e preta no claro em todos), com halo de 3 px; fundo do cartão 52% → 11%; filete lateral 6 px. Cores ajustáveis por variável (`--c1`, `--c2`, `--c3`). Só a lista em estilo vidro; filtros por prazo e cabeçalhos de grupo não mudaram. Testado no Chromium, claro e escuro, com 0, 1, 2, 3, 3, 4 e 6 dias.
- v608: **fotos piscando ao abrir**. Medido no Chromium com Firebase simulado (30 produtos, fotos e recortes já guardados): a lista era refeita **6 vezes** em ~1,6 s (a 6ª depois que a tela de abertura saía) e o 1º desenho mostrava o quadradinho de câmera. Agora: (1) `render()` só escreve em `#list` se o HTML mudou (`Ls._h`; o esqueleto inicial zera `_h`) → 1 repintura na abertura normal, 2 quando precisa recortar de novo; (2) a tela de abertura (`splashAbertura`) também espera `silFilaN <= 0` (recortes pendentes), respeitando o teto de 5 s; (3) `icoLado` mostra espaço neutro (`.ico-carr`, sem câmera) até as fotos do aparelho serem lidas (`FIDB.lido`/`fotosConhecidas()`), depois o ícone de câmera só nos produtos realmente sem foto. **Não trocar a chave `silKey` (prefixo «9:») sem necessidade**: cada troca refaz o recorte de todas as fotos na abertura seguinte (foi o que aconteceu nas v597 e v599). Teste: `abertura.mjs` (Playwright, contexto persistente, `vendor.js` falso com snapshots cache→servidor).
- v609: **setor Plantas** só para o operador «Renato» (menu ⋮ › Plantas): cadastro com foto, cuidados por espécie, rega a cada N dias com estação, lista Atrasadas/Hoje/Próximas, «Reguei» com Desfazer e aviso diário às 08h. Detalhes na seção «Plantas». Sem entrada em `updates.json`. Teste: `fonte/tools/plantas-test.mjs`.
- v610: catálogo de Plantas segue a rotina da loja (orquídea/zamioculca 7 dias, poinsétia 3, pinheiro de Natal 2, jiboia/samambaia 2, «Planta de balde grande ou pendurada» 2) e o ajuste por estação foi removido (app.js e sw.js). Sem entrada em `updates.json`.
- v611: tela Plantas vazia ganha «Adicionar as plantas da loja» (`plSemeia`): cria orquídea, zamioculca, poinsétia, pinheiro de Natal, jiboia e samambaia com o intervalo do catálogo e sem data de rega (aparecem «Regar hoje» até tocar em «Reguei»); não duplica espécie já cadastrada. Sem entrada em `updates.json`.
- v612: **Plantas com o visual de Perecíveis** (só Renato). `plCard`, `plDetalhe` e `plForm` agora passam a foto por `silPronto()` e usam wrapper `.sil`/`.silw` (o `silPatch()` repinta a silhueta quando o recorte termina, inclusive fora de `#list`); detalhe e formulário mostram a imagem `contain` com sombra, sem quadrado. CSS novo no fim de `app.css`: `body.vidro .plv .plc` com cartão vidro (borda translúcida, blur, filete na cor da urgência via `--plc`), `.plf` 100 px saltando para fora, etiqueta de prazo em pílula e mesmo fundo radial no tema escuro. `plNetBusca(q)` abre o Google Imagens com «espécie/apelido + fundo branco» e o toast da v596; botões `#plMnet` (detalhe) e `#plFnet` (formulário, junto de Tirar/Escolher). Sem campo novo no Firestore (continua `sh_cfg/planta-<id>.img`), sem mexer em `firestore.rules` e sem entrada em `updates.json`. Não trocar `silKey` (prefixo «9:»).
- v613: **foto da planta 30% maior** (`.plf` 100 → 130 px no cartão, `.plfbox` 100 → 130 px no formulário, `.pldimg` 230 → 300 px no detalhe; padding da imagem 9 → 12 px; `margin-top:-52px` mantido para a foto continuar saltando do mesmo ponto). Com a foto maior, `.plc` passou a `display:grid` (foto na coluna 1 ocupando as duas linhas, texto na linha 1 e botão «Reguei» na linha 2) — sem isso o texto ficava com 6 px de largura; agora tem 114 px e o botão continua com 107 px. E **«Retirar rega» no detalhe** (`#plMun`, só aparece quando a planta tem última rega): `plRetiraRega(id)` limpa `p.u`, salva, repinta e reabre o detalhe, com aviso «Rega retirada» e «Desfazer» que restaura a data anterior. O «Desfazer» do aviso de 6 s do `plRegou` também passa a atualizar o detalhe se estiver aberto. Continua sendo o campo `sh_cfg/plantas.l[].u` — sem campo novo, sem `firestore.rules` e sem entrada em `updates.json`.
- v614: **Plantas com o cartão idêntico ao de Perecíveis** (só Renato). `plCard` agora gera `<article class="pitem pr…">` com os mesmos `.pi-main/.pi-lead/.ico-lado.sil/.pi-txt/.pi-badge/.pi-act` de `app.js:613-621`; a única diferença é o conteúdo: espécie/local/vasos e status de rega no lugar de quantidade/validade, etiqueta `REGAR HOJE`, `AMANHÃ`, `ATRASADA há N dias` ou `N dias`. `plPrCls`/`plBadgePar` mapeiam os dias para as classes `prv/prh/pd1/pd2/pd3/pry/prok` da escala v607, e `plFotoLado` lê só `plFt` (nunca `fotoDe/fotoK/fotoCache`, que são keyed por produto e campo `d`). Foto continua 30% maior (130 px) — por isso `.pi-main` em `#plLista` usa grid (foto na coluna 1, texto+badge na 2, botão «Reguei» na linha 3), e o CSS vidro passou a valer também para `#plLista` (`:is(#list,#plLista):not([data-visao=grade])`). Sem `data-fin/.pi-foto/.plb/.pi-novo` no cartão de planta (evita conflito com os listeners de `#list`); clique em `data-pr` rega, clique no restante abre detalhe. **Especialista em plantas**: `PL_CAT` ganhou 5º campo de sinônimos e 6º de ficha completa; as 6 espécies pedidas (Bonsai de jabuticaba, Zamioculcas, Lírio laranja, Antúrio, Rosa do deserto e Flor de Natal/Poinsétia) foram pesquisadas em NC State Extension Plant Toolbox, RHS/Wikipedia e IFAS-UF, com rega, luz, solo, adubo/poda, pragas, toxicidade e curiosidade no detalhe (`#plMcare` abre busca atualizada na internet). `plGaranteNovas()` adiciona essas 6 sozinhas na primeira abertura da v614, sem duplicar sinônimos já cadastrados (`plMesmaEsp`), com flag local `validamais-plantas-v614`. Mesmos documentos do Firestore (`sh_cfg/plantas.l[]` e `sh_cfg/planta-<id>.img`), sem `firestore.rules`, sem `updates.json`.
- v615: **Plantas como regador para iniciante + fotos no WhatsApp** (só Renato; sem `updates.json`, `sw.js` e `firestore.rules` iguais). Tudo em `app.js` (bloco «Plantas», helpers novos logo depois de `plDevidas`), CSS no fim de `app.css`, ícone `i-zap` (balão do WhatsApp) no sprite do `index.html`. Teste: `fonte/tools/plantas615-test.mjs` (40 verificações; precisa de `playwright-core` ao lado do script).
  - **Como regar**: `plAgua(p)` dá modo + quantidade de partida + teste do dedo por espécie e tamanho de vaso, sempre em quantidades simples (`plCopo`: ¼ copo 50 ml, ½ copo 100 ml, 1 copo 200 ml, 2 copos 400 ml, 1 litro). Suculenta/cacto/zamioculca/rosa-do-deserto etc. (`PL_POUCA`) usam metade; orquídea, violeta, bromélia, bambu-da-sorte e «balde grande ou pendurada» têm regra própria. É ponto de partida, não receita exata (o texto diz isso).
  - **Ainda úmida** (botão no cartão quando é dia de regar, e no detalhe): `plAdia` põe `ad` = amanhã; `plProx` usa a data maior entre a conta normal e `ad`. Pode repetir todo dia. `plRegou` apaga `ad`.
  - **Histórico**: `plMarca` guarda as últimas 12 regas (`h`) e a mais recente vira `u`; «Retirar rega» agora volta para a rega anterior (sem histórico, fica «ainda não regada»). Desfazer usa `plSnap/plRest` (u, h e ad juntos).
  - **Cadastro aos poucos**: planta nova começa **sem data de rega** (antes: hoje); atalhos «Hoje / Ontem / Não sei» na última rega, tamanho do vaso P/M/G com a água de partida, e o aviso «Planta salva» traz «Cadastrar outra» (abre o formulário limpo). Planta sem data aparece em «Regar hoje» até o teste do dedo.
  - **Topo**: `#plGuia` («Hoje: regar N plantas», teste do dedo; linha «Fotos para o WhatsApp») e `<details class="plreg">` «Guia rápido do regador» fora do trecho repintado (não fecha sozinho).
  - **Cartão**: sem repetir a espécie quando não há apelido; a etiqueta «Regar em N dias» saiu (o selo já diz); entram «Regou há N dias»/«Ainda não regada», água de partida, «Falta foto»/«Mandar foto» (borda tracejada, neutra).
  - **WhatsApp**: `plZapAbre` (janela com checkbox por planta; as que têm foto e passaram de `PL_FOTO_DIAS` = 7 dias sem envio vêm marcadas) e `plZap`: com `navigator.share` + `canShare({files})` manda as fotos anexadas e o texto (nome, espécie, local, status, última rega) e grava `w`; sem isso abre `wa.me/?text=` só com o texto e **não** marca como enviada (o usuário toca em «Já mandei»). Detalhe da planta também tem «Enviar foto no WhatsApp» (sem foto → abre a edição). A foto enviada é a miniatura salva (lado maior 360 px, `fotoReduz`), não a original. Não há número de telefone no repositório: o WhatsApp abre a lista de contatos.
  - **Corrigido**: no `#plLista` a foto de 130 px «saltava» 40 px e cobria o botão do cartão de cima e o título do grupo; agora o cartão tem `margin-top:46px` (regra no fim do `app.css`, com `html:root` para vencer as regras antigas do vidro).
  - **Não testado**: Firebase real, `navigator.share` real no celular (no teste ele é simulado), câmera real. Ideias ainda não feitas: aviso das 08h também lembrando as fotos, adubo/poda com lembrete, agrupar por bancada, reconhecer a espécie pela foto.
- v616: removida a etiqueta «Mandar foto» do cartão (a foto do WhatsApp é do conjunto todo, não de cada planta); «Falta foto» continua.
- v617: **removido tudo do envio de fotos ao WhatsApp** em Plantas (a pedido): linha «Fotos para o WhatsApp» do topo, janela de seleção, botão no detalhe, `plZap*`, lembrete de 7 dias, ícone `i-zap` e CSS `.plz*`. Fica «Falta foto» no cartão. O campo `w` que a v615/v616 possam ter gravado no Firestore fica sem uso. As partes «WhatsApp» da v615 acima não existem mais. Teste: `plantas615-test.mjs` (29 verificações).
- v618: **animação do «Reguei»** (Plantas, só Renato): `plAnimaRega(botão, fim)` troca o desenho da gota pelo regador (`i-regador`, inclina e pinga 3 gotas azuis), texto «Regando…», vibração curta e classe `.regou` no cartão; a rega só é registrada 1 s depois (`plRegou`). Vale no cartão (`data-pr`) e em «Reguei agora» do detalhe. Sem animação com `prefers-reduced-motion` (registra na hora). CSS «v618» no fim de `app.css`. O brilho do cartão (`plBrilho`) é discreto e pode estar encoberto por regras `!important` do vidro. Teste: `plantas615-test.mjs` (31 verificações).
- v620: **«Vezes por semana»** (o número que a instrutora vai escrever nos vasos). Campo `z` em `sh_cfg/plantas.l[]`; no formulário, botões 1x/2x/3x acima de «Ou regar a cada (dias)» (mexer nos dias desliga o selo). `plInt`: 1x = 7 dias · 2x = 3 e 4 dias alternados (olha o intervalo da última rega no histórico `h`) · 3x = 2, 2 e 3 dias. Espécie escolhida no formulário preenche sozinha (catálogo 7→1x, 3→2x, 2→3x). Zamioculca passou de 15 para **7 dias** (regra da instrutora: 1x/semana). Migração única `plAjusta` (chave `validamais-plantas-v619`): Zamioculca com 15 vira 7 e plantas no padrão do catálogo ganham `z`. Regras da instrutora já no catálogo: orquídea 1x, zamioculca 1x, poinsétia 2x, pinheiro de Natal 3x, balde grande/pendurada (jiboia, samambaia) 3x, água só na terra em poinsétia e pinheiro; «demais plantas» continuam com os dias antigos até ela passar o número. Teste: `plantas615-test.mjs` (43 verificações).
- v621: **regras da instrutora dentro do app** (`PL_REGRAS` + `plRegra(p)`, logo antes de `plAguaTxt`): bloco «Regras da loja (passadas pela instrutora)» no topo de Plantas e cartão «Regra da loja: …» na ficha de cada planta (orquídea 1x, zamioculca 1x, flor de Natal 2x só na terra, pinheiro de Natal 3x só na terra, balde grande/pendurada 3x, demais plantas água normal; exemplos de dia: segunda, quarta, sexta). Ela ainda **não** colocou os números nos vasos; quando colocar, usar 1x/2x/3x no cadastro. Teste: 45 verificações.
- v622: **abertura estável, sem foto sumindo e voltando** (correção geral, em cima da v621). Causas encontradas: (1) `render()` desenhava `#list` com `fotoCache` ainda vazio (quadrado neutro `.ico-carr`) e refazia o `innerHTML` quando o IndexedDB/nuvem trazia as fotos; (2) `silPronto()` escondia o `<img>` com `.silw` (`opacity:0`) enquanto recortava a silhueta e, ao terminar, chamava `render()` — outra reconstrução da lista; (3) o splash esperava `SIL.pronto && silFilaN<=0 && FIDB.n>0`, mas estourava em 5 s e deixava a lista sem imagem; (4) `r.update()` do service worker rodava no `load`, disputando rede com a abertura. Correção: `render()` mantém `SKEL` até `fotosConhecidas()` (`FIDB.lido || fotosPronto`), `fidbCarrega()` avisa uma única vez no `finally`, nova `fotosPatchLista()` troca só `img.src`/classes dos cartões, previews e Plantas (com fallback para o 1º desenho), `fotoIcones()` usa o patch em vez de `render()`, `silIdbCarrega()` e o fim do recorte também usam patch/`silPatch()` (350→120 ms), CSS `.silw` visível em `#list`/`#plLista`, splash fecha quando `_h !== null` e fotos são conhecidas (piso 500→120 ms, teto 5 s mantido) e a checagem do SW foi para 4 s depois. Ainda havia uma 2ª reconstrução no startup: o 1º `render()` pintava com `categoryFilter` vazio ("todos") e, linhas depois, outro `render()` forçava `CATSET`. Agora `catInicial` faz o 1º desenho já filtrar pelo setor e o trecho final só repinta se o valor mudou. Também no modo local `fotosTodas()` passou a ser chamado no início de `render()` (antes era no fim, então a 1ª pintagem saía sem foto e a imagem entrava ~120 ms depois via patch). Teste local: 1 inserção de `.pitem`, foto visível no mesmo instante da lista (`tLista = tFoto`), `fotoOpacidade="1"`, sem erros. Entrada em `updates.json`; nada de `firestore.rules`, emojis/tour/filtros novos; foto das Plantas continua 130 px.
- v623: **início em 25/11/2026 (quarta)**: o Renato começou nesse dia e todas as plantas já tinham sido regadas. Migração única `plInicio` (chave `validamais-plantas-v622`, chamada em `plGaranteNovas`): plantas sem data de rega ficam com `u` = `h[0]` = 2026-11-25; quem já tem data não muda; só roda com a lista não vazia. Plantas cadastradas depois continuam começando «sem data». O teste fixa a chave para não interferir nos outros testes (47 verificações). (Numeração: a v622 da «abertura estável» entrou no GitHub antes desta, por isso esta é a seguinte.)
- v625: **notas de Perecíveis com várias etiquetas, cor/ícone por tipo e autor/hora** (a pedido: ideias 1, 2 e 4). Dado: `sh_cfg/notas.n[id] = {t, por, em, l:[{t,por,em}]}`; `l` é a lista (até `NT_MAX` = 5, 60 caracteres cada) e `t` é o texto juntado com « · » só para versões antigas do app. Nota antiga sem `l` vira lista de 1 (`notasDe`). Funções: `notasDe`, `notaGrava`, `notaAdd` (não duplica), `notaTira`; `notaSalva(id,"")` limpa tudo. Cor/ícone por tipo (`NT_TIPOS`/`ntTipo`, pelo texto sem acento): rebaixa 🏷️ verde, câmara/geladeira/freezer ❄️ azul, promoção 🔥 vermelho (continua só como explosão na foto, não vira etiqueta), etiqueta 🖨️ cinza, gôndola/ilha/bancada/corredor 📍 roxo, doação/descarte/perda 🎁 laranja, conferir/fornecedor/estufada/avaria ⚠️ âmbar, outras 📝 neutro. Etiqueta mostra «Ronaldo · 16:38» (primeiro nome + hora; «ontem 16:38»; depois dd/mm). Lista: `.pi-tags` no lugar do balão `.pi-bubble` (o CSS antigo do balão ficou sem uso). Cartão aberto: campo vazio «Adicionar nota…» (Enter ou sair do campo adiciona), notas atuais com × (`data-ntdel`), atalhos viram liga/desliga; «Rebaixa feita», «Na câmara» e «Etiqueta manual» entram nas sugestões (`NT_PRONTAS`). O botão «Remover» (`.nt-rem`) saiu. Teste: `fonte/tools/nota624-test.mjs` (14 verificações); `nota-test.mjs`, `n476-test.mjs` e `r477-test.mjs` são do modelo antigo (uma nota só) e não valem mais. Ideias ainda não feitas: local como campo à parte (3), nota que expira sozinha (5), filtro por nota (6), botão que rebaixa e anota juntos (7).
- v627: etiquetas de nota **só com a mensagem** (a pedido): sem nome do autor e sem hora. `por`/`em` continuam gravados em cada nota (`l[]`), só não aparecem; `ntMeta`/`ntQuando` ficaram sem uso na tela. Valem as outras regras da v625. Teste `nota624-test.mjs` ajustado.
- **Regra de versão:** toda atualização nova entra no topo de `fonte/src/data/updates.json` (`{t, itens:[…]}`, texto curto em português do que mudou). O build copia o 1º item para `version.json` (`nota`), que aparece no aviso «Nova versão disponível». Não esquecer antes de `build.mjs --bump`.
- v629: **Ver como usuário normal** (só Admin + operador Renato): botão `#mnVerComo` no menu Mais grava `validamais-ver-como` (FLV/Perecíveis = setor atual) e recarrega; `PERFIL` vira esse perfil (`PERFIL_REAL` segue Admin), `ehRenato()` dá false (Plantas some), faixa roxa `#verComoFaixa` volta ao Admin sem senha. Teste: `fonte/tools/vercomo629-test.mjs`.
- v630/v631: área de notas do cartão aberto mais limpa: sem campo fixo (abre em «＋ Outra», `ntNovo`), atalhos só os ainda não usados (até 5), nota usada fica na lista com ×; **tocar na nota** abre editor (`ntEd`: texto + 7 cores, `NT_CORES`, grava `l[].c`). Faixa do modo normal ficou pequena e à esquerda. Teste nota624 atualizado (editor/cor).
- v632: **código repetido bloqueado** (EAN/PLU/doação): `codDono`/`codAviso`/`codConfere` em app.js. Avisa na hora ao digitar/bipar/mudar o nome (change) e no salvar; só dá para «Usar o existente» ou corrigir/tirar o código; removido «Manter os dois». Item antigo já duplicado que não mudou nome/código não trava. Limpeza dos duplicados que já existem: Saúde do app → «Unir neste». Teste: `fonte/tools/codigo632-test.mjs`.
- v633–636: **barra de rolagem rápida** (`#scrub`, fim do app.js, IIFE `scrubBarra`): fixa na lateral direita, aparece com ≥25 itens na lista; arrastar com o dedo (pointer events, `touch-action:none`) rola a página proporcionalmente; etiqueta `#scrubBolha` mostra grupo e produto; vibra de leve a cada troca; some com modal/aviso aberto. Teste: `fonte/tools/scrub633-test.mjs`.
- v637: apresentação única da barra de rolagem (`dicaScrub`, chave `validamais-dica-scrub`): cartão com animação, botão «Mostrar onde fica» (barra pisca) e «Entendi». Padrão para novas funções: mini-IIFE como `dicaDeslizar`/`dicaScrub` com chave própria em localStorage.
- v638: **filtro por etiqueta no lugar da busca**: `#search` ficou oculto (`hidden`, valor sempre vazio, ainda referenciado pelo render); faixa `#ntFiltro` (`ntFiltroPinta`, `ntSel`, `ntOk`) com botões das etiquetas existentes + contagem, «Sem nota», «✕ Todos»; marcar várias = qualquer uma; some se não há nenhuma etiqueta; grupos recolhíveis ficam desligados enquanto filtra. Teste: `fonte/tools/filtro638-test.mjs`.
- v639: com a barra rápida ligada (`html.scrubOn`) a barra de rolagem do sistema é escondida: só uma barra na lateral.
- v640: `js/nav.js` (troca de aba por deslize) ignora toques em `.ntfbar` e `#scrub`; teste no filtro638-test (CDP touch). Regra: faixas rolando na horizontal devem entrar na lista `blocked` do nav.js.
- v641: barra rápida sem trilho (`#scrub::before` oculto); só a alça amarela aparece.
- v642: filtro de etiquetas compacto: botões só com ícone (tipo «ot» usa as 2 primeiras letras) + número, em linha que quebra (`flex-wrap`, sem rolagem lateral); ao tocar, filtra e a linha `.ntf-nome` mostra os nomes + total de itens; `title`/`aria-label` com o nome; `∅` = Sem nota.
- v643: filtro de etiquetas em linha única (`.ntf-ln`, nowrap, botões encolhem até ~26px), quantidade como selo no canto superior direito do ícone; nome/total continuam numa linha abaixo ao tocar.
- v644: «Produto na área» (e variações: na loja/área de venda) ganhou ícone 🛒 e cor turquesa (`tp-ar`) em `NT_TIPOS`.
- v645: cartão aberto: etiquetas só com ícones fixos (`NT_FAV`: área, promoção, rebaixa, câmara, etiqueta manual, conferir) + «＋» (campo `.nt-novo` só aparece ao tocar); linha `.nt-nm` mostra os nomes marcados; etiquetas fora dos favoritos aparecem como pílulas editáveis (`.nt-lista`, texto/cor/×). Notas antigas «Na câmara» ≠ «Câmara» (aparecem como pílula). Teste nota624 reescrito.
- v646/647: nomezinho (9px) embaixo de cada ícone do cartão aberto (`NT_CURTO`: Área, Promo, Rebaixa, Câmara, Etiqueta, Conferir, Outra).
- v648: aba Pesáveis esconde o balão vermelho «VENCEM HOJE» (`#todayBanner`) por CSS `body[data-tab=Pesaveis]`; já era escondido em Validades; continua em Doação/Etiquetas/Cadastros.
- v649–652: **correção no celular do Ronaldo**: (1) tocar no campo de etiqueta/linha de nome fechava o cartão (o guard `.pi-nota` do clique da lista tinha sumido na v645) — agora `.nt-addrow, .nt-ed, .nt-nm, .nt-ic, input` são ignorados; (2) botão OK ao lado do campo; (3) `render()` espera enquanto há campo de etiqueta focado (`ntDigitando`/`renderPend`) para atualização de outro aparelho não apagar o texto; (4) nome do produto no cartão aberto sem line-clamp (antes sobrepunha o «Qtd…»); (5) botão de ler código some enquanto digita. Teste: `digita649-test.mjs` (viewport 340px, touch).
- v653: cartão aberto mostra o **cód. interno** (`codigo_doacao`) ao lado do EAN (`.pi-int`); sem ele, botão «＋ Cód. interno» abre campo `.int-in` + OK (usa `saveCode`: grava em todos os lotes, maiúsculas, até 12 letras/números, recusa repetido). Tocar no código existente edita/apaga. Teste: `interno653-test.mjs`.
- v654–657: **filtro por quantidade** substitui a grade de etiquetas (`QT_FAIXAS` 1–5, 6–10, 11–30, 31–60, 60+; `qtSel`, `ntFiltroPinta` reaproveitado; faixa única por vez, contagem por faixa, ✕ limpa). Filtro por etiqueta saiu da tela (filtro638-test removido; teste novo `qtd654-test.mjs`).
- v658: filtro por quantidade **simplificado**: 4 botões iguais «Todos · Qtd 10+ · Qtd 30+ · Qtd 50+» (quantidade ≥ limite; `QT_FAIXAS` = [rótulo, mínimo]); sem selos de contagem, sem rótulo QTD, sem ✕; linha pequena «N itens com X ou mais» só quando filtrando; some se nenhum item tem ≥10. Para mudar os cortes: editar `QT_FAIXAS`.
- v659/660: Doação (FLV): 3 botões com as TARAs mais usadas ao lado de «Com TARA» (`#tOpc`, `taraTop`, `taraUsa`; uso em `validamais-tara-uso` por aparelho; padrão 1/2/3 kg; a TARA atual sempre aparece). Teste: `tara659-test.mjs`.
- v661: TARA desligada (0) não esconde mais a linha da TARA: mostra «TARA desligada» + botões 1/2/3 kg para religar com um toque (antes ficava sem como voltar).
- v663: TARA_SEED = [2, 3] (sem botão de 1 kg; 1 kg nunca é sugerido por uso, só aparece se for a TARA atual).
- v664: botões de TARA fixos 2/4/6 kg (`taraTop` devolve [2,4,6]; o aprendizado por uso foi desligado, `taraUsa` só registra).
- v663/664: balões da TARA menores (26px, fonte 12px), texto «Digite o peso da balança» em linha própria.

- v665: linha da TARA = rótulo «TARA» + balões 2/4/6; tocar no balão ligado pesa sem TARA.
- v666: campo do código interno abre teclado numérico (inputmode=numeric).
- v667: busca por nome voltou (#search visível acima do filtro de quantidade).
- v668: filtro de quantidade ganhou «Qtd −10» (menor que 10); índices: 0 Todos,1 −10,2 10+,3 30+,4 50+.
- v669: filtro de quantidade = balões 10/30/50 com lógica «até N» (<=); removido −10 e os «+».
- v670: busca ignora produtos retirados.
- v671: foto do cartão usa inputs globais (`fotoIn/fotoEscolhe`) e a lista não redesenha enquanto a câmera está aberta (`fotoEsp`); OK do código interno não perde o toque (pointerdown/mousedown não desfocam). Causa provável do Juliano: input da foto estava dentro da lista e sumia num redesenho (sync) — não confirmado no aparelho.
- v673: balão +50 = acima de 50 (>); 10 e 30 = até N.
- v674: Cadastros › Novo cadastro simplificado: #cFotoBtn passou para dentro de .cfrow (Foto/Galeria/Internet em 1 linha), sem `<p class=note>`, PLU e cód. interno dentro de `<details id=cMais>` (`cMaisAuto()` abre quando há valor).
- v675: barra dos «Últimos lançados» (#novoBar): botão #novoX agora «← Voltar» à esquerda (texto «Os 15 últimos lançados»).
- v676: balões: 10 = até 10 · 30 = de 11 a 30 · +50 = acima de 50 (QT_FAIXAS[i][3] = limite inferior exclusivo).
- v677: cartão da lista não mostra mais `.pi-lt` (há X min) nos Últimos lançados; `.pi-sub b` (Qtd) em destaque.
- v678: (4) `.pi-sub` só mostra «· vence dd/mm» se dl>7, sem validade ou cartão aberto; (5) filtro 32px de altura, balão `data-novochip` «Últimos» dentro de #ntFiltro (esconde #novoBtn via `data-em-barra`; sem barra o link antigo continua).
- v679: Admin travado ao operador «Renato» (`ehRenatoReal()`): PERFIL salvo «Admin» em outro nome vira null (escolhe FLV/PER); `adminSenha('Admin')` recusa; opção Admin some do seletor. Troca de perfil comum (não-Admin) continua com a senha. LIMITE: o nome é digitado no aparelho, então quem digitar «Renato» E souber a senha ainda entra — trocar a senha se ela vazou.
- v680-683: visual: fundo neutro dos cartões (stripe lateral), `.pi-qt` selo de quantidade (testes agora leem `.pi-qt b`, não «Qtd N»), tabbar 34px, `.nt-ic` com 5 favoritos + `data-ntmore` (Mais: Conferir `.nt-x` e ＋Outra; `ntMaisId`; abre sozinho se há etiqueta Conferir/edição/nova), Retirar em contorno (confirmação com motivo já existia).
- v684: data do dia saiu do topo: `#hojeTop` ficou só o ícone do calendário (`hojeTop()` não desenha mais `<b>dd/mm</b>`; `title`/`aria-label` = «Abrir calendário»). `.hojeTop.htm` virou quadrado de 34px (30px em `body.hs`, 46px no vidro), sem padding de texto; clique e teclado continuam abrindo `calAbrir`.
- v685: calendário removido de vez: saiu o `#hojeTop` do cabeçalho (fica a marca e o menu ⋮), a função `hojeTop()`, `calAbrir()`/`#calModal`, os handlers e o intervalo de 60 s. CSS `.hojeTop*` e `.calh/.calg/.cald/.call/.calp` removidos. Não há outro atalho para o calendário.
- v686: etiquetas rápidas do cartão de produto (`.nt-i`, NT_FAV) mostram só o ícone, sem o nome embaixo; cada uma fica sempre com a cor do seu tipo (produto na área, câmera, etiqueta, promoção, rebaixa, conferir), e o estado ativo ganha borda/sombra mais forte.
- v687: ícones das etiquetas rápidas um pouco maiores (22px, botão 46px) para facilitar identificação.
- v688: removida a linha de texto `.nt-nm` (nomes/dica) acima/abaixo da faixa de ícones rápidos no cartão aberto; ficaram só os ícones.
- v684: revertido o fundo neutro dos cartões (voltou o degradê por urgência; o resto do v680 fica: selo de quantidade, abas, 5 ícones+Mais, Retirar contorno); filtro 24px; `#hojeTop` escondido por CSS (calAbrir/calendário continuam no código, sem acesso).
- v690: ícones de etiqueta sem texto (span oculto); identificação = toast com o nome ao tocar + lista das marcadas por nome (`.pi-tags`/linha abaixo) + title/aria-label.
- v692: `.pi-tags` da lista fechada = só ícones (30x28), `data-tagnome` + toast ao tocar; cartão aberto mantém nomes (`.nt-lista`).
- v693: notificações de validade removidas: `notifVerifica` retorna false, `notifPerObrig` sai direto, NTK sempre `on:false` (+ limpa periodicSync e cache vm-cfg), `verificaVenc` do sw.js retorna, menu `#mnNotif` oculto, sirene (vibrate 250/120…) e `setAppBadge` removidos (só clearAppBadge). Notificações de plantas (Renato) intactas.
- v695: `.pi-tags` da lista vira absolute (canto inferior direito do .pitem); filtro com min-height:26px!important (havia min-height global de botão que mantinha ~40px).
- v696: «Saúde do app» — a seção «FLV sem código interno (todos)» agora aparece em qualquer setor e lista TODOS os produtos do FLV sem código de doação, inclusive os que já têm EAN/balança (EAN copiável); `todos: true` mostra a lista inteira, sem corte de 10 itens.
- v697: lista do sistema atualizada para 269 códigos (folhas 2-6, descrições corrigidas); «Conferir pela lista do sistema» agora grava/corrige códigos e abre um relatório com todos os que encaixaram, os já certos, os ignorados por ambiguidade e os que faltaram. Fora do app, 6 códigos foram aplicados diretamente na nuvem (5 correções + 1 novo) e o relatório completo ficou em `RELATORIO_CODIGOS_INTERNOS.md`.
- v698: nome único «Código interno» (antes «Código de doação» no FLV) em todos os textos visíveis; campos internos (`codigo_doacao`, ids `cDoacao`/`cDon`/`dCod`) NÃO mudaram.
- v699: Saúde › «FLV sem código interno»: botão OK por linha (`data-scok`), guarda nomes normalizados em `validamais-sem-interno-ok` (só neste aparelho); «Mostrar de novo os N marcados» limpa.
- v700: topo sem logo: `header{display:contents}`, `h1::before` oculto, `#moreBtn` absolute no canto da linha das abas, `.top h1` (chips online/versão, só Admin) numa linha fina abaixo das abas.
- v701: cartão da lista (`#list .pitem:not(.prret)`) compacto: foto 120x112, `.pi-txt` flex-wrap corrido (nome 100% + chips), `.pi-sub2{display:contents}`, tags-ícone sobre a foto (esq/baixo). Plantas (#plLista) não mudou.
- v706: filtro de quantidade removido (`ntFiltroPinta` sempre esconde a barra e zera `qtSel`); o código das faixas fica no app.js sem uso. «Últimos lançados» = `#novoBtn` (link). tests qtd654 ficam obsoletos.
- v707: `#mnVis` (Mudar layout) escondido no menu ⋮ (hidden + CSS); a tela visAbrir() continua no código sem acesso.
- v708: `gruposOn()` sempre false e `#mnGrupos` escondido (Perecíveis sempre lista inteira; FLV segue agrupado como antes).
- v709: `#mnErro` (Feedback) escondido no menu ⋮; a tela continua no código sem acesso.
- v711: `.pi-tags` agora dentro de `.pi-sub2` (fim da linha de chips), não mais sobre a foto.
- v712: `.pi-tags` padronizadas (28×26, fundo neutro, linha própria).
- v713: #moreBtn 34px, alinhado às abas.
- v717: desfeito o layout B (v714–716); volta ao cartão da v713.
- v718: nome em 1 linha (`.pi-nt` com ellipsis; NOVO fixo).
- v722: abas inativas transparentes.
- v723: .tabbar fixa embaixo; .fabwrap centralizado; .top sem backdrop-filter (senão prende o fixed).
- v726: topo compacto, abas menores, esconde #verComoFaixa/#toTop/#scrub; aba ativa → topo.
- v727: #search fixed no topo; abas 28px.
- v729: leitor: useBarCodeDetectorIfSupported, fps 24, 1080p; overlay #reader::before/::after; flash .lido.
- v731: Pesáveis redesenhado em CSS (grid .pes-main; busca fixed; toolbar no topo).
- v734: #cadVoltar (só em data-tab=Cadastros); #todayBanner/#topAlert só na Loja.
- v736: #cSalvar 38px.
- v737: #cSalvar 32px.
- v738: #cForm destacado; #cSalvar sobe p/ linha do #cMais (margin-top:-40px, só fechado).
- v740: SW: ?v= cache-first, demais stale-while-revalidate, página/version.json rede com limite 1,5 s; splash 40 ms/2,5 s máx/220 ms.
- v741: splash com progresso real (#spPct/#spRing), sai só com dados+lista+fotos+imagens da 1ª tela; teto 7 s.
- v742: splash só 1x por sessão (sessionStorage vm-aberto → html.sem-splash).
- v743: pull-to-refresh próprio (#ptr) sem location.reload; overscroll-behavior-y:contain em html+body.
- v744: scrub escondido; #scrubZona (22px, toque longo 400 ms) ativa #scrub.ativo; dica automática desligada.
- v745: alça visível (#scrubZona::after); MIN 10.
- v746: #scrubAlca (72px, acompanha scrollY, arrasto direto) no lugar do toque longo.
- v747: html.busca-oculta (scroll) esconde #search/.pesfield.
- v748: retirar(): aviso 'voltou' sem Desfazer; botão .tdesf dourado.
- v750: nomesAbreviados() (ABR) ajusta .pi-nt/.pesnome por MutationObserver; data-full guarda o original.
- v754: #fab 56x34 radius10 alinhado às abas (34px).
- v755: fotoContorna() (lasso em canvas) chamado por fotoSalva/fotoGravaNome só p/ ehRenato() e imagem da galeria; fotoGaleria definido em fotoEscolhe.
- v756: IA de recorte local (ml/: ort.wasm.min.js, ort-wasm-simd.wasm, u2netp.onnx; mlRemoveFundo); lasso passa a ser reserva. SW: pasta ml/ cache-first e sem refetch de arquivos fixos.
- v757: PERFORMANCE — nomesAbreviados() media com getBoundingClientRect por item (layout forçado, ~30 s com 175 itens a 4x CPU). Agora: canvas measureText, leitura em lote, memo por nome|largura, só itens novos (data-ok); largura livre = pai - irmãos - padding. Removido setInterval(upd,1200) do scrub.
- v758: setor FLV — abas/botões alinhados (leitor no vão, dDock acima da tabbar, #dBar no formato das abas, body min-height).
- v759: FLV sem aba Validades; 2 abas + leitor central.
- v760: foto sobre quadro preto (#06080c, radius 16) nos cartões; nomesAbreviados com checagem de fonte + reajuste se cortar.
- v761: revertido quadro preto; botão «Corrigir contorno» (silLimpa: descasca claro da borda, tira pontos/pedaços soltos, suaviza; Desfazer).
- v762: contorno definitivo — mlRemoveFundo(im,msg,alfa=true) devolve PNG com alfa suave; fotoReduz preserva PNG; silRecorta1 devolve src+'#a' p/ PNG transparente; botão Refazer contorno (IA) regrava a foto (fallback silLimpa).
- v763: selo INT <código> no cartão (.pi-cintw/.pi-cint) quando há codigo_doacao.
- v764: cartão limpo — .pi-op só se por != Ronaldo; .plb oculto.
- v765: padrão de cartão — balão 108x34 fixo, giroflex em vencidos (data-venc), INT na linha da qtd, NOVO na linha 3, vence só aberto.
- v766: cartão 4 linhas: .pi-toprow (tags coloridas), nome, .pi-sub (qtd+lote+NOVO), .pi-sub2 (INT+op); balão 98x34.
- v767: #novoBtn quadradinho (ícone + contagem).
- v768: PROMO vira quadradinho vermelho (.pi-promo) no toprow; selo antigo escondido.
- v769: botão Editar nos retirados só para Admin+Renato.
- v770: .pi-sub .pi-lotes selo amarelo; giroflex() marca data-gir nos 3 primeiros vencidos.
- v771: ntOrdem — ordem fixa das etiquetas (favoritas na ordem NT_FAV, depois alfabética).
- v772: warmCam() no pointerdown dos botões do leitor; vídeo 1280x720; soltaWarm após start.
- v773: #novoBtn volta a texto; #novoBar esconde .novotx (só Voltar).
- v774: paleta de urgência distinta (prv/prh/pd1/pd2/pd3/pry/prok).
- v775: desempenho — content-visibility nos cartões, fila serial de recortes (silEnfileira), extraCache em livre(), scroll→agenda. PENDENTES do usuário: 3 (dividir código), 5 (diagnóstico), 6 (cartão compacto), 10 (nome da etiqueta ao tocar).
- v776: cartão compacto 120px. PENDENTES: 3 (dividir código), 5 (diagnóstico).
- v777: diagnóstico (segurar #verTop/#appVer 0,9 s). PENDENTE: 3 (dividir código).
- v778: .pi-dt data no cartão; #backModal seta; toque em .pi-qt abre edit(); #saveLote. PENDENTE: 'não consigo ver a etiqueta' (perguntar), 3 dividir código.
- v779: toprow full-width no topo do pi-main com nomes das etiquetas; PROMO volta ao canto da foto (.pi-promo removido).
- v781: revertido v780 (selos chamativos PROMO/REBAIXA) a pedido do usuário.
- v782: promo = estrela amarela (chave promo-selo2, padrão 0); etiqueta Rebaixa = post-it amarelo.
- v784: desfaz v783 (volta ao layout anterior do cartão).
- v785: sem relógio/alerta no nome; só «Rebaixa» com nome na etiqueta, demais só emoji.
- v786: etiqueta «Rebaixa feita» branca com texto vermelho e contorno escuro.
- v788: desfaz v787; degradê da cor mais suave/transparente.
- v790: nome de quem lançou volta ao cartão (todos), fino e discreto, na linha da quantidade.
- v791: código interno discreto, mesmo formato do nome de quem lançou.
- v792: cartão sem amarelo: quantidade branca, lote em tracinhos, NOVO verde.
- v793: «Rebaixa feita» em balão tracejado, sem fundo.
- v794: «Rebaixa feita» sempre primeira na sequência de etiquetas do cartão.
- v795: etiqueta «Conferir» mostra exclamação vermelha na frente da foto.
- v796: etiquetas sempre na mesma linha; com 4+ a «Rebaixa feita» encurta.
- v797: etiquetas com lugar fixo (Rebaixa, Área, Câmara, Manual, Conferir), espaço reservado mesmo sem a etiqueta.
- v798: atalhos de etiqueta no cartão aberto do mais usado ao menos usado; «Conferir» sempre à mostra.
- v799: removida a faixa «Sem internet».
- v800: botão «Voltar ao início» na busca (limpa pesquisa e filtros).
- v801: filtro por etiqueta (botões com contador abaixo da busca); Voltar ao início também limpa o filtro.
- v802: removidos avisos do topo (Enviando alteração / Conexão voltou).
- v803: busca tolerante (PLU, interno, barras parcial, 1-2 letras erradas, ordena por semelhança).
- v804: todos podem trocar a foto (câmera/galeria/Buscar na internet); cada troca vai ao histórico do usuário (ação «foto»).
- v805: «Já na promoção» pergunta até que dia vale (+7/+14/+21/+30 ou data); data azul na estrela, vermelha «ACABOU» quando passa; toque na data para mudar.
- v807: volta ao layout da v805 (desfaz ticket); «Promoção até quando» abre o calendário direto, sem atalhos +7/+14.
- v808: calendário próprio da promoção: só os próximos 5 dias (amarelos) podem ser escolhidos.
- v809: calendário da promoção com o mês inteiro e setas; 5 dias em amarelo contando hoje; passado bloqueado.
- v810: calendário da promoção sem destaque amarelo.
- v812: desfaz v811 (foto volta ao visual com estrela/selo/data azul).
- v813: «Rebaixa feita» volta a ser o bilhete amarelo (post-it).
- v814: sem o texto «PROMOÇÃO» sobre a foto (fica a estrela); etiqueta quadradinha 🔥 no 2º lugar fixo das etiquetas.
- v815: «Rebaixa feita» vira quadradinho (🏷, contorno amarelo) igual às outras etiquetas.
- v816: nada acima da foto — foto no topo à esquerda; etiquetas+data na 1ª linha da coluna da direita.
- v817: filtros de etiqueta só com quadradinhos (emoji + contador).
- v818: mesma sequência de etiquetas no filtro, nos cartões e no cartão aberto (Rebaixa, Promoção, Área, Câmara, Etiqueta, Conferir).
- v819 (2026-12-06): abertura mais rápida — build comprime js/css com esbuild (fonte/package.json; sem ele copia direto), version.js leva só as 5 últimas novidades (116→1 KB), splash anima mais rápido (sai ~0,8 s mais cedo).
- v820 (2026-12-06): abertura instantânea — a 1ª tela da lista (sem fotos) é guardada em localStorage (vm-snap) e pintada por script inline no index.html antes do app.js (só mesmo dia/perfil/setor); sw.js passa a servir a página do cache e atualizar por trás (version.json segue rede primeiro; banner Atualizar limpa o cache).
- v821 (2026-12-06): fotos mais leves — recortes guardados (IndexedDB validamais-sil) reduzidos a 240 px WebP (~10 KB, antes ~100 KB); os antigos são reduzidos em segundo plano; a lista pré-pintada (vm-snap) passa a levar as fotos pequenas.
- v822 (2026-12-06): lembrete/aviso de backup desligado (backup manual segue no menu ⋮; religar descomentando 2 linhas em app.js).
- v823 (2026-12-06): Plantas com código de barras (campo cb em sh_cfg/plantas.l[]): digitar/Bipar no cadastro (modos de scan planta e plantabusca; ficha escondida durante o bipe), aviso de código repetido, linha na ficha, busca por código e botão de bipar na lista.
- v824 (2026-12-07): com filtro de etiqueta ativo a lista ordena por validade (ignora a ordem de últimos lançados e o corte do NOVO).
- v825 (2026-12-07): filtro de etiqueta mostra a faixa «Você está vendo: (etiqueta) N» + «Sair do filtro», sticky no topo (.etf-info dentro de #ntFiltro).
- v826 (2026-12-07): Etiquetas do FLV — ao segurar o item, Admin/Renato vê «Foto do produto» (Tirar foto / Escolher imagem / Buscar na internet) no #lModal; grava pelo nome com fotoGravaNome e registra no histórico.
- v827 (2026-12-07): em Etiquetas o toast sobe para cima do rodapé (antes cobria Bipar/Doação/Etiquetas) e, sem botão, não captura toque.
- v828 (2026-12-07): escala 5x2 — folga vira bloco tracejado/vazado na cor da pessoa, trabalho segue cheio; legenda .elg2; chip da lista leva a classe da pessoa também na folga.
- v829 (2026-12-09): configurações do FLV sincronizadas (sh_cfg/flv-cfg, campo j = JSON): o Admin (PERFIL Admin com setor FLV) publica tara, preço/kg, unidades e nomes da doação, etiquetas ocultas e códigos unificados; aparelhos do FLV só recebem (mapas: o do Admin vence, o que só existe local fica). Na 1ª vez publica o que o Admin já tem. Build com NOMIN=1 desliga a compressão (testes).
- v830 (2026-12-09): cartão mostra «BAL código» (codigo_balanca) ao lado do «INT» (codigo_doacao), mesmo estilo fino; em telas estreitas quebra de linha em vez de cobrir o selo de dias.
- v831 (2026-12-10): migração única (flag mig='rega1208' em sh_cfg/plantas): plantas com 'u' preenchido passam a 2026-12-08 via plMarca; sem registro ficam como estão.
- v832 (2026-12-10): Plantas sem guia do regador/regras da loja no topo; setor padrão do Admin (sem escolha salva) = Perecíveis.
- v833 (2026-12-10): removido aviso «Avisos bloqueados no navegador» da tela de Plantas.
- v834 (2026-12-10): cartão da planta mostra resumo de como regar (plAgua().modo).
- v835 (2026-12-10): Admin em Perecíveis: ⋮ › «Histórico de todas as ações» (atvAbrir(true), filtra setor/perfil Perecíveis, destaca novas desde validamais-atv-vis-per) + badge/toast de ações novas.
- v836 (2026-12-10): histórico de todas as ações sem filtro de setor, visível só ao Admin em qualquer setor.
- v837 (2026-12-10): histórico de ações visível a todos (setor próprio); só Admin vê «abriu o histórico» (a=hist), badge e Limpar.
- v838 (2026-12-11): puxar-para-atualizar ignora toques que começam em listas/cartões (só a partir do topo).
- v839 (2026-12-11): puxar-para-atualizar também ignora janelas (.modal/.sheet/dialog) e listas.
- v840 (2026-12-11): removido toast de ações novas do histórico (a bolinha do menu fica).
- v841 (2026-12-11): contorno do produto com modos Livre/Oval/Régua (polígono de lados retos + Fechar).
- v842 (2026-12-11): «Refazer contorno (IA)»: achata sobre branco, preenche buracos internos, não troca se perder >25% do produto.
- v843 (2026-12-11): contorno: removidos Livre e Régua; modos Quadrado (arrasta na diagonal) e Oval.
- v844 (2026-12-11): «Refazer contorno (IA)»: se a IA errar/cortar (perde >25%), abre direto o contorno manual (quadrado/oval) sobre a foto atual (fotoManual).
- v845 (2026-12-11): contorno: modo «Tirar fundo» (varinha: toque no fundo, flood-fill com força ajustável) é o padrão; Quadrado e Oval continuam.
- v846 (2026-12-11): remover fundo (IA): fotos com fundo liso nos 4 cantos usam flood-fill das bordas (tol 24) quando acha >30% mais produto que a IA; botão «Tirar fundo à mão»; força padrão 24.
- v847 (2026-12-11): silRecorta1 reconhece PNG com transparência em qualquer parte (>2%), não só nas bordas — evita quadrado preto em recortes que encostam nas bordas.
- v848 (2026-12-11): histórico (Admin): botão «Copiar histórico para colar no chat» (texto: data hora | pessoa | setor | ação | detalhe); limite de leitura 800 para Admin.
- v849 (2026-12-11): atalhos de quantidade (10/20/30/40/50/100) no lançamento. A confirmação de validade distante já existia (askConfirm «Validade muito longe»).
- v850 (2026-12-11): histórico registra «atualizou o app» (vX → vY + novidades; a=versao, só Admin vê); localStorage validamais-ver-log.
- v851 (2026-12-12): linha do tempo do histórico inclui as versões (a=release, de window.UPDATES_H = 20 últimas novidades com v).
- v852 (2026-12-12): puxar-para-atualizar vale na tela principal inteira (parada no topo, sem inércia, fora de janelas/áreas com rolagem própria); limiar 44.
- v853 (2026-12-12): #scrub começa abaixo do ⋮ e #moreBtn z-index 60 (barra de rolagem rápida cobria o botão).
- v854 (2026-12-12): histórico por setor: lista de pessoas e resumo «Hoje» também filtrados pelo setor (doSetor).
- v855 (2026-12-11): horário das versões no histórico = hora real do commit; build --bump grava a hora real em updates[0].t.
- v856 (2026-12-12): modo compacto nas Validades (#list[data-visao=compacto], store validamais-visao='compacto'): botão Normal/Compacto (#visSw, escondido no FLV), opção em Configurações, .pi-vc com data; layout flex; cartão aberto continua completo.
- v857 (2026-12-12): compacto: .pi-ate/.pi-excl escondidos sobre a foto; promoção vira texto em .pi-vc (' · promo até DD/MM').
- v858 (2026-12-12): Admin recebe toast quando usuário atualiza o app (a:'versao', chave validamais-ver-vis); 'versao' fora do histórico e do contador.
- v859 (2026-12-12): #visSw mais baixo (botões 26px).
- v860 (2026-12-12): logAtv('modo') ao trocar Normal/Compacto/Grade (não-Admin); visível só ao Admin como 'hist'.
- v861 (2026-12-12): sh_cfg/histvis {oc:[tipos ocultos]}; botão #atvVis (Admin) com checkboxes por tipo; padrão oculto: hist, modo; Admin vê tudo (versao sempre fora do histórico).
- v862 (2026-12-12): Admin toca numa linha do histórico → editaLinha (rot, txt, ed, txt0 no doc de acessos); 'Voltar ao original'; 'Apagar esta linha'. atvItem mostra txt puro se r.ed.
- v863 (2026-12-12): lápis ✏️ (.atvlap) nas linhas editáveis do histórico (Admin).
- v864 (2026-12-12): linhas 'release' editáveis/apagáveis pelo Admin (sh_cfg/histrel {m:{v:{txt,rot,del}}}).
- v865 (2026-12-12): compacto mostra .pi-toprow (só tags reais) e .pi-sub2 (códigos) pequenos; .pi-vc 9.5px.
- v866 (2026-12-12): compacto: .pi-ctags (etiquetas) na linha da quantidade; vc dentro de .pi-sub2 (miúdo); foto 48px contain; .pi-toprow oculta no compacto.
- v867 (2026-12-12): bipBanner(nome) (#bipNome) ao bipar em onCode (loja/balança); #qtNome grande (doação).
- v870 (2026-12-12): compacto: .pi-ctags em grid de 6 colunas fixas (tp-rb,pm,ar,cm,al,outros).
- v872 (2026-12-13): histórico único (mnAtv oculto; mnAtvPer='Histórico'); título/nota 'visão Admin'/'visão do usuário'; podeEd=ehRenatoReal() (edita mesmo em VER_COMO); log 'perso' (admin-only por padrão, histoc v2); window.vmLogPerso.
- (2026-12-13) Criado CONTEXTO.md na raiz com o resumo do projeto, rotina de publicação e preferências do Renato (para iniciar conversas novas).
- v873 (2026-12-13): Pesáveis: caixa «Mais pesquisados» (.pessug, fixa sobre a lista) com fundo sólido (tema claro/escuro/OLED/café), max-height 52vh e rolagem — letras apareciam por cima.
- v874 (2026-12-13): janela de lotes (loteLista): foto grande em balão arredondado (fotoDe/silPronto), nome em destaque, total un., cartões com selo do prazo, lançado em/por e etiquetas; botões Fechar/Novo lote menores (opção 1 do mockup).
- v875 (2026-12-13): janela de lotes com botão Retirar por lote (retirar com opc.antes) e toque no lote abre o cartão (loteAbre: limpa filtros, abre grupo). Compacto: #selBtn «Selecionar» + #selBar para retirada em lote com um motivo e Desfazer (selOn/selIds/selPinta).
- v876 (2026-12-13): compacto: segurar o cartão 450ms liga a seleção (selSegurar); removido #selBtn. Segurar a foto continua ampliando.
- v877 (2026-12-13): busca «sem validade [nome]» lista produtos sem nenhuma data (1 por código/nome; ignora os que têm lote datado); selo .pi-badge.sv inteiro.
- v878 (2026-12-13): busca «sem validade»: todos os registros sem data, um a um (sem juntar por produto nem excluir quem tem lote datado) — escolha do Renato.
- v879 (2026-12-13): busca «sem validade» mostra só registros sem data com quantidade ≠ 1 (lançamentos); cadastros automáticos nascem com qtd 1 e ficam escondidos.
- v880 (2026-12-13): aviso (#toast) com botão pode ser deslizado para os lados ou para cima para fechar, sem acionar o Desfazer.
- v881 (2026-12-14): Personalização «3 · Calendário da semana» (data-estilo=cal): #calBar com 7 dias e contagem, ‹ ›, Vencidos e Ver tudo; busca/filtros passam por cima.
- v882 (2026-12-14): balões FLV: desenhos por banca (balBanca, pelo nome) e troca única dos nomes no aparelho do Renato (balRenomeia → sh_cfg/atalhos; flag validamais-bancas): Tropical, Melão, Exóticos, Tomate, Legumes, Cítricos.
- v883 (2026-12-14): Doação: «▶ Começar doação» no lugar de «Nada lançado ainda», atalhos sobem ao começar, don.comecou; duração no resumo, romaneio e histórico (logAtv). Tempos do romaneio só neste aparelho (validamais-dtempos): firestore.rules não aceita campos novos em doacoes.
- v884 (2026-12-14): correção balões FLV: nomes antigos (banana, pera willians, cebola, limao taiti) viram os das bancas na tela e no editor (balNome), sem depender do snapshot da nuvem (balRenomeia removida).
- v885 (2026-12-14): Doação FLV — atalhos aparecem antes de "Começar doação"; botão de bipar no meio da barra, entre Doação e Etiquetas (sai o ao lado de "Buscar").
- v886 (2026-12-14): PDF da doação com título "DOAÇÃO DE <dia da semana> dd/mm/aaaa" (também no nome do arquivo).
- v887 (2026-12-14): Doação — a descrição do item mostra a TARA descontada (ex.: "TARA -2kg ×2 · -4kg"). Só na lista do lançamento; romaneio/PDF sem mudança.
- v888 (2026-12-14): Top 3 mais doados (romaneio, PDF e texto do WhatsApp) passa de 30 dias para 14 dias, contando o dia da doação.
- v889 (2026-12-14): Doação — no item, o PLU (codigo_balanca) substitui "N lançamento(s)"; sem cadastro aparece "sem PLU".
- v890 (2026-12-14): Validades (Perecíveis) — os botões Normal/Compacto ficam recolhidos em uma linha com seta; tocar mostra as opções no mesmo lugar; escolher ou tocar fora recolhe.
- v891 (2026-12-14): Validades — sai a linha/seta; a escolha Normal/Compacto fica em ⋮ → Personalização (só Perecíveis).
- v892 (2026-12-14): Validades (modo Normal) — foto com quadro menor (90×100) para não encostar no nome do produto.
- v893 (2026-12-15): Saúde do app — "FLV sem código interno": campo para digitar o código direto na linha + Salvar (confere duplicado); OK continua tirando da lista.
- v894 (2026-12-15): Saúde do app — botão "📋 Lista" em cada produto sem código interno abre a lista do sistema (busca já pelo nome); tocar no código preenche o campo.
- v895 (2026-12-15): Ícones mais claros — etiquetas: Doação 💛, Perda/descarte 🗑️ (antes iguais), Na área 🏪, Conferir 🔍 (⚠️ fica p/ fornecedor/avaria), Promoção %; Vencidos = calendário riscado. Backup/restaurar não mudou.
- v896 (2026-12-15): "Produto na área" volta ao carrinho 🛒 (o 🏪 da v895 não agradou).
- v897 (2026-12-15): Doação FLV — lista de tipos do atalho (ex.: Exóticos) com rolagem (altura limitada à tela, botão voltar fixo no fim).
- v898 (2026-12-15): "Já na promoção" volta ao 🔥.
- v899 (2026-12-15): Balão 💬 de conversa (canto inferior): canais por setor (PER/FLV) + Sugestões ao Renato; anexar produto, pedir conferência (✅/❌), vencendo hoje, passagem de turno; bolinha de não lidas e prévia; coleção "chat" no Firestore (regras novas em firestore.rules — PRECISA publicar); mensagens somem em 7 dias (limpeza feita pelo Renato).
- v900 (2026-12-15): Chat — o nome do Renato aparece só como "Renato" (sem "(Admin)"), inclusive nas mensagens antigas.
- v901 (2026-12-15): Chat no estilo WhatsApp (balão verde com ícone de conversa, cabeçalho com avatar, abas por canal, balões com cauda, ✓/✓✓ azul, cores por pessoa, campo arredondado e botão enviar verde).
- v902 (2026-12-16): Chat (balão 💬) removido por completo: código, estilos e bloco "chat" do firestore.rules. Mensagens que ficaram na coleção "chat" do Firebase não são apagadas automaticamente.
- v903 (2026-12-16): Cadastros do FLV em tabela (Produto · PLU · Interno), formulário só em «＋ Novo»/ao editar, filtro «Sem código interno», Excluir e Revisar dentro da edição. Perecíveis inalterado.
- v904 (2026-12-16): Etiquetas sem animação ao adicionar item (removido vmOk + etqEscrever no add).
- v905 (2026-12-17): Setor/perfil Fiscal de volta (reaplicado o inverso da v496: perfil Fiscal, chip de setor, Cadastros só de consulta com blocos de códigos, modal com código de barras, foto). Scanner modo fiscal NÃO voltou (fiscalScan já não existia desde a v495).
- v906 (2026-12-17): Fiscal › códigos: produto com cód. de balança e sem EAN mostra código de barras EAN-13 gerado (2 + PLU 6 dígitos + 00000 + dígito verificador) em cadCodigos.
- v907 (2026-12-17): Fiscal = só busca (FLV+Perecíveis) + cadastro próprio category "Fiscal" (invisível nos outros setores; firestore.rules agora aceita "Fiscal" — Renato precisa publicar as regras).
- v908 (2026-12-17): Fiscal: atalhos (mais consultados + ⭐ fixar) na tela de busca; guardado no aparelho (localStorage validamais-fis-uso/fix).
- v909 (2026-12-17): Fiscal: EAN curto (até 7 dígitos) conta como cód. de balança (fisCod).
- v910 (2026-12-17): Saúde do app → «Conferir PLU pela lista da balança» (LISTA_PLU, 159 itens das 2 folhas; casa pelo cód. interno ou descrição; grava codigo_balanca = PLU+dígito sem traço).
- v911 (2026-12-17): Fiscal: removidos do menu/tela o leitor (fab), Cadastros, Plantas, Histórico, Saúde, Escala etc.; sobra Tema/Personalização/Instalar.
- v912 (2026-12-17): Fiscal: botão «Cadastrar este produto» só quando a busca não acha (preenche PLU se número, senão nome); PLU primeiro no formulário.
- v913 (2026-12-17): Fiscal: escondidos todayBanner/topAlert/outAlert (avisos de validade). Notificação do sistema já estava desligada desde a v693.
- v914 (2026-12-17): Fiscal: menu ⋮ mostra Cadastros (no lugar de Personalização) → lista todos os cadastros FLV+Perecíveis+Fiscal+plantas (leitura de sh_cfg/plantas, só leitura); plantas também entram na busca.
- v915 (2026-12-17): Fiscal: cartão do produto (foto, códigos, Editar, Foto/Galeria, código de barras sob demanda, fixar).
- v916 (2026-12-17): Fiscal: cabeçalho «Fiscal de loja» (#fisHead) com total de produtos.
- v917 (2026-12-17): Fiscal: versão (fisVer) no cabeçalho; Admin volta a ver o seletor de setor (FLV/Perecíveis/Fiscal) no ⋮ dentro do Fiscal.
- v918 (2026-12-17): Fiscal: busca inteligente (fisScore: final/meio do código, PLU sem dígito, palavras em qualquer ordem, fonética + Levenshtein; ordena por relevância).
- v919 (2026-12-17): Fiscal: chips online (#fisOn → abre onChip) + versão lado a lado no cartão; chips do topo escondidos no Fiscal.
- v920 (2026-12-17): Fiscal: ⋮ ganha «Histórico das atualizações» (mnUpd, lê UPDATES) e «Histórico de ações» (mnAcoes → atvAbrir(), só Admin).
- v921 (2026-12-17): Fiscal: atalhos recolhíveis (estado em validamais-fis-atcol).
- v922 (2026-12-17): Fiscal: cadastro sem Foto/lê rótulo e sem Galeria (CSS).
- v923 (2026-12-17): Fiscal: cartão do produto — «Fixar nos atalhos» virou «← Retornar».
- v924 (2026-12-17): troca de setor: setSet não trata mais produtos do Fiscal como FLV; trocaSetor descarta vm-snap e snapSalva só grava se o setor não mudou.
- v925 (2026-12-17): Fiscal: oculta .porx (autor do cadastro).
- v927 (2026-12-17): Fiscal: cartão sem botões Foto/Galeria (foto continua aparecendo se existir).
- v932 (2026.12.18): cabeçalho com versão + online lado a lado para todos; removida bolinha de carregamento; rodapé ONLINE oculto.
- v933 (2026.12.18): chip online aparece sempre (mínimo 1) e atualiza antes da leitura de visitas.
- v934 (2026.12.18): removida a tela de abertura com bola/porcentagem; entra direto no esqueleto da página.
- v935 (2026.12.18): Fiscal: cabeçalho da página sem balão marrom (título elegante); versão e online no topo; corrigido online oculto para não-Admin (regra #onChip display:none).
- v936 (2026.12.18): Fiscal correria: busca grande em destaque, tela limpa, atalhos sempre recolhidos, 'Deixar pendente' quando não acha (lista Pendentes no aparelho, some ao cadastrar).
- v937 (2026.12.18): Fiscal: topo com ícone Valida+ ao lado de 'Fiscal de loja', abaixo chips online e versão.
- v938 (2026.12.18): Fiscal: 'Atalhos' virou 'Mais buscados', sempre abre recolhido.
- v939 (2026.12.18): Fiscal: cabeçalho (ícone, título, online, versão) colado no topo.
- v940 (2026.12.18): Fiscal: ✕ em cada item de Mais buscados para remover.
- v941 (2026.12.18): Fiscal: corrigido sumiço dos três pontinhos (header.topline escondido na v937).
- v942 (2026.12.18): botão Internet do cadastro abre seletor de fotos (Open Food Facts por EAN/nome + Wikimedia) e aplica a foto escolhida; Fiscal: nome do produto maior na busca.
- v943 (2026.12.18): Fiscal: botão 'Tirar foto' (câmera, sem ler rótulo) no cadastro/edição ao lado de Internet.
- v944 (2026.12.18): Fiscal: botão Galeria de volta no cadastro/edição (sem ler rótulo).
- v945 (2026.12.18): Fiscal: aba inferior 'Cadastros' virou 'Etiquetas' (mesma lista do FLV, sincronizada); cadastros seguem no ⋮ (flvLike).
- v946 (2026.12.18): aviso/histórico de atualização filtra novidades por setor: itens começando com 'Fiscal:', 'FLV:' ou 'Perecíveis:' só aparecem para esse setor (Admin vê tudo); itens sem prefixo aparecem para todos.
- v947 (2026.12.18): Fiscal: etiquetas com lista própria e independente do FLV (chave -fis), só o modelo/visual copiado.
- v948 (2026.12.18): Fiscal Etiquetas: busca em todos os cadastros (FLV, Perecíveis, Fiscal) com busca inteligente, até 15 resultados.
- v949 (2026.12.18): Fiscal: emoji pelo nome do produto (Chester 🍗, queijo 🧀, banana 🍌…); sem palavra conhecida, usa o do setor (setEmo/EMO_NOME).
- v950 (2026.12.18): Fiscal busca: nome primeiro, códigos em chips neutros com só os números em destaque (também no cartão).
- v951 (2026.12.18): Fiscal busca: cada resultado em cartão separado (borda, fundo, sombra, espaço).
- v952 (2026.12.18): Fiscal: Etiquetas compartilhadas entre aparelhos via sh_cfg/etq-fiscal (campo i={id:item}, merge; sem regra nova). 1ª vez junta a lista local com a da nuvem.
- v953 (2026.12.18): leitor/busca: código longo (15–30 dígitos, ex.: EAN+preço da etiqueta da balança) fica só com o EAN de 13 dígitos do começo (limpaCodigo; também nos campos de busca do Fiscal e Etiquetas).
- v954 (2026-12-19): Fiscal: quadro de editar/cadastrar mais destacado e separado da busca (borda dourada, divisória no título e acima dos botões); Salvar/Cancelar não cobrem mais o EAN (anulado o margin-top:-40px no Fiscal); «Mais códigos» (PLU) abre sozinho no Fiscal, sem caixa vazia. Testado só com dados simulados (sem acesso ao Firebase).
- v955 (2026-12-19): Fiscal Etiquetas: removidos tamanho P/M/G, quantidade e marcação de impressão (só no Fiscal); ao bipar guarda foto da etiqueta junto com o EAN (sh_cfg/etqf-<id>, campo img; item leva fo:1), compartilhada entre fiscais; toque na miniatura amplia/troca/remove; no Fiscal o botão de leitura da aba Etiquetas abre o modo etiqueta. Só verificado por sintaxe e build; sem teste no celular nem acesso ao Firebase.
- v956 (2026-12-19): Fiscal: menu ⋮ ganha «Saúde do app» (só Admin). Só verificado por build; sem teste no celular nem acesso ao Firebase.
- v957 (2026-12-19): Fiscal: em Etiquetas, tocar no produto abre o cartão dele (códigos, código de barras, Editar); Editar vai para a aba Cadastros. Só verificado por build; sem teste no celular nem acesso ao Firebase.
- v958 (2026-12-19): Fiscal Etiquetas: foto do produto ao lado do item; no cartão do produto, botão «Ver foto da etiqueta» (ou «Tirar foto da etiqueta» se não houver). Só verificado por build; sem teste no celular nem acesso ao Firebase.
- v959 (2026-12-19): Fiscal: «Relatar problema» no cartão do produto (não passa no caixa / etiqueta errada / sem código / outro, com foto e nota) e «Ocorrências» no menu ⋮ do Admin (abertas/todas, resolver, reabrir, apagar). Só verificado por build; sem teste no celular nem acesso ao Firebase.
- v960 (2026-12-19): Fiscal: barra inferior com «Buscar produto» grande em destaque (linha própria); Bipar e Etiquetas embaixo, lado a lado. Conferido por captura no Chrome com dados simulados; sem acesso ao Firebase.
- v961 (2026-12-19): Fiscal: «Total R$» no cartão do produto de balança gera o código de barras completo (2+item+centavos+dígito), igual ao da etiqueta real (R$ 7,09 → 2 00307 00709 6); leitor não cobre mais o cartão. Testado no Chrome com produto simulado; sem teste no caixa e sem acesso ao Firebase.
- v962 (2026-12-19): Fiscal: código do caixa mais legível (margem 10 módulos, pixels inteiros por barra), botão «Tela cheia para o caixa» e número para digitar. Decodificado por zxing no Chrome com produto simulado; sem teste no caixa real e sem acesso ao Firebase.
- v963 (2026-12-19): busca (vale para todos os setores): resultados com a mesma nota de busca saem por validade mais próxima, depois nome; corrige o caso do sanduíche de 19/12 aparecer depois dos de 26/12. Reproduzido e testado no Chrome com dados simulados; sem acesso ao Firebase.
- v964 (2026-12-19): alça amarela (rolagem rápida) mais lenta: arrasto relativo com ganho limitado (200 itens: de 52 para 8 px de lista por px de dedo). Pedido: iPhone do Ronaldo deslizava rápido demais. Medido no Chrome com toque simulado e dados simulados; sem teste em iPhone e sem acesso ao Firebase.
- v965 (2026-12-19): alça amarela: segurar não troca mais de aba nem puxa para atualizar (nav.js e pull ignoram #scrubAlca); zona morta de 6 px; só o 1º dedo. Reproduzido no Chrome com toque simulado (dedo escorrendo 112 px para o lado trocava para Pesáveis e zerava o scroll) e dados simulados; não reproduzi «ir para o fim» e não testei em celular real; sem acesso ao Firebase.
- v966 (2026-12-19): alça amarela colada no dedo com lista em velocidade calma; ao soltar desliza para a posição real. Pedido do Renato (opção 1). Testado no Chrome com toque simulado e dados simulados; sem teste em celular real e sem acesso ao Firebase.
- v967 (2026-12-19): Plantas: fotos guardadas também no aparelho (cópia de reserva), reparo automático na nuvem se a consulta vier sem elas, aviso de erro mostra o código.
- v968 (2026-12-20): Saúde do app › Cadastros parecidos: botão «Está tudo certo» (lista compartilhada em sh_cfg/dup-ok) e «Mostrar de novo»; contagem da Saúde ignora os marcados.
- v969 (2026-12-20): FLV: Saúde do app › FLV sem código interno: botão «OK em todos» (com confirmação).
- v970 (2026-12-20): Saúde do app em cartões recolhíveis: com problema no topo e abertos, «Em ordem» recolhidos; estado guardado no aparelho.
- v971 (2026-12-20): Saúde do app: mostra os maiores itens do armazenamento local e botão «Liberar espaço» (apaga histórico de atividade e cópias de fotos); cópia local das fotos de plantas guarda só o que a nuvem ainda não confirmou.
- v972 (2026-12-20): Perecíveis: botões rápidos de quantidade (10…100) somam a cada toque; primeiro toque parte de zero se a quantidade ainda é o 1 padrão.
- v973 (2026-12-21): Perecíveis: linha discreta «lançado em dd/mm/aaaa às hh:mm · quem» dentro do cartão (usa createdAt, vale para os antigos; sem createdAt não mostra).
- v974 (2026-12-21): Perecíveis: «Filtrar» no menu ⋮ (vence em, lançado, quantidade baixa ≤10/alta ≥50, meus lançamentos, sem foto, sem código), combináveis; faixa «Filtro: … ✕» na tela; favoritos por setor em sh_cfg/filtros-fav como atalhos.
- v975 (2026-12-21): Admin vê no histórico de atividade (🔎 «usou o filtro») quando outro usuário usa o Filtrar ou um favorito; oculto do histórico do setor (histOc) e não registra o próprio Renato.
- v976 (2026-12-21): Filtrar: segurar «Vence em», «Lançado» ou «Quantidade» abre campo para digitar outro valor (dias / limite de unidades); vale também nos favoritos.
- v977 (2026-12-21): Filtrar › Vence em: só o dia escolhido (3, 7, 14 ou N dias exatos); vencidos só em «Vencidos».
- v978 (2026-12-21): Filtrar › Vence em aceita vários ao mesmo tempo (3 e 7 dias etc.); fmF.v vira lista separada por vírgula.
- v979 (2026-12-21): Fiscal: corrigido bug da v955 (leitor usava modo inexistente «fiscal» e caía em «novo lote»); agora bipar abre o cadastro; onCode/save bloqueiam lote no Fiscal; botões de lote escondidos; Saúde ganhou «Fiscal: lotes criados por engano» com botão de apagar.
- v980 (2026-12-21): Fiscal: barra inferior no mesmo layout do FLV/Perecíveis (aba · leitor no meio · aba); removido o bloco em grade da v960.
- v981 (2026-12-21): Fiscal: cartão do produto de balança ganhou Preço R$/kg e Peso (kg); o total é calculado (editável) e «Gerar etiqueta» cria o código; resumo mostra peso × preço = total.
- v982 (2026-12-21): Perecíveis/FLV: na tela «Novo lote» (ao bipar produto que já tem lote), cada lote existente ganhou − / número / ＋ para ajustar a quantidade na hora (loteQtd; registra no histórico).
- v983 (2026-12-21): janela dos lotes (selo 1/3 do cartão): cada lote ganhou − / número / ＋ para alterar a quantidade na hora; total da janela atualiza.
- v984 (2026-12-21): Quantidade do formulário: botões ＋5 e ＋10 ao lado do ＋.
- v985 (2026-12-22): cartão aberto do lote (lista de validades): − / número / ＋ / ＋5 / ＋10 para alterar a quantidade ali mesmo (loteQtd; atualiza o cartão sem fechar).
- v986 (2026-12-22): janela dos lotes e tela de «Novo lote»: ＋5 e ＋10 em cada lote (rótulo «Qtd.» para caber em 360 px).
- v987 (2026-12-22): novidades de quantidade nos lotes (v983, v985, v986) passam a ter o prefixo «Perecíveis:» (antes «Perecíveis/FLV:» e aparecia no FLV).
- v988 (2026-12-22): FLV: os 6 atalhos (bancas) mostram as fotos já existentes dos itens (bqFotos/BQ_SLOTS) nos lugares dos emojis; sem foto fica o emoji.
