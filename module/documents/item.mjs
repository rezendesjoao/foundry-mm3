import { apontarGraduacoesPara } from "../helpers/dados.mjs";

/** Ícone padrão de cada tipo de item. */
const ICONES = {
    equipement: "systems/mutants-and-masterminds-3e/assets/icons/equipement.svg",
    modificateur: "systems/mutants-and-masterminds-3e/assets/icons/modificateur.svg",
    pouvoir: "systems/mutants-and-masterminds-3e/assets/icons/pouvoir.svg",
    talent: "systems/mutants-and-masterminds-3e/assets/icons/talent.svg",
    quirk: "systems/mutants-and-masterminds-3e/assets/icons/quirk.svg",
};

/**
 * Item do sistema.
 * @extends {Item}
 */
export class MM3Item extends Item {
    /** Item novo sem imagem ganha o ícone do tipo. */
    static async create(data, options = {}) {
        if (data && !Array.isArray(data) && data.img === undefined && ICONES[data.type]) data.img = ICONES[data.type];

        return super.create(data, options);
    }

    /** @inheritdoc */
    _onCreate(data, options, userId) {
        super._onCreate(data, options, userId);

        if (userId === game.user.id) this.#acompanharGraduacoes();
    }

    /**
     * Um bônus "por graduação" guarda o id do item na chave do efeito ("...ranks.<id>"). Item copiado
     * (do diretório para a ficha, de uma ficha para outra, duplicado) nasce com id novo: as chaves
     * passam a apontar para ele, senão o bônus ficava em zero. Só o cliente que criou o item grava.
     */
    async #acompanharGraduacoes() {
        if (this.effects.size === 0) return;

        const dados = this.effects.map(e => ({
            _id: e.id,
            system: { changes: foundry.utils.deepClone(e._source.system?.changes ?? []) },
        }));

        if (apontarGraduacoesPara(dados, this.id) === 0) return;

        try {
            await this.updateEmbeddedDocuments("ActiveEffect", dados.map(d => ({ _id: d._id, "system.changes": d.system.changes })));
        } catch (erro) {
            console.error("MM3 | não foi possível religar os bônus por graduação do item copiado", erro);
        }
    }
}
