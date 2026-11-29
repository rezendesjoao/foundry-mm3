import { poder, lista, tabela } from "../lib.mjs";

const PORTRAIT = "systems/mutants-and-masterminds-3e/assets/portraits/tamaki-amajiki.svg";

const CARDAPIOS = tabela(
  ["Cardápio (50 PP)", "O que ele manifesta"],
  [
    ["<strong>A · Bentô de Osaka</strong><br>takoyaki, amêijoa, frango, caranguejo", "Dedos de polvo: Alongamento 4 (30 m) + Membros Extras 4 [8] · Força Aumentada 7, FOR 8 [14] · Concha: Proteção 8, Sustentado [8] · Pés de galo: Salto 2 + Escalar Paredes [4] · Asas: Voo 2 [2] · Armas naturais [14]"],
    ["<strong>B · Quimera Centauro</strong><br>cavalo, polvo, amêijoa", "Crescimento 3 [6] · Velocidade 5 [5] · Força Aumentada 4, FOR 8 [8] · Proteção 7, Sustentado [7] · tentáculos [8] · asas [2] · Armas naturais [14]. Fica com Resistência 13 e Esquiva/Aparar 7"],
    ["<strong>C · Canhão de Plasma</strong><br>tudo de uma vez", "Dano 10, Área (Linha de 60 m) [50]. Resistência 3: precisa dos colegas na frente"],
  ],
);

