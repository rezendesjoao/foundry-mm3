/**
 * Diálogos do sistema: a DialogV2 do Foundry com a moldura e a marcação que a folha de estilos conhece
 * (`.dialog-content` e `.dialog-buttons`, botões `button.dialog-button.<ação>`).
 *
 * Uso, como na DialogV2:
 *   const sim = await DialogoMM3.wait({
 *     window: { title }, classes: ["mm3-dialog-quirk"], position: { width: 440 },
 *     content: DialogoMM3.conteudo(html),
 *     buttons: [{ action: "yes", label, icon: "fa-solid fa-check", default: true, callback: () => true },
 *               { action: "no", label, icon: "fa-solid fa-xmark", callback: () => false }],
 *     render: (event, dialog) => applyAppearance(dialog.element, actor),
 *   });
 * Fechar a janela sem escolher resolve `null`. O `callback` de um botão não deve devolver `null` nem
 * `undefined`: nesse caso a DialogV2 devolve o nome da ação.
 *
 * Opção a mais: `classeDialog: false` tira da janela a classe `dialog`. O editor de ataque e as importações
 * nunca a tiveram, e os estilos dos diálogos comuns não valem para eles.
 */

import { CLASSES_DA_JANELA, montarBarra, montarAlca } from "./janela.mjs";

const { DialogV2 } = foundry.applications.api;

export class DialogoMM3 extends DialogV2 {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: CLASSES_DA_JANELA,
    window: { minimizable: true },
  };

  /**
   * Conteúdo pronto para a opção `content`. Entregue assim, o HTML não passa pela limpeza que o Foundry
   * faz em texto solto (ela tiraria atributos que os diálogos usam); texto vindo de fora já chega escapado.
   * @param {string} html
   * @returns {HTMLDivElement}
   */
  static conteudo(html) {
    const div = document.createElement("div");

    div.innerHTML = html;
    return div;
  }

  /**
   * Confirmação de sim ou não. Resolve `true`, `false` ou `null` (janela fechada).
   * @param {object} config   Opções da DialogV2 (window.title, content, classes, render…).
   */
  static async confirmar(config = {}) {
    return this.wait({
      position: { width: 400 },
      buttons: [
        { action: "yes", label: "COMMON.Yes", icon: "fa-solid fa-check", default: true, callback: () => true },
        { action: "no", label: "COMMON.No", icon: "fa-solid fa-xmark", callback: () => false },
      ],
      ...config,
    });
  }

  /** A altura automática já virou altura fixa? */
  #alturaFixada = false;

  /** @inheritDoc */
  _initializeApplicationOptions(options) {
    options = super._initializeApplicationOptions(options);

    if (options.classeDialog === false) options.classes = options.classes.filter(c => c !== "dialog");

    return options;
  }

  /**
   * @inheritDoc
   * O foco vai para o botão principal sem rolar o conteúdo (um diálogo comprido abre no começo); sem botão
   * principal, nada fica em foco.
   */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);

    const principal = this.element.querySelector(".dialog-buttons button.default");

    if (principal) principal.focus({ preventScroll: true });
    else if (this.element.contains(document.activeElement)) document.activeElement.blur();
  }

  /* -------------------------------------------- */

  /**
   * @inheritDoc
   * Diálogo de altura automática: fica com a altura que o conteúdo pede mais 1 px, e fixa, como ficavam as
   * janelas antigas (a conta do Foundry somava esse 1). Sem isso os diálogos encolheriam 1 px. Quem abre
   * centralizado é centralizado já com essa altura.
   */
  _onPosition(position) {
    super._onPosition(position);

    if (this.#alturaFixada || (position.height !== "auto") || !this.element?.isConnected) return;

    this.#alturaFixada = true;

    const height = this.element.offsetHeight + 1;
    const centralizado = this.options.position.top === undefined;
    const sobra = this.element.ownerDocument.documentElement.clientHeight - height;

    this.setPosition(centralizado ? { height, top: Math.max(sobra, 0) / 2 } : { height });
  }

  /** @inheritDoc */
  async _renderFrame(options) {
    const moldura = await super._renderFrame(options);

    montarBarra(moldura);
    montarAlca(moldura);

    return moldura;
  }

  /** @override */
  async _renderHTML(_context, _options) {
    const form = document.createElement("form");

    form.className = "dialog-form";
    form.autocomplete = "off";
    form.innerHTML = `<div class="dialog-content">${this.options.content}</div><div class="dialog-buttons">${this._renderButtons()}</div>`;
    form.addEventListener("submit", event => this._onSubmit(event.submitter, event));

    return form;
  }

  /** @override O botão marcado como `default` é o principal: recebe o foco (em _onFirstRender) e é o que o Enter aciona. */
  _renderButtons() {
    return Object.values(this.options.buttons).map(config => {
      const { action, label, icon, class: classes = "", disabled, tooltip } = config;
      const principal = Boolean(config.default);
      const button = document.createElement("button");

      button.type = config.type ?? (principal ? "submit" : "button");
      button.className = ["dialog-button", action, principal ? "default bright" : "", classes].filter(Boolean).join(" ");
      button.dataset.button = action;
      button.dataset.action = action;
      button.disabled = Boolean(disabled);

      if (tooltip) {
        button.dataset.tooltip = "";
        button.ariaLabel = game.i18n.localize(tooltip);
      }

      if (icon) {
        const i = document.createElement("i");

        i.className = icon;
        button.append(i);
      }
      button.append(game.i18n.localize(label));

      return button.outerHTML;
    }).join("");
  }

  /** @inheritDoc */
  async _onSubmit(target, event) {
    // Enter num campo de um diálogo sem botão principal não escolhe nada.
    target ??= this.element.querySelector(".dialog-buttons button.default");
    if (!target) {
      event.preventDefault();
      return this;
    }

    return super._onSubmit(target, event);
  }
}
