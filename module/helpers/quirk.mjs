/**
 * Individualidades (quirks) em estágios.
 *
 * Arrastar uma individualidade para um personagem cria o item da quirk e aplica o estágio 1.
 * Aplicar um estágio troca, de uma vez, tudo o que a quirk dá ao ator: poderes, vantagens e
 * ataques (marcados com a flag `quirk`), refaz os vínculos dos arranjos e cria as perícias de
 * combate que os ataques usam, se faltarem. O mestre evolui e regride; a forma especial (como
 * o Breu) troca o conteúdo do estágio pelo da forma e soma NP e PP enquanto estiver solta.
 *
 * O que entra na ficha ganha um id que depende só da quirk e do nome: o mesmo poder mantém o id
 * de um estágio para o outro e entre a forma e o estágio, e as macros da barra continuam valendo.
 *
 * Cada estágio pode ter contadores (marcas, cargas, usos por dia): os valores
 * ficam na quirk do personagem e um ataque pode crescer com eles (`escala` do ataque).
 */

import { themeClasses, applyAppearance } from "./ui.mjs";
import { apagarCampo, trocarCampo, apontarGraduacoesPara, idEstavel } from "./dados.mjs";

const SYSTEM = "mutants-and-masterminds-3e";
const Dialog = foundry.appv1.api.Dialog;
const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);

/** Marca de quirk de um item ou ataque: { id, stage, form } ou null. */
export function marcaDeQuirk(doc) {
  return doc?.flags?.[SYSTEM]?.quirk ?? doc?.quirk ?? null;
}

function temConteudo(parte) {
  return Boolean(parte && ((parte.items?.length ?? 0) + (parte.attacks?.length ?? 0)));
}

/* -------------------------------------------- */
/*  Uma troca de cada vez                       */
/* -------------------------------------------- */

const emAndamento = new Set();

/**
 * Executa uma troca de conteúdo da quirk sem deixar outra começar no meio (clique repetido no botão):
 * a segunda chamada é ignorada até a primeira terminar.
 */
async function comTrava(actor, quirk, tarefa) {
  const chave = `${actor.uuid}:${quirk.id}`;

  if (emAndamento.has(chave)) return undefined;
  emAndamento.add(chave);

  try {
    return await tarefa();
  } finally {
    emAndamento.delete(chave);
  }
}

/* -------------------------------------------- */
/*  Aplicar e limpar                            */
/* -------------------------------------------- */

/** O que a quirk tem hoje no ator: itens e ataques marcados, e as graduações dinâmicas dos poderes. */
function conteudoNoAtor(actor, quirkId) {
  const itens = actor.items.filter(i => marcaDeQuirk(i)?.id === quirkId);
  const ataques = Object.entries(actor.system.attaque ?? {}).filter(([, a]) => a?.quirk?.id === quirkId);
  const dinamicos = itens.filter(i => actor.system.pwr?.[i.id] !== undefined).map(i => i.id);

  return { itens, ataques, dinamicos };
}

/** Cópia do conteúdo atual, para devolver à ficha se a troca falhar no meio. */
function fotografar(actor, quirkId) {
  const { itens, ataques, dinamicos } = conteudoNoAtor(actor, quirkId);
  const fonte = actor._source.system;

  return {
    itens: itens.map(i => i.toObject()),
    ataques: Object.fromEntries(ataques.map(([chave]) => [chave, foundry.utils.deepClone(fonte.attaque?.[chave])])),
    pwr: Object.fromEntries(dinamicos.map(id => [id, foundry.utils.deepClone(fonte.pwr?.[id])])),
  };
}

/** Remove do ator tudo o que veio da quirk (itens e ataques marcados). */
async function limpar(actor, quirkId) {
  const { itens, ataques, dinamicos } = conteudoNoAtor(actor, quirkId);
  const update = {};

  for (const [chave] of ataques) apagarCampo(update, `system.attaque.${chave}`);
  for (const id of dinamicos) apagarCampo(update, `system.pwr.${id}`);

  if (itens.length) await actor.deleteEmbeddedDocuments("Item", itens.map(i => i.id));
  if (Object.keys(update).length) await actor.update(update);
}

