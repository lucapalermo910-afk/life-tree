# Life Tree RPG — conventions for this codebase

## Project layout

- `preview/src/App.jsx` — the live integrated app (the "Árvore da Vida" shell + bottom
  nav). This is what actually runs (`cd preview && npm run dev`).
- `preview/src/*Module.jsx` (Yesod, Hod, Tiphareth, Geburah, Chesed, Netzach) — the
  6 life-area modules, already integrated into the app above and imported by it.
- `modules/<area>/src/*Module.jsx` — standalone source snapshots of each module
  (built independently, e.g. as separate Claude artifacts). These are **not** wired
  into the live app and are missing integration props (`onBack`, `dark`, `setDark`,
  etc.). Treat them as pre-integration drafts, not something to run directly.
- `app/versions/v1.jsx` … `v8-*.jsx` — historical full-app snapshots. Reference only.

## Merging a module into the live app (`modules/<area>` → `preview/src`)

When bringing a module from `modules/<area>/src/` into `preview/src/`, or building
a brand-new area module, always do this integration pass — don't paste it in as-is:

1. **Dark mode must NOT be owned by the module.** `App.jsx` is the single source of
   truth: `const [dark, setDark] = useState(false)` lives only in `App.jsx`, and it's
   the only place that persists it (part of the app's saved state blob).
   - Module signature must accept it as props: `function XModule({ onBack, dark, setDark })`.
   - Compute the module's own `C = dark ? DARK : LIGHT` from that prop — don't add a
     local `useState(false)` for it.
   - Don't add a per-module localStorage key for theme (e.g. `lifetree_x_dark`). A module
     that persists or re-derives its own dark/light value will drift out of sync with
     the rest of the app the moment the user toggles theme from a different screen.
   - `App.jsx` must pass `dark={dark} setDark={setDark}` at every `<XModule .../>`
     call site (search for `activeModule===` in `App.jsx`).
   - The module's own sun/moon toggle button keeps working unmodified — it just calls
     the passed-down `setDark`, so toggling from *any* screen updates every screen.

2. **Dark-mode color contrast.** Each module defines its own `DARK`/`LIGHT` theme
   objects (same shape as `App.jsx`'s). In `DARK`:
   - `muted` must be a light, readable color (was `#44556a`, nearly invisible on
     `#07090f` — fixed to `#dde3ee`, ~15:1 contrast). Never introduce a `muted` that's
     only a couple shades off the background.
   - Avoid stacking a low-opacity style (`opacity: .3`–`.4`) on top of an already-dim
     color like `muted` for "locked"/disabled states — the two multiply and the text
     becomes unreadable. If something needs a "locked" look, prefer opacity ≥ `.55`–`.65`.

3. Give the module an `onBack` prop and render it from `App.jsx` inside a
   `position:fixed; inset:0` wrapper, following the existing `activeModule==="..."`
   blocks in `App.jsx`.

Both of the module edits above should be applied to **all** `*Module.jsx` files
consistently — they share the same `DARK`/`LIGHT` shape and the same integration
contract, so a fix or convention in one belongs in all six.

## Moldura do app: Hoje, Assistente e registro rápido (16/12/2026, pedido do usuário)

Direção: app com "pegada de assistente pessoal" (referência: Pierre), sem copiar o chat para
tudo. Rotina = um toque + número; o que é ambíguo vai para o Assistente.
- **Hoje** (`shared/Hoje.jsx` + `shared/hoje.js`) é a tela inicial do hub. Ordem: saudação →
  chips de registro → avisos (2 visíveis + "mais N") → "Para hoje" (tarefas atrasadas ou até
  3 dias, marcar no quadrado, tocar leva ao destino) → "Suas áreas" (nome em português, um
  número por área, nome hebraico só como legenda quando não há número). Avisos de todas as
  áreas num feed só (`avisosDeHoje`), sem repetir os de tarefas. Área nova com aviso: somar em
  `avisosDeHoje`; área nova com número: somar em `resumoDasAreas`.
- **Árvore** virou aba. Abas do hub: Hoje · Árvore · Assistente · Config.
- **Assistente** = a conversa em tela cheia (`coachExpanded`), um só para o app inteiro (o
  roteamento por `pickSkillId` decide o módulo). Conversa vazia mostra `SUGESTOES` da área de
  onde foi aberta. Microfone (`useVoz`, Web Speech pt-BR) na barra e na conversa. Na tela, falar
  "Assistente", não "Coach".
- **Botão "+" flutuante** em todas as telas (acima da barra do Assistente) abre
  `RegistroRapido`: gasto/entrada (`create_transaction`), peso (`register_weight`), cardio
  (`register_cardio`) gravados direto, sem API; refeição e "outra coisa" vão ao Assistente.
- **App instalável (PWA)**: `public/manifest.webmanifest` (ícones, atalhos do ícone
  `?registrar=gasto|peso|refeicao`, `?assistente=1`, e `share_target` GET → `?text=` abre o
  registro "outra coisa" com o texto) + `public/sw.js` mínimo sem cache.
- Próximos passos combinados: resposta do Assistente em streaming e várias ações por resposta;
  avisos de Finanças além de contas a vencer; redesenho interno de Finanças (piloto) e depois os
  outros módulos um por vez, com base visual neutra e cor da área só como destaque.

## Objetivos com plano — padrão obrigatório (definido pelo usuário em 05–06/11/2026)

Vale para todo objetivo de qualquer área (Saúde, Finanças e as próximas: Profissional,
Autocuidado, Conhecimento, Relacionamentos). Ao levar o plano pelo Coach para uma área
nova, ou ao mexer em qualquer tela de objetivo, siga isto — não invente variações.

**Criação e roteamento**
- Objetivo nasce pelo **Desejo (Kether)**, no botão **"+"** (`BotaoMais`: mesmo estilo do "+ Desejo" — fundo claro e borda da cor de destaque — só com o ícone), ou pelo Coach dentro do
  módulo. Onde quer que seja criado, mora no módulo de origem e **aparece no Desejo** (lido
  pelos `GOAL_ADAPTERS`). A aba Objetivos dos módulos tem o mesmo botão "+", que leva ao Desejo
  (`abrirDesejo`). O plano não se edita no Desejo: o toque leva ao módulo.
- Sem etiquetas de área na criação: a área é sugerida pelo texto (`shared/areaObjetivo.js`)
  e aparece como "Vai para: X (sugerido) · Trocar". Área sem plano pelo Coach = "em breve".
- A skill do Coach escolhida no Desejo fica **travada** até confirmar ou cancelar
  (`coachSkillTravada` no `App.jsx`). Palavras-chave de outros módulos nas respostas do
  usuário não podem desviar a conversa.
- Ao tocar no cartão de um objetivo no Desejo, abrir o módulo de destino na aba Objetivos
  com o plano aberto (`abrirObjetivo` / `destinoObjetivo`).

**Conteúdo do objetivo**
- `titulo` = **nome curto** (até ~30 caracteres, como o usuário falaria: "Bater 75 kg").
  `descricao` = **uma linha só: resultado + data** ("Chegar a 75 kg em 28/02/2027"), mostrada
  no plano como "O objetivo". Condições (frequência, dieta, etapas) vão para metas e passos.
- Números que dependem de conta (calorias, macros, prazos em semanas, valores) são
  **calculados em código**, nunca pelo modelo. O Coach coleta os dados e explica
  (ex: bloco `dieta` → `shared/macros.js` → `MacrosCard`). O prompt diz explicitamente
  para não escrever esses números no texto.
- Todo prompt do Coach recebe a data de hoje (já feito em `sendToCoach`).

**Planejamento × acompanhamento (06/11/2026, pedido do usuário — hierarquia tipo OKR)**
- A aba Objetivos **só planeja**. A execução é marcada no **Controle (Malkuth)** e nas outras
  abas (pesagens, treinos, diário). Não criar checkboxes de execução na aba Objetivos.
- Estrutura do plano: **O objetivo → Resultados-chave → metas da semana → Linha do tempo
  (fases com marco) → Rotina → Impactos**. Tudo ligado direto ao objetivo (sem aninhar por KR).
- **Resultados-chave** (`ResultadosCard`, `o.krs`): alvos de "como saber que deu certo".
  Saúde: peso (vem da dieta, fonte única), % de treinos feitos, % de dias dentro da dieta,
  % de gordura opcional. Resultado sem número não entra.
- **Linha do tempo executável** (`shared/planejamento.js`, `shared/FaseSaude.jsx`): cada
  fase = `{ title "DD/MM a DD/MM/AAAA: nome", semana {treinos, cardio, divisão}, tarefas
  [{texto, ate, done}], revisao }`. Mostra: período e nome → Na semana → Tarefas (só
  descritas, com "até DD/MM") → Revisão em DD/MM → **Marco** (peso esperado no fim da fase,
  calculado pelo ritmo da dieta; o Coach não escreve pesos). As metas da semana progridem
  fase a fase; o **quadro de treino mostra e edita a fase atual** ("Fase 1 · até 30/11") e a
  dieta usa os treinos da fase atual. Totais até o prazo somam fase a fase. Tocar na fase
  abre o editor (período/nome, meta da semana, tarefas com data, revisão). O círculo da fase
  não marca: fica verde quando todas as tarefas da fase estão feitas.
- **Etapas**: na tela, as fases se chamam **etapas** ("ETAPA 1 · 06/11 a 30/11/2026",
  "+ Adicionar etapa", `rotuloPasso="Etapa"`), inclusive no Controle e no quadro de treino.
  Etapa sem tarefas mostra "Sem tarefas. Toque na etapa para adicionar…".
- **Tarefas: criadas no módulo de origem** (editor da etapa), **marcadas no Controle**. O
  Malkuth lista "TAREFAS DOS OBJETIVOS" (pendentes primeiro, por
  data, atrasadas em destaque) e marca via `GEBURAH_ACTION_HANDLERS.toggle_tarefa_objetivo`.
- **Tarefas que se completam sozinhas** (`autoConcluirTarefas`, 08/11/2026): texto com pesar/
  pesagem → pesagem registrada; medir/medidas/cintura → medidas; montar/criar/cadastrar treinos
  ou rotinas → rotinas cadastradas ≥ treinos do tipo de treino. Janela: desde o início da etapa,
  no máximo 7 dias antes do "até"; tarefa que cita dois tipos precisa dos dois. Nunca desmarca;
  guarda `auto` e o Controle mostra "feita automaticamente (…)". Roda na Saúde, no Controle e
  quando o Coach registra pesagem/medidas.
- **Tarefa leva ao lugar de executá-la** (`destinoDaTarefa`, 08/11/2026): no Controle, o quadrado
  marca; tocar no texto abre: pesagem → Saúde/Medidas com "Registrar Peso" aberto; medidas →
  Medidas; montar/criar treinos → Treino com "Nova Rotina" aberta; treino/cardio/cargas → Treino;
  alimentação/proteína → Nutrição; peso → Medidas; agenda/horário/consulta/médico → Google
  Agenda com o evento preenchido na data da tarefa; resto → a etapa no plano. Cada tarefa
  pendente mostra o rótulo do destino ("Registrar peso →"). Navegação: `abrirTela` no App →
  `destinoTela {tab, abrir}` no módulo.
- **Gauge do objetivo = % de tarefas feitas** (`execucaoDoPlano`), igual na Saúde, no Desejo e
  no Controle, com "N de M tarefas · faltam N dias".
- **Rotina** (`plano.rotina`): 3–5 hábitos recorrentes, editáveis como os impactos. O antigo
  `habitoSugerido` vira o primeiro item (`comRotina`).
- Na interface, palavras curtas em português (Resultados-chave, Marco, Rotina); nada de
  "KR"/"milestone" na tela.
- Piloto na Saúde; levar às outras áreas depois do piloto. (`GoalCard` com `pct={null}`
  continua disponível para objetivo sem tarefas, mas a Saúde usa o gauge.)

**Coach edita tudo do objetivo (07/11/2026, pedido do usuário: "o Coach precisa funcionar
como você, capaz de fazer toda e qualquer modificação, exclusão ou input")**
- O resumo do Coach traz o **plano completo** de cada objetivo (id, etapas numeradas, tarefas
  com id, metas, marcos calculados, rotina, impactos) — `resumoObjetivoSaude` em coachSkills.
- Ações `update_objective` (qualquer combinação: nome, prazo, objetivo, etapas incluir/editar/
  apagar, tarefas incluir/editar/marcar/apagar, rotina, impactos, resultados-chave, dieta,
  ajustes) e `delete_objective`, sempre com confirmação. Recalcula treino da etapa atual,
  dieta e metas da Nutrição. O prompt proíbe responder "não consigo editar o plano".
- Rota (`moduloDoObjetivoCitado`): pedido que cita um objetivo existente vai para o Coach do
  módulo dono, mesmo do Desejo/Controle; dentro do módulo dono, falar de objetivo/etapa/
  tarefa não troca de Coach por palavra de outro módulo.
- Área nova com plano: dar ao Coach dela o mesmo resumo completo e as mesmas duas ações.
- **Avaliar/verificar o plano** (08/11/2026): o resumo traz `verificacao` (`verificarObjetivo` em
  planejamento.js) — pesagens (última, média de 7 dias, ritmo real × planejado, peso esperado
  hoje pela simulação), treinos feitos × planejados na etapa, diário dos últimos 14 dias contra
  as metas, tarefas atrasadas/próximas, consistência perfil × plano × aba de medidas, e
  `alertas` prontos. O prompt manda: só esses números, riscos primeiro (máx. 5), até 3 mudanças
  aplicáveis e perguntar antes de aplicar, ~250 palavras. Datas ao usuário em DD/MM/AAAA.
  Rotina nunca leva número calculado (g, kcal, kg). Respostas do Coach com até 4.096 tokens.
- **Trocar o prazo** (na tela ou pelo Coach) passa por `ajustarPrazo`: a última etapa passa a
  terminar no novo prazo e a data antiga em "O objetivo" vira a nova.

**Visual**
- **Editar = tocar no item; apagar = ×** (pedido do usuário, 06/11/2026 — "UX mais limpa").
  Sem lápis, lixeira, botão "Editar" ou menu de segurar. Cartão do objetivo (`GoalCard`):
  toque abre o plano; × discreto no canto apaga (com confirmação). Dentro do `PlanoCard`,
  tocar em "O objetivo" (edita nome, prazo e objetivo), em **cada quadro de meta**, em **cada
  passo** ou em cada impacto abre a edição só daquele item, numa caixa com ✓ (concluir) e
  × (apagar) no canto. O círculo do passo continua só marcando. "+ Adicionar passo" e
  "+ Adicionar" ficam no fim de cada lista. No Desejo, o toque leva ao módulo de destino.
- Metas vão para o `PlanoCard` como lista: `metas=[{ chave, titulo, render(editando), onApagar }]`.
- Título dos quadros de meta é só o nome ("METAS DE DIETA", "METAS DE TREINO"): sem "(calculadas pelo app)" nem "(ajustadas por você)" (pedido do usuário, 07/11/2026).
- Ordem do plano: **O objetivo → metas da área → passo a passo → impactos**. Em Saúde, as
  metas são **treino (`TreinoCard`) e depois dieta (`MacrosCard`)**. Treino = treinos na semana,
  cardio na semana (min), totais até a meta ("Treinos até a meta", "Cardio até a meta" em horas; do `criado` ao
  `prazo`, recalculados quando a meta semanal ou o prazo mudam) e tipo de treino (A, AB, ABC…, com a sequência da semana); sem
  duração, horário ou acompanhamento de execução. Treinos por semana têm **fonte única** no
  quadro de treino: a dieta lê de lá e recalcula quando muda. Metas entram pela prop `metas` do `PlanoCard`, nunca abaixo do plano.
- **Metas editáveis recalculam tudo.** Em edição, o quadro de metas vira calculadora: o
  usuário mexe nos dados e nas alavancas (ex: peso, peso-meta, treinos, perda por semana,
  calorias, proteína) e o código recalcula o resto (ex: carboidrato, gordura, semanas até a
  meta), com os mesmos limites de segurança e avisos. Nunca deixar números dependentes
  editáveis de forma solta. Guardar os dados de entrada no objetivo (ex: `dieta`, `ajustes`)
  para poder recalcular depois.
- Plano = `PlanoCard` em **modo leitura por padrão**: "O objetivo" no topo, passos numerados
  em linha do tempo com o período ("20/11 a 31/12/2026:") em destaque e o texto completo,
  com quebra de linha; impactos empilhados (+ positivo, ! atenção). Edição tocando no
  item. Nunca `<input>` de uma linha para texto do Coach.
- Respostas do Coach: negrito em Markdown vira negrito (`textoCoach`); respostas longas
  ou com plano abrem a conversa em tela cheia.
- Textos de interface em português, curtos. Sem quadros de "protótipo"/"teste" em telas
  que o usuário já usa.

**Estimativa realista de peso e calorias (07/11/2026, pedido do usuário: "estimar tudo o
mais próximo do comportamento real possível, considerando a queda do metabolismo basal")**
- Camada 1 (feita) — **plano**: gasto EXPLÍCITO (`gastoDiario` em `shared/macros.js`): basal
  Mifflin × 1,2 (dia a dia) + treino (sessões × `duracao_treino_min` × MET 5 líquido) + cardio
  (minutos × MET 5 líquido). Nada de multiplicador por nº de treinos. **Simulação dia a dia**
  (`simularPlano`/`simularObjetivo` em `shared/planejamento.js`): calorias replanejadas no
  início de cada etapa com o peso esperado e o treino/cardio dela; o peso cai pelo déficit do
  dia com o gasto recalculado pelo peso do dia (÷ 7.700). Data estimada da meta, marcos e
  "no prazo: X kg" saem daí. O GeburahModule sincroniza as metas da Nutrição com a etapa atual.
- Camada 2 (próxima) — **aterrissado**: quando dieta (cardápio/plano alimentar) e rotina de
  treino estiverem definidas nas outras abas da Saúde, recalcular com esses dados concretos.
- Camada 3 (depois) — **real × estimado**: o dado principal é a **tendência das pesagens**
  (média móvel), não o diário alimentar, que costuma subestimar o consumo; comida e treino
  registrados explicam a diferença. Recalibrar o gasto pelo ritmo real.
- Nunca mostrar só a linha reta; números de energia sempre vindos dessas funções.
- **A data é resultado do plano** (pedido do usuário, 07/11/2026: "o objetivo é bater 70 kg; a
  data quem dá é o Coach"). Em objetivo com dieta, `alinharPrazoAoPlano` faz o prazo = data
  estimada da simulação (tolerância de 2 dias) e ajusta a última etapa, a data e o peso-meta em
  "O objetivo". O prazo não é editável na tela e o Coach não manda prazo para esses objetivos;
  sem aviso de "depois do prazo". Para encurtar/alongar, o usuário pede ao Coach, que mostra as
  `opcoes_de_ritmo` (`cenariosDoObjetivo`: padrão, suave, agressivo, máximo seguro + cardio,
  cada uma com data e calorias calculadas pelo app) e só aplica a escolhida.

**Cardápio da semana e cardio (16/11/2026 — camada 2, "plano aterrissado")**
- O **Cardápio da semana** (`PlanejamentoTab`, chave `planSem` = `{ "AAAA-MM-DD_Refeição": [{id,qtd}] }`)
  é sub-aba da Nutrição ("Hoje | Cardápio da semana"); a aba não tinha entrada na tela antes.
  Cada dia mostra "X de META kcal · Y de Z g prot" contra as metas de hoje (`avaliarDia`: ok com
  calorias ±10% e proteína ≥ 90%). Datas sempre com `dataLocal` (nunca `toISOString`, que vira UTC).
- **Cardio** é registro próprio (`logCardio` = `[{id,data,tipo,min}]`, `CardioCard` no topo do Treino),
  conta em `verificarObjetivo` (`treinos.cardio`), no aviso "cardio" (< 70% da meta da etapa após
  6 dias) e conclui tarefas tipo "escolher/fazer cardio". Tipos em `TIPOS_CARDIO` (shared/cardapio.js).
- Coach: `plan_meal` (semana/datas/data, `refeicoes:{Ref:[{alimento,qtd|porcoes}]}`, `modo`,
  `copiar_de`), `clear_meal_plan`, `register_cardio`, `delete_cardio`. O resumo traz
  `cardapio_proximos_7_dias`, `cardio_registrado` e `banco_alimentos_por_100g` (compacto) — o Coach
  só planeja com nomes que existem no banco; item sem nome ou inexistente recusa a ação inteira.
- **Banco de alimentos padrão**: quando `lifetree_geb_alimentos` não existe no aparelho a tela usa
  `D_AL`; todo leitor fora do React (ações, contexto, avisos) também cai em `D_AL`, senão o Coach
  enxerga um banco vazio. `findByField` prefere o nome mais curto entre os parciais.

**Avisos automáticos do Coach (08/11/2026, pedido do usuário)**
- `shared/feedback.js` (regras) + `shared/FeedbackCoach.jsx` (cartões) no topo da Saúde (até 3 na
  aba principal, 1 nas outras) e do Controle. O CÓDIGO decide quando falar; a mensagem é
  montada sem chamar a API; "Conversar com o Coach" abre a conversa da Saúde com a pergunta
  (evento `lifetree:coach`, escutado no App). × dispensa até o fim do dia.
- Peso só pela **média de 7 dias** (≥ 3 pesagens) × esperado da simulação (±1 kg acima, −1,5 kg
  abaixo); pesagem isolada acima vira "variação normal". Correção sempre de execução (treino,
  cardio, registrar, proteína) — nunca mandar comer menos (calorias podem estar no mínimo).
  Rotina padrão: pesar todo dia em jejum.
- Próximo passo combinado: notificação no celular pelo caminho "resumo no servidor + envio
  agendado" (plano Hobby da Vercel: tarefas agendadas no máximo 1x por dia cada, ±59 min;
  iPhone só com o app na tela inicial), reaproveitando estas regras.

**Exportar e backup (06/11/2026)**
- Todo `PlanoCard` de objetivo salvo recebe `onExportar`: botão "↗ Exportar plano (.md)" no
  fim, que gera o Markdown (`shared/exportar.js` → `planoParaMarkdown`) e abre o Compartilhar
  do celular (ou baixa o arquivo). Área nova com plano: passar os extras calculados da área.
- Backup (Configurações → Backup) **v5 inclui todas as chaves `lifetree_*`** (objetivos,
  planos, metas, perfil, dados dos módulos). Salva como arquivo .json (ou copia como texto);
  restaurar aceita colar ou abrir o arquivo, pede confirmação e recarrega o app. **Restaurar é
  espelho** (14/11/2026): apaga as chaves `lifetree_*` que não estão no arquivo (exceto
  `lifetree_feedback_dispensados`), para o app ficar igual ao backup. Dado novo de
  módulo deve morar numa chave `lifetree_*` para entrar no backup.

**Fluxo de trabalho**
- Mudanças vão por PR para a branch `dev` (endereço de teste
  `preview-git-dev-lucapalermo910-5080s-projects.vercel.app`). A `main` (produção,
  `preview-gamma-fawn.vercel.app`) só recebe um PR `dev` → `main` quando o usuário disser
  para publicar.
- Depois de cada mudança, atualizar `01 Estado Atual.md` (o que mudou, o que foi e o que
  não foi testado).
