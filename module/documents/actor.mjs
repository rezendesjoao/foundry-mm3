/** Ícone padrão dos atores que não são personagens. */
const ICONES = {
  qg: "systems/mutants-and-masterminds-3e/assets/icons/qg.svg",
  vehicule: "systems/mutants-and-masterminds-3e/assets/icons/vehicule.svg",
};

/**
 * Ator do sistema.
 * @extends {Actor}
 */
export class MM3Actor extends Actor {
  /** Veículo ou QG novo sem imagem ganha o ícone do tipo. */
  static async create(data, options = {}) {
    if (data && !Array.isArray(data) && data.img === undefined && ICONES[data.type]) data.img = ICONES[data.type];

    return super.create(data, options);
  }

  /** Fonte escolhida em Acessibilidade: os dois campos sempre existem para a ficha. */
  prepareDerivedData() {
    this.system.accessibility = {
      font: this.system?.accessibility?.font ?? "",
      fontOther: this.system?.accessibility?.fontOther ?? "",
    };
  }
}