/** Devolve à ficha o conteúdo fotografado antes de uma troca que falhou. */
async function restaurar(actor, quirkId, copia) {
  await limpar(actor, quirkId);

  if (copia.itens.length) await actor.createEmbeddedDocuments("Item", copia.itens, { keepId: true });

  const update = {};
  for (const [chave, dados] of Object.entries(copia.ataques)) if (dados) update[`system.attaque.${chave}`] = dados;
  for (const [id, dados] of Object.entries(copia.pwr)) if (dados) update[`system.pwr.${id}`] = dados;

  if (Object.keys(update).length) await actor.update(update);
}

/** ID da perícia de combate com esse nome; cria (graduação 0) se não existir. */
function garantirPericia(actor, grupo, nome, update, pendentes) {
  const chave = `${grupo}:${nome.toLowerCase()}`;
  if (pendentes.has(chave)) return pendentes.get(chave);

  const comp = actor.system.competence?.[grupo];
  if (!comp) return "";

  const lista = comp.list ?? {};
  const achada = Object.values(lista).find(s => (s?.label ?? "").toLowerCase() === nome.toLowerCase());
  if (achada) {
    pendentes.set(chave, achada._id);
    return achada._id;
  }

  // Próxima vaga livre, contando também as perícias já criadas nesta mesma aplicação.
  const prefixo = `system.competence.${grupo}.list.`;
  const usadas = [
    ...Object.keys(lista),
    ...Object.keys(update).filter(k => k.startsWith(prefixo)).map(k => k.slice(prefixo.length)),
  ].map(Number).filter(Number.isFinite);
  const proxima = Math.max(0, ...usadas) + 1;
  // O id também é estável: o ataque de uma perícia criada pela quirk continua achando a perícia.
  const _id = idEstavel(actor.id, grupo, nome.toLowerCase());

  update[`system.competence.${grupo}.list.${proxima}`] = foundry.utils.mergeObject(
    foundry.utils.deepClone(comp.modele ?? {}), { _id, label: nome, rang: 0, autre: 0 }, { inplace: false });
  pendentes.set(chave, _id);
  return _id;
}

/** Um id estável que ainda não foi usado: nomes repetidos no mesmo estágio ganham um número. */
function idLivre(usados, ...partes) {
  let id = idEstavel(...partes);

  for (let n = 2; usados.has(id); n++) id = idEstavel(...partes, n);
  usados.add(id);

  return id;
}

/**
 * Ids do conteúdo que está saindo da ficha, por tipo e nome. O que voltar com o mesmo nome fica com o
 * mesmo id, mesmo que ele tenha sido criado por uma versão antiga do sistema (id ao acaso).
 */
function idsHerdados(copia) {
  const mapa = new Map();

  for (const item of copia.itens) {
    const chave = `${item.type}:${item.name}`;
    if (!mapa.has(chave)) mapa.set(chave, item._id);
  }
  for (const ataque of Object.values(copia.ataques)) {
    const chave = `attaque:${ataque?.label ?? ""}`;
    if (ataque?._id && !mapa.has(chave)) mapa.set(chave, ataque._id);
  }

  return mapa;
}

/**
 * Ids que a quirk já usou neste ator e que o nome sozinho não devolveria (conteúdo criado por uma versão
 * sem ids estáveis). Ficam anotados na quirk: o poder que só existe na forma, por exemplo, volta com o id
 * que tinha antes de a forma ser recolhida.
 */
function idsGuardados(quirk) {
  const pares = quirk.getFlag(SYSTEM, "ids");

  return new Map(Array.isArray(pares) ? pares : []);
}

/** Anota na quirk os ids conhecidos que não saem do nome (em pares, porque um nome pode ter ponto). */
async function guardarIds(quirk, conhecidos) {
  const legados = [...conhecidos].filter(([chave, id]) => {
    const corte = chave.indexOf(":");

    return id !== idEstavel(quirk.id, chave.slice(0, corte), chave.slice(corte + 1));
  });
  const anotados = quirk.getFlag(SYSTEM, "ids") ?? [];

  if (JSON.stringify(legados) !== JSON.stringify(anotados)) await quirk.setFlag(SYSTEM, "ids", legados);
}

