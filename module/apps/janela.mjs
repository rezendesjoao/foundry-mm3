/**
 * Janelas do sistema na ApplicationV2.
 *
 * A folha de estilos parte de `.mm3.window-app` e do formato das janelas antigas: barra de título com
 * botões de texto, formulário dentro do conteúdo, alça de redimensionar com ícone. As janelas novas
 * montam essa mesma moldura em vez de trocar o visual: `montarBarra` e `montarAlca` servem a fichas e
 * diálogos, e `FichaMM3` junta o que toda ficha de documento faz (contexto, abas, arrastar e soltar,
 * foco, envio do formulário).
 */

const { Tabs, DragDrop } = foundry.applications.ux;

/** Classes de toda janela do sistema: a raiz da folha de estilos e o tema claro (o escuro fica desligado). */
export const CLASSES_DA_JANELA = ["mm3", "window-app", "themed", "theme-light"];

const FECHAR = { classe: "close", icone: "fa-solid fa-xmark", rotulo: "APPLICATION.ACTIONS.Close", acao: "close" };

/* -------------------------------------------- */
/*  Moldura                                     */
/* -------------------------------------------- */

/**
 * Um botão da barra de título com ícone e texto.
 * `acao` é atendida pela própria janela (data-action); `aoClicar`, por quem acrescentou o botão.
 * A classe `header-control` é a dos controles da barra no Foundry: apertar o mouse num deles não começa a
 * arrastar a janela (senão um clique com a mão um pouco trêmula viraria arrasto e o botão não agiria).
 */
function criarBotao({ classe = "", icone = "", rotulo = "", acao = "", aoClicar = null }) {
  const botao = document.createElement("a");
  const icon = document.createElement("i");

  botao.className = `header-button header-control control ${classe}`.trim();
  icon.className = icone;
  botao.append(icon, game.i18n.localize(rotulo));

  if (typeof aoClicar === "function") {
    botao.addEventListener("click", ev => {
      ev.preventDefault();
      aoClicar(ev);
    });
  }
  else if (acao) botao.dataset.action = acao;

  return botao;
}

/**
 * Põe na barra de título os botões de texto (os pedidos e o de fechar). Os botões de ícone do Foundry
 * continuam na moldura, escondidos pela folha de estilos: a janela ainda os procura.
 * @param {HTMLElement} moldura
 * @param {object[]} [botoes]   Cada um: {classe, icone, rotulo, acao, aoClicar}.
 */
export function montarBarra(moldura, botoes = []) {
  const barra = moldura.querySelector(":scope > .window-header");
  if (!barra) return;

  for (const botao of [...botoes, FECHAR]) barra.append(criarBotao(botao));
}

/** A alça de redimensionar ganha o ícone e a classe que a folha de estilos conhece. */
export function montarAlca(moldura) {
  const alca = moldura.querySelector(":scope > .window-resize-handle");
  if (!alca) return;

  const icon = document.createElement("i");

  icon.className = "fa-solid fa-left-right fa-rotate-by";
  icon.inert = true;
  alca.classList.add("window-resizable-handle");
  alca.append(icon);
}

/** Elo do título que copia o UUID do documento (clique) ou o id (botão direito). */
function criarElo() {
  const elo = document.createElement("a");

  // Apertar o mouse no elo não começa a arrastar a janela (ele fica dentro do título, que arrasta).
  elo.addEventListener("pointerdown", ev => ev.stopPropagation());

  elo.className = "document-id-link";
  elo.dataset.action = "copyUuid";
  elo.dataset.tooltip = "";
  elo.dataset.tooltipDirection = "UP";
  elo.ariaLabel = game.i18n.localize("APPLICATION.ACTIONS.CopyUuid");
  elo.innerHTML = '<i class="fa-solid fa-passport"></i>';

  return elo;
}

/* -------------------------------------------- */
/*  Foco do teclado                             */
/* -------------------------------------------- */

/** O foco chegou ao campo pelo teclado (Tab) ou pelo mouse? Decide se o valor volta selecionado. */
let focoPorTeclado = false;

if (typeof document !== "undefined") {
  document.addEventListener("keydown", ev => { if (ev.key === "Tab") focoPorTeclado = true; }, true);
  document.addEventListener("pointerdown", () => { focoPorTeclado = false; }, true);
}

/**
 * As fichas são redesenhadas inteiras a cada valor alterado, e o campo em que o cursor estava
 * deixava de existir: quem preenchia com Tab tinha de clicar de novo a cada campo.
 * captureFocus (antes de desenhar) e restoreFocus (depois) devolvem o foco ao mesmo campo, com o
 * cursor onde estava e com o que já tinha sido digitado nele.
 * @returns {{name: string, valor: string, inicio: number|null, fim: number|null, teclado: boolean}|null}
 */
function captureFocus(app) {
  const root = app?.element;
  const el = document.activeElement;
  if (!root || !el || !root.contains(el) || !el.matches?.("input, select, textarea")) return null;

  const name = el.getAttribute("name");
  if (!name) return null;

  let inicio = null;
  let fim = null;
  // Campos numéricos não informam a seleção (o navegador lança ou devolve null).
  try { inicio = el.selectionStart; fim = el.selectionEnd; } catch (e) { /* sem seleção */ }

  return { name, valor: el.value, inicio, fim, teclado: focoPorTeclado };
}

