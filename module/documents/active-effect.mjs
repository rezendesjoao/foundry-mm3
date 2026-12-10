/**
 * Efeito ativo do sistema.
 * - Os modificadores de um poder valem só com o poder ligado e na variante escolhida: o estado é
 *   derivado do poder a cada preparação, sem gravar nada no efeito.
 * - Condições criadas antes dos ícones novos (ou sem imagem) passam a mostrar o ícone
 *   colorido da condição, sem gravar nada no documento.
 * - Posto ou tirado, o efeito anima no token em vez do texto "+(Tonto)" do Foundry.
 */

import { iconeDaCondicao } from "../helpers/condicoes.mjs";
import { animaCondicoes, animarCondicao } from "../canvas/animacao-condicoes.mjs";

const SYS = "mutants-and-masterminds-3e";

/** Imagens antigas das condições, preenchidas no init antes da troca pelos ícones novos. */
export const IMAGENS_ANTIGAS = new Set();

/**
 * Variante de modificadores que vale num poder: a escolhida na ficha ou, se ela não existe mais
 * (foi apagada) ou nenhuma foi escolhida, a primeira da lista.
 */
export function varianteEmUso(sistemaDoPoder) {
  const chaves = Object.keys(sistemaDoPoder?.listEffectsVariantes ?? {});
  const escolhida = sistemaDoPoder?.effectsVarianteSelected ?? "";

  return chaves.includes(escolhida) ? escolhida : (chaves[0] ?? "");
}

export class MM3ActiveEffect extends foundry.documents.ActiveEffect {

  /** @override */
  prepareBaseData() {
    super.prepareBaseData();

    // Modificador de poder: ligado só com o poder ativo e na variante em uso. O valor gravado em
    // `disabled` deixa de importar: o estado vem do poder, na hora, igual para todos os clientes.
    const item = this.parent;
    if (!(item instanceof Item) || item.type !== "pouvoir") return;

    const variante = this.flags?.[SYS]?.variante;
    if (!variante) return;

    const emUso = varianteEmUso(item.system) || variante;

    this.disabled = !(Boolean(item.system.activate) && variante === emUso);
  }

  /** @override */
  prepareDerivedData() {
    super.prepareDerivedData();
    if (this.statuses.size !== 1) return;
    const [id] = this.statuses;
    const novo = iconeDaCondicao(id);
    if (!novo) return;
    if (!this.img || IMAGENS_ANTIGAS.has(this.img)) this.img = novo;
    // Condições que o próprio sistema aplicou (falha no dano, condições combinadas)
    // nasciam sem ícone no token: condição sempre aparece.
    const MOSTRAR = CONST.ACTIVE_EFFECT_SHOW_ICON;
    if (this.showIcon === MOSTRAR.CONDITIONAL) this.showIcon = MOSTRAR.ALWAYS;
  }

  /** @override */
  _displayScrollingStatus(enabled) {
    if (!(this.statuses.size || this.system.changes.length)) return;
    if (animaCondicoes() && animarCondicao(this, enabled)) return;
    super._displayScrollingStatus(enabled);
  }
}
