/**
 * Verificação de saúde do sistema, sem abrir o Foundry. Roda com `npm run check`.
 *
 *  1. Sintaxe de todos os módulos e ferramentas.
 *  2. Idiomas: os arquivos abrem, inglês e português têm as mesmas chaves, e toda chave "MM3...." usada no
 *     código ou nos templates existe nos dois (os outros idiomas caem para o inglês: só são contados).
 *  3. Caminhos: todo template e toda imagem do sistema citados no código existem; o que o system.json aponta, também.
 *  4. Versão: a do system.json não pode estar atrás da migração (senão a migração roda a cada abertura do mundo).
 *  5. Sobras: nada de apagar campo com "-=" (o Foundry 14 pede os operadores de dados) nem de checar versões antigas.
 *  6. CSS: o styles/mm.css é o que sai do SCSS de hoje.
 *
 * Sai com código 1 se achar erro. Avisos não reprovam.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SISTEMA = "mutants-and-masterminds-3e";
const erros = [];
const avisos = [];
const feitos = [];

const rel = arquivo => path.relative(RAIZ, arquivo).replaceAll("\\", "/");
const ler = arquivo => fs.readFileSync(arquivo, "utf8");

function listar(pasta, extensoes, fora = []) {
  const out = [];
  const dir = path.join(RAIZ, pasta);
  if (!fs.existsSync(dir)) return out;

  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const caminho = path.join(pasta, e.name);

    if (fora.some(f => caminho.replaceAll("\\", "/").startsWith(f))) continue;
    if (e.isDirectory()) out.push(...listar(caminho, extensoes, fora));
    else if (extensoes.some(x => e.name.endsWith(x))) out.push(path.join(RAIZ, caminho));
  }

  return out;
}

function linhaDe(texto, indice) {
  return texto.slice(0, indice).split("\n").length;
}

/* -------------------------------------------- */
/*  1. Sintaxe                                  */
/* -------------------------------------------- */

const modulos = [...listar("module", [".mjs", ".js"]), ...listar("tools", [".mjs"])];

for (const arquivo of modulos) {
  const r = spawnSync(process.execPath, ["--check", arquivo], { encoding: "utf8" });

  if (r.status !== 0) erros.push(`sintaxe: ${rel(arquivo)}\n      ${(r.stderr || "").trim().split("\n").slice(0, 4).join("\n      ")}`);
}
feitos.push(`sintaxe de ${modulos.length} arquivos`);

/* -------------------------------------------- */
/*  2. Idiomas                                  */
/* -------------------------------------------- */

function achatar(obj, prefixo = "", out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const chave = prefixo ? `${prefixo}.${k}` : k;

    if (v && typeof v === "object") achatar(v, chave, out);
    else out.set(chave, v);
  }

  return out;
}

const idiomas = {};
for (const arquivo of listar("lang", [".json"])) {
  try {
    idiomas[path.basename(arquivo, ".json")] = achatar(JSON.parse(ler(arquivo)));
  } catch (e) {
    erros.push(`idioma: ${rel(arquivo)} não abre (${e.message})`);
  }
}

const en = idiomas.en ?? new Map();
const pt = idiomas.ptbr ?? new Map();

for (const chave of en.keys()) if (!pt.has(chave)) erros.push(`idioma: ${chave} existe em en.json e falta em ptbr.json`);
for (const chave of pt.keys()) if (!en.has(chave)) erros.push(`idioma: ${chave} existe em ptbr.json e falta em en.json`);
for (const [nome, mapa] of Object.entries(idiomas)) {
  if (nome === "en" || nome === "ptbr") continue;
  const faltam = [...en.keys()].filter(k => !mapa.has(k)).length;
  if (faltam) avisos.push(`idioma: ${nome}.json não tem ${faltam} textos (o Foundry mostra o inglês no lugar)`);
}

// Uma chave vale se for um texto ou o começo de um grupo de textos ("MM3.STATUS" + "." + id).
const existe = (mapa, chave) => mapa.has(chave) || [...mapa.keys()].some(k => k.startsWith(`${chave}.`));
const fontes = [...listar("module", [".mjs", ".js"]), ...listar("templates", [".html", ".hbs"])];
const usadas = new Map();

