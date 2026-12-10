/**
 * Barra de macros com a cara da barra nativa do Foundry (mesma estrutura, mesmos estilos),
 * mais o retrato do herói dono da barra, o nome de cada macro no pé do espaço e a cor do herói
 * nos realces.
 *
 * Cada personagem tem a própria barra, guardada no ator (flag "hotbar", 50 espaços):
 * - o jogador vê sempre a barra do personagem dele, selecione o token que for;
 *   sem personagem definido, vê a barra pessoal do Foundry;
 * - o mestre vê a barra do token selecionado (PdM ou personagem de jogador);
 *   sem token selecionado, a barra fica vazia.
 * Mestre e jogador veem a mesma barra de um personagem de jogador.
 *
 * Do Foundry ficam as páginas, a trava, o som, o menu do jogo e os atalhos 1–0 (que leem
 * `slots`); executar, limpar, o menu do botão direito e o arrastar e soltar são refeitos
 * aqui para ler e gravar na barra do personagem.
 */

import { getAccent } from "../helpers/ui.mjs";
import { ABILITY_ICONS, DEFENSE_ICONS, SKILL_ICONS } from "../helpers/hero.mjs";

const SYSTEM = "mutants-and-masterminds-3e";
const FLAG = "hotbar";
const TOTAL = 50;
const Hotbar = foundry.applications.ui.Hotbar;

/**
 * De quem é a barra agora.
 * @returns {{tipo: "ator"|"usuario"|"vazio", actor: Actor|null, token: Token|null}}
 */
export function donoDaBarra() {
  if (!game.user?.isGM) {
    const personagem = game.user?.character ?? null;
    return personagem ? { tipo: "ator", actor: personagem, token: null } : { tipo: "usuario", actor: null, token: null };
  }
  const token = canvas?.ready ? canvas.tokens?.controlled?.at(-1) : null;
  return token?.actor ? { tipo: "ator", actor: token.actor, token } : { tipo: "vazio", actor: null, token: null };
}

/** Imagem do herói na barra: a arte do token, se ele tiver uma própria; senão o retrato. */
function retratoDaBarra(dono) {
  const actor = dono.actor;
  if (!actor) return null;
  const video = src => /\.(webm|mp4|m4v|ogv)(\?|$)/i.test(src ?? "");
  const arte = [dono.token?.document?.texture?.src, actor.prototypeToken?.texture?.src]
    .find(src => src && (src !== CONST.DEFAULT_TOKEN) && !video(src));
  if (arte && (arte !== actor.img)) return { name: actor.name, img: arte, token: true };
  return { name: actor.name, img: actor.img, token: false };
}

const ROLAGEM = /game\.mm3\.RollMacro\(\s*"[^"]*"\s*,\s*"[^"]*"\s*,\s*"[^"]*"\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"/;
const SEM_IMAGEM = /assets\/icons\/dice\.svg$/;

/**
 * Macro de rolagem arrastada da ficha sem imagem própria (habilidade, defesa, perícia): em vez
 * do dado genérico, o ícone do que ela rola. Ataques e poderes ficam com a imagem que têm.
 */
function glifoDaMacro(macro) {
  if (!macro || !SEM_IMAGEM.test(macro.img ?? "")) return null;
  const [, type, what] = ROLAGEM.exec(macro.command ?? "") ?? [];
  if (type === "caracteristique") return ABILITY_ICONS[what] ?? null;
  if (type === "defense") return DEFENSE_ICONS[what] ?? null;
  if (type === "competence") return SKILL_ICONS[what] ?? "fa-list-check";
  return null;
}

/** Os 50 espaços da barra de um ator: id da macro ou null. */
function barraDoAtor(actor) {
  const salvo = actor?.getFlag(SYSTEM, FLAG);
  return Array.from({ length: TOTAL }, (_, i) => (Array.isArray(salvo) ? salvo[i] : null) || null);
}

/** Dados de um espaço no formato que o template e os atalhos do Foundry esperam. */
function espaco(slot, macro) {
  const i = (slot - 1) % 10;
  return {
    slot,
    macro,
    key: i < 9 ? i + 1 : 0,
    img: macro?.img ?? null,
    glyph: glifoDaMacro(macro),
    cssClass: macro ? "full" : "open",
    tooltip: macro?.name ?? null,
    ariaLabel: macro?.name ?? game.i18n.localize("HOTBAR.Empty")
  };
}

