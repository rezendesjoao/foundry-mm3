# Mutants & Masterminds 3E para Foundry VTT — ficha de herói

Fork de [Zakarik/foundry-mm3](https://github.com/Zakarik/foundry-mm3), o sistema não oficial de Mutants & Masterminds 3E (Mutantes & Malfeitores) para Foundry VTT.

As regras são as do sistema original. O que muda aqui é a ficha e o quanto o combate se resolve sozinho (ver **Combate**, abaixo). A ficha: um arquivo de herói limpo (faixa na cor do personagem com retícula e o retrato num medalhão, cartões brancos de fio fino, títulos e números em itálico condensado) e explicações curtas em cada parte, para quem nunca jogou M&M entender o que cada número e cada poder fazem. Os cartões do chat e a barra de macros seguem o visual nativo do Foundry.

*This is a fork of the unofficial M&M 3E system with a clean "hero file" sheet (per-character color banner with halftone and a medallion portrait, light cards, condensed italic titles and numbers) and short newcomer tips on every ability, defense, skill, attack and power. Chat cards and the macro bar follow Foundry's native look. The rules engine is unchanged. English, French, Spanish, Italian and Brazilian Portuguese are supported.*

## Capturas

| Aba Combate | Aba Perícias |
|---|---|
| ![Ficha de Tamaki Amajiki na aba Combate: faixa roxa com o retrato num medalhão, habilidades e defesas na lateral e ataques mostrando para acertar, efeito e a CD de resistência](docs/ficha-combate.png) | ![Ficha de Reinhard van Astrea na aba Perícias, faixa vermelha, cada perícia com ícone, habilidade e total](docs/ficha-pericias.png) |

| Aba Poderes | Editor de poder |
|---|---|
| ![Poderes de Satoru Gojo em cartões com tipo, graduação, custo, ação, alcance e duração; o primeiro aberto em "Como funciona"](docs/ficha-poderes.png) | ![Editor do poder Vazio Roxo com tipo de efeito, como funciona e a conta do custo](docs/editor-poder.png) |

![Cartão da Individualidade Dark Shadow na aba Poderes, com a trilha dos cinco estágios e o botão de evoluir](docs/individualidade.png)

| Chat | Barra de macros |
|---|---|
| ![Dois cartões no chat sobre o pergaminho do Foundry: um ataque crítico com o botão de resistência já com a CD, e o salvamento que falhou](docs/chat.png) | ![Barra de macros com o retrato do herói, os espaços escuros do Foundry e o nome de cada macro](docs/barra-macros.png) |

A cor da faixa é escolhida por personagem (aba Opções) ou por usuário; os cartões do chat usam a cor de quem rolou.

## O que há de novo

**Ficha**

- Faixa do herói com retrato, NP, Pontos Heroicos e Lesões (com − e + para um clique) e medidor de Pontos de Poder. Retrato de fundo transparente sai da moldura e fica solto na frente do medalhão.
- Habilidades, defesas e condições sempre à vista na lateral. As condições são as do token: marque e tire sem sair da ficha.
- Modos Jogar e Editar: em jogo somem os campos de montagem; o botão Dicas liga ou desliga as explicações.
- Ataques como um caminho: para acertar (contra qual defesa) → efeito → com o que o alvo resiste e a CD.
- Poderes em cartões com tipo, graduação e custo à vista; ao abrir, "Como funciona", extras e falhas separados e a conta do custo.
- Editor de poder que explica cada escolha (tipo de efeito, ação, alcance, duração) e mostra o custo em blocos.
- Fichas de veículo e QG e editores de vantagem, equipamento e modificador no mesmo estilo.
- Cartões do chat no visual nativo do Foundry: assentam no pergaminho da mensagem, com o retrato de quem rolou e um fio na cor do herói.
- Barra de macros nativa do Foundry com uma barra por personagem, o retrato do herói e o nome de cada macro.
- Individualidades (quirks) em 5 estágios: arraste uma para o personagem e ela entra no estágio 1; o mestre evolui pelo cartão da aba Poderes e o personagem troca tudo o que tinha da individualidade pelo que o novo estágio dá, com o NP e os PP do estágio. A forma especial (como o Breu) é solta e recolhida no mesmo cartão.
- Sempre no tema claro, mesmo com o Foundry no modo escuro. Fontes Inter e Barlow Condensed embutidas: nada é baixado para a ficha abrir.

**Combate**

- Salvamento falho aplica sozinho a lesão e as condições do grau; tonto por dano sai no fim do próximo turno; capanga sofre o pior grau.
- Aflição: no fim de cada turno do alvo o chat traz o teste para se livrar; a Cumulativa soma os graus.
- Resistência Impenetrável e ataques Penetrantes, ataques que crescem com as lesões ou com um contador, e ataques que cobram uma condição de quem usa.
- Botão de salvamento já rolado fica marcado para a mesa inteira; só o dono do alvo vê o botão.
- Contadores nas Individualidades (marcas, cargas, usos por dia) e o botão Atualizar, que traz os estágios novos sem perder estágio, contadores nem macros.

**Compêndios (em português)**

- *Personagens*: Tamaki Amajiki (NP 10), Satoru Gojo (NP 16) e Reinhard van Astrea (NP 20), com poderes, ataques prontos para rolar e as fontes de cada escolha.
- *Individualidades*: Dark Shadow (individualidade de Fumikage Tokoyami como quirk de PJ), com os 5 estágios (NP 8 a 12, do Ingresso à Guerra Final) e o Breu de cada um (vantagem Retenção, +4 NP e +60 PP). Arraste para a ficha de qualquer personagem, PJ ou PdM.
- *Vantagens*: as vantagens usadas nessas fichas, com um lembrete de mesa cada, para arrastar a qualquer personagem.

**Correções**

A lista completa está no [Changelog](Changelog.md). As principais: rolagens que não funcionavam com o canvas desativado, CD errada (ou ausente) em ataques de área e ataques sem alvo, soma de pontos de poder em veículos, QGs e poderes dinâmicos, a linha "Condições" das manobras que não entrava na conta e chaves de tradução faltando.

## Instalação

No instalador de sistemas do Foundry, cole o endereço de manifesto:

`https://github.com/rezendesjoao/foundry-mm3/releases/latest/download/system.json`

Para desenvolver, clone o repositório na pasta de sistemas do Foundry com o nome `mutants-and-masterminds-3e` e compile os compêndios:

```
cd <pasta de dados do Foundry>/Data/systems
git clone https://github.com/rezendesjoao/foundry-mm3.git mutants-and-masterminds-3e
cd mutants-and-masterminds-3e
npm install
npm run build:packs
```

Requer Foundry VTT 14.

## Desenvolvimento

| Comando | O que faz |
|---|---|
| `npm install` | Instala o Sass e a CLI do Foundry (só para desenvolvimento). |
| `npm run build:css` | Compila `styles/scss/` para `styles/mm.css`. |
| `npm run watch:css` | Recompila o CSS a cada alteração. |
| `npm run build:packs` | Gera `packs/_source/` a partir das fichas e compila os compêndios. Feche o mundo antes. |
| `npm run check:packs` | Só confere a soma de pontos das fichas, sem compilar. |
| `npm run check` | Verificação de saúde sem abrir o Foundry: sintaxe, textos de idioma usados no código, caminhos de arquivo, versão contra migração e CSS em dia. |

### Criar uma ficha para o compêndio

Cada personagem é um arquivo em `tools/fichas/personagens/`, escrito com os termos do Livro Base em português. Copie um dos três exemplos, ajuste e rode `npm run build:packs`: o script soma os pontos pela mesma regra do sistema e recusa a ficha se o total não bater com o declarado.

### Criar uma individualidade

Cada individualidade é um arquivo em `tools/fichas/individualidades/` que devolve os 5 estágios, cada um com `nome`, `arco`, `np`, `descricao`, `poderes`, `vantagens`, `ataques` e, se houver, `forma` (`nome`, `np`, `pp` e o conteúdo dela). Os ataques citam perícias de combate pelo nome, declaradas em `pericias`; a ficha cria a perícia com graduação 0 no personagem que não a tiver. O gerador recusa NP que desce de um estágio para o outro e forma que custe mais PP do que soma. Veja `tools/fichas/dark-shadow.mjs`.

Um estágio também pode ter `contadores` (`chave`, `nome`, `max`, `inicio`, `dica`, `cheio`), que aparecem no cartão da Individualidade. Nos ataques: `escala` (`{ fonte: "lesoes" }` ou `{ fonte: "contador", chave }`, com `por` e `max`) faz o efeito crescer, `penetrante` é a graduação que atravessa a Resistência Impenetrável, `custo` é a condição que quem usa recebe até o início do turno seguinte, e `recupera` (`"fortitude"`, `"vontade"` ou `"nenhum"`) diz como o alvo se livra de uma aflição. Nos poderes, `grupo` faz vários ligarem e desligarem juntos.

As vantagens ficam em `tools/fichas/vantagens.mjs`. Os retratos dos exemplos são emblemas abstratos desenhados para este projeto (`assets/portraits/`), não arte das obras.

### Estilos

`styles/scss/_tokens.scss` concentra cores, fontes e raios, e `_mixins.scss` as peças repetidas (cartão, rótulo, itálico condensado, a marca `//`). A ficha de personagem fica em `_hero.scss` (templates em `templates/hero/`), o cartão e a ficha da Individualidade em `_quirk.scss`, editores de item, veículo e QG em `_hero-forms.scss`, os cartões do chat em `_chat.scss` e a barra de macros em `_hotbar.scss`. As dicas e o "como funciona" de ataques e poderes são montados em `module/helpers/hero.mjs`, com os textos em `MM3.HX` nos arquivos de idioma.

## Créditos

- Sistema original: **Zakarik** — [Zakarik/foundry-mm3](https://github.com/Zakarik/foundry-mm3).
- Traduções: reBanuHaqim (inglês, português, espanhol, italiano), HellSong46 (italiano).
- Imagens do sistema original: Devioushearts e reBanuHaqim.
- Fonte [Inter](https://rsms.me/inter/), de Rasmus Andersson, sob a SIL Open Font License 1.1 (`assets/fonts/Inter-OFL.txt`).
- Fonte [Barlow Condensed](https://github.com/jpt/barlow), de Jeremy Tribby, sob a SIL Open Font License 1.1 (`assets/fonts/BarlowCondensed-OFL.txt`).

## Mentions légales

Mutants & Masterminds 3 est un jeu de Green Ronin, traduit par Black Book Studios.

Toute la propriété intellectuelle leur appartient, ce système est une adaptation destinée à fonctionner sous FoundryVTT.

L'ensemble du code est sous licence Creative Commons.

Os personagens de exemplo pertencem aos respectivos autores e editoras (My Hero Academia, Jujutsu Kaisen, Re:Zero). As fichas são conversões de fã, sem vínculo oficial.
