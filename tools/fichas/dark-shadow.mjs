/**
 * Dark Shadow (My Hero Academia), individualidade de Fumikage Tokoyami, montada como quirk de PJ:
 * uma Individualidade de cinco estágios (NP 8 a 12), cada um com a forma Breu (vantagem Retenção,
 * +4 NP e +60 PP). Os tetos de NP foram conferidos com a ficha-modelo de Tokoyami (DES 4, AGI 4,
 * LUT 2, VIG 2-3 e as perícias sugeridas); o gerador confere que cada Breu cabe nos 60 PP.
 *
 * Na ficha: o contador "Luz forte" tira sozinho 2 graduações das garras por fonte de luz (1 com o Black
 * Ankh vestido), até a metade; a Guarda Sombria do Breu é Impenetrável e as Garras do Breu são Penetrantes
 * de verdade (o sistema confere uma contra a outra).
 */

import { poder, lista, tabela } from "./lib.mjs";

const PORTRAIT = "systems/mutants-and-masterminds-3e/assets/portraits/dark-shadow.svg";
const DESCRITORES = ["individualidade", "escuridão", "sombra senciente"];

const ESTAGIOS = {
  1: { np: 8, titulo: "Ingresso", arco: "do Teste de Aptidão ao Festival Esportivo (cap. 4-40)",
       hab: { for: 0, vig: 2, agi: 4, des: 4, lut: 2, int: 3, pro: 4, pre: 3 },
       def: { esquiva: 4, aparar: 6, fortitude: 6, vontade: 4, resistencia: 0 },
       ds: 4, ba: 0, ret: 1, garras: 8, dim: true, guarda: 6, blackAnkh: null, voo: 0, bracos: null, womb: null },
  2: { np: 9, titulo: "Supermovimentos", arco: "Treino de Supermovimentos e Licença Provisória (cap. 99-116)",
       hab: { for: 0, vig: 2, agi: 4, des: 4, lut: 2, int: 3, pro: 4, pre: 3 },
       def: { esquiva: 5, aparar: 6, fortitude: 6, vontade: 4, resistencia: 0 },
       ds: 5, ba: 7, ret: 2, garras: 9, dim: true, guarda: 6, blackAnkh: { fa: 2, ap: 2 }, voo: 0, bracos: 8, womb: null },
  3: { np: 10, titulo: "Asas de Hawks", arco: "estágio com Hawks e Treino Conjunto contra a 1-B (cap. 186-201)",
       hab: { for: 0, vig: 2, agi: 4, des: 4, lut: 2, int: 3, pro: 4, pre: 3 },
       def: { esquiva: 6, aparar: 6, fortitude: 6, vontade: 4, resistencia: 0 },
       ds: 6, ba: 8, ret: 3, garras: 10, dim: false, guarda: 7, blackAnkh: { fa: 2, ap: 2 }, voo: 4, bracos: 10, womb: null },
  4: { np: 11, titulo: "Ragnarök", arco: "Guerra de Libertação Paranormal (cap. 259-275)",
       hab: { for: 0, vig: 3, agi: 4, des: 4, lut: 2, int: 3, pro: 4, pre: 3 },
       def: { esquiva: 7, aparar: 7, fortitude: 7, vontade: 6, resistencia: 0 },
       ds: 7, ba: 9, ret: 4, garras: 11, dim: false, guarda: 7, blackAnkh: { fa: 3, ap: 2 }, voo: 5, bracos: 11, womb: null },
  5: { np: 12, titulo: "Tsukuyomi", arco: "Guerra Final (cap. 320-381)",
       hab: { for: 0, vig: 3, agi: 4, des: 4, lut: 2, int: 3, pro: 4, pre: 3 },
       def: { esquiva: 9, aparar: 8, fortitude: 8, vontade: 8, resistencia: 0 },
       ds: 8, ba: 10, ret: 6, garras: 12, dim: false, guarda: 8, blackAnkh: { fa: 3, ap: 2 }, voo: 6, bracos: 12, womb: 8 },
};

