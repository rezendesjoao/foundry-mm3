/**
 * Individualidades (quirks) em estágios.
 *
 * Arrastar uma individualidade para um personagem cria o item da quirk e aplica o estágio 1.
 * Aplicar um estágio troca, de uma vez, tudo o que a quirk dá ao ator: poderes, vantagens e
 * ataques (marcados com a flag `quirk`), refaz os vínculos dos arranjos e cria as perícias de
 * combate que os ataques usam, se faltarem. O mestre evolui e regride; a forma especial (como
 * o Breu) troca o conteúdo do estágio pelo da forma e soma NP e PP enquanto estiver solta.
 */

import { themeClasses, applyAppearance } from "./ui.mjs";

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
/*  Aplicar e limpar                            */
/* -------------------------------------------- */

/** Remove do ator tudo o que veio da quirk (itens e ataques marcados). */
async function limpar(actor, quirkId) {
  const itens = actor.items.filter(i => marcaDeQuirk(i)?.id === quirkId);
  const ataques = Object.entries(actor.system.attaque ?? {}).filter(([, a]) => a?.quirk?.id === quirkId);
  const update = {};

  for (const [chave] of ataques) update[`system.attaque.-=${chave}`] = null;
  for (const i of itens) if (actor.system.pwr?.[i.id] !== undefined) update[`system.pwr.-=${i.id}`] = null;

  if (itens.length) await actor.deleteEmbeddedDocuments("Item", itens.map(i => i.id));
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
  const _id = foundry.utils.randomID();

  update[`system.competence.${grupo}.list.${proxima}`] = foundry.utils.mergeObject(
    foundry.utils.deepClone(comp.modele ?? {}), { _id, label: nome, rang: 0, autre: 0 }, { inplace: false });
  pendentes.set(chave, _id);
  return _id;
}

/** Cria no ator o conteúdo de um estágio (ou da forma), com IDs novos e vínculos refeitos. */
async function aplicarConteudo(actor, quirk, estagio, parte, forma) {
  const marca = { id: quirk.id, stage: estagio, form: forma };
  const ids = new Map();

  const itens = (parte.items ?? []).map(original => {
    const data = foundry.utils.deepClone(original);
    const novo = foundry.utils.randomID();
    if (data._id) ids.set(data._id, novo);
    data._id = novo;
    delete data._key;
    // Bônus por graduação apontam para o ID do item ("...ranks.<id>"): passam para o ID novo.
    const antigo = original._id ? `.ranks.${original._id}` : null;
    data.effects = (data.effects ?? []).map(e => {
      const efeito = foundry.utils.deepClone(e);
      delete efeito._key;
      if (antigo) for (const c of efeito.changes ?? []) {
        if (c.key?.endsWith(antigo)) c.key = c.key.slice(0, -antigo.length) + `.ranks.${novo}`;
      }
      return efeito;
    });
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

  const atuais = Object.keys(actor.system.attaque ?? {}).map(Number).filter(Number.isFinite);
  let proximo = Math.max(0, ...atuais) + 1;

  for (const original of parte.attacks ?? []) {
    const data = foundry.utils.deepClone(original);
    data._id = foundry.utils.randomID();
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

/** Desfaz o NP e os PP somados pela forma. */
async function bonusDaForma(actor, forma, sinal) {
  if (!forma) return;
  const sys = actor.system;
  await actor.update({
    "system.puissance": (Number(sys.puissance) || 0) + sinal * (Number(forma.npBonus) || 0),
    "system.pp.gain": (Number(sys.pp?.gain) || 0) + sinal * (Number(forma.ppBonus) || 0),
  });
}

/* -------------------------------------------- */
/*  Operações                                   */
/* -------------------------------------------- */

/**
 * Aplica o estágio `alvo` (1 a 5) da quirk no ator: troca todo o conteúdo e, se pedido,
 * leva o NP e os PP aos do estágio. Recolhe a forma, se estava solta.
 */
export async function definirEstagio(actor, quirk, alvo, { ajustarNP: ajustar = true } = {}) {
  const estagios = quirk.system.stages ?? [];
  const n = Math.clamp(alvo, 1, estagios.length);
  const anterior = quirk.system.stage;
  const atual = quirk.system.stages[anterior - 1];

  if (quirk.system.formActive) await bonusDaForma(actor, atual?.form, -1);

  await limpar(actor, quirk.id);
  await aplicarConteudo(actor, quirk, n, estagios[n - 1], false);
  await quirk.update({ "system.stage": n, "system.formActive": false });
  if (ajustar) await ajustarNP(actor, estagios[n - 1].np, { baixar: anterior > n });
}

/** Solta ou recolhe a forma especial do estágio atual. */
export async function alternarForma(actor, quirk) {
  const n = quirk.system.stage;
  const estagio = quirk.system.stages[n - 1];
  const forma = estagio?.form;
  if (!temConteudo(forma)) return;

  const ativa = quirk.system.formActive;
  await limpar(actor, quirk.id);
  await aplicarConteudo(actor, quirk, n, ativa ? estagio : forma, !ativa);
  await bonusDaForma(actor, forma, ativa ? -1 : 1);
  await quirk.update({ "system.formActive": !ativa });
}

/** Limpa o ator quando a quirk é apagada da ficha. */
export async function aoApagarQuirk(item) {
  const actor = item.parent;
  if (!actor || item.type !== "quirk") return;

  const atual = item.system.stages?.[item.system.stage - 1];
  if (item.system.formActive) await bonusDaForma(actor, atual?.form, -1);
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

  const [quirk] = await actor.createEmbeddedDocuments("Item", [data]);
  await definirEstagio(actor, quirk, 1, { ajustarNP });
  return quirk;
}

/* -------------------------------------------- */
/*  Ficha do personagem                         */
/* -------------------------------------------- */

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
