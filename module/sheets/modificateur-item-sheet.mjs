import { MM3ItemSheet } from "./base-item-sheet.mjs";

/**
 * @extends {MM3ItemSheet}
 */
export class ModificateurItemSheet extends MM3ItemSheet {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["modificateur"],
    position: {width: 520, height: 480},
  };

  /** @inheritDoc */
  static PARTS = {
    ficha: {
      template: "systems/mutants-and-masterminds-3e/templates/modificateur-item-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollable: [".sheet-body"],
    },
  };

  /* -------------------------------------------- */

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    const html = $(this.form);

    html.find('div.cout a.btn').click(async ev => {
      this._setCostType('system.cout', $(ev.currentTarget).data('type'));
    });
  }
}
