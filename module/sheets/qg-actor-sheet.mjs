import { sheetClasses, localizedList } from "../helpers/ui.mjs";
import { MM3ActorSheet } from "./base-actor-sheet.mjs";

/**
 * @extends {MM3ActorSheet}
 */
export class QGActorSheet extends MM3ActorSheet {

  static LIMITED_TEMPLATE = "systems/mutants-and-masterminds-3e/templates/limited-qg-sheet.html";

  static REJECTED_ITEM_TYPES = ["modificateur", "equipement", "talent", "quirk"];

  /** @inheritdoc */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: sheetClasses(["mm3", "sheet", "actor", "qg"]),
      template: "systems/mutants-and-masterminds-3e/templates/qg-actor-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollY: [".sheet-body", ".hx-side"],
      width: 980,
      height: 780,
      tabs: [{navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "details"}],
      dragDrop: [{dragSelector: ".draggable, .item[data-item-id], .reorder", dropSelector: null}],
    });
  }

  /* -------------------------------------------- */

  /** @inheritdoc */
  getData() {
    const context = super.getData();

    context.systemData.listQGTailles = localizedList(CONFIG.MM3.qgtailles);

    return context;
  }
}
