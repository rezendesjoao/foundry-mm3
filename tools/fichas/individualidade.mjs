/**
 * Individualidades (quirks) para o compêndio: um item com 5 estágios, cada um com o que dá ao
 * personagem (poderes, vantagens, equipamentos, ataques) e, se houver, uma forma especial.
 *
 * Descrição (termos em português, como nas fichas):
 *  slug, nome, img, descricao (blocos HTML),
 *  pericias: { "Nome da perícia de combate": "distancia" | "corpoACorpo" },
 *  estagios: [{ nome, arco, np, descricao, poderes, vantagens, equipamentos, ataques,
 *               forma: { nome, np, pp, descricao, poderes, vantagens, equipamentos, ataques } }]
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

/** PP do que uma parte dá (alternativos custam 1, como no sistema). */
export function custoDaParte(parte) {
  const poderes = (parte.poderes ?? []).reduce((s, p) => {
    if (p.modo === "alternativo") return s + 1;
    if (p.modo === "dinamico" && p.de) return s + 2;
    return s + custoDoPoder(p);
  }, 0);
  const vantagens = (parte.vantagens ?? []).reduce((s, [, grad = 1]) => s + grad, 0);
  const equipamentos = Math.ceil((parte.equipamentos ?? []).reduce((s, [, pts = 1]) => s + pts, 0) / 5);
  return poderes + vantagens + equipamentos;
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
  let npAnterior = 0;

  const stages = def.estagios.map((e, i) => {
    const n = i + 1;
    if (e.np < npAnterior) throw new Error(`${def.nome}: o NP do estágio ${n} (${e.np}) é menor que o do anterior.`);
    npAnterior = e.np;

    const custo = custoDaParte(e);
    const conta = { n, nome: e.nome, np: e.np, custo };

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
      stages,
    },
    effects: [],
    flags: {},
    ownership: { default: 0 },
  };

  return { doc, contas };
}
