import { sheetClasses } from "../helpers/ui.mjs";
import { MM3ItemSheet } from "./base-item-sheet.mjs";

/**
 * @extends {MM3ItemSheet}
 */
export class EquipementItemSheet extends MM3ItemSheet {

  /** @inheritdoc */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: sheetClasses(["mm3", "sheet", "item", "equipement"]),
      template: "systems/mutants-and-masterminds-3e/templates/equipement-item-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollY: [".sheet-body"],
      width: 520,
      height: 440,
      tabs: [],
      dragDrop: [{dragSelector: ".draggable", dropSelector: null}],
    });
  }
}