function restoreFocus(app, state) {
  if (!state) return;

  const el = app?.element?.querySelector(`[name="${CSS.escape(state.name)}"]`);
  if (!el || el.disabled || (el.offsetParent === null)) return;

  el.focus({ preventScroll: true });

  if (!el.matches('input[type="text"], input[type="number"], input:not([type]), textarea')) return;

  // O que a pessoa já tinha digitado neste campo antes de a ficha redesenhar volta e é gravado
  // (o redesenho veio da mudança de outro campo e trazia o valor antigo deste).
  if (typeof state.valor === "string" && el.value !== state.valor) {
    el.value = state.valor;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // Pelo Tab o valor vem selecionado, pronto para ser trocado; pelo mouse o cursor volta para onde estava.
  try {
    if (state.teclado) el.select();
    else if (typeof state.inicio === "number") el.setSelectionRange(state.inicio, state.fim ?? state.inicio);
  } catch (e) { /* tipo de campo sem seleção */ }
}

/* -------------------------------------------- */
/*  Ficha de documento                          */
/* -------------------------------------------- */

/**
 * O que as fichas de ator e de item têm em comum. Aplicar por fora do HandlebarsApplicationMixin:
 * `class X extends FichaMM3(HandlebarsApplicationMixin(ActorSheetV2))`.
 *
 * Cada ficha declara `static PARTS = {ficha: {template, scrollable}}` e, se tiver, `static ABAS`,
 * `static ARRASTAR` e `static LIMITED_TEMPLATE`. O template continua com o `<form>` na raiz.
 */
export const FichaMM3 = Base => class extends Base {

  /** Abas, no formato do controlador `Tabs`: [{navSelector, contentSelector, initial}]. */
  static ABAS = [];

  /** O que pode ser arrastado e onde se solta (null: em qualquer ponto do conteúdo). */
  static ARRASTAR = { dragSelector: ".draggable", dropSelector: null };

  /** Template usado quando o usuário só tem permissão limitada. */
  static LIMITED_TEMPLATE = null;

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    // A moldura é um <div>: o formulário é o do template, como a folha de estilos espera.
    tag: "div",
    classes: CLASSES_DA_JANELA,
    window: { resizable: true },
    form: { handler: this.#enviar, submitOnChange: true, closeOnSubmit: false },
  };

  /** Controladores das abas: `_tabs[0].activate("pouvoirs")` troca de aba; a aba aberta fica lembrada entre os desenhos. */
  _tabs = this.constructor.ABAS.map(aba => new Tabs({ ...aba, callback: this._onChangeTab.bind(this) }));

  #arrastar = null;

  #elo = null;

  /** Campo que tinha o foco antes de a ficha ser redesenhada. */
  #foco = null;

  /* -------------------------------------------- */

  /** @override O formulário da ficha é o do template, dentro do conteúdo da janela. */
  get form() {
    return this.element?.querySelector(":scope > .window-content > form") ?? null;
  }

  /** @override O arrastar e soltar vale no conteúdo da janela (não na barra de título), com os seletores da ficha. */
  get _dragDrop() {
    this.#arrastar ??= new DragDrop.implementation({
      ...this.constructor.ARRASTAR,
      permissions: {
        dragstart: this._canDragStart.bind(this),
        drop: this._canDragDrop.bind(this),
      },
      callbacks: {
        dragstart: this._onDragStart.bind(this),
        dragover: this._onDragOver.bind(this),
        drop: this._onDrop.bind(this),
      },
    });

    return { bind: moldura => this.#arrastar.bind(moldura.querySelector(":scope > .window-content") ?? moldura) };
  }

  /** Chamado quando o usuário troca de aba. */
  _onChangeTab(event, tabs, active) {}

  /* -------------------------------------------- */
  /*  Desenho                                     */
  /* -------------------------------------------- */

  /** @inheritDoc */
  _configureRenderParts(options) {
    const partes = super._configureRenderParts(options);
    const limitado = this.constructor.LIMITED_TEMPLATE;
    const soLimitado = Boolean(limitado) && !game.user.isGM && this.document.limited;

    for (const parte of Object.values(partes)) {
      // Quem só tem permissão limitada vê a ficha reduzida.
      if (soLimitado) parte.template = limitado;

      // O formulário da parte envia como o da janela enviaria.
      parte.forms = { form: this.options.form };
    }

    return partes;
  }

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const editable = this.isEditable;

    return Object.assign(context, {
      cssClass: editable ? "editable" : "locked",
      editable,
      data: this.document.toObject(false),
      limited: this.document.limited,
      options: this.options,
      owner: this.document.isOwner,
      title: this.title,
    });
  }

  /**
   * @override Só o que a barra das fichas antigas tinha (cada um vira um botão de texto). Módulos
   * acrescentam os seus pelo gancho getHeaderControls, como em qualquer janela.
   */
  _getHeaderControls() {
    const controles = [];

    if (this.options.sheetConfig && this.isEditable && (this.document.getFlag("core", "sheetLock") !== true)) {
      controles.push({ action: "configureSheet", icon: "fa-solid fa-gear", label: "DOCUMENT.Sheet", classe: "configure-sheet" });
    }

    if (this.options.canImport) {
      controles.push({ action: "importDocument", icon: "fa-solid fa-download", label: "Import", classe: "import" });
    }

    return controles;
  }

  /** @inheritDoc */
  async _renderFrame(options) {
    const moldura = await super._renderFrame(options);
    const botoes = Array.from(this._headerControlButtons(), c => ({
      classe: c.classe ?? c.action ?? "",
      icone: c.icon,
      rotulo: c.label,
      acao: c.action,
      aoClicar: c.onClick,
    }));

    montarBarra(moldura, botoes);
    montarAlca(moldura);
    this.#elo = this.document.id ? criarElo() : null;

    return moldura;
  }

  /** @inheritDoc */
  _updateFrame(options) {
    super._updateFrame(options);

    // O título é reescrito como texto a cada mudança de nome: o elo volta para dentro dele.
    const titulo = this.window.title;

    if (this.#elo && titulo && (this.#elo.parentElement !== titulo)) titulo.append(this.#elo);
  }

  /** @inheritDoc */
  _replaceHTML(result, content, options) {
    this.#foco = { nome: content.querySelector(":focus")?.name ?? null, estado: captureFocus(this) };
    super._replaceHTML(result, content, options);
  }

  /** @inheritDoc */
  _preSyncPartState(partId, newElement, priorElement, state) {
    super._preSyncPartState(partId, newElement, priorElement, state);

    // O foco volta em _postRender, com os ouvintes da ficha já ligados.
    state.focus = undefined;
  }

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);

    const conteudo = this.element.querySelector(":scope > .window-content");

    for (const abas of this._tabs) abas.bind(conteudo);

    // Trocar a imagem: só com a ficha editável.
    if (this.isEditable) {
      for (const img of conteudo.querySelectorAll("img[data-edit]")) {
        img.addEventListener("click", ev => this.options.actions.editImage.call(this, ev, img));
      }
    }
  }

  /** @inheritDoc */
  async _postRender(context, options) {
    await super._postRender(context, options);

    const { nome = null, estado = null } = this.#foco ?? {};

    this.#foco = null;

    // O campo em que o cursor estava continua com o foco depois de redesenhar.
    const campo = nome ? this.form?.elements[nome] : null;

    if (typeof campo?.focus === "function") campo.focus();
    restoreFocus(this, estado);
  }

  /** @override Ficha só de leitura: campos e botões desligados, áreas de texto só de leitura. */
  _toggleDisabled(disabled) {
    const form = this.form;
    if (!form) return;

    for (const tag of ["INPUT", "SELECT", "TEXTAREA", "BUTTON"]) {
      for (const el of form.getElementsByTagName(tag)) {
        if (tag === "TEXTAREA") el.readOnly = disabled;
        else el.disabled = disabled;
      }
    }
  }

  /* -------------------------------------------- */
  /*  Formulário                                  */
  /* -------------------------------------------- */

  /** @inheritDoc */
  _onChangeForm(formConfig, event) {
    const alvo = event.target;

    // A ficha já saiu da tela (um editor de texto avisa a mudança ao ser removido): o fechamento já gravou.
    if (!this.element?.isConnected) return;

    // Campo de dentro de um editor de texto aberto: quem grava é o próprio editor, ao salvar.
    const editor = alvo.closest?.("prose-mirror");
    if (editor && (editor !== alvo) && editor.classList.contains("active")) return;

    // Controle deslizante com o valor escrito ao lado.
    if (alvo.type === "range") {
      const campo = alvo.parentElement?.querySelector(".range-value");

      if (campo?.tagName === "INPUT") campo.value = alvo.value;
      else if (campo) campo.innerHTML = alvo.value;
    }

    super._onChangeForm(formConfig, event);
  }

  /**
   * Os dados do formulário, com as chaves em caminho ("system.pp.base"), prontos para o update.
   * @param {FormDataExtended} formData
   * @param {object} [updateData]   Dados a mais, que valem sobre os do formulário.
   */
  _dadosDoFormulario(formData, updateData) {
    let dados = formData.object;

    if (updateData) dados = foundry.utils.flattenObject(foundry.utils.mergeObject(dados, updateData));

    return dados;
  }

  /**
   * Grava o formulário no documento.
   * @this {DocumentSheetV2}
   */
  static async #enviar(event, form, formData, options = {}) {
    if (!this.isEditable || !this.document.id) return;

    const { updateData, ...operacao } = options;

    await this.document.update(this._dadosDoFormulario(formData, updateData), operacao);
  }

  /** @inheritDoc */
  async _preClose(options) {
    await super._preClose(options);

    // O que estiver digitado e ainda não gravado vai junto ao fechar (menos quando o documento foi apagado).
    if ((options.submit === false) || !this.isEditable || !this.form) return;

    try {
      await this.submit();
    } catch (erro) {
      console.error(erro);
    }
  }
};