/**
 * Cria no ator o conteúdo de um estágio (ou da forma), com ids estáveis e vínculos refeitos.
 * `herdados` são os ids que o conteúdo de mesmo nome já usou neste ator (ver `idsHerdados` e `idsGuardados`).
 */
async function aplicarConteudo(actor, quirk, estagio, parte, forma, herdados = new Map()) {
  const marca = { id: quirk.id, stage: estagio, form: forma };
  const ids = new Map();
  const escolherId = (usados, tipo, nome) => {
    const herdado = herdados.get(`${tipo}:${nome}`);

    if (herdado && !usados.has(herdado)) {
      usados.add(herdado);
      return herdado;
    }

    return idLivre(usados, quirk.id, tipo, nome);
  };
  // Ids que já têm dono na ficha (itens que não são desta quirk) não podem ser reusados.
  const usados = new Set(actor.items.filter(i => marcaDeQuirk(i)?.id !== quirk.id).map(i => i.id));

  const itens = (parte.items ?? []).map(original => {
    const data = foundry.utils.deepClone(original);
    const novo = escolherId(usados, data.type ?? "item", data.name ?? "");

    if (original._id) ids.set(original._id, novo);
    data._id = novo;
    delete data._key;

    data.effects = (data.effects ?? []).map(e => {
      const efeito = foundry.utils.deepClone(e);
      delete efeito._key;
      return efeito;
    });
    // Bônus por graduação apontam para o id do item ("...ranks.<id>"): passam para o id novo.
    apontarGraduacoesPara(data.effects, novo);

    foundry.utils.setProperty(data, `flags.${SYSTEM}.quirk`, marca);
    return data;
  });

  for (const data of itens) {
    const link = data.system?.link;
    if (link && ids.has(link)) data.system.link = ids.get(link);
  }

  const criados = itens.length ? await actor.createEmbeddedDocuments("Item", itens, { keepId: true }) : [];

  const update = {};
  const pendentes = new Map();

  for (const item of criados) {
    if (item.type === "pouvoir" && item.system.special === "dynamique") {
      update[`system.pwr.${item.id}`] = { cout: { rang: item.system.cout.rang } };
    }
  }

  const atuais = actor.system.attaque ?? {};
  const idsDeAtaque = new Set(Object.values(atuais).map(a => a?._id).filter(Boolean));
  let proximo = Math.max(0, ...Object.keys(atuais).map(Number).filter(Number.isFinite)) + 1;

  for (const original of parte.attacks ?? []) {
    const data = foundry.utils.deepClone(original);
    data._id = escolherId(idsDeAtaque, "attaque", data.label ?? "");
    data.links ??= {};
    if (data.links.pwr && ids.has(data.links.pwr)) data.links.pwr = ids.get(data.links.pwr);
    const skill = data.links.skill ?? "";
    if (skill.startsWith("@skill:")) data.links.skill = garantirPericia(actor, data.type, skill.slice(7), update, pendentes);
    data.quirk = marca;
    update[`system.attaque.${proximo++}`] = data;
  }

  if (Object.keys(update).length) await actor.update(update);
}

/**
 * Troca o conteúdo da quirk no ator. Se algo falhar depois de o conteúdo antigo sair, ele volta:
 * a ficha nunca fica sem a Individualidade pela metade.
 */
async function trocarConteudo(actor, quirk, estagio, parte, forma) {
  const copia = fotografar(actor, quirk.id);
  // O que está na ficha agora vale mais que a anotação antiga.
  const herdados = new Map([...idsGuardados(quirk), ...idsHerdados(copia)]);

  await guardarIds(quirk, herdados);
  await limpar(actor, quirk.id);

  try {
    await aplicarConteudo(actor, quirk, estagio, parte, forma, herdados);
  } catch (erro) {
    console.error("MM3 | não foi possível aplicar a Individualidade; o conteúdo anterior foi devolvido.", erro);
    ui.notifications.error(F("MM3.QUIRK.Failed", { quirk: quirk.name }));
    await restaurar(actor, quirk.id, copia);
    throw erro;
  }
}

