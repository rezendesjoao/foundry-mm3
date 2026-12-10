import { accessibility } from "../helpers/common.mjs";
import { initFolds, captureFocus, restoreFocus } from "../helpers/ui.mjs";
import { readModes, activateModes } from "../helpers/hero.mjs";

const { ItemSheet } = foundry.appv1.sheets;

/**
 * Base das fichas de item: dados comuns, aparência e seções recolhíveis.
 * @extends {ItemSheet}
 */
export class MM3ItemSheet extends ItemSheet {

  /** @inheritdoc O campo em que o cursor estava continua com o foco depois de redesenhar. */
  async _render(force, options) {
    const focus = captureFocus(this);
    await super._render(force, options);
    restoreFocus(this, focus);
  }

  /** @inheritdoc */
  getData() {
    const context = super.getData();

    context.systemData = context.data.system;
    context.hx = readModes(this.item, this.isEditable, {alwaysEdit: true});

    return context;
  }

  /** @inheritdoc */
  activateListeners(html) {
    super.activateListeners(html);

    initFolds(this, html);
    accessibility(this.item, html);
    activateModes(html, this.item);
  }

  /**
   * Alterna o tipo de custo de um extra/falha: por graduação ou fixo (nunca os dois).
   * @param {string} path   Caminho do objeto `cout` (ex.: "system.cout" ou "system.extras.1.data.cout").
   * @param {string} type   "rang" ou "fixe".
   */
  _setCostType(path, type) {
    const fixe = type === 'fixe';

    return this.item.update({
      [`${path}.fixe`]:fixe,
      [`${path}.rang`]:!fixe,
    });
  }
}