const DIM = ["Alcance Diminuído 1", 1, "fixo", "Alcances de 3/7,5/15 m por graduação. Mandar a sombra além do alcance curto gasta a energia dela: o mestre pode recolhê-la no fim do turno."];

/* -------------------------------------------- */
/*  Textos comuns                               */
/* -------------------------------------------- */

const LUZ_E_BREU = [
  "<h3>A luz e o breu</h3>",
  lista([
    "<strong>Luz forte</strong> (complicação Perda de Poder): explosão, choque, laser, chama forte ou holofote tiram 2 graduações de todos os poderes da sombra por fonte, até a metade. Ela continua bloqueando, mas encolhe. Uma ação de movimento escondida na capa devolve 2. Com o Black Ankh vestido, a perda cai para 1. Marque as fontes no contador <strong>Luz forte</strong> do cartão: o Dano das garras já desce sozinho (a Guarda e o resto, o mestre desconta).",
    "<strong>Breu</strong> (vantagem Retenção): 1 ponto heroico e um teste de Vontade CD 10 + Vontade (+1 por graduação de Retenção depois da primeira). Nesta mesa, a escuridão quase total cumpre a condição do livro. Por um encontro, solte a forma <strong>Breu</strong> no cartão da Individualidade (+4 NP, +60 PP). Nos estágios 1 a 3 o preço é <em>Berserk</em>: a sombra ataca tudo que se move ou faz barulho, aliados incluídos, até uma luz forte devolver o controle. A partir do estágio 4 (Ragnarök) o preço vira <em>Inerte</em>: a sombra se recolhe esgotada por 1 hora.",
    "<strong>Breu involuntário:</strong> no escuro, com um amigo ferido diante dele, o mestre pode soltar a sombra sem pedir. É complicação comum e rende ponto heroico.",
    "<strong>Energia:</strong> a Guarda Sombria e o Black Ankh são sustentados. Se o usuário ficar atordoado, a sombra volta para dentro do corpo.",
  ]),
];

const EVOLUCOES = tabela(
  ["Estágio", "Arco", "NP · PP", "O que entra", "Perícias sugeridas"],
  [
    ["1 · Ingresso", "cap. 4-40", "8 · 120", "Garras da Sombra, Mãos que Agarram, Guarda Ativa, Guarda Sombria", "Dark Shadow 4"],
    ["2 · Supermovimentos", "cap. 99-116", "9 · 135", "Black Ankh, Garras do Crepúsculo, Braços do Breu Oculto", "Dark Shadow 5, Black Ankh 7"],
    ["3 · Asas de Hawks", "cap. 186-201", "10 · 150", "Black Fallen Angel, Sabbath; a sombra vai mais longe", "Dark Shadow 6, Black Ankh 8"],
    ["4 · Ragnarök", "cap. 259-275", "11 · 165", "Breu controlado (Ragnarök)", "Dark Shadow 7, Black Ankh 9"],
    ["5 · Tsukuyomi", "cap. 320-381", "12 · 180", "Womb, Fleeting Blow, Total Release, Light of Baldur", "Dark Shadow 8, Black Ankh 10"],
  ],
);

const TRUQUES = [
  "<h3>Truques que saem da ficha</h3>",
  lista([
    "<strong>Garras do Crepúsculo</strong> (cap. 104): as Garras da Sombra disparadas do braço do Black Ankh. Não custa nada a mais.",
    "<strong>Sabbath</strong> (cap. 201): um Encontrão (Livro Base, p. 193) saindo do Black Fallen Angel direto para dentro do Black Ankh.",
    "<strong>Fleeting Blow</strong> (cap. 356): no Breu é um efeito alternativo; fora dele, é façanha de poder com esforço extra.",
    "<strong>Total Release</strong> (cap. 381): Breu mais esforço extra com Potencial Desconhecido (+3 graduações), depois de uma rodada juntando escuridão de verdade (capa, nuvens de tempestade, alguém cobrindo o usuário).",
    "<strong>Light of Baldur</strong> (cap. 381): Total Release em Ataque de Equipe (Livro Base, p. 192) com o vento de um colega.",
    "<strong>Guardião</strong> (USJ, Koda): Interpor-se mais a Guarda Ativa. <strong>Ponto cego</strong> (Festival): Sentido de Perigo mais Esquiva Fabulosa.",
  ]),
];