/**
 * Leva o NP do ator a `np` e os PP totais a NP × 15. Ao evoluir só sobe; ao regredir
 * (`baixar`), só desce, para desfazer uma evolução sem mexer em quem já estava acima.
 */
async function ajustarNP(actor, np, { baixar = false } = {}) {
  if (!np) return;
  const sys = actor.system;
  const update = {};
  const base = Number(sys.pp?.base) || 0;
  const ganho = Number(sys.pp?.gain) || 0;
  const atual = Number(sys.puissance) || 0;
  const passa = baixar ? (a, b) => a > b : (a, b) => a < b;

  if (passa(atual, np)) update["system.puissance"] = np;
  if (passa(base + ganho, np * 15)) update["system.pp.gain"] = Math.max(0, np * 15 - base);
  if (Object.keys(update).length) await actor.update(update);
}

/** O NP ou os PP do ator mudariam ao aplicar esse NP? */
function npMuda(actor, np, baixar) {
  if (!np) return false;
  const atual = Number(actor.system.puissance) || 0;
  const pp = (Number(actor.system.pp?.base) || 0) + (Number(actor.system.pp?.gain) || 0);
  return baixar ? (atual > np || pp > np * 15) : (atual < np || pp < np * 15);
}

/**
 * Soma ao ator o NP e os PP da forma e anota na quirk quanto somou: quem desfaz usa a anotação,
 * não a definição do estágio (que pode ter sido editada com a forma solta).
 */
async function somarBonusDaForma(actor, quirk, forma) {
  const np = Number(forma?.npBonus) || 0;
  const pp = Number(forma?.ppBonus) || 0;
  const sys = actor.system;

  if (np || pp) {
    await actor.update({
      "system.puissance": (Number(sys.puissance) || 0) + np,
      "system.pp.gain": (Number(sys.pp?.gain) || 0) + pp,
    });
  }

  await quirk.setFlag(SYSTEM, "forma", { np, pp });
}

/** Tira do ator o NP e os PP que a forma tinha somado. Chamar duas vezes não tira duas vezes. */
async function recolherBonusDaForma(actor, quirk) {
  const anotado = quirk.getFlag(SYSTEM, "forma");
  // Forma solta antes de existir a anotação: vale o que o estágio diz.
  const forma = quirk.system.stages?.[quirk.system.stage - 1]?.form;
  const bonus = anotado ?? (quirk.system.formActive ? { np: forma?.npBonus, pp: forma?.ppBonus } : null);

  if (!bonus) return;

  const np = Number(bonus.np) || 0;
  const pp = Number(bonus.pp) || 0;
  const sys = actor.system;

  // Primeiro a anotação e o estado: se a atualização do ator falhar, repetir não desconta em dobro.
  await quirk.update(apagarCampo({ "system.formActive": false }, `flags.${SYSTEM}.forma`));

  if (np || pp) {
    await actor.update({
      "system.puissance": Math.max(0, (Number(sys.puissance) || 0) - np),
      "system.pp.gain": Math.max(0, (Number(sys.pp?.gain) || 0) - pp),
    });
  }
}

/* -------------------------------------------- */
/*  Contadores                                  */
/* -------------------------------------------- */

/** Definições dos contadores do estágio aplicado. */
function definicoesDeContador(quirk) {
  return (quirk.system.stages?.[quirk.system.stage - 1]?.counters ?? []).filter(c => c?.key);
}

/** Valor dentro dos limites do contador (0 até o máximo; sem máximo, só não fica negativo). */
function dentroDoLimite(definicao, valor) {
  const max = Number(definicao?.max) || 0;
  const v = Math.max(0, Math.trunc(Number(valor) || 0));

  return max > 0 ? Math.min(v, max) : v;
}

