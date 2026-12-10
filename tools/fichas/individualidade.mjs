/**
 * Individualidades (quirks) para o compêndio: um item com 5 estágios, cada um com o que dá ao
 * personagem (poderes, vantagens, equipamentos, ataques) e, se houver, uma forma especial.
 *
 * Descrição (termos em português, como nas fichas):
 *  slug, nome, img, descricao (blocos HTML),
 *  pericias: { "Nome da perícia de combate": "distancia" | "corpoACorpo" },
 *  estagios: [{ nome, arco, np, descricao, poderes, vantagens, equipamentos, ataques,
 *               contadores: [{ chave, nome, max, inicio, dica, cheio }],
 *               forma: { nome, np, pp, descricao, poderes, vantagens, equipamentos, ataques } }]
 *
 * Contadores são o que o personagem conta em jogo (marcas, cargas, usos por dia): aparecem no cartão da
 * Individualidade, com botões de mais e menos. `max` 0 é sem teto; `cheio` é o aviso que vai ao chat
 * quando o contador chega ao máximo. Um ataque pode crescer com um contador (`escala` do ataque).
 *
 * Os ataques citam perícias pelo nome: no item ficam como "@skill:Nome", e a ficha cria a
 * perícia (graduação 0) no personagem que ainda não a tiver.
 */

import {
  id, html, custoDoPoder, montarPoder, montarVantagem, montarEquipamento, montarAtaque,
} from "./lib.mjs";

export const ESTAGIOS_POR_QUIRK = 5;

const GRUPOS = { distancia: "combatdistance", corpoACorpo: "combatcontact" };

/** Tira as chaves de compêndio (`_key`) de qualquer nível: o conteúdo vive dentro do item. */
function semChaves(valor) {
  if (Array.isArray(valor)) return valor.map(semChaves);
  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).filter(([k]) => k !== "_key").map(([k, v]) => [k, semChaves(v)]));
  }
  return valor;
}

/**
 * PP do que uma parte dá (alternativos custam 1, como no sistema). Equipamento não custa PP por si:
 * quem paga é a vantagem Equipamento (5 pontos por graduação), que a parte precisa trazer junto.
 */
export function custoDaParte(parte) {
  const poderes = (parte.poderes ?? []).reduce((s, p) => {
    if (p.modo === "alternativo") return s + 1;
    if (p.modo === "dinamico" && p.de) return s + 2;
    return s + custoDoPoder(p);
  }, 0);
  const vantagens = (parte.vantagens ?? []).reduce((s, [, grad = 1]) => s + grad, 0);
  const pontos = (parte.equipamentos ?? []).reduce((s, [, pts = 1]) => s + pts, 0);
  const pagos = 5 * ((parte.vantagens ?? []).find(([n]) => n === "Equipamento")?.[1] ?? 0);
  if (pontos > pagos) throw new Error(`equipamento de ${pontos} pontos sem a vantagem Equipamento suficiente (${pagos} pontos).`);
  return poderes + vantagens;
}

/** Contadores de um estágio, no formato do item. */
function montarContadores(def, n, lista = []) {
  const chaves = new Set();

  return lista.map(c => {
    if (!c.chave || /[^a-z0-9-]/.test(c.chave)) {
      throw new Error(`${def.nome} (estágio ${n}): a chave do contador usa só minúsculas, números e hífen ("${c.chave}").`);
    }
    if (chaves.has(c.chave)) throw new Error(`${def.nome} (estágio ${n}): contador "${c.chave}" repetido.`);
    chaves.add(c.chave);

    return { key: c.chave, label: c.nome ?? c.chave, max: c.max ?? 0, start: c.inicio ?? 0, hint: c.dica ?? "", full: c.cheio ?? "" };
  });
}

/** Ataque que cresce com um contador precisa do contador no mesmo estágio. */
function conferirEscalas(def, n, parte, contadores) {
  for (const a of parte?.ataques ?? []) {
    if (a.escala?.fonte !== "contador") continue;
    if (!contadores.some(c => c.key === a.escala.chave)) {
      throw new Error(`${def.nome} (estágio ${n}): o ataque "${a.nome}" cresce com o contador "${a.escala.chave}", que o estágio não tem.`);
    }
  }
}

/**
 * Avisos de um estágio que não impedem montar o item: efeito de área ou de percepção acima do NP.
 * `acimaDoTeto: true` no ataque cala o aviso (para o efeito que passa do teto de propósito).
 */
function avisosDeTeto(def, n, parte, np, rotulo = "") {
  const avisos = [];

  for (const a of parte?.ataques ?? []) {
    if (!a.semAtaque || a.acimaDoTeto) continue;
    const p = (parte.poderes ?? []).find(x => x.nome === a.poder);
    const grad = typeof a.dano === "number" ? a.dano : (typeof a.aflicao === "number" ? a.aflicao : (p?.grad ?? 0));

    if (grad > np) avisos.push(`E${n}${rotulo}: "${a.nome}" não tem teste de ataque e tem graduação ${grad}, acima do NP ${np}.`);
  }

  return avisos;
}

