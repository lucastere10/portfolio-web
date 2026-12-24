# Design

A ideia é um **mapa de metrô**: cada case, projeto e lab é uma estação. A pergunta de quem visita entra pelo campo do agente, passa pelas partes reais dele e chega às páginas que respondem.

Os valores ficam em [`src/app/globals.css`](src/app/globals.css). Este arquivo explica o porquê.

## Cor

Marinho e carmim conduzem a página, e cada linha do mapa tem a sua cor. O site precisa passar profissionalismo e segurança, então as cores são fechadas e cada uma tem um significado só.

- **Marinho** (`--foreground`, `--primary`): texto, estações, botões, faixa final. No tema escuro o fundo vira azul-noite.
- **Carmim** (`--brand`): a cor de destaque fora das linhas, como sublinhado de link e item atual. É também a cor da linha de agentes.
- **Cor de linha**: agentes em carmim, pagamentos em azul, produtos em ocre, dados e visão em verde-petróleo, backend e nuvem em ameixa. A cor diz a que linha a coisa pertence e nunca decora.
- Para colorir um trecho, use `data-line="payments"` no elemento de fora: `--line`, `--route` e `--brand` mudam para tudo que está dentro. Não escreva a cor no componente.
- **Cor é a linha, largura é o movimento.** Linha parada é fina, trecho percorrido é largo, na mesma cor. Não use transparência para apagar uma linha: ela fica com tom pastel.
- Fora do mapa, a cor sempre vem com o nome da linha por perto (`LineMark`), porque sozinha ela não explica nada.
- Cores de status (`--status-ok`, `--status-warn`, `--destructive`) só repetem o que o texto já diz.

## Tipografia

- **Hammersmith One** nos títulos. Vem do letreiro que Edward Johnston desenhou para o metrô de Londres. Tem um peso só, então a hierarquia é por tamanho.
- **IBM Plex Sans** seminegrito (`.headline`), só no título da abertura. É uma letra de engenharia, mais firme que a Hammersmith em tamanho grande. Está em teste: o resto do site continua com a Hammersmith.
- **Cabin** no texto, da mesma família de ideias e com pesos de verdade.
- Geist Mono só em código e log. Nunca em rótulo, menu ou título.
- Texto corrido até 80 caracteres por linha. Na Cabin, `1ch` é mais largo que a letra média: `49ch` dá perto de 75 caracteres.

## Linhas e estações

- Cada linha da home tem traçado próprio: sai da busca, vira e termina em lugares diferentes, e acaba na última estação. Só a de produtos segue para fora da tela, porque continua na seção "Produtos no ar". Os traçados e o lugar de cada estação ficam em `src/components/route-map/geometry.ts`.
- Linha só vira a 45 graus. Estação é círculo; peça que atende vários caminhos é cápsula.
- Linha tracejada é assíncrono (fila, agenda, polling). A seta mostra o sentido; linha sem seta é ida e volta.
- Cada diagrama tem **uma** estação cheia: a decisão de arquitetura mais importante. A legenda explica essa peça, então ela continua cheia durante o passo a passo.
- A miniatura das listas sai do mesmo dado, então cada case tem uma marca própria sem ilustração genérica.
- Em largura pequena o mapa vira uma linha vertical, com o nome ao lado de cada estação.

### Onde ficam os dados

- Mapa da home: ordem das estações em `content/pages/home/map.json`, nome das linhas no MDX da home, nome curto da estação em `shortName` de cada conteúdo. Todo case, projeto e lab precisa ter uma estação.
- Diagrama de cada sistema: estrutura no `meta.json`, palavras no MDX de cada idioma.
- `pnpm validate:locales` acusa quando qualquer um dos dois diverge do conteúdo.

### A legenda da abertura

O subtítulo é a legenda do mapa: cada linha com a sua cor e o seu nome, que também são as especialidades. Com o mouse em um nome, a linha dele engrossa no mapa. No computador, título, legenda e campo têm a mesma largura (31rem) e formam um bloco só. O resto da tela é do mapa.

### O que a resposta acende

- A rota larga vai **só até a primeira página que a resposta cita**, e o trem fica parado ali. Linha larga passando pela estação parece que o trem seguiu viagem.
- As outras páginas citadas acendem no lugar delas, uma depois da outra. Estação escolhida (`data-state="picked"`) tem a cor da linha, centro branco e um halo que fica. O pulso toca cinco vezes e para. Os outros nomes recuam para o cinza.
- O que acende vem do **texto** da resposta (`src/lib/agent/answer-stops.ts`), não da busca, que devolve mais do que a resposta usa. Resposta que não cita página não acende nada.

O mapa mostra a arquitetura real do agente deste site (servidor, agente ADK, busca). Se ela mudar no `portfolio-agent`, o mapa muda junto.