/** Valores dos contadores para um estágio: o que continua existindo é mantido; o que é novo começa do início. */
function contadoresDoEstagio(quirk, estagio) {
  const atuais = quirk.system.counters ?? {};
  const valores = {};

  for (const c of estagio?.counters ?? []) {
    if (!c?.key) continue;
    valores[c.key] = dentroDoLimite(c, atuais[c.key] ?? c.start);
  }

  return valores;
}

/**
 * Muda um contador da quirk: `delta` soma, `valor` define e `zerar` volta ao início.
 * Ao chegar ao máximo, o aviso do contador (se houver) vai para o chat.
 */
export async function mudarContador(actor, quirk, chave, { delta = 0, valor = null, zerar = false } = {}) {
  const definicao = definicoesDeContador(quirk).find(c => c.key === chave);
  if (!definicao) return null;

  const antes = dentroDoLimite(definicao, quirk.system.counters?.[chave] ?? definicao.start);
  const depois = dentroDoLimite(definicao, zerar ? definicao.start : (valor ?? antes + (Number(delta) || 0)));

  if (depois === antes) return antes;

  await quirk.update({ [`system.counters.${chave}`]: depois });

  const max = Number(definicao.max) || 0;

  if (max > 0 && depois >= max && antes < max && definicao.full) {
    await ChatMessage.create({
      speaker: ChatMessage.implementation.getSpeaker({ actor }),
      content: `<div class="mm3-msgdata hx-chat"><h4 class="flavor">${foundry.utils.escapeHTML(quirk.name)} · ${foundry.utils.escapeHTML(definicao.label ?? chave)} ${depois}/${max}</h4><div class="description"><p>${foundry.utils.escapeHTML(definicao.full)}</p></div></div>`,
    });
  }

  return depois;
}

/**
 * Para macros: muda o contador `chave` da primeira quirk do ator que o tiver.
 * `game.mm3.quirk.contador(actor, "marcas", +1)`
 */
export async function contador(actor, chave, delta = 1) {
  const quirk = actor?.items?.find(i => i.type === "quirk" && definicoesDeContador(i).some(c => c.key === chave));

  if (!quirk) {
    ui.notifications.warn(F("MM3.QUIRK.CounterMissing", { key: chave }));
    return null;
  }

  return mudarContador(actor, quirk, chave, { delta });
}

/* -------------------------------------------- */
/*  Operações                                   */
/* -------------------------------------------- */

/**
 * Aplica o estágio `alvo` (1 a 5) da quirk no ator: troca todo o conteúdo e, se pedido,
 * leva o NP e os PP aos do estágio. Recolhe a forma, se estava solta.
 */
export async function definirEstagio(actor, quirk, alvo, { ajustarNP: ajustar = true } = {}) {
  return comTrava(actor, quirk, async () => {
    const estagios = quirk.system.stages ?? [];
    const n = Math.clamp(alvo, 1, estagios.length);
    const anterior = quirk.system.stage;

    await recolherBonusDaForma(actor, quirk);
    await trocarConteudo(actor, quirk, n, estagios[n - 1], false);
    await quirk.update(trocarCampo({ "system.stage": n, "system.formActive": false }, "system.counters", contadoresDoEstagio(quirk, estagios[n - 1])));
    if (ajustar) await ajustarNP(actor, estagios[n - 1].np, { baixar: anterior > n });
  });
}

/** Solta ou recolhe a forma especial do estágio atual. */
export async function alternarForma(actor, quirk) {
  return comTrava(actor, quirk, async () => {
    const n = quirk.system.stage;
    const estagio = quirk.system.stages[n - 1];
    const forma = estagio?.form;
    if (!temConteudo(forma)) return;

    const ativa = quirk.system.formActive;

    await trocarConteudo(actor, quirk, n, ativa ? estagio : forma, !ativa);

    if (ativa) await recolherBonusDaForma(actor, quirk);
    else {
      await somarBonusDaForma(actor, quirk, forma);
      await quirk.update({ "system.formActive": true });
    }
  });
}

