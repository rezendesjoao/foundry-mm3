import {
  loadEffectsContext,
  loadEffectsHTML,
  loadEffectsClose
} from "../helpers/common.mjs";

import { MM3ItemSheet } from "./base-item-sheet.mjs";

/**
 * @extends {MM3ItemSheet}
 */
export class TalentItemSheet extends MM3ItemSheet {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["talent"],
    position: {width: 560, height: 520},
  };

  /** @inheritDoc */
  static PARTS = {
    ficha: {
      template: "systems/mutants-and-masterminds-3e/templates/talent-item-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollable: [".sheet-body"],
    },
  };

  /** @inheritDoc */
  static ABAS = [{navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "talent"}];

  /* -------------------------------------------- */

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    loadEffectsContext(context);

    return context;
  }

  /* -------------------------------------------- */

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    const html = $(this.form);

    loadEffectsHTML(html, this.item, true, true);

    html.find('div.talent a.btn').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');
      const value = target.data('value') ? false : true;

      this.item.update({[`system.${type}`]:value});
    });
  }

  /** @inheritDoc Ao fechar, o que ficou digitado nos modificadores é gravado. */
  async _preClose(options) {
    if ( (options.submit !== false) && this.isEditable ) await loadEffectsClose(this.item);
    await super._preClose(options);
  }
}