## Layout

- A margem lateral é `--gutter`: 5% da largura da tela. Em monitor muito largo ela segura o conteúdo em 130rem. A letra também cresce. O alvo é o meio-termo entre laterais vazias e texto encostado na borda.
- O espaço que sobra não pode virar um buraco no meio: em tela larga, aproxime as colunas ou use três, em vez de deixar texto de um lado e imagem do outro.
- **Cada parte da página é uma tela** (`.screen`): no computador ela tem a altura da janela, abaixo do cabeçalho, e nada nela exige rolagem. Lista (Cases, Projetos, Labs), Sobre, Contato e cada lab cabem em uma tela só, junto com o rodapé (`.screen-last`). Página de case tem três telas e a de projeto tem duas, com o texto em colunas.
- O botão no centro inferior (`NextScreen`) leva à próxima tela e diz o nome dela. Ele é discreto de propósito: só texto e seta, sem borda nem fundo. A rolagem encaixa quando está perto, sem prender.
- A letra base acompanha a largura e a altura da janela. Em janela com menos de 700px de altura, a variante `low:` tira o que é secundário.
- Conteúdo novo que não couber pede corte ou outra tela, não rolagem. Testar em 1366x657, 1536x730 e 1920x930.
- Linhas do mapa podem sair pela borda da tela. Texto não.
- Listas são paradas de uma linha, e cases, labs e projetos se agrupam pelas linhas do mapa, com os mesmos nomes.
- Na home, os cases ficam em um explorador: todas as estações à esquerda, com o nome curto do mapa, e o diagrama da escolhida ao lado. No celular a estação abre no lugar.
- Cartão só quando o conteúdo é um objeto de verdade.
- Print de produto é apoio, não capa: cerca de um quarto da largura nas listas.
- Seção começa direto no título. A home termina na faixa marinho do contato, junto do rodapé.

## Movimento

Uma ideia só: **a linha se constrói, e cada coisa aparece quando ela chega**. Nada de fade igual em toda seção.

- **Abertura**: uma sequência só, da esquerda para a direita. O título sobe palavra por palavra de trás da própria linha, e os dois pontos finais chegam por último, acesos como estações. As cinco linhas da legenda se desenham uma depois da outra. O campo de pergunta se desenha, e dele sai a linha que constrói o mapa: cada linha no seu tempo, cada estação quando a linha passa por ela. No fim, o trem leva a rota até o case principal. Todos os tempos ficam em `src/components/route-map/build.ts`.
- **Seções da home**, cada uma do seu jeito: a lista de cases desce estação por estação e o diagrama se desenha; a linha de produtos cruza a tela e abre cada capa; os labs se estendem da esquerda para a direita; a foto se revela de cima para baixo; a linha do contato chega da borda e puxa o título.
- **Listas e diagramas** seguem a mesma regra em todas as páginas. Trocar de case redesenha o diagrama. O passo a passo só começa depois do desenho.
- **Saída**: a tela que está sendo deixada some com a rolagem e volta com ela. O efeito só fica ligado durante a rolagem, porque ligado o tempo todo tira a nitidez do texto no Windows.
- Para animar algo novo, use as classes `m-` de `globals.css` (`m-draw`, `m-arrive`, `m-wipe`, `m-grow-x`, `m-rise`, `m-each`...) com `when()` de `src/lib/motion.ts`. Elas só tocam dentro de `[data-enter]`: a primeira tela de cada página traz esse atributo do servidor, e `ScreenMotion` põe nas outras quando elas aparecem.
- Cada entrada toca uma vez por visita à página. Seção termina em até 1,3 segundo. Na abertura, dá para ler e perguntar em pouco mais de 1 segundo, e o mapa termina em 3.
- O conteúdo nunca depende de animação: sem JavaScript ou com `prefers-reduced-motion`, tudo aparece pronto.
- Nada fica em movimento sem parar. A seta do botão se mexe duas vezes e depois só com o mouse em cima.
- Sem biblioteca de animação: CSS e `IntersectionObserver` bastam.

## O que não volta

Verde como cor do site, paleta viva ou pastel, textinho em maiúsculas acima do título, numeração 01/02/03, ponto pulsando, brilho, vidro, gradiente em texto, fileira de etiquetas de tecnologia, cartão dentro de cartão e número grande como decoração.

## Imagens

- `public/projects/<slug>/cover.webp`: print real do produto, 1600×1000, capturado em janela de cerca de 1000px para continuar legível em tamanho pequeno.
- `public/images/share-<idioma>.png`: prévia de link, 1200×630. Refazer quando o título ou o mapa da home mudar. Ela leva o nome completo acima do título, porque ali não há cabeçalho.