const FONTES = [
  "<h3>De onde veio</h3>",
  lista([
    "Livro Base: Mover Objeto agarra, derruba e desarma (p. 117); Deflexão (p. 106); Alcance Diminuído e Ativação (p. 140); Armadilha (p. 99); Encontrão (p. 193-194).",
    "Power Profiles, perfil Darkness (p. 31-34): Shadow Shield, a Proteção sustentada que perde força contra luz (p. 33); Shadow Bind, a amarra (p. 32); Dark Flight (p. 33).",
    "Academia Heroica (Hero High, Revised Edition): Retenção, Berserk e Host (p. 21); Inerte e Potencial Desconhecido (p. 22); aluno de escola de heróis NP 8 com 120 PP.",
    "Cânone: My Hero Academia Wiki, páginas \"Dark Shadow\" e \"Fumikage Tokoyami\" (nomes dos golpes e capítulos de estreia).",
  ]),
  "<p><em>Adaptações desta mesa: a escuridão como condição do Breu, a perda de 2 graduações por fonte de luz, o Ragnarök trocando Berserk por Inerte e as graduações de Voo. \"Black Ankh\" é a leitura de <em>Burakku Anku</em>; a tradução oficial é \"Black Abyss\" (antes \"Abyssal Black Body\"). As páginas são as do PDF.</em></p>",
];

/* -------------------------------------------- */
/*  Poderes                                     */
/* -------------------------------------------- */

function garras(e, breu = null) {
  const g = breu?.grad ?? e.garras;
  const extras = [["À Distância", 1, "grad", "A sombra estica o braço e golpeia longe do corpo."]];
  if (breu) {
    extras.push(["Multiataque", 1, "grad", "No breu ela golpeia vários alvos de uma vez."]);
    extras.push([`Penetrante ${g}`, g, "fixo", "As defesas do alvo não seguram o golpe."]);
  }
  return poder({
    nome: breu ? "Garras do Breu" : "Garras da Sombra",
    resumo: breu ? `Dano ${g}, À Distância, Multiataque, Penetrante ${g}` : `Dano ${g}, À Distância${e.dim ? ", Alcance Diminuído 1" : ""}`,
    tipo: "ataque", acao: "padrao", alcance: "distancia", duracao: "instantaneo",
    descritores: DESCRITORES, grad: g, extras, falhas: (breu ? breu.dim : e.dim) ? [DIM] : [],
    descricao: breu
      ? "No escuro a sombra cresce e rasga tudo pela frente: as garras atravessam defesas e alcançam vários alvos."
      : "A sombra sai do corpo do usuário, estica os braços e golpeia com as garras. É o ataque principal da individualidade.",
  });
}

