/**
 * Condição posta ou tirada de um token, mostrada no canvas no lugar do texto "+(Tonto)"
 * que o Foundry faz subir (ActiveEffect#_displayScrollingStatus). Adaptado do Eternia.
 *
 * - Posta: o ícone aparece sobre o token num medalhão escuro com anel na cor da gravidade
 *   (laranja, vermelho, vinho, roxo ou azul), dá uma volta e encolhe até o seu lugar entre
 *   os ícones do token. O ícone do próprio token fica escondido até o medalhão pousar
 *   (canvas/token.mjs), e um anel pisca ali. Efeito sem ícone no token afunda no meio dele.
 * - Tirada: o ícone sai do lugar crescendo, girando e sumindo para cima.
 *
 * Cada cliente toca no próprio canvas, para os tokens que vê. Com "reduzir movimento" no
 * sistema operacional é só um anel piscando; no modo de desempenho Baixo do Foundry e com a
 * opção do cliente desligada, volta o texto do Foundry.
 */

import { grupoDasCondicoes } from "../helpers/condicoes.mjs";

const SYSTEM = "mutants-and-masterminds-3e";

/** Anel de um efeito que não é condição (poder ligado, por exemplo): amarelo de herói. */
const ANEL_PADRAO = 0xffc21a;
/** O medalhão é desenhado com este diâmetro e redimensionado. */
const BASE = 100;
/** Intervalo entre medalhões do mesmo token (uma condição que traz outras junto). */
const INTERVALO = 140;

/** Ícones a caminho de um token: escondidos lá até pousarem (token → src → quantos voando). */
const pousando = new WeakMap();
/** Quando o próximo medalhão de cada token pode sair. */
const fila = new WeakMap();

const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));
const reduzirMovimento = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const animar = (atributos, opcoes) => foundry.canvas.animation.CanvasAnimation.animate(atributos, opcoes);

/** Modo de desempenho Baixo do canvas. */
function desempenhoBaixo() {
  const modos = CONST.CANVAS_PERFORMANCE_MODES;
  return (canvas?.performance?.mode ?? modos.HIGH) <= modos.LOW;
}

/** A animação substitui o texto do Foundry neste cliente? */
export function animaCondicoes() {
  try { return game.settings.get(SYSTEM, "statusAnimation") !== false; }
  catch (e) { return true; }
}

/** Põe na camada de interface, acima dos tokens, onde o texto do Foundry iria. */
function sobreOsTokens(objeto) {
  objeto.zIndex = CONFIG.Canvas.groups.interface?.zIndexScrollingText ?? 1100;
  objeto.eventMode = "none";
  return canvas.interface.addChild(objeto);
}

/**
 * Esconde os ícones de um token que ainda estão voando (chamado por Token#_refreshEffects).
 * @param {Token} token
 */
export function esconderPousando(token) {
  const voando = pousando.get(token);
  for (const icone of token.effects?.children ?? []) {
    if (icone.mm3Src) icone.renderable = !voando?.get(icone.mm3Src);
  }
}

/** Marca um ícone como voando para o token (+1) ou pousado (-1). */
function marcar(token, src, delta) {
  const voando = pousando.get(token) ?? new Map();
  const n = Math.max(0, (voando.get(src) ?? 0) + delta);
  if (n) voando.set(src, n);
  else voando.delete(src);
  pousando.set(token, voando);
  if (!token.destroyed) token.renderFlags.set({ refreshEffects: true });
}

/** Cor do anel: a do grupo da primeira condição do efeito. */
function anelDe(efeito) {
  return grupoDasCondicoes(efeito.statuses)?.anel ?? ANEL_PADRAO;
}

/**
 * Lugar do ícone do efeito no token, depois de desenhado e posicionado: centro e tamanho
 * em coordenadas do canvas, ou null.
 */
function lugarDoIcone(token, src) {
  const icone = token.effects?.children.find(c => c.mm3Src === src);
  if (!icone || icone.destroyed) return null;
  const sobreposto = icone === token.effects.overlay;
  const { width, height } = token.document.getSize();
  const tamanho = sobreposto ? Math.min(width, height) * 0.6 : 20 * canvas.dimensions.uiScale;
  // Ainda não posicionado: está com o tamanho da imagem
  if (Math.abs(icone.width - tamanho) > 0.5) return null;
  return {
    x: token.x + (sobreposto ? icone.x : icone.x + (tamanho / 2)),
    y: token.y + (sobreposto ? icone.y : icone.y + (tamanho / 2)),
    tamanho
  };
}

/** Medalhão: o ícone sobre um disco escuro com anel, desenhado em BASE e redimensionado. */
function medalhao(textura, cor) {
  const m = new PIXI.Container();
  const disco = new PIXI.Graphics();
  disco.beginFill(0x17140f, 0.7).drawCircle(0, 0, BASE / 2).endFill();
  disco.lineStyle(6, cor, 1).drawCircle(0, 0, (BASE / 2) - 3);
  disco.lineStyle(2, 0xfbf6ea, 0.6).drawCircle(0, 0, (BASE / 2) - 8);
  const icone = new PIXI.Sprite(textura);
  icone.anchor.set(0.5);
  icone.width = icone.height = BASE * 0.64;
  m.addChild(disco, icone);
  return m;
}

