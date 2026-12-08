/**
 * Gera e compila os compêndios do sistema.
 *
 *   node tools/build-packs.mjs            gera packs/_source/*.json e compila para packs/<nome> (LevelDB)
 *   node tools/build-packs.mjs --check    só gera e confere as contas, sem compilar
 *
 * As fichas são descritas em tools/fichas/personagens/*.mjs. O JSON em packs/_source é o resultado
 * dessa descrição: edite o .mjs, não o JSON.
 *
 * Feche o mundo no Foundry antes de compilar: com o mundo aberto o compêndio fica travado.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { personagem, auditar, id, html, SYSTEM_ID } from "./fichas/lib.mjs";
import { individualidade } from "./fichas/individualidade.mjs";
import { VANTAGENS } from "./fichas/vantagens.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "packs", "_source");
const CHECK_ONLY = process.argv.includes("--check");

function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function writeJSON(file, data) {
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

/** Lê as descrições de personagens e escreve um JSON por ator. */
async function gerarPersonagens() {
  const dir = path.join(ROOT, "tools", "fichas", "personagens");
  const out = path.join(SOURCE, "personagens");
  resetDir(out);

  const files = fs.readdirSync(dir).filter(f => f.endsWith(".mjs")).sort();

  for (const file of files) {
    const def = (await import(pathToFileURL(path.join(dir, file)).href)).default;
    const conta = auditar(def);
    const doc = personagem(def, VANTAGENS);

    writeJSON(path.join(out, `${def.slug}.json`), doc);
    console.log(`  ${def.nome.padEnd(22)} NP ${String(def.np).padEnd(3)} ${conta.total} PP  `
      + `(habilidades ${conta.habilidades} · defesas ${conta.defesas} · perícias ${conta.pericias} · vantagens ${conta.vantagens} · poderes ${conta.poderes})`);
  }

  return files.length;
}

/** Individualidades em 5 estágios (tools/fichas/individualidades/*.mjs). */
async function gerarIndividualidades() {
  const dir = path.join(ROOT, "tools", "fichas", "individualidades");
  const out = path.join(SOURCE, "individualidades");
  resetDir(out);

  const files = fs.readdirSync(dir).filter(f => f.endsWith(".mjs")).sort();

  for (const [i, file] of files.entries()) {
    const def = (await import(pathToFileURL(path.join(dir, file)).href)).default;
    const { doc, contas } = individualidade(def, VANTAGENS, (i + 1) * 1000);

    writeJSON(path.join(out, `${def.slug}.json`), doc);
    console.log(`  ${def.nome}`);
    for (const c of contas) {
      const forma = c.forma ? ` · ${c.forma.nome} ${c.forma.custo} PP (sobram ${c.forma.sobra})` : "";
      console.log(`    E${c.n} ${c.nome.padEnd(18)} NP ${String(c.np).padEnd(3)} ${String(c.custo).padStart(3)} PP${forma}`);
    }
  }

  return files.length;
}

/** Um item por vantagem do catálogo, para arrastar a qualquer ficha. */
function gerarVantagens() {
  const out = path.join(SOURCE, "vantagens");
  resetDir(out);

  const nomes = Object.keys(VANTAGENS).sort((a, b) => a.localeCompare(b, "pt-BR"));

  nomes.forEach((nome, i) => {
    const base = VANTAGENS[nome];
    const itemId = id("item", "talent", nome);
    const fonte = base.fonte ? `<p><em>${base.fonte}</em></p>` : "";

    writeJSON(path.join(out, `${itemId}.json`), {
      _id: itemId,
      _key: `!items!${itemId}`,
      name: nome,
      type: "talent",
      img: `systems/${SYSTEM_ID}/assets/icons/talent.svg`,
      sort: (i + 1) * 1000,
      system: {
        description: html(base.descricao) + fonte,
        equipement: Boolean(base.equipamento),
        rang: 1,
        listEffectsVariantes: {},
      },
      effects: [],
      ownership: { default: 0 },
    });
  });

  return nomes.length;
}

async function compilar() {
  const { compilePack } = await import("@foundryvtt/foundryvtt-cli");

  for (const name of fs.readdirSync(SOURCE)) {
    const src = path.join(SOURCE, name);
    if (!fs.statSync(src).isDirectory()) continue;

    const dest = path.join(ROOT, "packs", name);

    try {
      await compilePack(src, dest, { log: false });
      console.log(`  packs/${name}`);
    } catch (err) {
      if (String(err?.code ?? err).includes("LOCK")) {
        console.error(`\nO compêndio "${name}" está em uso. Feche o mundo no Foundry e rode de novo.`);
        process.exit(1);
      }
      throw err;
    }
  }
}

console.log("Personagens:");
const actors = await gerarPersonagens();

console.log("Individualidades:");
await gerarIndividualidades();

console.log("Vantagens:");
const talents = gerarVantagens();
console.log(`  ${talents} vantagens`);

if (CHECK_ONLY) {
  console.log(`\nContas conferidas (${actors} fichas). Nada foi compilado.`);
} else {
  console.log("Compilando:");
  await compilar();
  console.log("\nPronto.");
}
