/**
 * Barra de macros no estilo da ficha de herói: painel de papel com contorno de tinta,
 * espaços em quadrinhos, número de atalho em etiqueta inclinada e a cor do herói.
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

const SYSTEM = "mutants-and-masterminds-3e";
const FLAG = "hotbar";
const TOTAL = 50;
const Hotbar = foundry.applications.ui.Hotbar;

/**
 * De quem é a barra agora.
 * @returns {{tipo: "ator"|"usuario"|"vazio", actor: Actor|null}}
 */
export function donoDaBarra() {
  if (!game.user?.isGM) {
    const personagem = game.user?.character ?? null;
    return personagem ? { tipo: "ator", actor: personagem } : { tipo: "usuario", actor: null };
  }
  const token = canvas?.ready ? canvas.tokens?.controlled?.at(-1) : null;
  return token?.actor ? { tipo: "ator", actor: token.actor } : { tipo: "vazio", actor: null };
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
  #dono = { tipo: "vazio", actor: null };

  /** Espaços da página mostrada. */
  #espacos = [];

  /** Espaço de onde saiu a macro que está sendo arrastada. */
  #origem;

  /** Espaço destacado como alvo do arrastar. */
  #alvo;

  /** Macro nova aberta por um clique num espaço vazio, à espera de ser criada. */
  #pendente = null;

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
    this.#espacos = context.slots;

    const heroi = dono.actor;
    context.vazio = dono.tipo === "vazio";
    context.hero = heroi ? { name: heroi.name, img: heroi.img } : null;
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

    // Clique num espaço com macro: o quadrinho dá um "pop" com linhas de ação.
    for (const slot of this.element.querySelectorAll(".slot")) {
      slot.addEventListener("click", () => {
        if (!slot.classList.contains("full")) return;
        slot.classList.remove("is-fired");
        void slot.offsetWidth;
        slot.classList.add("is-fired");
      });
      slot.addEventListener("animationend", ev => {
        if (ev.animationName === "mm3hb-pop") slot.classList.remove("is-fired");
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
  async atribuir(macro, slot, { fromSlot, actor } = {}) {
    actor ??= this.#dono.actor;
    if (!actor) {
      if (this.#dono.tipo === "usuario") return game.user.assignHotbarMacro(macro, slot, { fromSlot });
      return ui.notifications.warn("MM3.HOTBAR.PickToken", { localize: true });
    }
    const ids = barraDoAtor(actor);
    if (Number.isNumeric(slot)) slot = Number(slot);
    else slot = ids.findIndex(id => !id) + 1;
    if (!slot) return ui.notifications.warn("MM3.HOTBAR.Full", { localize: true });

    const atual = ids[slot - 1];
    ids[slot - 1] = macro?.id ?? null;
    if (Number.isNumeric(fromSlot) && (Number(fromSlot) !== slot) && ids[Number(fromSlot) - 1]) {
      ids[Number(fromSlot) - 1] = atual ?? null;
    }
    if (macro) await this.#compartilhar(macro, actor);
    await actor.setFlag(SYSTEM, FLAG, ids);
    if (actor === this.#dono.actor) this.render();
  }

  /**
   * Macro que o mestre põe na barra de um personagem de jogador: os donos do personagem
   * passam a ver (e editar) a macro, senão o espaço fica vazio para eles.
   */
  async #compartilhar(macro, actor) {
    if (!game.user.isGM || !macro.isOwner) return;
    const OWNER = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
    const ownership = {};
    for (const user of game.users) {
      if (user.isGM || !actor.testUserPermission(user, "OWNER")) continue;
      if (!macro.testUserPermission(user, "OWNER")) ownership[user.id] = OWNER;
    }
    if (!foundry.utils.isEmpty(ownership)) await macro.update({ ownership });
  }

  /** Macro criada depois de um clique num espaço vazio: vai para aquele espaço. */
  aoCriarMacro(macro, userId) {
    const pendente = this.#pendente;
    if (!pendente || (userId !== game.user.id) || (Date.now() > pendente.ate)) return;
    this.#pendente = null;
    this.atribuir(macro, pendente.slot, { actor: pendente.actor });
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

  /** Redesenha se o dono da barra mudou; senão basta repintar. */
  atualizarHeroi() {
    if (!this.rendered) return;
    const dono = donoDaBarra();
    if ((dono.tipo !== this.#dono.tipo) || (dono.actor !== this.#dono.actor)) this.render();
    else this.aplicarCor();
  }

  /**
   * @override
   * Os botões de som e de trava trocam o ícone de dentro e o estado, sem as classes de
   * ícone no próprio botão (que é como a barra do Foundry faz).
   */
  _updateToggles() {
    const estados = {
      mute: {
        on: game.audio.globalMute,
        icon: ["fa-volume-xmark", "fa-volume"],
        tooltip: ["HOTBAR.ACTIONS.Unmute", "HOTBAR.ACTIONS.Mute"]
      },
      lock: {
        on: this.locked,
        icon: ["fa-lock", "fa-lock-open"],
        tooltip: ["HOTBAR.ACTIONS.Unlock", "HOTBAR.ACTIONS.Lock"]
      }
    };
    for (const [action, estado] of Object.entries(estados)) {
      const button = this.element?.querySelector(`button[data-action="${action}"]`);
      if (!button) continue;
      const i = estado.on ? 0 : 1;
      const icone = button.querySelector("i");
      icone?.classList.remove(...estado.icon);
      icone?.classList.add(estado.icon[i]);
      button.classList.toggle("active", estado.on);
      button.dataset.tooltip = estado.tooltip[i];
      button.setAttribute("aria-label", game.i18n.localize(estado.tooltip[i]));
    }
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
    this.#pendente = { slot, actor: dono.actor, ate: Date.now() + (15 * 60 * 1000) };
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
    else await sheet.render(true);
  }
}

/** Liga a barra nova e os ganchos que mantêm o dono, a cor e as macros em dia. Chamar no init. */
export function registrarHotbar() {
  CONFIG.ui.hotbar = MM3Hotbar;

  const atualizar = foundry.utils.debounce(() => ui.hotbar?.atualizarHeroi?.(), 60);

  Hooks.on("controlToken", atualizar);
  Hooks.on("canvasReady", atualizar);
  Hooks.on("createMacro", (macro, options, userId) => ui.hotbar?.aoCriarMacro?.(macro, userId));

  Hooks.on("updateUser", (user, changes) => {
    if (user.isSelf && ("character" in changes)) atualizar();
  });

  // Barra, retrato, nome ou cor do personagem mudaram (também por outro usuário).
  Hooks.on("updateActor", (actor, changes) => {
    if (!ui.hotbar?.heroi || (actor !== ui.hotbar.heroi)) return;
    const flags = changes.flags?.[SYSTEM] ?? {};
    const mudou = k => (k in flags) || (`-=${k}` in flags);
    if (("img" in changes) || ("name" in changes) || mudou(FLAG)) ui.hotbar.render();
    else if (mudou("accent")) ui.hotbar.aplicarCor();
  });
}
