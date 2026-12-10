import {
  loadEffectsContext,
  loadEffectsHTML,
  loadEffectsClose
} from "../helpers/common.mjs";

import { sheetClasses } from "../helpers/ui.mjs";
import { MM3ItemSheet } from "./base-item-sheet.mjs";

/**
 * @extends {MM3ItemSheet}
 */
export class TalentItemSheet extends MM3ItemSheet {

  /** @inheritdoc */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: sheetClasses(["mm3", "sheet", "item", "talent"]),
      template: "systems/mutants-and-masterminds-3e/templates/talent-item-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollY: [".sheet-body"],
      width: 560,
      height: 520,
      tabs: [{navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "talent"}],
      dragDrop: [{dragSelector: ".draggable", dropSelector: null}],
    });
  }

  /* -------------------------------------------- */

  /** @inheritdoc */
  getData() {
    const context = super.getData();

    loadEffectsContext(context);

    return context;
  }

  /* -------------------------------------------- */

  /** @inheritdoc */
  activateListeners(html) {
    super.activateListeners(html);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    loadEffectsHTML(html, this.item, true, true);

    html.find('div.talent a.btn').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');
      const value = target.data('value') ? false : true;

      this.item.update({[`system.${type}`]:value});
    });
  }

  /** @inheritdoc */
  async close(options={}) {
    loadEffectsClose(this.item);

    await super.close(options);
    delete this.object.apps?.[this.appId];
  }
}
