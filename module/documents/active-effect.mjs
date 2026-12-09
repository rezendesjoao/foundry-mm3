/**
 * Efeito ativo do sistema.
 * - Condições criadas antes dos ícones novos (ou sem imagem) passam a mostrar o ícone
 *   colorido da condição, sem gravar nada no documento.
 * - Posto ou tirado, o efeito anima no token em vez do texto "+(Tonto)" do Foundry.
 */

import { iconeDaCondicao } from "../helpers/condicoes.mjs";
import { animaCondicoes, animarCondicao } from "../canvas/animacao-condicoes.mjs";

/** Imagens antigas das condições, preenchidas no init antes da troca pelos ícones novos. */
export const IMAGENS_ANTIGAS = new Set();

export class MM3ActiveEffect extends foundry.documents.ActiveEffect {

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
