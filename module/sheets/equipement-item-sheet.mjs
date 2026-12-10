import { MM3ItemSheet } from "./base-item-sheet.mjs";

/**
 * @extends {MM3ItemSheet}
 */
export class EquipementItemSheet extends MM3ItemSheet {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["equipement"],
    position: {width: 520, height: 440},
  };

  /** @inheritDoc */
  static PARTS = {
    ficha: {
      template: "systems/mutants-and-masterminds-3e/templates/equipement-item-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollable: [".sheet-body"],
    },
  };
}