function alternativos(e, breu = null) {
  const g = breu?.grad ?? e.garras;
  const base = breu ? "Garras do Breu" : "Garras da Sombra";
  const dim = breu ? breu.dim : e.dim;
  const out = [
    poder({
      nome: "Mãos que Agarram", modo: "alternativo", de: base,
      resumo: `Mover Objeto ${g}${dim ? ", Alcance Diminuído 1" : ""}`,
      tipo: "controle", acao: "padrao", alcance: "distancia", duracao: "sustentado", descritores: DESCRITORES,
      grad: g, porGrad: 2, falhas: dim ? [DIM] : [],
      descricao: `A sombra usa as mãos: agarra, derruba e desarma com Força ${g}, sustenta aliados escalando e carrega objetos. Não serve para trabalho fino.`,
    }),
    poder({
      nome: "Guarda Ativa", modo: "alternativo", de: base,
      resumo: `Deflexão ${g}`, tipo: "defesa", acao: "padrao", alcance: "distancia", duracao: "instantaneo",
      descritores: DESCRITORES, grad: g,
      descricao: "A sombra se joga na frente de um aliado e desvia o golpe (ação defender-se à distância).",
    }),
  ];
  if (breu?.cone) out.push(poder({
    nome: "Garra que Derruba Florestas", modo: "alternativo", de: base,
    resumo: `Dano ${g}, Área (Cone 15 m)`, tipo: "ataque", acao: "padrao", alcance: "perto", duracao: "instantaneo",
    descritores: DESCRITORES, grad: g, extras: [["Área (Cone)", 1, "grad", "Cone de 15 m saindo do usuário; Esquiva reduz à metade."]],
    descricao: "Um único golpe do breu derruba dezenas de árvores.",
  }));
  if (e.bracos && !breu) out.push(poder({
    nome: "Braços do Breu Oculto", modo: "alternativo", de: base,
    resumo: `Dano ${e.bracos}, Área (Cone 15 m)`, tipo: "ataque", acao: "padrao", alcance: "perto", duracao: "instantaneo",
    descritores: DESCRITORES, grad: e.bracos,
    extras: [["Área (Cone)", 1, "grad", "Cone de 15 m saindo do usuário; Esquiva reduz à metade."]],
    descricao: "Kuroki Kaina no An'anri (cap. 108): a sombra aumenta os dois braços e esmaga quem estiver à frente.",
  }));
  if (breu?.ragnarok) out.push(poder({
    nome: "Ragnarök", modo: "alternativo", de: base,
    resumo: `Dano ${g}, Área (Linha 30 m)`, tipo: "ataque", acao: "padrao", alcance: "perto", duracao: "instantaneo",
    descritores: DESCRITORES, grad: g, extras: [["Área (Linha 30 m)", 3, "grad", "Linha de 30 m; Esquiva reduz à metade."]],
    descricao: "Ragunaroku (cap. 265): a sombra gigante avança e abre caminho por qualquer obstáculo.",
  }));
  if (e.blackAnkh) out.push(poder({
    nome: breu?.fleeting ? "Fleeting Blow" : "Garras do Black Ankh", modo: "alternativo", de: base,
    resumo: breu?.fleeting ? `Dano ${g}, Penetrante ${g} (perto)` : `Dano ${g} (perto)`,
    tipo: "ataque", acao: "padrao", alcance: "perto", duracao: "instantaneo", descritores: DESCRITORES, grad: g,
    extras: breu?.fleeting ? [[`Penetrante ${g}`, g, "fixo", "A força do breu concentrada no punho."]] : [],
    descricao: breu?.fleeting
      ? "Bō (cap. 356): vestindo o Black Ankh, o usuário concentra o poder do breu no punho e acerta uma garra enorme."
      : "Com o Black Ankh vestido, as garras da sombra saem dos braços do usuário para a luta de perto.",
  }));
  const womb = breu?.womb ?? e.womb;
  if (womb) out.push(poder({
    nome: "Womb", modo: "alternativo", de: base,
    resumo: `Armadilha ${womb} (À Distância, Aflição Cumulativa, Condição Extra, resistida por Esquiva)`,
    tipo: "controle", acao: "padrao", alcance: "distancia", duracao: "instantaneo", descritores: DESCRITORES, grad: womb,
    extras: [["À Distância", 1, "grad"], ["Cumulativa", 1, "grad"], ["Condição Extra", 1, "grad"]],
    falhas: [["Grau Limitado", 1, "grad", "Só dois graus: impedido e vulnerável; depois indefeso e imóvel."]],
    descricao: "Tai (cap. 320): a sombra aumentada envolve o alvo e o enrola. Para escapar: Força (dano) ou Prestidigitação.",
  }));
  return out;
}

