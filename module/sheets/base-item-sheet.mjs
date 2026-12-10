import { accessibility } from "../helpers/common.mjs";
import { initFolds } from "../helpers/ui.mjs";
import { readModes, activateModes } from "../helpers/hero.mjs";
import { FichaMM3 } from "../apps/janela.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

/**
 * Base das fichas de item: dados comuns, aparência e seções recolhíveis.
 * @extends {ItemSheetV2}
 */
export class MM3ItemSheet extends FichaMM3(HandlebarsApplicationMixin(ItemSheetV2)) {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["item"],
  };

  /** @override Só o nome do item. */
  get title() {
    return this.item.name;
  }

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    context.item = this.item;
    context.systemData = context.data.system;
    context.hx = readModes(this.item, this.isEditable, {alwaysEdit: true});

    return context;
  }

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);

    const html = $(this.form);

    initFolds(this, html);
    accessibility(this.item, html);
    activateModes(html, this.item);
  }

  /* -------------------------------------------- */

  /** @override Na ficha de um item só o mestre arrasta e solta, e cada ficha diz o que aceita. */
  _canDragStart(selector) {
    return game.user.isGM;
  }

  /** @override */
  _canDragDrop(selector) {
    return game.user.isGM;
  }

  /** @override */
  async _onDragStart(event) {}

  /** @override */
  async _onDrop(event) {}

  /* -------------------------------------------- */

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
