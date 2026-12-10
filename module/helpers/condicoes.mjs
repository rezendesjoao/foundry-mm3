/**
 * Catálogo visual das condições: cada condição de CONFIG.statusEffects ganha um ícone
 * próprio (desenho branco sobre um quadrado na cor da gravidade, com contorno de tinta)
 * e um grupo que dá a cor do anel na animação do token.
 *
 * Arquivo só de dados, sem nada do Foundry: o gerador de ícones (tools/icones-condicoes.mjs)
 * também o importa.
 */

export const PASTA_ICONES = "systems/mutants-and-masterminds-3e/assets/conditions";

/**
 * Grupos por gravidade, na ordem do Livro Base: das que só atrapalham às que tiram o
 * personagem de cena, mais as de mente e de sentidos.
 * `cor` é o fundo do ícone; `anel` (número) é a mesma cor para o PIXI.
 */
export const GRUPOS = {
  leve:     { cor: "#ee8a10", anel: 0xee8a10 },
  grave:    { cor: "#e5252b", anel: 0xe5252b },
  fora:     { cor: "#8e1730", anel: 0xb0203c },
  morte:    { cor: "#2b2620", anel: 0x8a8070 },
  mente:    { cor: "#7444d8", anel: 0x8a5cf0 },
  sentidos: { cor: "#1f5fc9", anel: 0x3a7be8 },
};

/** Grupo de cada condição, pelo id usado em CONFIG.statusEffects. */
export const CONDICOES = {
  // Atrapalham: penalidades e lentidão
  decreased: "leve",      // Prejudicado
  dazed: "leve",          // Tonto
  slow: "leve",           // Impedido
  vulnerability: "leve",  // Vulnerável
  tired: "leve",          // Fatigado
  downgrade: "leve",      // Enfraquecido
  // Graves: perdem ações ou a defesa
  disabled: "grave",      // Desabilitado
  stun: "grave",          // Atordoado
  stuck: "grave",         // Imóvel
  defenseless: "grave",   // Indefeso
  chanceling: "grave",    // Abatido
  exhausted: "grave",     // Exausto
  invalid: "grave",       // Debilitado
  prone: "grave",         // Caído
  restrain: "grave",      // Restrito
  tied: "grave",          // Amarrado
  surprised: "grave",     // Surpreso
  // Fora de combate
  neutralized: "fora",    // Incapacitado
  paralysis: "fora",      // Paralisado
  sleep: "fora",          // Adormecido
  dying: "fora",          // Moribundo
  dead: "morte",          // Morto
  // Mente
  controlled: "mente",    // Controlado
  anulado: "mente",       // Quirk anulada
  eye: "mente",           // Compelido
  enthralled: "mente",    // Transe
  transformed: "mente",   // Transformado
  // Sentidos
  blind: "sentidos",      // Cego
  deaf: "sentidos",       // Surdo
  insensitive: "sentidos" // Desatento
};

/** Caminho do ícone novo de uma condição, ou null se ela não está no catálogo. */
export function iconeDaCondicao(id) {
  return CONDICOES[id] ? `${PASTA_ICONES}/${id}.svg` : null;
}

/** Grupo da primeira condição conhecida de uma lista de ids. */
export function grupoDasCondicoes(ids) {
  for (const id of ids ?? []) {
    const grupo = CONDICOES[id];
    if (grupo) return GRUPOS[grupo];
  }
  return null;
}