for (const arquivo of fontes) {
  const texto = ler(arquivo);

  for (const m of texto.matchAll(/["'`](MM3\.[A-Za-z0-9_][A-Za-z0-9_.-]*)["'`]/g)) {
    const chave = m[1];

    if (chave.endsWith(".")) continue;   // prefixo montado no código
    if (!usadas.has(chave)) usadas.set(chave, `${rel(arquivo)}:${linhaDe(texto, m.index)}`);
  }
}

let semTexto = 0;
for (const [chave, onde] of usadas) {
  if (!existe(en, chave)) { erros.push(`idioma: ${chave} é usada em ${onde} e não existe em en.json`); semTexto++; }
  else if (!existe(pt, chave)) { erros.push(`idioma: ${chave} é usada em ${onde} e não existe em ptbr.json`); semTexto++; }
}
feitos.push(`${usadas.size} chaves de texto usadas no código (${en.size} textos por idioma)`);

/* -------------------------------------------- */
/*  3. Caminhos                                 */
/* -------------------------------------------- */

let caminhos = 0;
for (const arquivo of fontes) {
  const texto = ler(arquivo);

  for (const m of texto.matchAll(new RegExp(`systems/${SISTEMA}/((?:templates|assets|styles|module)/[A-Za-z0-9_./-]+\\.[a-z0-9]+)`, "g"))) {
    caminhos++;
    if (!fs.existsSync(path.join(RAIZ, m[1]))) erros.push(`caminho: ${m[1]} citado em ${rel(arquivo)}:${linhaDe(texto, m.index)} não existe`);
  }
}

const manifesto = JSON.parse(ler(path.join(RAIZ, "system.json")));
for (const p of [...(manifesto.esmodules ?? []), ...(manifesto.styles ?? []), ...(manifesto.languages ?? []).map(l => l.path)]) {
  caminhos++;
  if (!fs.existsSync(path.join(RAIZ, p))) erros.push(`system.json: ${p} não existe`);
}
for (const pack of manifesto.packs ?? []) {
  caminhos++;
  if (!fs.existsSync(path.join(RAIZ, "packs", "_source", pack.name))) erros.push(`system.json: o compêndio ${pack.name} não tem fonte em packs/_source/${pack.name}`);
}
feitos.push(`${caminhos} caminhos de arquivo`);

/* -------------------------------------------- */
/*  4. Versão e migração                        */
/* -------------------------------------------- */

const partes = v => String(v).split(".").map(n => Number(n) || 0);
const maior = (a, b) => {
  const [x, y] = [partes(a), partes(b)];

  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  }

  return false;
};
const migracao = ler(path.join(RAIZ, "module", "migration.mjs"));
const pedida = /NEEDED_VERSION\s*=\s*["']([\d.]+)["']/.exec(migracao)?.[1];
const passos = [...migracao.matchAll(/needUpdate\(["']([\d.]+)["']\)/g)].map(m => m[1]);

if (!pedida) erros.push("migração: não achei NEEDED_VERSION em module/migration.mjs");
else {
  if (maior(pedida, manifesto.version)) erros.push(`versão: o system.json está em ${manifesto.version} e a migração pede ${pedida} (ela rodaria a cada abertura do mundo)`);
  for (const passo of passos) if (maior(passo, pedida)) erros.push(`migração: há um passo para ${passo}, depois da versão pedida (${pedida}): ele nunca rodaria`);
}
if (!manifesto.socket) erros.push("system.json: falta \"socket\": true (o jogador pede ao mestre para marcar o cartão resolvido por ele)");
feitos.push(`versão ${manifesto.version}, migração ${pedida}, ${passos.length} passos`);

/* -------------------------------------------- */
/*  5. Sobras                                   */
/* -------------------------------------------- */

const proibidos = [
  [/["'`][^"'`\n]*\.-=/g, "apaga campo com \"-=\" (use apagarCampo, de helpers/dados.mjs)"],
  [/\bisVersion1[0-3]\b/g, "checa versão antiga do Foundry (o sistema exige a 14)"],
  [/\bdebugger\b/g, "tem um \"debugger\" esquecido"],
];

for (const arquivo of listar("module", [".mjs", ".js"])) {
  const texto = ler(arquivo);

  for (const [padrao, motivo] of proibidos) {
    for (const m of texto.matchAll(padrao)) erros.push(`sobra: ${rel(arquivo)}:${linhaDe(texto, m.index)} ${motivo}`);
  }
}
feitos.push("sobras de versões antigas");

/* -------------------------------------------- */
/*  6. CSS em dia                               */
/* -------------------------------------------- */

try {
  const sass = await import("sass");
  const limpar = css => css.replace(/^﻿/, "").replace(/^@charset "UTF-8";\s*/, "").replace(/\r\n/g, "\n").trim();
  const novo = limpar(sass.compile(path.join(RAIZ, "styles", "scss", "mm.scss"), { sourceMap: false }).css);
  const atual = limpar(ler(path.join(RAIZ, "styles", "mm.css")));

  if (novo !== atual) erros.push("css: styles/mm.css não é o que sai do SCSS de hoje (rode npm run build:css)");
  feitos.push("CSS compilado igual ao SCSS");
} catch (e) {
  avisos.push(`css: não foi possível compilar o SCSS para comparar (${e.message.split("\n")[0]})`);
}

/* -------------------------------------------- */
/*  Resultado                                   */
/* -------------------------------------------- */

console.log(`Conferido: ${feitos.join(" · ")}.`);
for (const a of avisos) console.log(`  aviso  ${a}`);
for (const e of erros) console.log(`  ERRO   ${e}`);
console.log(erros.length ? `\n${erros.length} erro(s).` : "\nNenhum erro.");
process.exit(erros.length ? 1 : 0);