export default {
  slug: "tamaki-amajiki",
  nome: "Tamaki Amajiki",
  identidade: { nome: "Suneater · 3º ano da U.A.", secreta: false },
  img: PORTRAIT,
  destaque: "#8b5cf6",
  disposicao: 1,

  np: 10,
  pp: 150,
  heroicos: 1,

  fisico: { genero: "Masculino", idade: "18", altura: "1.77m", olhos: "Índigo", cabelo: "Índigo escuro" },

  conceito: [
    "<p><em>My Hero Academia · 3º ano da U.A., um dos Três Grandes · NP 10 · 150 PP</em></p>",
    "<strong>Ideia da ficha:</strong> o poder dele é o que comeu hoje. Por isso o Manifestar é um efeito Variável que só troca de configuração na refeição, e cada dia ele monta um <strong>cardápio de 50 PP</strong>.",
    "<h3>Como joga</h3>",
    "No poder <strong>Manifestar</strong> (aba Poderes) escolha o cardápio do dia: a ficha recalcula Força, Resistência e defesas na hora. Os ataques da aba Principal já usam a Força do cardápio ativo.",
    "Sem refeição não há manifestação: desative o poder e ele volta aos números de um aluno comum.",
  ],

  historico: [
    "<h3>Truques que saem da ficha</h3>",
    lista([
      "<strong>Prato Extra.</strong> A falha Lento permite gastar 1 ponto heroico para reconfigurar no meio da luta (Livro Base, p. 128). É a cena dos cristais do Hojo: troque pés e asas (6 PP) por Impenetrável 6 na Resistência.",
      "<strong>A timidez paga a virada.</strong> Complicação acionada rende ponto heroico, e ponto heroico paga o Prato Extra.",
      "<strong>Sol Devorado.</strong> Quimera Kraken com Potencial Desconhecido (+3 graduações no esforço extra) dá Dano 13 em área. Com Esforço Extraordinário o mestre pode liberar até 16, e ele desaba depois.",
      "<strong>Canhão em equipe.</strong> A Nejire entra com Ataque em Equipe. Com Better Mousetrap†, aplique <em>Priming</em> (−1/grad., carrega 1 graduação por ação) e gaste os 10 PP devolvidos em Penetrante 10.",
    ]),
    "<h3>De onde veio</h3>",
    lista([
      "Livro Base: Variável e o \"menu\" de pontos (p. 127-128), Estômago de Ferro (p. 98).",
      "Power Profiles: \"Animal Mimicry\" a 6/grad., Natural Weapons, Wings, Wall-Walker (p. 17-18); \"Vampiric Mimicry\", que exige consumir parte do alvo (p. 136).",
      "Threat Report, p. 118: ficha publicada com Variável Contínuo + Lento.",
      "Réguas: Mutano NP 10/150 com Variável 9 (DC Adventures Heroes &amp; Villains 1, p. 51); aluno padrão NP 8/120 (Academia Heroica).",
      "† Super Powered Bestiary, p. 33-34: ficha de polvo com tinta e neurotoxina, para novos pratos.",
    ]),
    "<p><em>† livro de terceiros. As páginas são as do PDF.</em></p>",
  ],

  habilidades: { for: 1, vig: 3, agi: 3, des: 2, lut: 4, int: 1, pro: 3, pre: -1 },
  defesas: { esquiva: 6, aparar: 5, fortitude: 6, vontade: 5, resistencia: 0 },

  pericias: {
    acrobacia: 4,
    atletismo: 6,
    furtividade: 6,
    intuicao: 5,
    percepcao: 7,
    corpoACorpo: [{ nome: "Manifestações", grad: 6 }],
    especialidade: [
      { nome: "Gastronomia", grad: 6, hab: "int" },
      { nome: "Zoologia", grad: 6, hab: "int" },
    ],
  },

  vantagens: [
    ["Ação em Movimento"],
    ["Agarrar Rápido"],
    ["Ataque Dominó"],
    ["Ataque Poderoso"],
    ["Avaliação"],
    ["Equipamento", 1, { detalhe: "Comunicador e marmita de emergência." }],
    ["Esforço Extraordinário"],
    ["Imobilizar Aprimorado"],
    ["Iniciativa Aprimorada"],
    ["Interpor-se"],
    ["Potencial Desconhecido"],
    ["Trabalho em Equipe"],
  ],

  equipamentos: [
    ["Comunicador", 1, "Rádio de curto alcance da agência."],
    ["Marmita de emergência", 1, "Uma refeição pronta para reconfigurar o Manifestar no meio do serviço (gasta 1 ponto heroico por causa da falha Lento)."],
  ],

  poderes: [
    poder({
      nome: "Manifestar",
      resumo: "Variável 10 (50 PP em traços físicos do que comeu)",
      tipo: "geral",
      acao: "padrao",
      alcance: "pessoal",
      duracao: "continuo",
      descritores: ["individualidade", "biológico"],
      grad: 10,
      porGrad: 7,
      extras: [["Contínuo", 1, "grad", "A configuração continua valendo sem concentração."]],
      falhas: [
        ["Lento", 1, "grad", "Só reconfigura comendo uma refeição. Com 1 ponto heroico troca no meio da luta (Prato Extra)."],
        ["Limitado", 1, "grad", "Só traços do que comeu e ainda não digeriu."],
      ],
      descricao: "Ele manifesta no próprio corpo as características de tudo o que comeu. Escolha o cardápio do dia na variante do poder; a ficha aplica os bônus de Força, Resistência e defesas.",
      detalhes: [
        CARDAPIOS,
        "<p><strong>Armas naturais</strong> (arranjo, 14 PP): <em>Açoite de Tentáculos</em>, Dano 2 baseado em Força, Multiataque 10 · EA <em>Pinça de Caranguejo</em>, Dano 2 baseado em Força, Penetrante 10 · EA <em>Quimera Kraken</em>, Dano 10, Área (Explosão), Cansativo.</p>",
      ],
      variantes: [
        { nome: "A · Bentô de Osaka", mods: { for: 7, resistencia: 8 } },
        { nome: "B · Quimera Centauro", mods: { for: 7, vig: 3, resistencia: 7, esquiva: -2, aparar: -2 } },
        { nome: "C · Canhão de Plasma", mods: {} },
      ],
    }),
    poder({
      nome: "Estômago de Ferro",
      resumo: "Característica 1",
      tipo: "geral",
      duracao: "permanente",
      descritores: ["individualidade"],
      grad: 1,
      descricao: "Come praticamente qualquer coisa sem passar mal — inclusive o que ninguém chamaria de comida.",
    }),
  ],

  ataques: [
    {
      nome: "Açoite de Tentáculos",
      pericia: "Manifestações",
      habilidade: "for",
      modEfeito: 2,
      dano: true,
      texto: "Dano 2 baseado em Força · Multiataque 10 · alcance até 30 m (Alongamento 4)",
    },
    {
      nome: "Pinça de Caranguejo",
      pericia: "Manifestações",
      habilidade: "for",
      modEfeito: 2,
      dano: true,
      texto: "Dano 2 baseado em Força · Penetrante 10",
    },
    {
      nome: "Agarrar",
      pericia: "Manifestações",
      habilidade: "for",
      salvamento: { outro: "esquiva" },
      texto: "Agarrar Rápido depois de um acerto · Imobilizar Aprimorado: −5 para escapar · os tentáculos somam até o teto do NP",
    },
    {
      nome: "Quimera Kraken",
      semAtaque: true,
      area: true,
      dano: 10,
      texto: "Área (Explosão) · Cansativo: 1 nível de fadiga · Esquiva reduz à metade",
    },
    {
      nome: "Canhão de Plasma (cardápio C)",
      semAtaque: true,
      area: true,
      dano: 10,
      texto: "Só com o cardápio C · Área (Linha de 60 m) · Esquiva reduz à metade",
    },
  ],

  complicacoes: [
    ["Motivação: reconhecimento", "Ser o herói que o Mirio enxerga nele."],
    ["Coração de vidro", "Plateia e elogios o travam; quando a ansiedade vence, ele vira para a parede."],
    ["Dieta", "Não comeu, não manifesta; digeriu, perdeu; pouca comida, traço fraco."],
    ["Relacionamentos", "Mirio Togata, Nejire Hado, Fat Gum e Kirishima."],
    ["Responsabilidade: aluno da U.A.", "Responde à escola e às regras da licença provisória."],
  ],
};
