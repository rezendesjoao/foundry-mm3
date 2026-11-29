# Mutants & Masterminds 3E para Foundry VTT — ficha neutra

Fork de [Zakarik/foundry-mm3](https://github.com/Zakarik/foundry-mm3), o sistema não oficial de Mutants & Masterminds 3E (Mutantes & Malfeitores) para Foundry VTT.

As regras e a automação são as do sistema original. O que muda aqui é a ficha: um visual sóbrio, sem cara de quadrinhos, que serve para qualquer cenário — super-heróis, fantasia, ficção científica, anime, terror.

*This is a fork of the unofficial M&M 3E system with a neutral, minimal sheet (light and dark themes, per-character accent color). The rules engine is unchanged. English, French, Spanish, Italian and Brazilian Portuguese are supported.*

## Capturas

| Aba Principal, tema escuro | Aba Principal, tema claro |
|---|---|
| ![Ficha de Satoru Gojo na aba Principal, tema escuro com destaque azul](docs/ficha-principal-escuro.png) | ![Ficha de Tamaki Amajiki na aba Principal, tema claro com destaque roxo](docs/ficha-principal-claro.png) |

| Aba Poderes, tema escuro | Aba Poderes, tema claro |
|---|---|
| ![Poderes de Reinhard van Astrea agrupados em arranjo e efeitos ligados, tema escuro](docs/ficha-poderes-escuro.png) | ![Poder Manifestar de Tamaki Amajiki aberto, com as variantes do cardápio, tema claro](docs/ficha-poderes-claro.png) |

A cor de destaque é escolhida por personagem (ou por usuário); o resto da ficha é neutro.

## O que há de novo

**Ficha**

- Barra lateral fixa com retrato, nível de poder, pontos de poder, habilidades e defesas: o essencial fica à vista em todas as abas.
- Aba principal com ataques, manobras, deslocamento e perícias lado a lado, sem rolar a janela inteira.
- Poderes em lista, um por linha, com arranjos e efeitos ligados agrupados e o custo de cada um.
- Tema claro e escuro (segue o Foundry ou você escolhe) e uma cor de destaque por usuário ou por personagem.
- Fonte Inter embutida no sistema: nada é baixado da internet para a ficha abrir.
- Fichas de veículo, QG e itens, diálogos e cartões de rolagem no mesmo visual.

**Compêndios (em português)**

- *Personagens*: Tamaki Amajiki (NP 10), Satoru Gojo (NP 16) e Reinhard van Astrea (NP 20), com poderes, ataques prontos para rolar e as fontes de cada escolha.
- *Vantagens*: as vantagens usadas nessas fichas, com um lembrete de mesa cada, para arrastar a qualquer personagem.

**Correções**

A lista completa está no [Changelog](Changelog.md). As principais: rolagens que não funcionavam com o canvas desativado, CD errada (ou ausente) em ataques de área e ataques sem alvo, soma de pontos de poder em veículos, QGs e poderes dinâmicos, a linha "Condições" das manobras que não entrava na conta e chaves de tradução faltando.

## Instalação

Enquanto não houver uma versão publicada, clone o repositório na pasta de sistemas do Foundry com o nome `mutants-and-masterminds-3e` e compile os compêndios:

```
cd <pasta de dados do Foundry>/Data/systems
git clone https://github.com/rezendesjoao/foundry-mm3.git mutants-and-masterminds-3e
cd mutants-and-masterminds-3e
npm install
npm run build:packs
```

Com uma versão publicada no GitHub, basta colar no instalador de sistemas do Foundry o endereço `https://github.com/rezendesjoao/foundry-mm3/releases/latest/download/system.json`.

Requer Foundry VTT 13 ou 14.

## Desenvolvimento

| Comando | O que faz |
|---|---|
| `npm install` | Instala o Sass e a CLI do Foundry (só para desenvolvimento). |
| `npm run build:css` | Compila `styles/scss/` para `styles/mm.css`. |
| `npm run watch:css` | Recompila o CSS a cada alteração. |
| `npm run build:packs` | Gera `packs/_source/` a partir das fichas e compila os compêndios. Feche o mundo antes. |
| `npm run check:packs` | Só confere a soma de pontos das fichas, sem compilar. |

### Criar uma ficha para o compêndio

Cada personagem é um arquivo em `tools/fichas/personagens/`, escrito com os termos do Livro Base em português. Copie um dos três exemplos, ajuste e rode `npm run build:packs`: o script soma os pontos pela mesma regra do sistema e recusa a ficha se o total não bater com o declarado.

As vantagens ficam em `tools/fichas/vantagens.mjs`. Os retratos dos exemplos são emblemas abstratos desenhados para este projeto (`assets/portraits/`), não arte das obras.

### Estilos

`styles/scss/_tokens.scss` concentra cores, fonte e raios. Tudo o mais usa essas variáveis, então trocar a paleta é mexer em um arquivo só.

## Créditos

- Sistema original: **Zakarik** — [Zakarik/foundry-mm3](https://github.com/Zakarik/foundry-mm3).
- Traduções: reBanuHaqim (inglês, português, espanhol, italiano), HellSong46 (italiano).
- Imagens do sistema original: Devioushearts e reBanuHaqim.
- Fonte [Inter](https://rsms.me/inter/), de Rasmus Andersson, sob a SIL Open Font License 1.1 (`assets/fonts/Inter-OFL.txt`).

## Mentions légales

Mutants & Masterminds 3 est un jeu de Green Ronin, traduit par Black Book Studios.

Toute la propriété intellectuelle leur appartient, ce système est une adaptation destinée à fonctionner sous FoundryVTT.

L'ensemble du code est sous licence Creative Commons.

Os personagens de exemplo pertencem aos respectivos autores e editoras (My Hero Academia, Jujutsu Kaisen, Re:Zero). As fichas são conversões de fã, sem vínculo oficial.