function guarda(g, impenetravel = false) {
  return poder({
    nome: "Guarda Sombria",
    resumo: `Proteção ${g}${impenetravel ? ", Impenetrável" : ""}, Sustentado`,
    tipo: "defesa", acao: "livre", alcance: "pessoal", duracao: "sustentado", descritores: DESCRITORES, grad: g,
    extras: [["Sustentado", 0, "grad", "Liga e desliga; cai se o usuário ficar atordoado."], ...(impenetravel ? [["Impenetrável", 1, "grad"]] : [])],
    descricao: "A sombra se põe entre o usuário e o golpe e aguenta o impacto por ele.",
    mods: impenetravel ? { resistencia: g, impenetravel: g } : { resistencia: g },
  });
}

function blackAnkh({ fa, ap }) {
  return poder({
    nome: "Black Ankh",
    resumo: `Força Aumentada ${fa}, Aparar Aumentado ${ap}, Ativação`,
    tipo: "defesa", acao: "movimento", alcance: "pessoal", duracao: "sustentado", descritores: DESCRITORES,
    grad: fa, porGrad: 2,
    extras: [[`Aparar Aumentado ${ap}`, ap, "fixo", "A armadura de sombra cobre a fraqueza de perto."]],
    falhas: [["Ativação", 1, "fixo", "Vestir a sombra custa uma ação de movimento."]],
    descricao: "Shin'en Anku, depois \"Black Abyss\" (cap. 101): o usuário veste a sombra como armadura ou exoesqueleto. Ligue o poder para aplicar a Força e o Aparar; com ele vestido, a luz forte tira só 1 graduação por fonte.",
    variantes: [{ nome: "Black Ankh vestido", mods: { for: fa, aparar: ap } }],
    ativo: false,
  });
}

const escala = () => poder({
  nome: "Sombra que Escala", resumo: "Movimento 1 (Escalar Paredes)",
  tipo: "movimento", acao: "livre", alcance: "pessoal", duracao: "sustentado", descritores: DESCRITORES, grad: 1, porGrad: 2,
  descricao: "A sombra puxa e apoia o usuário (e os colegas) em paredes e estruturas.",
});

const viva = () => poder({
  nome: "Sombra Viva", resumo: "Característica 1 + Sentidos 1 (Sentido de Perigo)",
  tipo: "geral", acao: "nenhuma", alcance: "pessoal", duracao: "permanente", descritores: DESCRITORES, grad: 2,
  descricao: "A sombra é alguém: fala, tem vontades, conversa com o usuário por telepatia e vigia o ponto cego dele.",
});

const voo = g => poder({
  nome: "Black Fallen Angel", resumo: `Voo ${g}`,
  tipo: "movimento", acao: "livre", alcance: "pessoal", duracao: "sustentado", descritores: DESCRITORES, grad: g, porGrad: 2,
  descricao: "Kuro no Datenshi (cap. 199): a sombra envolve o usuário e voa batendo os braços como asas. Técnica criada no estágio com Hawks.",
});

const caca = g => poder({
  nome: "Caça no Escuro", resumo: `Sentidos ${g} (audição acurada, rastrear pela audição)`,
  tipo: "sensorial", acao: "nenhuma", alcance: "pessoal", duracao: "permanente", descritores: DESCRITORES, grad: g,
  descricao: "No breu a sombra caça pelo som: ataca tudo que se move ou faz barulho.",
});

/* -------------------------------------------- */
/*  Ataques                                     */
/* -------------------------------------------- */

/** A luz forte tira graduações do Dano da sombra: 2 por fonte (1 com o Black Ankh vestido), até a metade. */
const luz = (grad, por = 2) => ({ fonte: "contador", chave: "luz", por: -por, max: Math.floor(grad / 2) });

