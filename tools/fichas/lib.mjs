/**
 * Construtor de fichas para o compêndio.
 *
 * Cada personagem é descrito em um arquivo de `personagens/` com os termos do
 * Livro Base em português; estas funções convertem a descrição nos documentos
 * que o sistema espera (ator, itens, ataques, efeitos ativos).
 *
 * Os identificadores são derivados dos nomes, então recompilar o compêndio não
 * muda os IDs de quem já foi importado para um mundo.
 */

import crypto from "node:crypto";

export const SYSTEM_ID = "mutants-and-masterminds-3e";
const ICONS = `systems/${SYSTEM_ID}/assets/icons`;

/* -------------------------------------------- */
/*  Utilidades                                  */
/* -------------------------------------------- */

/** ID de 16 caracteres, estável para o mesmo conjunto de partes. */
export function id(...parts) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const hash = crypto.createHash("sha256").update(parts.join("::")).digest();
  let out = "";
  for (let i = 0; i < 16; i++) out += alphabet[hash[i] % alphabet.length];
  return out;
}

/** Nome de arquivo seguro. */
export function slugify(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Parágrafos HTML a partir de linhas de texto (aceita HTML já pronto). */
export function html(...blocks) {
  return blocks.flat().filter(Boolean).map(b => (b.trim().startsWith("<") ? b.trim() : `<p>${b.trim()}</p>`)).join("");
}

/** Lista HTML. */
export function lista(items) {
  return `<ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
}

/** Tabela HTML simples. */
export function tabela(headers, rows) {
  const head = `<tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr>`;
  const body = rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("");
  return `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
}

/* -------------------------------------------- */
/*  Vocabulário (Livro Base PT-BR → sistema)    */
/* -------------------------------------------- */

const HABILIDADES = {
  for: "force", vig: "endurance", agi: "agilite", des: "dexterite",
  lut: "combativite", int: "intelligence", pro: "sensibilite", pre: "presence",
};

// Abreviações usadas pelo sistema para a habilidade de uma perícia.
const HAB_CURTA = { for: "for", vig: "end", agi: "agi", des: "dex", lut: "cbt", int: "int", pro: "sns", pre: "prs" };

const DEFESAS = {
  esquiva: "esquive", aparar: "parade", fortitude: "vigueur", resistencia: "robustesse", vontade: "volonte",
};

const PERICIAS = {
  acrobacia: "acrobaties", atletismo: "athletisme", enganacao: "duperie", intuicao: "perspicacite",
  intimidacao: "intimidation", investigacao: "investigation", percepcao: "perception", persuasao: "persuasion",
  prestidigitacao: "habilete", furtividade: "discretion", tecnologia: "technologie", tratamento: "soins",
  veiculos: "vehicules",
};

const TIPOS_PODER = { ataque: "attaque", defesa: "defense", movimento: "mouvement", geral: "generaux", sensorial: "sensoriels", controle: "controle" };
const ACOES = { padrao: "simple", movimento: "mouvement", livre: "libre", reacao: "reaction", nenhuma: "aucune" };
const ALCANCES = { pessoal: "personnelle", perto: "contact", distancia: "distance", percepcao: "perception", graduacao: "rang" };
const DURACOES = { instantaneo: "instantane", concentracao: "concentration", sustentado: "prolonge", continuo: "continu", permanente: "permanent" };
const MODOS = { padrao: "standard", alternativo: "alternatif", dinamico: "dynamique" };

/** Chaves de modificador aceitas em variantes e efeitos de itens. */
const MOD_KEYS = {
  ...Object.fromEntries(Object.entries(HABILIDADES).map(([k, v]) => [k, `system.caracteristique.${v}`])),
  ...Object.fromEntries(Object.entries(DEFESAS).map(([k, v]) => [k, `system.defense.${v}`])),
  ...Object.fromEntries(Object.entries(PERICIAS).map(([k, v]) => [k, `system.competence.${v}`])),
  iniciativa: "system.initiative",
};

/** Modificadores que somam direto num campo (sem ".bonuses" nem bônus por graduação). */
const MOD_DIRETOS = {
  // Graduação de Impenetrável da Resistência: efeito até a metade não passa (Livro Base, p. 136).
  impenetravel: "system.defense.robustesse.impenetravel",
};

function lookup(table, key, what) {
  if (!(key in table)) throw new Error(`${what} desconhecido(a): "${key}". Opções: ${Object.keys(table).join(", ")}`);
  return table[key];
}

/* -------------------------------------------- */
/*  Itens                                       */
/* -------------------------------------------- */

function custo([nome, valor, por = "grad", descricao = ""]) {
  return {
    name: nome,
    data: {
      description: descricao ? html(descricao) : "",
      cout: { fixe: por === "fixo", rang: por !== "fixo", value: valor },
    },
  };
}

function indexar(list) {
  return Object.fromEntries(list.map((entry, i) => [String(i + 1), entry]));
}

/**
 * Efeito ativo de um item.
 * `mods` usa as chaves de MOD_KEYS; o valor é um bônus simples ou `{porGrad: n}` (bônus por graduação do item).
 */
function efeito(actorId, itemId, variante, nome, mods, { disabled = false } = {}) {
  // Formato do Foundry 14: as mudanças ficam em system.changes, com o tipo por nome ("add" soma).
  const changes = Object.entries(mods).map(([chave, valor]) => {
    if (chave in MOD_DIRETOS) return { key: MOD_DIRETOS[chave], type: "add", value: String(valor), phase: "initial", priority: null };

    const base = lookup(MOD_KEYS, chave, "Modificador");
    const porGrad = typeof valor === "object";

    return {
      key: porGrad ? `${base}.ranks.${itemId}` : `${base}.bonuses`,
      type: "add",
      value: String(porGrad ? valor.porGrad : valor),
      phase: "initial",
      priority: null,
    };
  });

  const effectId = id(actorId, itemId, "efeito", variante);

  return {
    _id: effectId,
    _key: `!actors.items.effects!${actorId}.${itemId}.${effectId}`,
    name: nome,
    img: null,
    system: { changes },
    disabled,
    transfer: true,
    flags: { [SYSTEM_ID]: { variante } },
  };
}

/**
 * Poder. Campos (todos em português):
 *  nome, resumo, tipo, acao, alcance, duracao, grad, porGrad, fixo, descritores[],
 *  descricao, detalhes, extras[[nome, valor, "grad"|"fixo", descrição]], falhas[...],
 *  modo ("padrao" | "alternativo" | "dinamico"), de (nome do poder principal),
 *  variantes[{nome, mods}] (a primeira fica ativa), mods (um único conjunto, sempre ativo),
 *  ativo (false para um poder que começa desligado, como uma forma que se veste),
 *  grupo (poderes da mesma ficha com o mesmo grupo ligam e desligam juntos, com um clique só).
 *
 * Em `mods`, além de habilidades, defesas, perícias e iniciativa, vale `impenetravel` (graduação de
 * Impenetrável da Resistência: o sistema barra sozinho o efeito fraco demais).
 */
export function poder(def) {
  return { kind: "pouvoir", ...def };
}

export function montarPoder(actorId, def, sort, nomesParaIds) {
  const itemId = id(actorId, "pouvoir", def.nome);
  const variantes = def.variantes ?? (def.mods ? [{ nome: def.nome, mods: def.mods }] : []);
  // Poder que começa desligado (ativo: false) nasce com todos os efeitos desligados.
  const effects = variantes.map((v, i) => efeito(actorId, itemId, `e${i}`, v.nome, v.mods, { disabled: i !== 0 || def.ativo === false }));

  let link = "";
  if (def.de) {
    link = nomesParaIds.get(def.de);
    if (!link) throw new Error(`Poder principal "${def.de}" não encontrado para "${def.nome}".`);
  }

  return {
    _id: itemId,
    _key: `!actors.items!${actorId}.${itemId}`,
    name: def.nome,
    type: "pouvoir",
    img: def.img ?? `${ICONS}/pouvoir.svg`,
    sort,
    system: {
      activate: def.ativo ?? true,
      special: lookup(MODOS, def.modo ?? "padrao", "Modo"),
      type: lookup(TIPOS_PODER, def.tipo ?? "geral", "Tipo de poder"),
      action: lookup(ACOES, def.acao ?? "nenhuma", "Ação"),
      portee: lookup(ALCANCES, def.alcance ?? "pessoal", "Alcance"),
      duree: lookup(DURACOES, def.duracao ?? "instantaneo", "Duração"),
      effetsprincipaux: def.resumo ?? "",
      notes: def.descricao ? html(def.descricao) : "",
      effets: def.detalhes ? html(def.detalhes) : "",
      link,
      descripteurs: Object.fromEntries((def.descritores ?? []).map((d, i) => [String(i), d])),
      extras: indexar((def.extras ?? []).map(custo)),
      defauts: indexar((def.falhas ?? []).map(custo)),
      effectsVarianteSelected: variantes.length ? "e0" : "",
      listEffectsVariantes: Object.fromEntries(variantes.map((v, i) => [`e${i}`, v.nome])),
      cout: { rang: def.grad ?? 1, parrang: def.porGrad ?? 1, divers: def.fixo ?? 0 },
    },
    effects,
    ...(def.grupo ? { flags: { [SYSTEM_ID]: { grupo: def.grupo } } } : {}),
  };
}

/** Custo cheio de um poder, pela mesma conta do sistema. */
export function custoDoPoder(def) {
  const soma = (list, por) => (list ?? []).filter(([, , p = "grad"]) => (p === "fixo") === (por === "fixo")).reduce((s, [, v]) => s + v, 0);
  const porGrad = (def.porGrad ?? 1) + soma(def.extras, "grad") - soma(def.falhas, "grad");
  const fixo = (def.fixo ?? 0) + soma(def.extras, "fixo") - soma(def.falhas, "fixo") + (def.modo === "dinamico" ? 1 : 0);
  const grad = def.grad ?? 1;

  let base;
  if (porGrad > 0) base = grad * porGrad;
  else base = Math.ceil(grad / (2 - porGrad));

  return Math.max(base + fixo, 1);
}

export function montarVantagem(actorId, [nome, grad = 1, opcoes = {}], catalogo, sort) {
  const base = catalogo[nome];
  if (!base) throw new Error(`Vantagem "${nome}" não está no catálogo (tools/fichas/vantagens.mjs).`);

  const rotulo = opcoes.nota ? `${nome} (${opcoes.nota})` : nome;
  const itemId = id(actorId, "talent", rotulo);
  const fonte = base.fonte ? `<p><em>${base.fonte}</em></p>` : "";

  // Vantagens com efeito mecânico direto (ex.: Iniciativa Aprimorada) carregam um efeito ativo.
  const effects = base.mods ? [efeito(actorId, itemId, "e0", rotulo, base.mods)] : [];

  return {
    _id: itemId,
    _key: `!actors.items!${actorId}.${itemId}`,
    name: rotulo,
    type: "talent",
    img: `${ICONS}/talent.svg`,
    sort,
    system: {
      description: html(base.descricao, opcoes.detalhe) + fonte,
      equipement: Boolean(base.equipamento),
      rang: grad,
      listEffectsVariantes: effects.length ? { e0: rotulo } : {},
    },
    effects,
  };
}

export function montarEquipamento(actorId, [nome, custoPts = 1, descricao = ""], sort) {
  const itemId = id(actorId, "equipement", nome);

  return {
    _id: itemId,
    _key: `!actors.items!${actorId}.${itemId}`,
    name: nome,
    type: "equipement",
    img: `${ICONS}/equipement.svg`,
    sort,
    system: { description: descricao ? html(descricao) : "", cout: custoPts },
    effects: [],
  };
}

/* -------------------------------------------- */
/*  Ataques                                     */
/* -------------------------------------------- */

const SEM_GRAUS = () => [0, 1, 2, 3].map(() => ({ value: 0, status: [] }));
const GRAUS_DANO = () => [
  { value: 1, status: [] },
  { value: 1, status: ["dazed"] },
  { value: 1, status: ["chanceling"] },
  { value: 1, status: ["neutralized"] },
];

/**
 * Ataque. Campos:
 *  nome, pericia (nome da especialização de combate), poder (nome do poder vinculado),
 *  habilidade ("for"...), bonus (ataque fixo, sem perícia), critico, dano / aflicao (graduação fixa
 *  ou true quando vem do vínculo), salvamento {dano, aflicao, outro}, contra ("aparar" | "esquiva" ...),
 *  area (true ou modificador da Esquiva), semAtaque, semCritico, modAtaque, modEfeito, texto,
 *  condicoes [[1º grau], [2º], [3º], [4º]] para aflições.
 *
 * O que o sistema automatiza a partir do ataque:
 *  penetrante (graduação de Penetrante: atravessa Resistência Impenetrável até aí),
 *  escala {fonte: "lesoes" | "contador", chave, por, max}: o efeito cresce `por` a cada lesão de quem ataca
 *    ou a cada ponto do contador `chave` da Individualidade, até `max` (0 = sem teto; `por` negativo tira),
 *  custo ["condição"]: o que quem ataca sofre ao usar, até o início do próximo turno (falha Distração),
 *  recupera ("fortitude" | "vontade" | "nenhum"): o teste do fim de cada turno para se livrar da aflição;
 *    o padrão é o próprio salvamento (ou Fortitude, quando a aflição é resistida por Esquiva); "nenhum"
 *    é para agarrões e amarras, de que se escapa de outro jeito.
 */
export function montarAtaque(actorId, def, ctx) {
  const atkId = id(actorId, "attaque", def.nome);
  let type = "other";
  let skill = "";

  if (def.pericia) {
    const found = ctx.pericias.get(def.pericia);
    if (!found) throw new Error(`Perícia de combate "${def.pericia}" não encontrada para o ataque "${def.nome}".`);
    type = found.grupo;
    skill = found._id;
  }

  let pwr = "";
  if (def.poder) {
    pwr = ctx.poderes.get(def.poder);
    if (!pwr) throw new Error(`Poder "${def.poder}" não encontrado para o ataque "${def.nome}".`);
  }

  const isDmg = def.dano !== undefined && def.dano !== false;
  const isAffliction = def.aflicao !== undefined && def.aflicao !== false;
  const salv = def.salvamento ?? {};
  const graus = (def.condicoes ?? []).map(status => ({ value: 0, status }));
  while (graus.length < 4) graus.push({ value: 0, status: graus.at(-1)?.status ?? [] });

  const extras = {};
  if (def.penetrante) extras.penetrante = def.penetrante;
  if (def.escala) {
    if (!["lesoes", "contador"].includes(def.escala.fonte)) throw new Error(`Ataque "${def.nome}": escala.fonte deve ser "lesoes" ou "contador".`);
    if (def.escala.fonte === "contador" && !def.escala.chave) throw new Error(`Ataque "${def.nome}": escala por contador precisa da chave do contador.`);
    extras.escala = { fonte: def.escala.fonte, chave: def.escala.chave ?? "", por: def.escala.por ?? 1, max: def.escala.max ?? 0 };
  }
  if (def.custo) extras.custo = { status: [].concat(def.custo) };
  const recup = def.recupera === undefined ? null : (def.recupera === "nenhum" ? "none" : lookup(DEFESAS, def.recupera, "Defesa"));

  return {
    _id: atkId,
    label: def.nome,
    type,
    text: def.texto ?? "",
    attaque: def.bonus ?? 0,
    critique: def.critico ?? 20,
    effet: typeof def.efeito === "number" ? def.efeito : 0,
    isDmg,
    isAffliction,
    links: {
      skill,
      pwr,
      aby: "",
      ability: def.habilidade ? lookup(HABILIDADES, def.habilidade, "Habilidade") : "",
    },
    save: {
      dmg: {
        type: lookup(DEFESAS, salv.dano ?? "resistencia", "Defesa"),
        defense: 15,
        effet: typeof def.dano === "number" ? def.dano : 0,
      },
      affliction: {
        type: lookup(DEFESAS, salv.aflicao ?? "vontade", "Defesa"),
        defense: 10,
        effet: typeof def.aflicao === "number" ? def.aflicao : 0,
        ...(recup ? { recup } : {}),
      },
      other: {
        type: lookup(DEFESAS, salv.outro ?? "resistencia", "Defesa"),
        defense: def.cdBase ?? 10,
      },
      passive: {
        type: lookup(DEFESAS, def.contra ?? (type === "combatdistance" ? "esquiva" : "aparar"), "Defesa"),
      },
    },
    settings: { noatk: Boolean(def.semAtaque), nocrit: Boolean(def.semCritico ?? def.semAtaque) },
    area: { has: def.area !== undefined && def.area !== false, esquive: typeof def.area === "number" ? def.area : 0 },
    repeat: { affliction: isAffliction ? graus : SEM_GRAUS(), dmg: GRAUS_DANO() },
    mod: { atk: def.modAtaque ?? 0, eff: def.modEfeito ?? 0 },
    ...extras,
  };
}

/* -------------------------------------------- */
/*  Personagem                                  */
/* -------------------------------------------- */

/**
 * Monta o documento de ator de um personagem.
 * @param {object} def        Descrição do personagem (ver os arquivos em personagens/).
 * @param {object} catalogo   Catálogo de vantagens.
 */
export function personagem(def, catalogo) {
  const actorId = id("actor", def.slug);
  const system = {};

  // Identidade e traços gerais.
  system.identite = { name: def.identidade?.nome ?? "", secret: Boolean(def.identidade?.secreta) };
  system.puissance = def.np;
  system.pp = { base: def.pp, gain: 0, divers: 0 };
  system.heroisme = def.heroicos ?? 0;
  system.genre = def.fisico?.genero ?? "";
  system.age = def.fisico?.idade ?? "";
  system.taille = def.fisico?.altura ?? "";
  system.poids = def.fisico?.peso ?? "";
  system.yeux = def.fisico?.olhos ?? "";
  system.cheveux = def.fisico?.cabelo ?? "";
  system.description = html(def.conceito);
  system.historique = html(def.historico);
  system.etats = def.notas ?? "";

  // Habilidades e defesas (apenas o que foi comprado; o sistema soma o resto).
  system.caracteristique = Object.fromEntries(Object.entries(def.habilidades).map(([k, v]) => [lookup(HABILIDADES, k, "Habilidade"), { base: v }]));
  system.defense = Object.fromEntries(Object.entries(def.defesas).map(([k, v]) => [lookup(DEFESAS, k, "Defesa"), { base: v }]));
  system.initiative = { base: def.iniciativa ?? 0 };

  // Perícias.
  const pericias = new Map();
  const competence = {};
  const { corpoACorpo = [], distancia = [], especialidade = [], ...simples } = def.pericias ?? {};

  for (const [k, grad] of Object.entries(simples)) competence[lookup(PERICIAS, k, "Perícia")] = { rang: grad };

  const listar = (grupo, entradas, extra = () => ({})) => {
    const list = {};
    entradas.forEach((e, i) => {
      const _id = id(actorId, grupo, e.nome);
      list[String(i + 1)] = { _id, label: e.nome, rang: e.grad, autre: e.outros ?? 0, carac: 0, total: 0, ...extra(e) };
      pericias.set(e.nome, { _id, grupo });
    });
    return list;
  };

  competence.combatcontact = { list: listar("combatcontact", corpoACorpo) };
  competence.combatdistance = { list: listar("combatdistance", distancia) };
  competence.expertise = { list: listar("expertise", especialidade, e => ({ car: lookup(HAB_CURTA, e.hab ?? "int", "Habilidade"), carCanChange: true })) };
  system.competence = competence;

  // Itens: os poderes principais primeiro, para que os vínculos encontrem o destino.
  const poderes = new Map();
  for (const p of def.poderes ?? []) poderes.set(p.nome, id(actorId, "pouvoir", p.nome));

  const items = [];
  let sort = 0;
  for (const p of def.poderes ?? []) items.push(montarPoder(actorId, p, (sort += 1000), poderes));
  for (const v of def.vantagens ?? []) items.push(montarVantagem(actorId, v, catalogo, (sort += 1000)));
  for (const e of def.equipamentos ?? []) items.push(montarEquipamento(actorId, e, (sort += 1000)));

  // Graduação atual dos efeitos dinâmicos.
  system.pwr = Object.fromEntries((def.poderes ?? []).filter(p => p.modo === "dinamico").map(p => [poderes.get(p.nome), { cout: { rang: p.grad ?? 0 } }]));

  // Ataques.
  system.attaque = Object.fromEntries((def.ataques ?? []).map((a, i) => [String(i + 1), montarAtaque(actorId, a, { pericias, poderes })]));

  // Complicações.
  system.complications = Object.fromEntries((def.complicacoes ?? []).map(([label, description], i) => [String(i + 1), { label, description: html(description) }]));

  // Limites das manobras ampliados pelas vantagens correspondentes (±5 em vez de ±2).
  const tem = nome => (def.vantagens ?? []).some(([n]) => n === nome);
  const limite = {};
  if (tem("Ataque Poderoso")) limite.attaquepuissance = { atk: { base: -5 }, eff: { base: 5 } };
  if (tem("Ataque Acurado")) limite.attaqueprecision = { atk: { base: 5 }, eff: { base: -5 } };
  if (tem("Ataque Imprudente")) limite.attaqueoutrance = { atk: { base: 5 }, def: { base: -5 } };
  if (tem("Ataque Defensivo")) limite.attaquedefensive = { atk: { base: -5 }, def: { base: 5 } };
  if (Object.keys(limite).length) system.strategie = { limite };

  // Deslocamentos: os três padrões do sistema mais os concedidos por poderes.
  const list = {
    base: { autotrade: "base", rang: def.velocidade?.base ?? 0, round: 0, kmh: 0, selected: true },
    course: { autotrade: "course", rang: (def.velocidade?.base ?? 0) + 1, round: 0, kmh: 0, selected: false },
    natation: { autotrade: "natation", rang: (def.velocidade?.base ?? 0) - 2, round: 0, kmh: 0, selected: false },
  };
  (def.velocidade?.outras ?? []).forEach(([label, rang], i) => {
    list[`v${i + 4}`] = { canDel: true, label, rang, round: 0, kmh: 0, selected: false };
  });
  system.vitesse = { list };

  return {
    _id: actorId,
    _key: `!actors!${actorId}`,
    name: def.nome,
    type: "personnage",
    img: def.img,
    system,
    prototypeToken: {
      name: def.nome,
      displayName: 30,
      actorLink: true,
      disposition: def.disposicao ?? 0,
      width: 1,
      height: 1,
      depth: 1,
      texture: { src: def.token ?? def.img },
      bar1: { attribute: "blessure" },
      // Visão ligada: em cena com "visão por token", quem recebe a ficha sem isso vê o mapa todo preto.
      sight: { enabled: true },
    },
    items,
    effects: [],
    flags: def.destaque ? { [SYSTEM_ID]: { accent: def.destaque } } : {},
    ownership: { default: 0 },
  };
}

/* -------------------------------------------- */
/*  Auditoria                                   */
/* -------------------------------------------- */

/**
 * Soma os pontos de poder pela mesma regra do sistema e confere com o total declarado.
 * Devolve o detalhamento; lança erro se a conta não fechar.
 */
export function auditar(def) {
  const habilidades = Object.values(def.habilidades).reduce((s, v) => s + v * 2, 0);
  const defesas = Object.values(def.defesas).reduce((s, v) => s + v, 0);

  const { corpoACorpo = [], distancia = [], especialidade = [], ...simples } = def.pericias ?? {};
  const grads = Object.values(simples).reduce((s, v) => s + v, 0)
    + [...corpoACorpo, ...distancia, ...especialidade].reduce((s, e) => s + e.grad, 0);
  const pericias = Math.ceil(grads / 2);

  const vantagens = (def.vantagens ?? []).reduce((s, [, grad = 1]) => s + grad, 0);

  const poderes = (def.poderes ?? []).reduce((s, p) => {
    if (p.modo === "alternativo") return s + 1;
    if (p.modo === "dinamico" && p.de) return s + 2;
    return s + custoDoPoder(p);
  }, 0);

  const total = habilidades + defesas + pericias + vantagens + poderes;
  const detalhe = { habilidades, defesas, pericias, vantagens, poderes, total, declarado: def.pp };

  if (total !== def.pp) {
    throw new Error(`${def.nome}: a soma dos pontos (${total}) difere do total declarado (${def.pp}) → ${JSON.stringify(detalhe)}`);
  }

  // Um efeito alternativo não pode custar mais do que o poder principal do arranjo.
  for (const p of def.poderes ?? []) {
    if (p.modo !== "alternativo" || !p.de) continue;
    const principal = def.poderes.find(o => o.nome === p.de);
    if (custoDoPoder(p) > custoDoPoder(principal)) {
      throw new Error(`${def.nome}: o efeito alternativo "${p.nome}" (${custoDoPoder(p)} PP) custa mais que "${principal.nome}" (${custoDoPoder(principal)} PP).`);
    }
  }

  return detalhe;
}
