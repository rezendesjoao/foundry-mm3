/**
 * Gera os ícones das condições (assets/conditions/<id>.svg): o desenho branco de cada
 * condição sobre um quadrado arredondado na cor da gravidade, com contorno e sombra de
 * tinta, no estilo da ficha de herói.
 *
 * Os desenhos vêm de duas pastas de SVG de 512×512:
 *   E — ícones de status do sistema Eternia (game-icons.net, CC BY 3.0, e arte própria),
 *       com o fundo colorido como primeiro <path>;
 *   M — ícones antigos deste sistema (assets/icons), desenho branco sem fundo.
 *
 * Uso: node tools/icones-condicoes.mjs <pasta dos ícones do Eternia>
 * Os SVGs gerados vão para o repositório; este script só é preciso para trocar um desenho.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONDICOES, GRUPOS } from "../module/helpers/condicoes.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAIDA = path.join(RAIZ, "assets", "conditions");
const ETERNIA = process.argv[2];
const PROPRIOS = path.join(RAIZ, "assets", "icons");
const TINTA = "#17140f";

if (!ETERNIA || !fs.existsSync(ETERNIA)) {
  console.error("Uso: node tools/icones-condicoes.mjs <pasta assets/ui/status do Eternia>");
  process.exit(1);
}

/** Desenho de cada condição: [origem, arquivo] e, se for o caso, um risco por cima. */
const DESENHOS = {
  decreased: ["E", "afflicted"],
  dazed: ["E", "dazed"],
  slow: ["E", "slowed"],
  vulnerability: ["E", "fissured"],
  tired: ["E", "fatigue"],
  downgrade: ["E", "weakened"],
  disabled: ["E", "agony"],
  stun: ["M", "stunned"],
  stuck: ["E", "rooted"],
  defenseless: ["E", "exposed"],
  chanceling: ["E", "staggered"],
  exhausted: ["E", "dejected"],
  invalid: ["M", "invalid"],
  prone: ["E", "prone"],
  restrain: ["E", "grappled"],
  tied: ["M", "tied"],
  surprised: ["M", "surprised"],
  neutralized: ["E", "incapacitated"],
  paralysis: ["E", "paralyzed"],
  sleep: ["E", "asleep"],
  dying: ["E", "dying"],
  dead: ["E", "dead"],
  controlled: ["E", "dominated"],
  eye: ["E", "gaze"],
  enthralled: ["E", "interval"],
  transformed: ["E", "inversion"],
  blind: ["E", "blinded"],
  deaf: ["E", "resonance", "risco"],
  insensitive: ["E", "amnesia"],
};

/** Conteúdo do SVG de origem sem o invólucro, sem comentários e sem o fundo; e o crédito. */
function lerDesenho(origem, nome) {
  const arquivo = path.join(origem === "E" ? ETERNIA : PROPRIOS, `${nome}.svg`);
  const texto = fs.readFileSync(arquivo, "utf8");
  const credito = texto.match(/<!--\s*([\s\S]*?)\s*-->/)?.[1]?.replace(/\s*Background recolored\.?/, "").replace(/\.\s*$/, "") ?? null;
  let corpo = texto
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .trim();

  // Fundo colorido do Eternia: o primeiro <path> que cobre os 512×512
  let fundo = null;
  corpo = corpo.replace(/<path fill="(#[0-9a-f]{3,6})" d="M0 0h512v512H0z"\s*\/>/i, (_, cor) => {
    fundo = cor;
    return "";
  });
  return { corpo, fundo, credito: credito ?? (origem === "M" ? "game-icons.net, CC BY 3.0" : null) };
}

/** Troca as cores de preenchimento e traço de um trecho de SVG. */
function recolorir(corpo, de, para) {
  if (!de) return corpo;
  const re = new RegExp(`(fill|stroke)="${de}"`, "gi");
  return corpo.replace(re, `$1="${para}"`);
}

/** O mesmo desenho todo em tinta, para a sombra deslocada. */
function emTinta(corpo) {
  return corpo
    .replace(/(fill|stroke)="(?!none)[^"]*"/gi, `$1="${TINTA}"`)
    .replace(/fill-opacity="[^"]*"/gi, "");
}

function montar(id) {
  const [origem, nome, extra] = DESENHOS[id];
  const grupo = GRUPOS[CONDICOES[id]];
  const { corpo, fundo, credito } = lerDesenho(origem, nome);
  const desenho = recolorir(corpo, fundo, grupo.cor);
  const risco = extra === "risco"
    ? `<path d="M128 384 384 128" stroke="${TINTA}" stroke-width="72" stroke-linecap="round"/>`
      + `<path d="M128 384 384 128" stroke="#fff" stroke-width="40" stroke-linecap="round"/>`
    : "";

  // Desenho reduzido a 72% e centrado; a sombra é o mesmo desenho em tinta, deslocado.
  const escala = "translate(72 72) scale(0.72)";
  return [
    credito ? `<!-- Desenho: ${credito.replace(/--/g, "–")}. Fundo e contorno: Mutants & Masterminds 3E. -->` : "",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">`,
    `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>`,
    `</linearGradient></defs>`,
    `<rect x="20" y="20" width="472" height="472" rx="92" fill="${grupo.cor}"/>`,
    `<rect x="20" y="20" width="472" height="472" rx="92" fill="url(#b)"/>`,
    `<g transform="translate(14 14)"><g transform="${escala}" opacity=".85">${emTinta(corpo)}</g></g>`,
    `<g transform="${escala}">${desenho}</g>`,
    risco,
    `<rect x="20" y="20" width="472" height="472" rx="92" fill="none" stroke="${TINTA}" stroke-width="36"/>`,
    `</svg>`,
  ].filter(Boolean).join("\n") + "\n";
}

fs.mkdirSync(SAIDA, { recursive: true });
const creditos = new Set();
for (const id of Object.keys(CONDICOES)) {
  if (!DESENHOS[id]) throw new Error(`Sem desenho para a condição ${id}`);
  const svg = montar(id);
  fs.writeFileSync(path.join(SAIDA, `${id}.svg`), svg);
  const credito = svg.match(/<!-- Desenho: (.*?)\. Fundo/)?.[1];
  if (credito) creditos.add(`${id}: ${credito}`);
}
fs.writeFileSync(path.join(SAIDA, "CREDITOS.txt"), [
  "Ícones das condições de Mutants & Masterminds 3E.",
  "Desenhos de game-icons.net (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/) e do sistema Eternia;",
  "fundo, cores e contorno feitos para este sistema (tools/icones-condicoes.mjs).",
  "",
  ...[...creditos].sort(),
  "",
].join("\n"));
console.log(`${Object.keys(CONDICOES).length} ícones em ${path.relative(RAIZ, SAIDA)}`);
