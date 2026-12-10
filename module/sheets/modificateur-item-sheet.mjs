import { sheetClasses } from "../helpers/ui.mjs";
import { MM3ItemSheet } from "./base-item-sheet.mjs";

/**
 * @extends {MM3ItemSheet}
 */
export class ModificateurItemSheet extends MM3ItemSheet {

  /** @inheritdoc */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: sheetClasses(["mm3", "sheet", "item", "modificateur"]),
      template: "systems/mutants-and-masterminds-3e/templates/modificateur-item-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollY: [".sheet-body"],
      width: 520,
      height: 480,
      tabs: [],
      dragDrop: [{dragSelector: ".draggable", dropSelector: null}],
    });
  }

  /* -------------------------------------------- */

  /** @inheritdoc */
  activateListeners(html) {
    super.activateListeners(html);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    html.find('div.cout a.btn').click(async ev => {
      this._setCostType('system.cout', $(ev.currentTarget).data('type'));
    });
  }
}