function ataques(e, breu = null) {
  const g = breu?.grad ?? e.garras;
  const out = [{
    nome: breu ? "Garras do Breu" : "Garras da Sombra", pericia: "Dark Shadow", poder: breu ? "Garras do Breu" : "Garras da Sombra", dano: true,
    escala: luz(g), ...(breu ? { penetrante: g } : {}),
    texto: breu ? "Multiataque · Penetrante · luz forte tira 2 graduações por fonte" : `À distância${e.dim ? " · alcance curto de 3 m por graduação" : ""} · luz forte tira 2 graduações por fonte`,
  }, {
    nome: "Mãos que Agarram", pericia: "Dark Shadow", poder: "Mãos que Agarram", salvamento: { outro: "esquiva" },
    texto: "Agarrar, derrubar ou desarmar com a Força do Mover Objeto · o alvo resiste com Força ou Esquiva",
  }];
  if (breu?.cone) out.push({ nome: "Garra que Derruba Florestas", poder: "Garra que Derruba Florestas", semAtaque: true, area: true, dano: true, escala: luz(g), texto: "Cone de 15 m · Esquiva reduz à metade" });
  if (e.bracos && !breu) out.push({ nome: "Braços do Breu Oculto", poder: "Braços do Breu Oculto", semAtaque: true, area: true, dano: true, escala: luz(e.bracos), texto: "Cone de 15 m · Esquiva reduz à metade" });
  if (breu?.ragnarok) out.push({ nome: "Ragnarök", poder: "Ragnarök", semAtaque: true, area: true, dano: true, escala: luz(g), texto: "Linha de 30 m · Esquiva reduz à metade" });
  if (e.blackAnkh) out.push({
    nome: breu?.fleeting ? "Fleeting Blow" : "Garras do Black Ankh", pericia: "Black Ankh",
    poder: breu?.fleeting ? "Fleeting Blow" : "Garras do Black Ankh", dano: true,
    escala: luz(g, 1), ...(breu?.fleeting ? { penetrante: g } : {}),
    texto: breu?.fleeting ? "Penetrante · com o Black Ankh vestido" : "Perto · com o Black Ankh vestido · luz forte tira só 1 graduação por fonte",
  });
  if (breu?.womb ?? e.womb) out.push({
    nome: "Womb", pericia: "Dark Shadow", poder: "Womb", aflicao: true, salvamento: { aflicao: "esquiva" },
    condicoes: [["slow", "vulnerability"], ["defenseless", "stuck"]], recupera: "nenhum",
    texto: "Cumulativa · 1 grau: impedido e vulnerável · 2+: indefeso e imóvel · escapa com Força ou Prestidigitação",
  });
  return out;
}

/* -------------------------------------------- */
/*  Individualidade                             */
/* -------------------------------------------- */

/** O que muda no Breu de cada estágio (forma da vantagem Retenção: +4 NP, +60 PP). */
const BREU = {
  1: { grad: 12, dim: true, cone: true, guarda: 14, caca: 3 },
  2: { grad: 13, dim: true, cone: true, guarda: 14, caca: 3 },
  3: { grad: 14, dim: false, cone: true, guarda: 14, caca: 3 },
  4: { grad: 15, dim: false, ragnarok: true, guarda: 12, caca: 4 },
  5: { grad: 16, dim: false, ragnarok: true, fleeting: true, womb: 12, guarda: 12, caca: 4 },
};

/** Resumo de cada estágio, mostrado no cartão da ficha. */
const RESUMOS = {
  1: "A sombra luta à distância (alcance curto): Garras da Sombra, Mãos que Agarram e Guarda Ativa no mesmo arranjo, e a Guarda Sombria segurando os golpes. O Breu ainda é descontrolado.",
  2: "Entra o Black Ankh, a sombra vestida como armadura, com garras para a luta de perto, e os Braços do Breu Oculto em cone.",
  3: "A sombra perde o limite de alcance, aprende a voar (Black Fallen Angel) e a Guarda Sombria fica mais forte.",
  4: "O Breu passa a obedecer: a forma ganha o Ragnarök e o preço vira Inerte. Black Ankh com mais força e Voo maior.",
  5: "Womb prende o alvo na sombra. No Breu, Fleeting Blow e Total Release. Garras 12, Voo 6.",
};

const PERICIAS_SUGERIDAS = {
  1: "Dark Shadow 4",
  2: "Dark Shadow 5 · Black Ankh 7",
  3: "Dark Shadow 6 · Black Ankh 8",
  4: "Dark Shadow 7 · Black Ankh 9",
  5: "Dark Shadow 8 · Black Ankh 10",
};