/** A definição mais recente de uma quirk com esse nome: o item do mundo ou, na falta dele, o de um compêndio. */
export async function origemDaQuirk(quirk) {
  const doMundo = game.items.find(i => i.type === "quirk" && i.name === quirk.name);
  if (doMundo) return { doc: doMundo, rotulo: L("MM3.QUIRK.UpdateWorld") };

  for (const pack of game.packs.filter(p => p.documentName === "Item")) {
    const achado = pack.index.find(i => i.type === "quirk" && i.name === quirk.name);

    if (achado) return { doc: await pack.getDocument(achado._id), rotulo: F("MM3.QUIRK.UpdatePack", { pack: pack.title }) };
  }

  return null;
}

/**
 * Traz para a quirk da ficha a definição atual (estágios, descrição e imagem) do item de origem e reaplica o
 * estágio em que o personagem está. O estágio, os contadores e os ids do que continua existindo ficam como
 * estavam: as macros da barra seguem valendo. Sem `perguntar`, não abre a confirmação.
 */
export async function atualizarDaOrigem(actor, quirk, { perguntar = true } = {}) {
  const origem = await origemDaQuirk(quirk);

  if (!origem) {
    ui.notifications.warn(F("MM3.QUIRK.UpdateMissing", { quirk: quirk.name }));
    return false;
  }

  if (perguntar) {
    const nomes = { quirk: foundry.utils.escapeHTML(quirk.name), actor: foundry.utils.escapeHTML(actor.name), source: foundry.utils.escapeHTML(origem.rotulo) };
    // Mesma janela (e os mesmos botões, na cor do personagem) de evoluir a Individualidade.
    const sim = await new Promise(resolve => {
      new Dialog({
        title: L("MM3.QUIRK.UpdateTitle"),
        content: `<div class="mm3-quirk-dialog"><p>${F("MM3.QUIRK.UpdateAsk", nomes)}</p><p class="itens">${L("MM3.QUIRK.UpdateKeeps")}</p></div>`,
        buttons: {
          yes: { icon: '<i class="fa-solid fa-cloud-arrow-down"></i>', label: L("MM3.QUIRK.Update"), callback: () => resolve(true) },
          no: { icon: '<i class="fa-solid fa-xmark"></i>', label: L("MM3.QUIRK.Cancel"), callback: () => resolve(false) },
        },
        default: "no",
        close: () => resolve(false),
        render: html => applyAppearance(html.closest(".window-app"), actor),
      }, { classes: ["dialog", "mm3-dialog-quirk", ...themeClasses()], width: 440 }).render(true);
    });

    if (!sim) return false;
  }

  const dados = origem.doc.toObject();
  const estagios = dados.system?.stages ?? [];
  if (!estagios.length) return false;

  await quirk.update({ img: dados.img, "system.description": dados.system.description ?? "", "system.stages": estagios });
  await definirEstagio(actor, quirk, Math.clamp(quirk.system.stage || 1, 1, estagios.length), { ajustarNP: false });
  ui.notifications.info(F("MM3.QUIRK.UpdateDone", { quirk: quirk.name, actor: actor.name }));

  return true;
}

/** Limpa o ator quando a quirk é apagada da ficha. */
export async function aoApagarQuirk(item) {
  const actor = item.parent;
  if (!actor || item.type !== "quirk") return;

  // O item já saiu: o bônus da forma é descontado direto, pela anotação (ou pelo estágio, em formas antigas).
  const forma = item.system.stages?.[item.system.stage - 1]?.form;
  const bonus = item.flags?.[SYSTEM]?.forma ?? (item.system.formActive ? { np: forma?.npBonus, pp: forma?.ppBonus } : null);
  const np = Number(bonus?.np) || 0;
  const pp = Number(bonus?.pp) || 0;

  if (np || pp) {
    await actor.update({
      "system.puissance": Math.max(0, (Number(actor.system.puissance) || 0) - np),
      "system.pp.gain": Math.max(0, (Number(actor.system.pp?.gain) || 0) - pp),
    });
  }

  await limpar(actor, item.id);
}

/* -------------------------------------------- */
/*  Diálogos                                    */
/* -------------------------------------------- */

