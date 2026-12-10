import { localizedList } from "../helpers/ui.mjs";
import { MM3ActorSheet } from "./base-actor-sheet.mjs";

/**
 * @extends {MM3ActorSheet}
 */
export class VehiculeActorSheet extends MM3ActorSheet {

  static LIMITED_TEMPLATE = "systems/mutants-and-masterminds-3e/templates/limited-vehicule-sheet.html";

  static REJECTED_ITEM_TYPES = ["modificateur", "equipement", "talent", "quirk"];

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["vehicule"],
    position: {width: 980, height: 780},
  };

  /** @inheritDoc */
  static PARTS = {
    ficha: {
      template: "systems/mutants-and-masterminds-3e/templates/vehicule-actor-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollable: [".sheet-body", ".hx-side"],
    },
  };

  /** @inheritDoc */
  static ABAS = [{navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "details"}];

  /* -------------------------------------------- */

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    context.systemData.listTailles = localizedList(CONFIG.MM3.tailles);

    return context;
  }
}