function conteudo(n, opcoesBreu = null) {
  const e = ESTAGIOS[n];
  const b = opcoesBreu;
  const poderes = [garras(e, b), ...alternativos(e, b)];
  if (e.blackAnkh) poderes.push(blackAnkh(e.blackAnkh));
  if (e.voo) poderes.push(voo(e.voo));
  poderes.push(b ? guarda(b.guarda, true) : guarda(e.guarda), escala(), viva());
  if (b) poderes.push(caca(b.caca));

  return {
    poderes,
    vantagens: [["Retenção", e.ret]],
    ataques: ataques(e, b),
    contadores: [{
      chave: "luz", nome: "Luz forte (fontes)", max: Math.ceil((b?.grad ?? e.garras) / 4),
      dica: "Fontes de luz forte sobre a sombra agora (explosão, laser, holofote). Cada uma tira 2 graduações dos poderes dela, até a metade; esconder-se na capa (ação de movimento) tira uma fonte.",
      cheio: "A sombra está na metade da força: mais luz não a encolhe além disso.",
    }],
  };
}

function forma(n) {
  const controlado = n >= 4;
  return {
    nome: "Breu",
    np: 4,
    pp: 60,
    descricao: controlado
      ? "Ragnarök controlado: escuridão, 1 ponto heroico e teste de Vontade. Ao fim do encontro, Inerte: a sombra se recolhe esgotada por 1 hora."
      : "Escuridão quase total, 1 ponto heroico e teste de Vontade. A sombra cresce e caça pelo som; ao fim do encontro, Berserk: ataca tudo que se move até uma luz forte devolver o controle.",
    ...conteudo(n, BREU[n]),
  };
}

/** A individualidade inteira, no formato do gerador (tools/fichas/individualidade.mjs). */
export function darkShadow() {
  return {
    slug: "dark-shadow",
    nome: "Dark Shadow",
    img: PORTRAIT,
    pericias: { "Dark Shadow": "distancia", "Black Ankh": "corpoACorpo" },
    descricao: [
      "<p><em>My Hero Academia · individualidade de Fumikage Tokoyami, como quirk de PJ · 5 estágios, NP 8 a 12.</em></p>",
      "<strong>Ideia:</strong> a sombra é um par de mãos à distância (Dano à Distância, com Mover Objeto como alternativo para agarrar e erguer) e um escudo sustentado que cai quando o usuário fica atordoado. A escuridão é a vantagem <strong>Retenção</strong>: +4 NP por um encontro, pagos com o descontrole.",
      "<h3>Como usar</h3>",
      lista([
        "Arraste a Individualidade para a ficha do personagem: ele entra no estágio 1, e o NP e os PP sobem para os do estágio se você deixar marcado.",
        "A cada arco, o mestre clica em <strong>Evoluir</strong> no cartão da aba Poderes. Tudo o que veio da Individualidade é trocado pelo que o novo estágio dá.",
        "<strong>Soltar Breu</strong> troca os poderes pelos da forma, por um encontro, e soma +4 NP e +60 PP; <strong>Recolher</strong> desfaz. Os PP que sobram na forma vão para a perícia Dark Shadow.",
        "As perícias de combate Dark Shadow (à distância) e Black Ankh (corpo a corpo) são criadas com graduação 0 se o personagem não as tiver. Suba-as com os PP do estágio; a tabela abaixo sugere quanto.",
      ]),
      ...LUZ_E_BREU,
      "<h3>Evoluções</h3>",
      EVOLUCOES,
      ...TRUQUES,
      ...FONTES,
    ],
    estagios: [1, 2, 3, 4, 5].map(n => {
      const e = ESTAGIOS[n];
      return {
        nome: e.titulo,
        arco: e.arco,
        np: e.np,
        descricao: `${RESUMOS[n]} Perícias sugeridas: ${PERICIAS_SUGERIDAS[n]}.`,
        ...conteudo(n),
        forma: forma(n),
      };
    }),
  };
}
