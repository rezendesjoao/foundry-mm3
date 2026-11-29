/**
 * Apoio de interface compartilhado pelas fichas: tema, cor de destaque, fontes,
 * seções recolhíveis e agrupamento dos poderes para os templates.
 */

const SYSTEM = "mutants-and-masterminds-3e";

/** Fontes que já acompanham o navegador ou o Foundry e dispensam download. */
const LOCAL_FONTS = new Set(["", "Kalam", "default", "var(--font-primary)", "Arial", "Arial Narrow", "Signika"]);

/** Valores antigos que significavam "aparência padrão" na folha de estilos original. */
const LEGACY_DEFAULT_FONTS = new Set(["", "Kalam", "default", null, undefined, "null"]);

/* -------------------------------------------- */
/*  Tema                                        */
/* -------------------------------------------- */

/**
 * Resolve o tema ("light" | "dark") das janelas do sistema.
 * "auto" acompanha o esquema de cores de aplicativos escolhido no Foundry.
 */
export function resolveTheme() {
  let choice = "auto";
  try { choice = game.settings.get(SYSTEM, "theme"); } catch (e) { /* configuração ainda não registrada */ }
  if (choice === "light" || choice === "dark") return choice;

  let scheme = "";
  try { scheme = game.settings.get("core", "uiConfig")?.colorScheme?.applications ?? ""; } catch (e) { /* versões sem uiConfig */ }
  if (scheme === "light" || scheme === "dark") return scheme;

  if (document.body.classList.contains("theme-dark")) return "dark";
  if (document.body.classList.contains("theme-light")) return "light";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Classes de tema para janelas criadas na hora (diálogos). */
export function themeClasses() {
  return ["mm3", "themed", `theme-${resolveTheme()}`];
}

/**
 * Classes de uma ficha. O Foundry força o tema claro nas janelas antigas (AppV1)
 * a menos que "theme-dark" já esteja presente quando a janela é criada.
 */
export function sheetClasses(classes) {
  return resolveTheme() === "dark" ? [...classes, "themed", "theme-dark"] : classes;
}

/** Dados de aparência usados pela aba de opções. */
export function appearanceContext(app) {
  const doc = app.document ?? app.object ?? null;

  return {
    accent: getAccent(doc) ?? defaultAccent(app.element?.[0]),
    hasAccent: isColor(doc?.getFlag?.(SYSTEM, "accent")),
  };
}

/** Lista {chave: rótulo traduzido} a partir de um mapa {chave: chave de tradução}. */
export function localizedList(map) {
  return Object.fromEntries(Object.entries(map ?? {}).map(([key, label]) => [key, game.i18n.localize(label)]));
}

/** Cor de destaque efetiva de um documento: a própria, a do usuário ou nenhuma (padrão do tema). */
export function getAccent(doc) {
  const own = doc?.getFlag?.(SYSTEM, "accent");
  if (isColor(own)) return own;

  const parent = doc?.parent?.getFlag?.(SYSTEM, "accent");
  if (isColor(parent)) return parent;

  let user = "";
  try { user = game.settings.get(SYSTEM, "accent"); } catch (e) { /* configuração ainda não registrada */ }
  user = user?.css ?? user;
  return isColor(user) ? user : null;
}

function isColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

/** Cor de destaque padrão do tema atual, lida da folha de estilos. */
export function defaultAccent(element) {
  const target = element ?? document.body;
  const value = getComputedStyle(target).getPropertyValue("--mm3-accent-base").trim();
  return isColor(value) ? value : "#4a56d6";
}

/* -------------------------------------------- */
/*  Fontes                                      */
/* -------------------------------------------- */

/** Carrega sob demanda uma fonte do Google Fonts escolhida nas opções de acessibilidade. */
export function ensureFont(family) {
  if (!family || LOCAL_FONTS.has(family)) return;

  const id = `mm3-font-${family.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
  if (document.getElementById(id)) return;

  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}&display=swap`;
  document.head.appendChild(link);
}

function cssFont(family) {
  if (LEGACY_DEFAULT_FONTS.has(family)) return null;
  if (family.startsWith("var(")) return family;
  return `"${family}", var(--mm3-font)`;
}

/**
 * Fontes efetivas: a configuração do mundo ("font") força uma fonte para todos;
 * sem ela valem as escolhas de acessibilidade do documento.
 */
export function getFonts(doc) {
  let forced = "default";
  try { forced = game.settings.get(SYSTEM, "font"); } catch (e) { /* configuração ainda não registrada */ }

  if (forced && forced !== "default") return { ui: forced, prose: forced, forced: true };

  // Itens não têm opções próprias: seguem as do ator dono.
  const options = doc?.system?.accessibility ?? doc?.parent?.system?.accessibility ?? {};
  return { ui: options.fontOther ?? "", prose: options.font ?? "", forced: false };
}

/* -------------------------------------------- */
/*  Aparência de uma janela                     */
/* -------------------------------------------- */

/**
 * Aplica tema, destaque e fontes ao elemento raiz de uma janela ou cartão.
 * @param {HTMLElement|jQuery} element  Raiz (.window-app) ou qualquer contêiner do sistema.
 * @param {Document|null} doc           Documento dono da janela, se houver.
 * @param {object} [options]
 * @param {boolean} [options.theme=true]  Controlar também as classes de tema.
 */
export function applyAppearance(element, doc = null, { theme = true } = {}) {
  const el = element?.[0] ?? element;
  if (!el?.style) return;

  if (theme) {
    const dark = resolveTheme() === "dark";
    el.classList.add("themed");
    el.classList.toggle("theme-dark", dark);
    el.classList.toggle("theme-light", !dark);
  }

  const accent = getAccent(doc);
  if (accent) el.style.setProperty("--mm3-accent-user", accent);
  else el.style.removeProperty("--mm3-accent-user");

  const fonts = getFonts(doc);
  const ui = cssFont(fonts.ui);
  const prose = cssFont(fonts.prose);

  ensureFont(fonts.ui);
  ensureFont(fonts.prose);

  if (ui) el.style.setProperty("--mm3-font-user", ui);
  else el.style.removeProperty("--mm3-font-user");

  if (prose) el.style.setProperty("--mm3-font-prose-user", prose);
  else el.style.removeProperty("--mm3-font-prose-user");
}

/** Reaplica a aparência em todas as janelas abertas do sistema (troca de tema/destaque). */
export function refreshAppearance() {
  for (const app of Object.values(ui.windows ?? {})) {
    const el = app.element?.[0];
    if (!el?.classList?.contains("mm3")) continue;
    applyAppearance(el, app.document ?? app.object ?? null);
  }
}

/** Liga os controles de cor de destaque da aba de opções. */
export function activateAccentControls(html, doc) {
  const root = html?.[0] ?? html;
  const input = root.querySelector(".mm3-accent-input");
  const reset = root.querySelector(".mm3-accent-reset");

  input?.addEventListener("change", ev => {
    ev.stopPropagation();
    doc.setFlag(SYSTEM, "accent", ev.currentTarget.value);
  });

  // Pré-visualização ao arrastar o seletor, sem gravar a cada movimento.
  input?.addEventListener("input", ev => {
    ev.stopPropagation();
    root.closest(".window-app")?.style.setProperty("--mm3-accent-user", ev.currentTarget.value);
  });

  reset?.addEventListener("click", ev => {
    ev.preventDefault();
    doc.unsetFlag(SYSTEM, "accent");
  });
}

/* -------------------------------------------- */
/*  Seções recolhíveis                          */
/* -------------------------------------------- */

const FOLD_GUARD = "a, button, select, input, textarea, label, i.item-edit, i.item-delete, i.delete, i.reorder, [data-no-fold]";

function foldKey(app) {
  const id = app?.document?.id ?? app?.object?.id ?? app?.id ?? "global";
  return `mm3.folds.${id}`;
}

function readFolds(key) {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") ?? {}; }
  catch (e) { return {}; }
}

/**
 * Seções <details data-fold="chave"> lembram se estavam abertas, por documento.
 * Botões [data-fold-all="open|close"] abrem/fecham todas dentro de [data-fold-scope].
 */
export function initFolds(app, html) {
  const root = html?.[0] ?? html;
  if (!root?.querySelectorAll) return;

  const key = foldKey(app);
  const state = readFolds(key);
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) { /* armazenamento indisponível */ }
  };

  root.querySelectorAll("details[data-fold]").forEach(details => {
    const id = details.dataset.fold;
    if (id in state) details.open = state[id];

    details.addEventListener("toggle", () => {
      if (state[id] === details.open) return;
      state[id] = details.open;
      save();
    });

    const summary = details.querySelector(":scope > summary");
    if (!summary) return;

    // Controles dentro do cabeçalho não devem abrir/fechar a seção.
    summary.addEventListener("click", ev => {
      if (ev.target.closest(FOLD_GUARD)) ev.preventDefault();
    });
    summary.addEventListener("keyup", ev => {
      if (ev.target.closest("input, select, textarea")) ev.preventDefault();
    });
  });

  root.querySelectorAll("[data-fold-all]").forEach(button => {
    button.addEventListener("click", ev => {
      ev.preventDefault();
      const open = button.dataset.foldAll === "open";
      const scope = button.closest("[data-fold-scope]") ?? root;

      scope.querySelectorAll("details[data-fold]").forEach(details => {
        details.open = open;
        state[details.dataset.fold] = open;
      });
      save();
    });
  });
}