function montarParte(def, escopo, parte, catalogo) {
  const donoId = id("quirk", def.slug, escopo);
  const nomes = new Map((parte.poderes ?? []).map(p => [p.nome, id(donoId, "pouvoir", p.nome)]));

  // Um efeito alternativo não pode custar mais do que o poder principal do arranjo.
  for (const p of parte.poderes ?? []) {
    if (p.modo !== "alternativo" || !p.de) continue;
    const principal = parte.poderes.find(o => o.nome === p.de);
    if (!principal) throw new Error(`${def.nome} (${escopo}): poder principal "${p.de}" não encontrado para "${p.nome}".`);
    if (custoDoPoder(p) > custoDoPoder(principal)) {
      throw new Error(`${def.nome} (${escopo}): o alternativo "${p.nome}" (${custoDoPoder(p)} PP) custa mais que "${principal.nome}" (${custoDoPoder(principal)} PP).`);
    }
  }

  let sort = 0;
  const items = [
    ...(parte.poderes ?? []).map(p => montarPoder(donoId, p, (sort += 1000), nomes)),
    ...(parte.vantagens ?? []).map(v => montarVantagem(donoId, v, catalogo, (sort += 1000))),
    ...(parte.equipamentos ?? []).map(e => montarEquipamento(donoId, e, (sort += 1000))),
  ];

  const pericias = {
    get(nome) {
      const grupo = GRUPOS[def.pericias?.[nome]];
      return grupo ? { _id: `@skill:${nome}`, grupo } : undefined;
    },
  };
  const attacks = (parte.ataques ?? []).map(a => montarAtaque(donoId, a, { pericias, poderes: nomes }));

  return semChaves({ items, attacks });
}

/**
 * Monta o item da individualidade e confere as contas: NP que nunca desce, e forma que cabe
 * nos PP que ela soma.
 * @returns {{doc: object, contas: object[]}}
 */
export function individualidade(def, catalogo, sort = 1000) {
  if ((def.estagios ?? []).length !== ESTAGIOS_POR_QUIRK) {
    throw new Error(`${def.nome}: uma individualidade tem ${ESTAGIOS_POR_QUIRK} estágios (tem ${def.estagios?.length ?? 0}).`);
  }

  const itemId = id("item", "quirk", def.slug);
  const contas = [];
  const avisos = [];
  let npAnterior = 0;
  let custoAnterior = null;

  const stages = def.estagios.map((e, i) => {
    const n = i + 1;
    if (e.np < npAnterior) throw new Error(`${def.nome}: o NP do estágio ${n} (${e.np}) é menor que o do anterior.`);
    npAnterior = e.np;

    const custo = custoDaParte(e);
    const conta = { n, nome: e.nome, np: e.np, custo };
    const counters = montarContadores(def, n, e.contadores);

    conferirEscalas(def, n, e, counters);
    conferirEscalas(def, n, e.forma, counters);
    avisos.push(...avisosDeTeto(def, n, e, e.np));
    if (e.forma) avisos.push(...avisosDeTeto(def, n, e.forma, e.np + (e.forma.np ?? 0), ` (${e.forma.nome})`));

    // Quirk de PdM sem orçamento (custa mais do que os PP do NP já no primeiro estágio): as contas de PP não valem.
    const semOrcamento = def.pdm ?? (contas.length ? contas[0].custo : custo) > (contas.length ? contas[0].np : e.np) * 15;

    // O estágio dá 15 PP por NP que sobe: a quirk não pode levar mais do que isso (e convém sobrar para a ficha).
    if (custoAnterior !== null) {
      const ganho = 15 * Math.max(1, e.np - contas.at(-1).np);
      const salto = custo - custoAnterior;

      conta.salto = salto;
      if (semOrcamento) { /* PdM: sem aviso de PP */ }
      else if (salto > ganho) avisos.push(`E${n}: a quirk custa ${salto} PP a mais que no estágio anterior, e o estágio só dá ${ganho} PP.`);
      else if (salto > ganho - 2) avisos.push(`E${n}: a quirk leva ${salto} dos ${ganho} PP do estágio; sobra pouco para perícias e defesas.`);
    }
    custoAnterior = custo;

    const peso = Math.round((100 * custo) / (e.np * 15));
    if (peso > 45 && !semOrcamento) avisos.push(`E${n}: a quirk pesa ${peso}% dos PP do NP (a mesa mira em 10 a 45%).`);

    let form = { name: "", npBonus: 0, ppBonus: 0, description: "", items: [], attacks: [] };
    if (e.forma) {
      const custoForma = custoDaParte(e.forma);
      const pp = e.forma.pp ?? 0;
      if (custoForma - custo > pp) {
        throw new Error(`${def.nome}: a forma "${e.forma.nome}" do estágio ${n} custa ${custoForma - custo} PP a mais que o estágio, mas só soma ${pp}.`);
      }
      conta.forma = { nome: e.forma.nome, custo: custoForma, sobra: pp - (custoForma - custo) };
      form = {
        name: e.forma.nome,
        npBonus: e.forma.np ?? 0,
        ppBonus: pp,
        description: e.forma.descricao ?? "",
        ...montarParte(def, `f${n}`, e.forma, catalogo),
      };
    }
    contas.push(conta);

    return {
      name: e.nome,
      arc: e.arco ?? "",
      np: e.np,
      description: e.descricao ?? "",
      ...montarParte(def, `e${n}`, e, catalogo),
      counters,
      form,
    };
  });

  const doc = {
    _id: itemId,
    _key: `!items!${itemId}`,
    name: def.nome,
    type: "quirk",
    img: def.img ?? "systems/mutants-and-masterminds-3e/assets/icons/quirk.svg",
    sort,
    system: {
      description: html(def.descricao),
      stage: 0,
      formActive: false,
      counters: {},
      stages,
    },
    effects: [],
    flags: {},
    ownership: { default: 0 },
  };

  return { doc, contas, avisos };
}