export class MM3Hotbar extends Hotbar {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["faded-ui", "flexrow", "mm3-hotbar"],
    actions: {
      hero: MM3Hotbar.#onHero,
      execute: MM3Hotbar.#onExecute,
      clear: MM3Hotbar.#onClear
    }
  };

  /** @override */
  static PARTS = {
    hotbar: {
      root: true,
      template: `systems/${SYSTEM}/templates/ui/hotbar.hbs`
    }
  };

  /** Dono da barra na última renderização. */
  #dono = { tipo: "vazio", actor: null, token: null };

  /** Espaços da página mostrada. */
  #espacos = [];

  /** Espaço de onde saiu a macro que está sendo arrastada. */
  #origem;

  /** Espaço destacado como alvo do arrastar. */
  #alvo;

  /** Macro nova aberta por um clique num espaço vazio, à espera de ser criada. */
  #pendente = null;

  /** Fila das gravações na barra. */
  #fila = Promise.resolve();

  /** O ator da barra (ou null), para os ganchos saberem quando redesenhar. */
  get heroi() {
    return this.#dono.actor;
  }

  /** @override Os atalhos 1–0 do Foundry procuram a macro aqui. */
  get slots() {
    return this.#espacos;
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const dono = this.#dono = donoDaBarra();
    if (dono.tipo !== "usuario") {
      const ids = dono.tipo === "ator" ? barraDoAtor(dono.actor) : [];
      const inicio = (context.page - 1) * 10;
      context.slots = Array.from({ length: 10 }, (_, i) => {
        const slot = inicio + i + 1;
        const id = ids[slot - 1];
        return espaco(slot, id ? (game.macros.get(id) ?? null) : null);
      });
    }
    // Barra pessoal do Foundry (jogador sem personagem): os mesmos ícones por tipo de rolagem.
    else for (const slot of context.slots) slot.glyph = glifoDaMacro(slot.macro);
    this.#espacos = context.slots;

    const heroi = dono.actor;
    context.vazio = dono.tipo === "vazio";
    context.hero = retratoDaBarra(dono);
    context.heroLabel = heroi ? game.i18n.format("MM3.HOTBAR.OpenSheet", { name: heroi.name })
      : game.i18n.localize(context.vazio ? "MM3.HOTBAR.PickToken" : "MM3.HOTBAR.NoHero");
    return context;
  }

  /**
   * @override
   * Não chama a versão do Foundry, que liga o arrastar e soltar à barra do usuário.
   */
  async _onRender(context, options) {
    this._updateToggles();
    new foundry.applications.ux.DragDrop.implementation({
      dragSelector: ".slot.full",
      dropSelector: ".slot",
      callbacks: {
        dragstart: this.#aoComecarArrastar.bind(this),
        dragend: () => { this.#origem = undefined; },
        dragover: this.#aoPassarPorCima.bind(this),
        drop: this.#aoSoltar.bind(this)
      }
    }).bind(this.element);

    this.aplicarCor();
    this.#ajustarNomes();

    // Clique num espaço com macro: um pulso curto na cor do herói.
    for (const slot of this.element.querySelectorAll(".slot")) {
      slot.addEventListener("click", () => {
        if (!slot.classList.contains("full")) return;
        slot.classList.remove("is-fired");
        void slot.offsetWidth;
        slot.classList.add("is-fired");
      });
      slot.addEventListener("animationend", ev => {
        if (ev.animationName === "mm3hb-fire") slot.classList.remove("is-fired");
      });
    }
  }

  /* -------------------------------------------- */
  /*  Barra do personagem                         */
  /* -------------------------------------------- */

  /** Macro de um espaço da página mostrada. */
  #macroDoEspaco(slot) {
    return this.#espacos.find(s => s.slot === Number(slot))?.macro ?? null;
  }

  /**
   * Põe uma macro num espaço da barra mostrada (ou tira, com null), como
   * User#assignHotbarMacro faz na barra do usuário.
   * @param {Macro|null} macro
   * @param {number|string} [slot]       Sem espaço, o primeiro livre.
   * @param {object} [options]
   * @param {number|string} [options.fromSlot]  Espaço de onde a macro veio (troca as duas).
   * @param {Actor} [options.actor]       Gravar na barra deste ator em vez da mostrada.
   */
  async atribuir(macro, slot, opcoes = {}) {
    // Uma gravação por vez: duas seguidas (soltar e criar, por exemplo) liam a mesma barra e a última vencia.
    const vez = this.#fila.then(() => this.#atribuirAgora(macro, slot, opcoes));

    this.#fila = vez.catch(() => {});
    return vez;
  }

  async #atribuirAgora(macro, slot, { fromSlot, actor } = {}) {
    actor ??= this.#dono.actor;
    if (!actor) {
      if (this.#dono.tipo === "usuario") return game.user.assignHotbarMacro(macro, slot, { fromSlot });
      return ui.notifications.warn("MM3.HOTBAR.PickToken", { localize: true });
    }
    const ids = barraDoAtor(actor);
    if (Number.isNumeric(slot)) slot = Number(slot);
    // Sem espaço pedido, o primeiro livre: o de uma macro que já foi apagada também conta.
    else slot = ids.findIndex(id => !id || !game.macros.has(id)) + 1;
    if (!slot) return ui.notifications.warn("MM3.HOTBAR.Full", { localize: true });

    const atual = ids[slot - 1];
    ids[slot - 1] = macro?.id ?? null;
    if (Number.isNumeric(fromSlot) && (Number(fromSlot) !== slot) && ids[Number(fromSlot) - 1]) {
      ids[Number(fromSlot) - 1] = atual ?? null;
    }
    if (macro) await compartilharMacro(macro, actor);
    await actor.setFlag(SYSTEM, FLAG, ids);
    if (actor === this.#dono.actor) this.render();
  }

  /** Macro criada depois de um clique num espaço vazio: vai para aquele espaço. */
  aoCriarMacro(macro, userId) {
    const pendente = this.#pendente;
    if (!pendente || (userId !== game.user.id) || (Date.now() > pendente.ate)) return;
    this.#pendente = null;
    this.atribuir(macro, pendente.slot, { actor: pendente.actor });
  }

  /**
   * Esquece o espaço que esperava uma macro nova: a janela da macro foi fechada sem criar nada, ou a
   * macro que vem a seguir tem destino próprio (uma rolagem solta na barra).
   */
  esquecerPendente() {
    this.#pendente = null;
  }

  /* -------------------------------------------- */
  /*  Arrastar e soltar                           */
  /* -------------------------------------------- */

  #aoComecarArrastar(event) {
    const li = event.target.closest(".slot");
    const macro = this.#macroDoEspaco(li?.dataset.slot);
    if (macro && this.locked) ui.notifications.warn("HOTBAR.IsLocked", { localize: true });
    if (!macro || this.locked) {
      event.preventDefault();
      return;
    }
    this.#origem = li.dataset.slot;
    const dados = foundry.utils.mergeObject(macro.toDragData(), { slot: this.#origem });
    event.dataTransfer.setData("text/plain", JSON.stringify(dados));
  }

  #aoPassarPorCima(event) {
    const alvo = event.target.closest(".slot");
    if (alvo === this.#alvo) return;
    this.#alvo?.classList.remove("drop-target");
    this.#alvo = alvo;
    if (!alvo || (alvo.dataset.slot === this.#origem)) return;
    alvo.classList.add("drop-target");
  }

  async #aoSoltar(event) {
    this.#alvo?.classList.remove("drop-target");
    this.#alvo = undefined;

    const li = event.target.closest(".slot");
    const slot = li?.dataset.slot;
    if (!slot || (this.#origem === slot)) return;
    this.#origem = undefined;

    if (this.locked) return ui.notifications.warn("HOTBAR.IsLocked", { localize: true });
    if (this.#dono.tipo === "vazio") return ui.notifications.warn("MM3.HOTBAR.PickToken", { localize: true });

    // As rolagens das fichas viram macro no gancho do sistema (mm.mjs), que chama atribuir.
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    if (Hooks.call("hotbarDrop", this, data, slot) === false) return;

    const cls = CONFIG[data.type]?.documentClass;
    const doc = await cls?.fromDropData?.(data);
    if (!doc) return;

    let macro;
    if (data.type === "Macro") {
      if (doc.inCompendium) macro = await cls.create(game.macros.fromCompendium(doc));
      else macro = game.macros.has(doc.id) ? doc : await cls.create(doc.toObject());
    }
    else if (data.type === "RollTable") macro = await this._createRollTableRollMacro(doc);
    else macro = await this._createDocumentSheetToggle(doc);
    if (macro) return this.atribuir(macro, slot, { fromSlot: data.slot });
  }

  /* -------------------------------------------- */
  /*  Menu do botão direito                       */
  /* -------------------------------------------- */

  /** @override */
  _getContextMenuOptions() {
    const macro = li => this.#macroDoEspaco(li.dataset.slot);
    return [
      {
        label: "MACRO.Edit",
        icon: "fa-solid fa-edit",
        visible: li => macro(li)?.isOwner ?? false,
        onClick: (event, li) => macro(li)?.sheet.render({ force: true })
      },
      {
        label: "MACRO.Remove",
        icon: "fa-solid fa-xmark",
        onClick: (event, li) => this.atribuir(null, Number(li.dataset.slot))
      },
      {
        label: "MACRO.Delete",
        icon: "fa-solid fa-trash",
        visible: li => macro(li)?.isOwner ?? false,
        onClick: (event, li) => macro(li)?.deleteDialog()
      }
    ];
  }

  /* -------------------------------------------- */
  /*  Aparência                                   */
  /* -------------------------------------------- */

  /** Nome com palavra comprida ("Resistência"): diminui a letra até a palavra caber inteira. */
  #ajustarNomes() {
    for (const nome of this.element.querySelectorAll(".mm3hb-name")) {
      nome.style.removeProperty("font-size");
      let tamanho = parseFloat(getComputedStyle(nome).fontSize) || 8.5;
      while ((nome.scrollWidth > nome.clientWidth + 0.5) && (tamanho > 6)) {
        tamanho -= 0.5;
        nome.style.fontSize = `${tamanho}px`;
      }
    }
  }

  /** Pinta a barra com a cor de destaque do herói (ou a do usuário, ou a padrão). */
  aplicarCor() {
    const el = this.element;
    if (!el) return;
    const cor = getAccent(this.#dono.actor);
    if (cor) el.style.setProperty("--mm3-accent-user", cor);
    else el.style.removeProperty("--mm3-accent-user");
  }

  /** Redesenha se o dono da barra (ou o token dele) mudou; senão basta repintar. */
  atualizarHeroi() {
    if (!this.rendered) return;
    const dono = donoDaBarra();
    const mudou = (dono.tipo !== this.#dono.tipo) || (dono.actor !== this.#dono.actor) || (dono.token !== this.#dono.token);
    if (mudou) this.render();
    else this.aplicarCor();
  }

  /**
   * @override
   * Os botões de som e de trava são os do Foundry; a barra só marca que está travada.
   */
  _updateToggles() {
    super._updateToggles();
    this.element?.classList.toggle("is-locked", this.locked);
  }

  /* -------------------------------------------- */
  /*  Ações                                       */
  /* -------------------------------------------- */

  /** Clique num espaço: executa a macro ou, vazio, abre uma macro nova para ele. */
  static async #onExecute(event, target) {
    const slot = Number(target.dataset.slot);
    const macro = this.#macroDoEspaco(slot);
    if (macro) return macro.execute({}, { promptApproval: true });

    const dono = this.#dono;
    if (dono.tipo === "vazio") return ui.notifications.info("MM3.HOTBAR.PickToken", { localize: true });
    const cls = CONFIG.Macro.documentClass;
    const nova = new cls({ name: cls.defaultName({ type: "chat" }), type: "chat", scope: "global" });
    if (dono.tipo === "usuario") return nova.sheet.render({ force: true, hotbarSlot: slot });
    const pendente = this.#pendente = { slot, actor: dono.actor, ate: Date.now() + (15 * 60 * 1000) };
    // Fechada a janela (criando a macro ou desistindo), o espaço deixa de esperar: a macro criada chega
    // antes do fechamento, e uma desistência não captura a próxima macro que a pessoa criar.
    Hooks.once("closeMacroConfig", () => setTimeout(() => {
      if (this.#pendente === pendente) this.#pendente = null;
    }, 1500));
    return nova.sheet.render({ force: true });
  }

  /** Limpa a barra mostrada (a do personagem ou a pessoal). */
  static async #onClear() {
    const dono = this.#dono;
    if (dono.tipo === "vazio") return;
    const content = dono.actor
      ? game.i18n.format("MM3.HOTBAR.ClearHero", { name: foundry.utils.escapeHTML(dono.actor.name) })
      : game.i18n.localize("HOTBAR.ClearConfirm");
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: "HOTBAR.ACTIONS.Clear", icon: "fa-solid fa-trash" },
      content: `<p>${content}</p>`,
      modal: true
    });
    if (!ok) return;
    if (!dono.actor) return game.user.update({ hotbar: {} }, { recursive: false, diff: false, noHook: true });
    await dono.actor.setFlag(SYSTEM, FLAG, Array(TOTAL).fill(null));
    this.render();
  }

  /** Clique no retrato: abre (ou fecha) a ficha do herói. */
  static async #onHero() {
    const heroi = this.#dono.actor;
    if (!heroi) {
      const aviso = this.#dono.tipo === "vazio" ? "MM3.HOTBAR.PickToken" : "MM3.HOTBAR.NoHeroHint";
      return ui.notifications.info(aviso, { localize: true });
    }
    const sheet = heroi.sheet;
    if (sheet.rendered) await sheet.close();
    else await sheet.render({ force: true });
  }
}

/**
 * Macro posta pelo mestre na barra de um personagem de jogador: os donos do personagem passam a ver
 * (e editar) a macro, senão o espaço fica vazio para eles.
 */
async function compartilharMacro(macro, actor) {
  if (!game.user.isGM || !macro?.isOwner) return;
  const OWNER = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
  const ownership = {};
  for (const user of game.users) {
    if (user.isGM || !actor.testUserPermission(user, "OWNER")) continue;
    if (!macro.testUserPermission(user, "OWNER")) ownership[user.id] = OWNER;
  }
  if (!foundry.utils.isEmpty(ownership)) await macro.update({ ownership });
}

/** O comando exato que o sistema gera para uma rolagem da ficha: só identificadores entre aspas. */
const ROLAGEM_GERADA = /^game\.mm3\.RollMacro(?:Pwr)?\((?:"[\w-]*", ){4,7}event\);$/;

/**
 * No Foundry 14, macro de script criada por um jogador só roda para quem a criou até um mestre aprovar.
 * A rolagem arrastada da ficha tem um comando fixo, gerado pelo sistema: o mestre ativo aprova na hora,
 * para poder usá-la na barra do personagem sem abrir a janela de aprovação a cada macro.
 */
async function aprovarRolagem(macro) {
  if (!game.users.activeGM?.isSelf || macro.type !== "script" || macro.isApproved) return;
  if (!ROLAGEM_GERADA.test(macro.command ?? "")) return;
  await macro.update({ approver: game.user.id });
}

/** Liga a barra nova e os ganchos que mantêm o dono, a cor e as macros em dia. Chamar no init. */
export function registrarHotbar() {
  CONFIG.ui.hotbar = MM3Hotbar;

  const atualizar = foundry.utils.debounce(() => ui.hotbar?.atualizarHeroi?.(), 60);

  Hooks.on("controlToken", atualizar);
  Hooks.on("canvasReady", atualizar);
  Hooks.on("createMacro", (macro, options, userId) => {
    ui.hotbar?.aoCriarMacro?.(macro, userId);
    aprovarRolagem(macro);
  });

  Hooks.on("updateUser", (user, changes) => {
    if (user.isSelf && ("character" in changes)) atualizar();
  });

  // Mudou quem é dono do personagem: as macros da barra dele passam a valer para os donos novos.
  Hooks.on("updateActor", async (actor, changes) => {
    if (!("ownership" in changes) || !game.users.activeGM?.isSelf) return;
    for (const id of barraDoAtor(actor)) {
      const macro = id ? game.macros.get(id) : null;
      if (macro) await compartilharMacro(macro, actor);
    }
  });

  // Barra, retrato, nome ou cor do personagem mudaram (também por outro usuário).
  Hooks.on("updateActor", (actor, changes) => {
    if (!ui.hotbar?.heroi || (actor !== ui.hotbar.heroi)) return;
    const flags = changes.flags?.[SYSTEM] ?? {};
    const mudou = k => (k in flags);
    if (("img" in changes) || ("name" in changes) || mudou(FLAG)) ui.hotbar.render();
    else if (mudou("accent")) ui.hotbar.aplicarCor();
  });
}
