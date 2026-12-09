/**
 * Token do sistema: cada ícone de condição guarda de que imagem veio, para a animação
 * (canvas/animacao-condicoes.mjs) esconder o ícone que ainda está voando até o token.
 */

import { esconderPousando } from "./animacao-condicoes.mjs";

export class MM3Token extends foundry.canvas.placeables.Token {

  /** @override */
  async _drawEffect(src, tint) {
    const icone = await super._drawEffect(src, tint);
    if (icone) icone.mm3Src = src;
    return icone;
  }

  /** @override */
  _refreshEffects() {
    super._refreshEffects();
    esconderPousando(this);
  }
}
