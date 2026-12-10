import { nomeDaCondicao } from "./ui.mjs";
/**
 * Ficha de herói: prepara o que a ficha de personagem mostra além dos números —
 * ícones, dicas para quem está começando, o "como funciona" de cada ataque e de
 * cada poder, o gráfico de habilidades e os modos Jogar/Editar.
 */

import { manobrasDoAtaque, atkSaves, areaInfo } from "./common.mjs";
import { CONDICOES, GRUPOS } from "./condicoes.mjs";

const SYSTEM = "mutants-and-masterminds-3e";
const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);

export const ABILITY_ICONS = {
  force: "fa-hand-fist",
  endurance: "fa-heart",
  agilite: "fa-person-running",
  dexterite: "fa-crosshairs",
  combativite: "fa-hand-back-fist",
  intelligence: "fa-lightbulb",
  sensibilite: "fa-eye",
  presence: "fa-crown",
};

export const DEFENSE_ICONS = {
  esquive: "fa-wind",
  parade: "fa-shield-halved",
  vigueur: "fa-heart-pulse",
  robustesse: "fa-shield",
  volonte: "fa-brain",
};

/** Um ícone por perícia: ajuda a achar a linha de relance (na ficha e na barra de macros). */
export const SKILL_ICONS = {
  acrobaties: "fa-person-running",
  athletisme: "fa-dumbbell",
  duperie: "fa-masks-theater",
  perspicacite: "fa-user-check",
  intimidation: "fa-skull",
  investigation: "fa-magnifying-glass",
  perception: "fa-binoculars",
  persuasion: "fa-comments",
  habilete: "fa-hand-sparkles",
  discretion: "fa-user-ninja",
  technologie: "fa-microchip",
  soins: "fa-kit-medical",
  vehicules: "fa-car-side",
  combatcontact: "fa-hand-back-fist",
  combatdistance: "fa-crosshairs",
  expertise: "fa-book",
};

const TYPE_ICONS = {
  attaque: "fa-burst",
  defense: "fa-shield-halved",
  mouvement: "fa-person-running",
  generaux: "fa-star",
  sensoriels: "fa-eye",
  controle: "fa-hand-sparkles",
};

const ACTION_ICONS = {
  simple: "fa-bolt",
  mouvement: "fa-shoe-prints",
  libre: "fa-feather",
  reaction: "fa-reply",
  aucune: "fa-infinity",
};

const RANGE_ICONS = {
  personnelle: "fa-user",
  contact: "fa-hand",
  distance: "fa-bullseye",
  perception: "fa-eye",
  rang: "fa-ruler",
};

const DURATION_ICONS = {
  instantane: "fa-bolt-lightning",
  concentration: "fa-hourglass-half",
  prolonge: "fa-rotate",
  continu: "fa-toggle-on",
  permanent: "fa-infinity",
};

/* -------------------------------------------- */
/*  Modos Jogar/Editar e dicas                  */
/* -------------------------------------------- */

const editKey = id => `mm3.hx.edit.${id}`;
const HINTS_KEY = "mm3.hx.hints";

function readStore(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

function writeStore(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* armazenamento indisponível */ }
}

/**
 * A ficha abre em modo Jogar quando já tem pontos gastos e em modo Editar quando
 * está vazia; depois disso vale a última escolha do usuário para aquele personagem.
 */
export function readModes(doc, editable, { alwaysEdit = false } = {}) {
  const stored = readStore(editKey(doc.id));
  const editing = editable && (alwaysEdit || (stored === null ? (Number(doc.system?.pp?.used) || 0) === 0 : stored === "1"));
  const hints = readStore(HINTS_KEY) !== "0";

  return { editing, hints, editable };
}

/**
 * Liga os botões de modo e de dicas, sem redesenhar a ficha, e as janelinhas que
 * abrem por cima dela (detalhe dos PP, lista de condições).
 * @param {HTMLElement|jQuery} html
 * @param {Document} actor
 * @param {Application} [app]   A ficha, para lembrar o que estava aberto entre um desenho e outro.
 */