function resumoDoEstagio(estagio, n) {
  const nomes = (estagio.items ?? []).map(i => i.name).join(", ") || "—";
  return `<p><strong>${F("MM3.QUIRK.StageN", { n })} · ${foundry.utils.escapeHTML(estagio.name ?? "")}</strong>`
    + `${estagio.np ? ` · ${L("MM3.Puissance-short")} ${estagio.np}` : ""}</p>`
    + (estagio.arc ? `<p class="arc">${foundry.utils.escapeHTML(estagio.arc)}</p>` : "")
    + `<p class="itens">${foundry.utils.escapeHTML(nomes)}</p>`;
}

/** Pergunta se aplica o estágio e se sobe o NP. Resolve {ajustarNP} ou null. */
export function perguntarEstagio(actor, nomeQuirk, estagio, n, titulo, { baixar = false } = {}) {
  const np = Number(estagio.np) || 0;
  const precisa = npMuda(actor, np, baixar);

  const content = `<div class="mm3-quirk-dialog">`
    + `<p>${F("MM3.QUIRK.ApplyAsk", { quirk: foundry.utils.escapeHTML(nomeQuirk), actor: foundry.utils.escapeHTML(actor.name) })}</p>`
    + resumoDoEstagio(estagio, n)
    + (precisa ? `<label class="check"><input type="checkbox" name="ajustarNP" checked> ${F(baixar ? "MM3.QUIRK.LowerNP" : "MM3.QUIRK.RaiseNP", { np, pp: np * 15 })}</label>` : "")
    + `</div>`;

  return new Promise(resolve => {
    new Dialog({
      title: titulo,
      content,
      buttons: {
        yes: { icon: '<i class="fa-solid fa-check"></i>', label: L("MM3.QUIRK.Confirm"), callback: html => resolve({ ajustarNP: Boolean(html[0].querySelector('input[name="ajustarNP"]')?.checked ?? false) }) },
        no: { icon: '<i class="fa-solid fa-xmark"></i>', label: L("MM3.QUIRK.Cancel"), callback: () => resolve(null) },
      },
      default: "yes",
      close: () => resolve(null),
      render: html => applyAppearance(html.closest(".window-app"), actor),
    }, { classes: ["dialog", "mm3-dialog-quirk", ...themeClasses()], width: 440 }).render(true);
  });
}

/** Solta uma individualidade num ator: cria o item e aplica o estágio 1. */
export async function soltarQuirk(actor, itemData, { perguntar = true } = {}) {
  if (actor.type !== "personnage") {
    ui.notifications.warn(L("MM3.QUIRK.OnlyCharacters"));
    return null;
  }
  if (actor.items.some(i => i.type === "quirk" && i.name === itemData.name)) {
    ui.notifications.warn(F("MM3.QUIRK.AlreadyHas", { quirk: itemData.name }));
    return null;
  }

  const estagio = itemData.system?.stages?.[0];
  if (!estagio) return null;

  let ajustarNP = true;
  if (perguntar) {
    const resposta = await perguntarEstagio(actor, itemData.name, estagio, 1, L("MM3.QUIRK.AddTitle"));
    if (!resposta) return null;
    ajustarNP = resposta.ajustarNP;
  }

  const data = foundry.utils.deepClone(itemData);
  delete data._id;
  foundry.utils.setProperty(data, "system.stage", 0);
  foundry.utils.setProperty(data, "system.formActive", false);
  foundry.utils.setProperty(data, "system.counters", {});
  // Anotações que são do ator de onde a quirk veio, não deste.
  if (data.flags?.[SYSTEM]?.forma) delete data.flags[SYSTEM].forma;
  if (data.flags?.[SYSTEM]?.ids) delete data.flags[SYSTEM].ids;

  const [quirk] = await actor.createEmbeddedDocuments("Item", [data]);
  await definirEstagio(actor, quirk, 1, { ajustarNP });
  return quirk;
}

/* -------------------------------------------- */
/*  Ficha do personagem                         */
/* -------------------------------------------- */