/** Anel que abre e some onde algo pousa ou sai. */
async function piscar(x, y, raio, cor) {
  const anel = new PIXI.Graphics();
  anel.lineStyle(3, cor, 1).drawCircle(0, 0, BASE / 2);
  anel.position.set(x, y);
  anel.scale.set((raio * 2) / BASE);
  sobreOsTokens(anel);
  try {
    await animar([
      { parent: anel.scale, attribute: "x", to: anel.scale.x * 1.9 },
      { parent: anel.scale, attribute: "y", to: anel.scale.y * 1.9 },
      { parent: anel, attribute: "alpha", from: 0.9, to: 0 }
    ], { duration: 380, easing: "easeOutCircle" });
  }
  finally {
    anel.destroy();
  }
}

/** Espera a vez do token, para medalhões que chegam juntos saírem um depois do outro. */
async function suaVez(token) {
  const agora = performance.now();
  const livre = Math.max(agora, fila.get(token) ?? 0);
  fila.set(token, livre + INTERVALO);
  if (livre > agora) await esperar(livre - agora);
}

/** O ícone aparece sobre o token, dá uma volta e encolhe até o seu lugar. */
async function chegar(token, efeito) {
  const src = efeito.img;
  const cor = anelDe(efeito);
  let pousou = false;
  const pousar = () => {
    if (!pousou) marcar(token, src, -1);
    pousou = true;
  };
  marcar(token, src, 1);
  try {
    const textura = await foundry.canvas.loadTexture(src, { fallback: "icons/svg/hazard.svg" });
    // O token redesenha os ícones depois da mudança: espera este (efeito sem ícone não tem)
    let lugar = null;
    for (let i = 0; (i < 20) && !lugar && !token.destroyed; i++) {
      await esperar(25);
      lugar = lugarDoIcone(token, src);
    }
    await suaVez(token);
    if (token.destroyed || !canvas.ready) return;
    const centro = token.center;
    const grande = Math.min(token.w, token.h) * 0.92;
    const alvo = lugar ?? { x: centro.x, y: centro.y, tamanho: grande * 0.18 };
    if (reduzirMovimento()) {
      pousar();
      return piscar(alvo.x, alvo.y, alvo.tamanho / 2, cor);
    }
    const m = medalhao(textura, cor);
    m.position.set(centro.x, centro.y);
    m.scale.set((grande * 0.7) / BASE);
    m.alpha = 0;
    m.rotation = -0.7;
    sobreOsTokens(m);
    try {
      piscar(centro.x, centro.y, grande / 2, cor);
      // Aparece sobre o token, um pouco maior do que pousa
      await animar([
        { parent: m, attribute: "alpha", to: 1 },
        { parent: m.scale, attribute: "x", to: grande / BASE },
        { parent: m.scale, attribute: "y", to: grande / BASE },
        { parent: m, attribute: "rotation", to: 0 }
      ], { duration: 220, easing: "easeOutCircle" });
      // Uma volta, encolhendo até o lugar
      await animar([
        { parent: m, attribute: "x", to: alvo.x },
        { parent: m, attribute: "y", to: alvo.y },
        { parent: m.scale, attribute: "x", to: (alvo.tamanho * 1.15) / BASE },
        { parent: m.scale, attribute: "y", to: (alvo.tamanho * 1.15) / BASE },
        { parent: m, attribute: "rotation", to: Math.PI * 2 }
      ], { duration: 640, easing: "easeInOutCosine" });
      pousar();
      piscar(alvo.x, alvo.y, alvo.tamanho / 2, cor);
      await animar([{ parent: m, attribute: "alpha", to: 0 }], { duration: 140 });
    }
    finally {
      m.destroy({ children: true });
    }
  }
  finally {
    pousar();
  }
}

/** O ícone sai do lugar crescendo, girando e sumindo para cima. */
async function sair(token, efeito) {
  const src = efeito.img;
  const cor = anelDe(efeito);
  // O lugar antes de o token redesenhar os ícones
  const lugar = lugarDoIcone(token, src)
    ?? { x: token.center.x, y: token.center.y, tamanho: Math.min(token.w, token.h) * 0.2 };
  if (reduzirMovimento()) return piscar(lugar.x, lugar.y, lugar.tamanho / 2, cor);
  const textura = await foundry.canvas.loadTexture(src, { fallback: "icons/svg/hazard.svg" });
  if (token.destroyed || !canvas.ready) return;
  const m = medalhao(textura, cor);
  m.position.set(lugar.x, lugar.y);
  m.scale.set((lugar.tamanho * 1.15) / BASE);
  sobreOsTokens(m);
  try {
    const fim = (Math.min(token.w, token.h) * 0.5) / BASE;
    await animar([
      { parent: m, attribute: "y", to: lugar.y - (token.h * 0.45) },
      { parent: m.scale, attribute: "x", to: fim },
      { parent: m.scale, attribute: "y", to: fim },
      { parent: m, attribute: "rotation", to: -Math.PI },
      { parent: m, attribute: "alpha", from: 1, to: 0 }
    ], { duration: 620, easing: "easeOutCircle" });
  }
  finally {
    m.destroy({ children: true });
  }
}

/**
 * Toca a animação de um efeito posto (ou tirado) em cada token do ator que este cliente vê.
 * @param {ActiveEffect} efeito
 * @param {boolean} ligado   Posto (true) ou tirado
 * @returns {boolean}  Se tocou (sem ícone, sem canvas ou em desempenho baixo, fica o texto)
 */
export function animarCondicao(efeito, ligado) {
  if (!canvas?.ready || !efeito.img || desempenhoBaixo()) return false;
  const ator = efeito.target;
  for (const token of ator?.getActiveTokens?.(true) ?? []) {
    if (!token.visible || token.document.isSecret) continue;
    (ligado ? chegar(token, efeito) : sair(token, efeito))
      .catch(err => console.warn("mm3 | Animação de condição", err));
  }
  return true;
}
