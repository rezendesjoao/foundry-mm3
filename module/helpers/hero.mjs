/**
 * Ficha de herói: prepara o que a ficha de personagem mostra além dos números —
 * ícones, dicas para quem está começando, o "como funciona" de cada ataque e de
 * cada poder, o gráfico de habilidades e os modos Jogar/Editar.
 */

import { atkSaves, areaInfo } from "./common.mjs";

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

/** Liga os botões de modo e de dicas, sem redesenhar a ficha. */
export function activateModes(html, actor) {
  const root = html?.[0] ?? html;
  const form = root?.closest?.("form") ?? root?.querySelector?.("form") ?? root;
  if (!form) return;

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
/*  Habilidades, defesas e perícias             */
/* -------------------------------------------- */

export function decorateAbilities(abilities) {
  for (const ability of abilities ?? []) {
    ability.icon = ABILITY_ICONS[ability.key] ?? "fa-circle";
    ability.hint = L(`MM3.HX.ABILITY.${ability.key}`);
  }
}

export function prepareDefenses(context) {
  const system = context.systemData;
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
  const str = actor.system?.strategie?.total ?? {};

  context.attacks = Object.keys(shown).map(key => {
    const atk = source[key] ?? shown[key];
    const data = shown[key];
    const linked = Boolean(atk?.links?.pwr) || Boolean(atk?.links?.ability);
    const both = Boolean(atk.isDmg) && Boolean(atk.isAffliction);
    const auto = Boolean(atk.settings?.noatk);
    const passive = atk.save?.passive?.type ?? "parade";
    const saves = atkSaves(atk, Number(str.effet) || 0);
    const area = areaInfo(atk, str);

    let effect = atk.effet;
    if (both) effect = `${atk.save?.dmg?.effet ?? 0}/${atk.save?.affliction?.effet ?? 0}`;
    else if (!linked && atk.isAffliction) effect = atk.save?.affliction?.effet ?? 0;
    else if (!linked && atk.isDmg) effect = atk.save?.dmg?.effet ?? 0;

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