/** Contadores do estágio aplicado, prontos para o cartão. */
function contextoContadores(quirk, editable) {
  return definicoesDeContador(quirk).map(c => {
    const max = Number(c.max) || 0;
    const value = dentroDoLimite(c, quirk.system.counters?.[c.key] ?? c.start);

    return {
      key: c.key,
      label: c.label || c.key,
      hint: c.hint ?? "",
      full: c.full ?? "",
      max,
      value,
      atMax: max > 0 && value >= max,
      // Até 12, cada ponto vira uma marca desenhada; acima disso fica só o número.
      pips: max > 0 && max <= 12 ? Array.from({ length: max }, (_, i) => i < value) : null,
      editable,
    };
  });
}

/** Dados das quirks do ator para o painel da ficha. */
export function contextoQuirks(actor, editable) {
  const gm = game.user.isGM;

  return actor.items.filter(i => i.type === "quirk").map(q => {
    const s = q.system;
    const total = s.stages.length;
    const n = s.stage;
    const atual = s.stages[n - 1] ?? {};
    const forma = atual.form ?? {};

    return {
      _id: q.id,
      name: q.name,
      img: q.img,
      stage: n,
      total,
      stageName: atual.name,
      arc: atual.arc,
      // Na forma, o NP do cartão já inclui o bônus dela.
      np: (Number(atual.np) || 0) + (s.formActive ? Number(forma.npBonus) || 0 : 0),
      description: atual.description,
      pips: s.stages.map((st, i) => ({
        n: i + 1, name: st.name, arc: st.arc, np: st.np,
        state: i + 1 < n ? "done" : (i + 1 === n ? "current" : "locked"),
      })),
      counters: contextoContadores(q, editable),
      next: s.stages[n] ?? null,
      nextN: n + 1,
      canEvolve: gm && editable && n < total,
      canRegress: gm && editable && n > 1,
      hasForm: temConteudo(forma),
      formName: forma.name,
      formNp: forma.npBonus,
      formDescription: forma.description,
      formActive: s.formActive,
      canForm: editable,
      gm,
    };
  });
}

/** Rótulo curto da origem de um item vindo de quirk ("Dark Shadow · E2 · Breu"). */
export function rotuloDaQuirk(item, quirks) {
  const marca = marcaDeQuirk(item);
  if (!marca) return "";
  const quirk = quirks.get(marca.id);
  if (!quirk) return "";
  const forma = marca.form ? ` · ${quirk.system.stages[marca.stage - 1]?.form?.name ?? ""}` : "";
  return `${quirk.name} · E${marca.stage}${forma}`;
}

/** Liga os botões do painel de individualidade. */
export function ativarPainelQuirks(html, actor) {
  const root = html?.[0] ?? html;

  root.querySelectorAll("[data-quirk-action]").forEach(botao => {
    botao.addEventListener("click", async ev => {
      ev.preventDefault();
      const quirk = actor.items.get(botao.closest("[data-quirk-id]")?.dataset.quirkId);
      if (!quirk) return;

      const acao = botao.dataset.quirkAction;
      if (acao === "open") return quirk.sheet.render(true);

      if (acao === "form") return alternarForma(actor, quirk);

      if (acao === "counter") {
        const chave = botao.closest("[data-counter]")?.dataset.counter;
        if (!chave || !actor.isOwner) return;

        // Shift dá passos de 5; o botão de voltar leva ao valor inicial.
        const passo = (Number(botao.dataset.delta) || 0) * (ev.shiftKey ? 5 : 1);
        return mudarContador(actor, quirk, chave, botao.dataset.reset !== undefined ? { zerar: true } : { delta: passo });
      }

      if (!game.user.isGM) return;
      const alvo = quirk.system.stage + (acao === "evolve" ? 1 : -1);
      const estagio = quirk.system.stages[alvo - 1];
      if (!estagio) return;

      const resposta = await perguntarEstagio(actor, quirk.name, estagio, alvo,
        L(acao === "evolve" ? "MM3.QUIRK.EvolveTitle" : "MM3.QUIRK.RegressTitle"), { baixar: acao !== "evolve" });
      if (!resposta) return;
      await definirEstagio(actor, quirk, alvo, resposta);
    });
  });
}