/** Esquece o estado das seções de um documento apagado. */
export function clearFolds(id) {
  try { localStorage.removeItem(`mm3.folds.${id}`); } catch (e) { /* armazenamento indisponível */ }
}

/* -------------------------------------------- */
/*  Poderes                                     */
/* -------------------------------------------- */

/**
 * Separa os itens do ator e monta os grupos de poderes (arranjos e efeitos ligados)
 * usados pelos templates. Mantém também as coleções antigas em `actor`.
 */
export function prepareActorItems(context) {
  const actor = context.actor;
  const items = context.items ?? [];
  const pouvoirs = items.filter(item => item.type === "pouvoir");
  const ids = new Set(pouvoirs.map(p => p._id));

  const pwr = [];
  const talents = [];
  const equipements = [];
  const pwrStandard = {};
  const pwrLink = {};
  const pwrAlternatif = {};
  const pwrDynamique = {};

  for (const p of pouvoirs) {
    pwrLink[p._id] = [];
    pwrAlternatif[p._id] = [];
    pwrDynamique[p._id] = [];
  }

  for (const i of items) {
    const data = i.system;

    switch (i.type) {
      case "pouvoir": {
        // Um vínculo que aponta para um poder inexistente é tratado como vazio.
        if (data.link !== "" && !ids.has(data.link)) data.link = "";

        const child = data.link !== "";
        const dyn = data.special === "dynamique";
        const alt = data.special === "alternatif";

        if (!child) pwr.push(i);
        else if (dyn) pwrDynamique[data.link].push(i);
        else if (alt) pwrAlternatif[data.link].push(i);
        else pwrLink[data.link].push(i);

        if (!child && !alt) pwrStandard[i._id] = i.name;

        // Custo que de fato entra na conta: alternativos e dinâmicos ligados custam o valor reduzido.
        const reduced = alt || (dyn && child);
        i.mm3 = {
          cost: reduced ? data.cout.total : data.cout.totalTheorique,
          theorique: reduced ? data.cout.totalTheorique : null,
          linkCost: data.special === "standard" ? 0 : data.cout.totalTheorique,
        };
        break;
      }

      case "talent":
        talents.push(i);
        break;

      case "equipement":
        equipements.push(i);
        break;
    }
  }

  const labelArray = game.i18n.localize("MM3.POUVOIR.Eventail");
  const labelLinked = game.i18n.localize("MM3.POUVOIR.Lies");

  context.powerGroups = pwr.map(main => {
    const links = pwrLink[main._id];
    const alts = pwrAlternatif[main._id];
    const dyns = pwrDynamique[main._id];
    const members = [...links, ...alts, ...dyns];

    return {
      main,
      members,
      isGroup: members.length > 0,
      label: (alts.length + dyns.length) > 0 ? labelArray : labelLinked,
      total: members.reduce((sum, m) => sum + (m.mm3?.cost ?? 0), main.mm3?.cost ?? 0),
    };
  });

  context.counts = {
    pouvoirs: pouvoirs.length,
    talents: talents.length + equipements.length,
  };

  actor.talents = talents;
  actor.equipements = equipements;
  actor.pouvoirs = pwr;
  actor.pwrStandard = pwrStandard;
  actor.pwrLink = pwrLink;
  actor.pwrAlternatif = pwrAlternatif;
  actor.pwrDynamique = pwrDynamique;
}