export function activateModes(html, actor, app = null) {
  const root = html?.[0] ?? html;
  const form = root?.closest?.("form") ?? root?.querySelector?.("form") ?? root;
  if (!form) return;

  activatePopovers(root, app);

  // Clique numa rolagem: uma faísca na cor do herói marca o ponto do clique.
  if (form.classList?.contains("hx")) {
    root.addEventListener("click", ev => {
      const roll = ev.target.closest?.("a.roll, a.rollPwr, [data-hx-initiative]");
      if (!roll || form.classList.contains("locked") || ev.target.closest("input, select, textarea, [data-no-roll]")) return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

      const box = form.getBoundingClientRect();
      const spark = document.createElement("span");
      spark.className = "hx-impact";
      spark.style.left = `${ev.clientX - box.left}px`;
      spark.style.top = `${ev.clientY - box.top}px`;
      form.appendChild(spark);
      spark.addEventListener("animationend", () => spark.remove(), { once: true });
    });
  }

  // Atalhos que abrem uma seção recolhida e levam a ficha até ela.
  root.querySelectorAll("[data-hx-goto]").forEach(link => {
    link.addEventListener("click", ev => {
      ev.preventDefault();
      const target = root.querySelector(`details[data-fold="${link.dataset.hxGoto}"]`);
      if (!target) return;
      target.open = true;
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  root.querySelectorAll("[data-hx-mode]").forEach(button => {
    button.addEventListener("click", ev => {
      ev.preventDefault();
      const editing = !form.classList.contains("hx-editing");
      form.classList.toggle("hx-editing", editing);
      writeStore(editKey(actor.id), editing ? "1" : "0");
    });
  });

  root.querySelectorAll("[data-hx-hints]").forEach(button => {
    button.addEventListener("click", ev => {
      ev.preventDefault();
      const off = !form.classList.contains("hx-nohints");
      form.classList.toggle("hx-nohints", off);
      writeStore(HINTS_KEY, off ? "0" : "1");
    });
  });
}

/* -------------------------------------------- */
/*  Janelinhas (detalhe dos PP, condições)      */
/* -------------------------------------------- */

/**
 * <details data-hx-pop="chave"> abre por cima da ficha: fecha ao clicar fora ou com Esc e,
 * se a ficha for redesenhada enquanto está aberto (um valor mudou lá dentro), volta aberto.
 */
function activatePopovers(root, app) {
  const pops = [...root.querySelectorAll("details[data-hx-pop]")];
  if (!pops.length) return;

  const open = app ? (app._hxPops ??= new Set()) : new Set();

  for (const pop of pops) {
    const key = pop.dataset.hxPop;
    if (open.has(key)) pop.open = true;
    pop.addEventListener("toggle", () => {
      if (pop.open) open.add(key);
      else open.delete(key);
    });
  }

  // A janela inteira escuta (barra de título inclusive). Ela sobrevive aos redesenhos da ficha,
  // então cada desenho troca os ouvintes do anterior em vez de empilhar.
  const frame = root.closest?.(".window-app") ?? root;
  app?._hxPopAbort?.abort();
  const abort = new AbortController();
  if (app) app._hxPopAbort = abort;

  frame.addEventListener("pointerdown", ev => {
    for (const pop of pops) if (pop.open && !pop.contains(ev.target)) pop.open = false;
  }, { signal: abort.signal });
  frame.addEventListener("keydown", ev => {
    if (ev.key !== "Escape") return;
    for (const pop of pops) if (pop.open) { pop.open = false; ev.stopPropagation(); }
  }, { signal: abort.signal });
}

/* -------------------------------------------- */
/*  Retrato                                     */
/* -------------------------------------------- */

/** Imagens já examinadas: endereço → é recorte (fundo transparente)? */
const cutouts = new Map();

/** O retrato é um recorte? Só responde depois de a imagem ter sido vista uma vez. */
export function isCutout(src) {
  return cutouts.get(src) === true;
}

/**
 * Um busto de fundo transparente tem os dois cantos de cima vazios e a maior parte da
 * primeira linha transparente. Imagem de outro domínio não deixa ler os pontos: fica na moldura.
 */
function sampleCutout(img) {
  try {
    const size = 24;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    const alpha = (x, y) => data[((y * size) + x) * 4 + 3];

    let clear = 0;
    for (let x = 0; x < size; x++) if (alpha(x, 0) < 24) clear++;
    return alpha(0, 0) < 24 && alpha(size - 1, 0) < 24 && clear >= size * 0.6;
  } catch (e) {
    return false;
  }
}

/**
 * Retrato recortado sai da moldura: fica solto na frente do medalhão, da altura da faixa,
 * como a cabeça saindo do aro nos tokens.
 */
export function activatePortrait(html) {
  const root = html?.[0] ?? html;
  const holder = root?.querySelector?.("[data-hx-portrait]");
  const img = holder?.querySelector("img.profile-img");
  if (!img) return;

  const src = img.getAttribute("src");
  const apply = () => {
    if (!cutouts.has(src)) cutouts.set(src, sampleCutout(img));
    holder.classList.toggle("is-cutout", cutouts.get(src));
  };

  if (cutouts.has(src) || (img.complete && img.naturalWidth)) apply();
  else img.addEventListener("load", apply, { once: true });
}

/* -------------------------------------------- */
/*  Contadores e condições                      */
/* -------------------------------------------- */

/** Botões − e + dos contadores da faixa (pontos heroicos, lesões). */
export function activateSteppers(html, actor) {
  const root = html?.[0] ?? html;

  // Cliques rápidos entram em fila: cada um parte do valor que o anterior deixou (antes, dois cliques
  // seguidos liam o mesmo valor e valiam por um).
  let fila = Promise.resolve();

  root.querySelectorAll("[data-hx-step]").forEach(button => {
    button.addEventListener("click", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const field = button.dataset.field;
      const step = Number(button.dataset.hxStep) || 0;

      fila = fila.then(async () => {
        const current = Number(foundry.utils.getProperty(actor, field)) || 0;
        const next = Math.max(0, current + step);
        if (next !== current) await actor.update({ [field]: next });
      }).catch(erro => console.error("MM3 | contador da ficha", erro));
    });
  });
}

/** Condições ligadas no ator (por efeitos ativos não desativados). */
function activeStatuses(actor) {
  const ids = new Set();
  for (const effect of actor.effects ?? []) {
    if (effect.disabled) continue;
    for (const id of effect.statuses ?? []) ids.add(id);
  }
  return ids;
}

/**
 * Condições para a coluna lateral: as que estão valendo e a lista completa, agrupada
 * por gravidade, para marcar outra sem ir ao token.
 */
export function prepareConditions(actor) {
  const on = activeStatuses(actor);
  const order = Object.keys(GRUPOS);

  const all = (CONFIG.statusEffects ?? []).filter(status => status?.id).map(status => ({
    id: status.id,
    label: L(status.name ?? status.label ?? status.id),
    img: status.img ?? status.icon ?? "icons/svg/aura.svg",
    group: CONDICOES[status.id] ?? "leve",
    active: on.has(status.id),
  }));

  return {
    active: all.filter(c => c.active),
    groups: order.map(key => ({ key, list: all.filter(c => c.group === key) })).filter(g => g.list.length),
  };
}

/** Clique numa condição: liga ou desliga, como no menu do token. */
export function activateConditions(html, actor) {
  const root = html?.[0] ?? html;

  root.querySelectorAll("[data-hx-cond]").forEach(button => {
    button.addEventListener("click", async ev => {
      ev.preventDefault();
      ev.stopPropagation();
      if (button.dataset.busy) return;
      button.dataset.busy = "1";
      try { await actor.toggleStatusEffect(button.dataset.hxCond); }
      finally { delete button.dataset.busy; }
    });
  });
}

/** Clique na iniciativa: rola no combate ativo (Shift rola de novo). */
export function activateInitiative(html, actor) {
  const root = html?.[0] ?? html;

  root.querySelector("[data-hx-initiative]")?.addEventListener("click", ev => {
    if (ev.target.closest("[data-no-roll], input, select")) return;
    ev.preventDefault();
    actor.rollInitiative({ createCombatants: true, rerollInitiative: ev.shiftKey });
  });
}

/* -------------------------------------------- */
/*  Habilidades, defesas e perícias             */
/* -------------------------------------------- */

export function decorateAbilities(abilities) {
  for (const ability of abilities ?? []) {
    ability.icon = ABILITY_ICONS[ability.key] ?? "fa-circle";
    ability.hint = L(`MM3.HX.ABILITY.${ability.key}`);
  }
}

export function prepareDefenses(context, actor = null) {
  const system = context.systemData;
  const fonte = actor?._source?.system?.defense ?? {};
  const order = ["esquive", "parade", "vigueur", "robustesse", "volonte"];

  context.defenses = order.filter(key => system.defense?.[key]).map(key => {
    const def = system.defense[key];
    const dc = key === "esquive" ? system.ddesquive : (key === "parade" ? system.ddparade : null);

    return {
      key,
      label: L(CONFIG.MM3.defenses[key]),
      icon: DEFENSE_ICONS[key],
      hint: L(`MM3.HX.DEFENSE.${key}`),
      total: def.total,
      base: def.base,
      carac: def.carac,
      car: def.car,
      carLabel: L(CONFIG.MM3.caracteristiquesshort[def.car] ?? ""),
      divers: def.divers,
      extra: def.extra,
      extraTip: def.extraTip,
      // Impenetrável: efeito de graduação até a metade (para cima) não passa.
      impenetravel: Number(def.impenetravel) || 0,
      // O campo de edição mostra o que está gravado, sem o que os poderes somam por cima.
      impenetravelBase: Number(fonte[key]?.impenetravel) || 0,
      impenetravelTip: Number(def.impenetravel) > 0
        ? F("MM3.DEFENSE.ImpenetravelHint", { n: def.impenetravel, r: Math.ceil(def.impenetravel / 2) })
        : "",
      dc,
      dcTip: dc !== null ? F("MM3.HX.DEFENSE.DC", { dc }) : "",
    };
  });
}

export function decorateSkills(list) {
  for (const [key, skill] of Object.entries(list ?? {})) {
    if (skill.new) continue;
    const hint = `MM3.HX.SKILL.${key}`;
    skill.hint = game.i18n.has(hint) ? L(hint) : "";
    skill.icon = SKILL_ICONS[key] ?? "fa-dice-d20";
    skill.untrained = !(Number(skill.rang) > 0);
    skill.carLabel = L(CONFIG.MM3.caracteristiquesshort[skill.car] ?? "");

    for (const sub of Object.values(skill.list ?? {})) {
      sub.untrained = !(Number(sub.rang) > 0);
    }
  }
}

/* -------------------------------------------- */
/*  Ataques                                     */
/* -------------------------------------------- */

const defenseLabel = key => L(CONFIG.MM3.defenses[key] ?? "MM3.DEFENSE.Label");

/**
 * Lista de ataques com o "caminho" de cada um: teste de ataque contra qual
 * defesa, efeito e qual salvamento o alvo faz, com a CD já calculada.
 */
export function prepareAttacks(context, actor) {
  const source = actor.system?.attaque ?? {};
  const shown = context.systemData.attaque ?? {};
  context.attacks = Object.keys(shown).map(key => {
    const atk = source[key] ?? shown[key];
    const data = shown[key];
    const linked = Boolean(atk?.links?.pwr) || Boolean(atk?.links?.ability);
    const both = Boolean(atk.isDmg) && Boolean(atk.isAffliction);
    const auto = Boolean(atk.settings?.noatk);
    const passive = atk.save?.passive?.type ?? "parade";
    // As manobras que valem para este ataque (efeito sem teste de ataque só leva a linha "Condições").
    const str = manobrasDoAtaque(actor, atk);
    const saves = atkSaves(atk, str.effet);
    const area = areaInfo(atk, str);
    const escala = Number(atk.bonusEscala) || 0;

    // O número do efeito já vem com o que o ataque ganhou das lesões ou do contador.
    let effect = (Number(atk.effet) || 0) + escala;
    if (both) effect = `${(Number(atk.save?.dmg?.effet) || 0) + escala}/${(Number(atk.save?.affliction?.effet) || 0) + escala}`;
    else if (!linked && atk.isAffliction) effect = (Number(atk.save?.affliction?.effet) || 0) + escala;
    else if (!linked && atk.isDmg) effect = (Number(atk.save?.dmg?.effet) || 0) + escala;

    // Marcas do ataque: o que escala, o Penetrante e o que ele cobra de quem usa.
    const notes = [];
    if (atk.escala?.fonte && (Number(atk.escala.por) || 0) !== 0) {
      const fonte = atk.escala.fonte === "lesoes" ? L("MM3.HX.ATTACK.ScaleInjuries") : (atk.escala.chave ?? "");
      notes.push({ icon: "fa-arrow-trend-up", cls: escala ? "on" : "", label: `${escala >= 0 ? "+" : "−"}${Math.abs(escala)}`, tip: F("MM3.HX.ATTACK.Scale", { n: escala, fonte }) });
    }
    if (Number(atk.penetrante) > 0) {
      notes.push({ icon: "fa-angles-right", cls: "", label: String(atk.penetrante), tip: F("MM3.HX.ATTACK.Penetrating", { n: atk.penetrante }) });
    }
    if (atk.custo?.status?.length) {
      const condicao = atk.custo.status.map(nomeDaCondicao).join(", ");
      notes.push({ icon: "fa-triangle-exclamation", cls: "cost", label: condicao, tip: F("MM3.HX.ATTACK.Cost", { condicao }) });
    }

    let kind = "other";
    if (both) kind = "both";
    else if (atk.isDmg) kind = "dmg";
    else if (atk.isAffliction) kind = "affliction";

    return {
      key,
      data,
      auto,
      toHit: Number(atk.attaque) || 0,
      versus: F("MM3.HX.ATTACK.VsDefense", { defense: defenseLabel(passive) }),
      effect,
      kind,
      kindLabel: L(`MM3.HX.ATTACK.KIND.${kind}`),
      notes,
      saves,
      area,
      crit: atk.critique,
      critTip: F("MM3.HX.ATTACK.Crit", { crit: atk.critique }),
      // Campos editáveis à mão: os ligados a perícia, poder ou habilidade vêm calculados.
      atkEditable: !atk.links?.skill,
      effEditable: !linked && !both,
      effField: atk.isAffliction ? "save.affliction.effet" : (atk.isDmg ? "save.dmg.effet" : "effet"),
      effValue: atk.isAffliction ? atk.save?.affliction?.effet : (atk.isDmg ? atk.save?.dmg?.effet : atk.effet),
    };
  });

  // Índice por poder, para o cartão do poder dizer em qual ataque ele entra.
  const byPower = {};
  for (const attack of context.attacks) {
    const id = source[attack.key]?.links?.pwr;
    if (!id) continue;
    (byPower[id] ??= []).push(attack);
  }
  return byPower;
}

/* -------------------------------------------- */
/*  Poderes                                     */
/* -------------------------------------------- */

function costLine(system, cost) {
  const c = system.cout ?? {};
  const per = String(c.parrangtotal ?? c.parrang ?? 0);
  const parts = [];

  if (per.includes(":")) parts.push(F("MM3.HX.POWER.RanksPer", { n: per.split(":")[1] }));
  else parts.push(F("MM3.HX.POWER.PerRank", { cost: per }));

  parts.push(F("MM3.HX.POWER.Ranks", { rank: c.rang ?? 0 }));

  const fixed = (Number(c.modfixe) || 0) + (Number(c.divers) || 0);
  if (fixed) parts.push(F("MM3.HX.POWER.Fixed", { value: fixed > 0 ? `+ ${fixed}` : `− ${Math.abs(fixed)}` }));

  return `${parts.join(" ")} = ${c.totalTheorique ?? cost} PP`;
}

/**
 * Guia de leitura de um poder: ícones, rótulos e explicações de tipo, ação,
 * alcance e duração, além da conta do custo.
 * @param {object} s            Dados do poder (system).
 * @param {object} [mm3]        Custo efetivo ({cost, theorique}), quando dentro de um ator.
 */
export function powerGuide(s, mm3 = null) {
  const type = TYPE_ICONS[s.type] ? s.type : "generaux";
  const action = ACTION_ICONS[s.action] ? s.action : "aucune";
  const range = RANGE_ICONS[s.portee] ? s.portee : "personnelle";
  const duration = DURATION_ICONS[s.duree] ? s.duree : "instantane";
  const cost = mm3?.cost ?? s.cout?.totalTheorique ?? 0;
  const reduced = mm3?.theorique !== null && mm3?.theorique !== undefined;

  return {
    type,
    typeLabel: L(CONFIG.MM3.pouvoirs.types[type]),
    typeIcon: TYPE_ICONS[type],
    typeHint: L(`MM3.HX.TYPE.${type}`),
    action: { key: action, icon: ACTION_ICONS[action], label: L(CONFIG.MM3.pouvoirs.factions[action]), hint: L(`MM3.HX.ACTION.${action}`) },
    range: { key: range, icon: RANGE_ICONS[range], label: L(CONFIG.MM3.pouvoirs.portees[range]), hint: L(`MM3.HX.RANGE.${range}`) },
    duration: { key: duration, icon: DURATION_ICONS[duration], label: L(CONFIG.MM3.pouvoirs.durees[duration]), hint: L(`MM3.HX.DURATION.${duration}`) },
    rank: s.cout?.rang ?? 0,
    cost,
    costLine: costLine(s, cost),
    costNote: reduced
      ? F(s.special === "dynamique" ? "MM3.HX.POWER.DynCost" : "MM3.HX.POWER.AltCost", { cost: mm3.theorique })
      : "",
    specialHint: s.special === "alternatif" ? L("MM3.HX.POWER.Alt") : (s.special === "dynamique" ? L("MM3.HX.POWER.Dyn") : ""),
    hasMods: Object.keys(s.extras ?? {}).length + Object.keys(s.defauts ?? {}).length > 0,
    hasExtras: Object.keys(s.extras ?? {}).length > 0,
    hasFlaws: Object.keys(s.defauts ?? {}).length > 0,
    hasDescriptors: Object.keys(s.descripteurs ?? {}).length > 0,
    toggles: !foundry.utils.isEmpty(s.listEffectsVariantes ?? {}),
  };
}

/** Ícone Font Awesome de um valor de poder (para o chat e o editor). */
export function powerIcon(kind, key) {
  const maps = { type: TYPE_ICONS, action: ACTION_ICONS, range: RANGE_ICONS, duration: DURATION_ICONS };
  return maps[kind]?.[key] ?? "fa-circle";
}

/** Acrescenta a cada poder (item copiado para o template) o seu guia de leitura. */
export function decoratePowers(context, attacksByPower = {}) {
  for (const group of context.powerGroups ?? []) {
    for (const pwr of [group.main, ...group.members]) {
      pwr.hx = powerGuide(pwr.system, pwr.mm3);
      // Poder de um grupo de ativação também tem o botão de ligar, mesmo sem modificadores próprios.
      pwr.hx.group = pwr.flags?.["mutants-and-masterminds-3e"]?.grupo ?? "";
      if (pwr.hx.group) pwr.hx.toggles = true;
      pwr.hx.attacks = (attacksByPower[pwr._id] ?? []).map(a => ({
        label: a.data.label,
        toHit: a.auto ? null : a.toHit,
        versus: a.versus,
        saves: a.saves,
      }));
    }

    const alts = group.members.some(m => m.system.special === "alternatif" || m.system.special === "dynamique");
    group.hint = group.isGroup ? L(alts ? "MM3.HX.POWER.Array" : "MM3.HX.POWER.Linked") : "";
    group.kind = alts ? "array" : "linked";
  }
}

/* -------------------------------------------- */
/*  Vantagens e equipamentos                    */
/* -------------------------------------------- */

/** Uma linha de prévia (texto puro) da descrição, para o cartão fechado. */
export function decorateTalents(...lists) {
  for (const list of lists) {
    for (const item of list ?? []) {
      const html = item.system?.description ?? "";
      // DOMParser não baixa imagens nem roda nada do conteúdo.
      const body = html ? new DOMParser().parseFromString(html, "text/html").body : null;
      const text = (body?.textContent ?? "").replace(/\s+/g, " ").trim();
      item.hxPreview = text.length > 150 ? `${text.slice(0, 147).trimEnd()}…` : text;
    }
  }
}

/* -------------------------------------------- */
/*  Gráfico de habilidades                      */
/* -------------------------------------------- */

const esc = value => Handlebars.escapeExpression(String(value ?? ""));

/** Radar das oito habilidades em SVG (sem script, só traços). */
export function abilityRadar(abilities) {
  const list = abilities ?? [];
  if (list.length < 3) return "";

  const size = 300;
  const c = size / 2;
  const r = 96;
  // Escala relativa ao próprio herói, como nas fichas de análise dos mangás.
  const max = Math.max(5, ...list.map(a => Number(a.total) || 0));
  const step = (Math.PI * 2) / list.length;
  const point = (i, ratio) => {
    const angle = -Math.PI / 2 + i * step;
    return [c + Math.cos(angle) * r * ratio, c + Math.sin(angle) * r * ratio];
  };
  const fmt = n => n.toFixed(1);

  const rings = [0.25, 0.5, 0.75, 1].map(ratio => {
    const pts = list.map((_, i) => point(i, ratio).map(fmt).join(",")).join(" ");
    return `<polygon class="ring" points="${pts}"/>`;
  }).join("");

  const spokes = list.map((_, i) => {
    const [x, y] = point(i, 1);
    return `<line class="spoke" x1="${c}" y1="${c}" x2="${fmt(x)}" y2="${fmt(y)}"/>`;
  }).join("");

  const shape = list.map((a, i) => point(i, Math.max(0, Number(a.total) || 0) / max).map(fmt).join(",")).join(" ");

  const dots = list.map((a, i) => {
    const [x, y] = point(i, Math.max(0, Number(a.total) || 0) / max);
    return `<circle class="dot" cx="${fmt(x)}" cy="${fmt(y)}" r="4"/>`;
  }).join("");

  const labels = list.map((a, i) => {
    const [x, y] = point(i, 1.26);
    const anchor = Math.abs(x - c) < 8 ? "middle" : (x > c ? "start" : "end");
    return `<text class="lbl" x="${fmt(x)}" y="${fmt(y - 4)}" text-anchor="${anchor}">${esc(a.abbr)}</text>`
      + `<text class="val" x="${fmt(x)}" y="${fmt(y + 13)}" text-anchor="${anchor}">${esc(a.total)}</text>`;
  }).join("");

  return `<svg class="hx-radar-svg" viewBox="-20 -6 ${size + 40} ${size + 12}" role="img" aria-label="${esc(L("MM3.HX.PROFILE.Analysis"))}">`
    + `<g class="grid">${rings}${spokes}</g>`
    + `<polygon class="shape" points="${shape}"/>${dots}${labels}</svg>`;
}

export { SYSTEM as HX_SYSTEM };
