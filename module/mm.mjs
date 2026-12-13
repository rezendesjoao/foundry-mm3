// Import document classes.
import { MM3Actor } from "./documents/actor.mjs";
import { MM3Item } from "./documents/item.mjs";
import { MM3ActiveEffect, IMAGENS_ANTIGAS } from "./documents/active-effect.mjs";
import { MM3Token } from "./canvas/token.mjs";
import { registrarHotbar } from "./apps/hotbar.mjs";
import { iconeDaCondicao } from "./helpers/condicoes.mjs";

// Import sheet classes.
import { PersonnageActorSheet } from "./sheets/personnage-actor-sheet.mjs";
import { VehiculeActorSheet } from "./sheets/vehicule-actor-sheet.mjs";
import { QGActorSheet } from "./sheets/qg-actor-sheet.mjs";
import { ModificateurItemSheet } from "./sheets/modificateur-item-sheet.mjs";
import { PouvoirItemSheet } from "./sheets/pouvoir-item-sheet.mjs";
import { TalentItemSheet } from "./sheets/talent-item-sheet.mjs";
import { EquipementItemSheet } from "./sheets/equipement-item-sheet.mjs";
import { QuirkItemSheet } from "./sheets/quirk-item-sheet.mjs";

// Import model classes.
import { PersonnageDataModel } from "./documents/models/personnage-data-model.mjs";
import { VehiculeDataModel } from "./documents/models/vehicule-data-model.mjs";
import { QGDataModel } from "./documents/models/qg-data-model.mjs";
import { PouvoirDataModel } from "./documents/models/pouvoir-data-model.mjs";
import { TalentDataModel } from "./documents/models/talent-data-model.mjs";
import { EquipementDataModel } from "./documents/models/equipement-data-model.mjs";
import { ModificateurDataModel } from "./documents/models/modificateur-data-model.mjs";
import { QuirkDataModel } from "./documents/models/quirk-data-model.mjs";
import { aoApagarQuirk, soltarQuirk, definirEstagio, alternarForma, mudarContador, contador, atualizarDaOrigem } from "./helpers/quirk.mjs";

// Import helper/utility classes and constants.
import { RegisterHandlebars } from "./helpers/handlebars.mjs";
import { RegisterSettings } from "./settings.mjs";
import { preloadHandlebarsTemplates } from "./helpers/templates.mjs";
import { MM3 } from "./helpers/config.mjs";
import toggler from './helpers/toggler.js';


import {
  rollStd,
  rollPwr,
  rollVs,
  rolarAtaque,
  tokenPorId,
  salvamentoDoAlvo,
  checarImpenetravel,
  accessibility,
  getFullCarac,
  listBg,
  speedCalc,
  setCombinedEffects,
  getDataSubSkill,
  getAtk,
  setStatus,
  hasStatus,
  deleteStatus,
  setSpeed,
  createMessage,
  processCharacterData,
  xml2json,
  parseXML
} from "./helpers/common.mjs";

import { MigrationMM3 } from "./migration.mjs";
import { registrarTurnos } from "./helpers/turnos.mjs";

import {
  applyAppearance,
  clearFolds,
} from "./helpers/ui.mjs";

import { DialogoMM3 } from "./apps/dialogo.mjs";

// Referências explícitas: os atalhos globais destas APIs saem do Foundry na v15.
const { renderTemplate } = foundry.applications.handlebars;
const { readTextFromFile } = foundry.utils;
const { Actors, Items } = foundry.documents.collections;
const SYS = "mutants-and-masterminds-3e";

import { parseInput, } from "./parse_simple_character.mjs";
//import cheerio from 'cheerio';

/* -------------------------------------------- */
/*  Init Hook                                   */
/* -------------------------------------------- */


Hooks.once('init', async function() {
  //CONFIG.debug.hooks = true

  // Add utility classes to the global game object so that they're more easily
  // accessible in global contexts.
  game.mm3 = {
    applications: {
      PersonnageActorSheet,
      VehiculeActorSheet,
      QGActorSheet,
      ModificateurItemSheet,
      PouvoirItemSheet,
      TalentItemSheet,
      EquipementItemSheet,
      QuirkItemSheet,
    },
    quirk: { soltarQuirk, definirEstagio, alternarForma, mudarContador, contador, atualizarDaOrigem },
    documents:{
      MM3Actor,
      MM3Item,
    },
    parseInput,
    getDataSubSkill,
    getAtk,
    RollMacro,
    RollMacroPwr,
    setStatus,
    hasStatus,
    deleteStatus,
    setSpeed,
    rolarAtaque,
    config:MM3
  };

  // Add custom constants for configuration.
  CONFIG.MM3 = MM3;

  CONFIG.Actor.dataModels = {
    personnage:PersonnageDataModel,
    vehicule:VehiculeDataModel,
    qg:QGDataModel,
  };

  CONFIG.Item.dataModels = {
    pouvoir:PouvoirDataModel,
    talent:TalentDataModel,
    equipement:EquipementDataModel,
    modificateur:ModificateurDataModel,
    quirk:QuirkDataModel,
  };

  /**
   * Set an initiative formula for the system
   * @type {String}
   */
  RegisterHandlebars();
  RegisterSettings();

  const optDices = game.settings.get("mutants-and-masterminds-3e", "typeroll");
  let dices = optDices;

  if(optDices === '3D20') dices = "3D20dldh";

  CONFIG.Combat.initiative = {
    formula: dices+"+@initiative.total",
    decimals: 2
  };

  CONFIG.statusEffects = [{
    id:'dead',
    name:'EFFECT.StatusDead',
    label:'EFFECT.StatusDead',
    img:'icons/svg/skull.svg',
    origin:'status'
  },
  {
    id:'downgrade',
    name:'MM3.STATUS.Downgrade',
    label:'MM3.STATUS.Downgrade',
    img:"icons/svg/downgrade.svg",
    origin:'status'
  },
  {
    // Quirk anulada (efeitos de Nulificar): a individualidade do alvo para enquanto durar.
    id:'anulado',
    name:'MM3.STATUS.Anulado',
    label:'MM3.STATUS.Anulado',
    img:'icons/svg/silenced.svg',
    origin:'status'
  },
  {
    id:'controlled',
    name:'MM3.STATUS.Controlled',
    label:'MM3.STATUS.Controlled',
    img:"systems/mutants-and-masterminds-3e/assets/icons/controlled.svg",
    origin:'status'
  },
  {
    id:'decreased',
    name:'MM3.STATUS.Decreased',
    label:'MM3.STATUS.Decreased',
    img:"icons/svg/degen.svg",
    origin:'status'
  },
  {
    id:'tired',
    name:'MM3.STATUS.Tired',
    label:'MM3.STATUS.Tired',
    img:"systems/mutants-and-masterminds-3e/assets/icons/tired.svg",
    origin:'status',
    changes:[{
      key:'slow',
      mode:0,
      value:0
    }]
  },
  {
    id:'dazed',
    name:'MM3.STATUS.Dazed',
    label:'MM3.STATUS.Dazed',
    img:"icons/svg/daze.svg",
    origin:'status'
  },
  {
    id:'stuck',
    name:'MM3.STATUS.Stuck',
    label:'MM3.STATUS.Stuck',
    img:"systems/mutants-and-masterminds-3e/assets/icons/stuck.svg",
  },
  {
    id:'eye',
    name:'MM3.STATUS.Influenced',
    label:'MM3.STATUS.Influenced',
    img:"icons/svg/eye.svg",
    origin:'status'
  },
  {
    id:'insensitive',
    name:'MM3.STATUS.Insensitive',
    label:'MM3.STATUS.Insensitive',
    img:"icons/svg/invisible.svg",
    origin:'status'
  },
  {
    id:'invalid',
    name:'MM3.STATUS.Invalid',
    label:'MM3.STATUS.Invalid',
    img:"systems/mutants-and-masterminds-3e/assets/icons/invalid.svg",
    origin:'status'
  },
  {
    id:'slow',
    name:'MM3.STATUS.Slow',
    label:'MM3.STATUS.Slow',
    img:"systems/mutants-and-masterminds-3e/assets/icons/slow.svg",
    origin:'status'
  },
  {
    id:'defenseless',
    name:'MM3.STATUS.Defenseless',
    label:'MM3.STATUS.Defenseless',
    img:"systems/mutants-and-masterminds-3e/assets/icons/defenseless.svg",
    origin:'status',
    changes:[{
      key: `esquive`,
      mode: 0,
      priority: 1,
      value: 2
    },
    {
      key: `parade`,
      mode: 0,
      priority: 1,
      value: 2
    }]
  },
  {
    id:'transformed',
    name:'MM3.STATUS.Transformed',
    label:'MM3.STATUS.Transformed',
    img:"systems/mutants-and-masterminds-3e/assets/icons/transformed.svg",
    origin:'status'
  },
  {
    id:'vulnerability',
    name:'MM3.STATUS.Vulnerability',
    label:'MM3.STATUS.Vulnerability',
    img:"systems/mutants-and-masterminds-3e/assets/icons/vulnerability.svg",
    origin:'status',
    changes:[{
      key: `esquive`,
      mode: 0,
      priority: 1,
      value: 2
    },
    {
      key: `parade`,
      mode: 0,
      priority: 1,
      value: 2
    }]
  },
  {
    id:'prone',
    name:'MM3.STATUS.Prone',
    label:'MM3.STATUS.Prone',
    img:"icons/svg/falling.svg",
    origin:'status',
    changes:[{
      key:'slow',
      mode:0,
      value:0
    }]
  },
  {
    id:'blind',
    name:'MM3.STATUS.Blind',
    label:'MM3.STATUS.Blind',
    img:"icons/svg/blind.svg",
    origin:'status',
    changes:[{
      key:'slow',
      mode:0,
      value:0
    },
    {
      key:'insensitive',
      mode:0,
      value:0
    },
    {
      key:'vulnerability',
      mode:0,
      value:0
    }]
  },
  {
    id:'chanceling',
    name:'MM3.STATUS.Chanceling',
    label:'MM3.STATUS.Chanceling',
    img:"systems/mutants-and-masterminds-3e/assets/icons/chanceling.svg",
    origin:'status',
    changes:[{
      key:'slow',
      mode:0,
      value:0
    },
    {
      key:'dazed',
      mode:0,
      value:0
    }]
  },
  {
    id:'sleep',
    name:'MM3.STATUS.Asleep',
    label:'MM3.STATUS.Asleep',
    img:"icons/svg/sleep.svg",
    origin:'status',
    changes:[{
      key:'defenseless',
      mode:0,
      value:0
    },
    {
      key:'insensitive',
      mode:0,
      value:0
    },
    {
      key:'stun',
      mode:0,
      value:0
    }]
  },
  {
    id:'restrain',
    name:'MM3.STATUS.Restrained',
    label:'MM3.STATUS.Restrained',
    img:"icons/svg/net.svg",
    origin:'status',
    changes:[{
      key:'slow',
      mode:0,
      value:0
    },
    {
      key:'vulnerability',
      mode:0,
      value:0
    }]
  },
  {
    id:'enthralled',
    name:'MM3.STATUS.Enthralled',
    label:'MM3.STATUS.Enthralled',
    img:"icons/svg/sun.svg",
    origin:'status',
    changes:[{
      key:'stun',
      mode:0,
      value:0
    }]
  },
  {
    id:'exhausted',
    name:'MM3.STATUS.Exhausted',
    label:'MM3.STATUS.Exhausted',
    img:"icons/svg/unconscious.svg",
    origin:'status',
    changes:[{
      key:'slow',
      mode:0,
      value:0
    },
    {
      key:'decreased',
      mode:0,
      value:0
    }]
  },
  {
    id:'tied',
    name:'MM3.STATUS.Tied',
    label:'MM3.STATUS.Tied',
    img:"systems/mutants-and-masterminds-3e/assets/icons/tied.svg",
    origin:'status',
    changes:[{
      key:'defenseless',
      mode:0,
      value:0
    },
    {
      key:'decreased',
      mode:0,
      value:0
    },
    {
      key:'stuck',
      mode:0,
      value:0
    }]
  },
  {
    id:'dying',
    name:'MM3.STATUS.Dying',
    label:'MM3.STATUS.Dying',
    img:"systems/mutants-and-masterminds-3e/assets/icons/dying.svg",
    origin:'status',
    changes:[{
      key:'neutralized',
      mode:0,
      value:0
    }]
  },
  {
    id:'neutralized',
    name:'MM3.STATUS.Neutralized',
    label:'MM3.STATUS.Neutralized',
    img:"systems/mutants-and-masterminds-3e/assets/icons/neutralized.svg",
    origin:'status',
    changes:[{
      key:'defenseless',
      mode:0,
      value:0
    },
    {
      key:'stun',
      mode:0,
      value:0
    },
    {
      key:'insensitive',
      mode:0,
      value:0
    }]
  },
  {
    id:'paralysis',
    name:'MM3.STATUS.Paralysis',
    label:'MM3.STATUS.Paralysis',
    img:"icons/svg/paralysis.svg",
    origin:'status',
    changes:[{
      key:'defenseless',
      mode:0,
      value:0
    },
    {
      key:'stuck',
      mode:0,
      value:0
    },
    {
      key:'stun',
      mode:0,
      value:0
    }]
  },
  {
    id:'deaf',
    name:'MM3.STATUS.Deaf',
    label:'MM3.STATUS.Deaf',
    img:"icons/svg/deaf.svg",
    origin:'status'
  },
  {
    id:'surprised',
    name:'MM3.STATUS.Surprised',
    label:'MM3.STATUS.Surprised',
    img:"systems/mutants-and-masterminds-3e/assets/icons/surprised.svg",
    origin:'status',
    changes:[{
      key:'vulnerability',
      mode:0,
      value:0
    },
    {
      key:'stun',
      mode:0,
      value:0
    }]
  },
  {
    id:'stun',
    name:'MM3.STATUS.Stunned',
    label:'MM3.STATUS.Stunned',
    img:"systems/mutants-and-masterminds-3e/assets/icons/stunned.svg",
    origin:'status'
  },
  {
    id:'disabled',
    name:'MM3.STATUS.Disabled',
    label:'MM3.STATUS.Disabled',
    img:"systems/mutants-and-masterminds-3e/assets/icons/disabled.svg",
    origin:'status'
  }];

  // Ícones coloridos das condições (helpers/condicoes.mjs). As imagens antigas ficam
  // guardadas para os efeitos já criados trocarem de ícone sem migração.
  for (const status of CONFIG.statusEffects) {
    const novo = iconeDaCondicao(status.id);
    if (!novo) continue;
    IMAGENS_ANTIGAS.add(status.img);
    status.img = novo;
  }

  CONFIG.specialStatusEffects = {
    BLIND:"blind",
    DEFEATED:"neutralized",
    INVISIBLE:"invisible",
    ASLEEP:"sleep",
    BOUND:"tied",
    DYING:"dying",
    ENTRANCED:"enthralled",
    EXHAUSTED:"exhausted",
    INCAPACITATED:"neutralized",
    PARALYZED:"paralysis",
    PRONE:"prone",
    RESTRAINED:"restrain",
    STAGGERED:"chanceling",
    SURPRISED:"surprised",
  };

  // Define custom Document classes
  CONFIG.Actor.documentClass = MM3Actor;
  CONFIG.Item.documentClass = MM3Item;
  CONFIG.ActiveEffect.documentClass = MM3ActiveEffect;
  CONFIG.Token.objectClass = MM3Token;

  // Barra de macros no estilo da ficha de herói, na cor do herói atual.
  registrarHotbar();

  // Register sheet application classes. O Foundry 14 não traz ficha padrão de ator nem de item; "themes: null"
  // deixa o seletor de tema da configuração da ficha sem opções (as fichas são sempre claras).
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "mutants-and-masterminds-3e", PersonnageActorSheet, {
    types: ["personnage"],
    makeDefault: true,
    themes: null
  });

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "mutants-and-masterminds-3e", VehiculeActorSheet, {
    types: ["vehicule"],
    makeDefault: true,
    themes: null
  });

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "mutants-and-masterminds-3e", QGActorSheet, {
    types: ["qg"],
    makeDefault: true,
    themes: null
  });

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Item, "mutants-and-masterminds-3e", ModificateurItemSheet, {
    types: ["modificateur"],
    makeDefault: true,
    themes: null
  });

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Item, "mutants-and-masterminds-3e", PouvoirItemSheet, {
    types: ["pouvoir"],
    makeDefault: true,
    themes: null
  });

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Item, "mutants-and-masterminds-3e", TalentItemSheet, {
    types: ["talent"],
    makeDefault: true,
    themes: null
  });

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Item, "mutants-and-masterminds-3e", EquipementItemSheet, {
    types: ["equipement"],
    makeDefault: true,
    themes: null
  });

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Item, "mutants-and-masterminds-3e", QuirkItemSheet, {
    types: ["quirk"],
    makeDefault: true,
    themes: null
  });

  game.settings.register("mutants-and-masterminds-3e", "systemVersion", {
    name: "Version du Système",
    scope: "world",
    config: false,
    type: String,
    default: 0,
  });

  // Preload Handlebars templates.
  return preloadHandlebarsTemplates();
});

/* -------------------------------------------- */
/*  Ready Hook                                  */
/* -------------------------------------------- */

Hooks.once('ready', async function () {
  // Condições em ordem alfabética do nome traduzido. A lista é reordenada no lugar: montar um dicionário pelo
  // rótulo fazia duas condições de mesmo nome (acontece em espanhol) virarem uma só.
  const nomeDe = s => game.i18n.localize(s.name ?? s.label ?? s.id);
  CONFIG.statusEffects.sort((a, b) => nomeDe(a).localeCompare(nomeDe(b)));

  Object.defineProperty(game.user, "isFirstGM", {
    get: function () {
        return game.user.isGM && game.user.id === game.users.find((u) => u.active && u.isGM)?.id;
    },
  });

  if (game.user.isFirstGM && MigrationMM3.needUpdate(MigrationMM3.NEEDED_VERSION)) {
    MigrationMM3.migrateWorld({ force: false }).then();
  }

  Hooks.on("hotbarDrop", (bar, data, slot) => createMacro(bar, data, slot));

  // Fim e começo de turno: condições com prazo e testes de recuperação de aflição.
  registrarTurnos();

  const whatMenu = game.settings.get("mutants-and-masterminds-3e", "menu");
  $("div#interface").removeClass(listBg);
  $("div#interface").addClass(whatMenu);

  document.body.classList.toggle("mm3-comic", game.settings.get("mutants-and-masterminds-3e", "comicui"));
});


Hooks.on('renderActorDirectory', async function (app, elemento) {
  if(!game.user.isGM) return;
  // Os botões entram no diretório que foi desenhado (a barra lateral ou a janela destacada), não num seletor global.
  const rodape = $(elemento?.[0] ?? elemento).find('footer.action-buttons');
  if(rodape.length === 0) return;
  const setting = game.settings.get("mutants-and-masterminds-3e", "font");
  let addHtml = ``;

  if(setting !== 'default') {
    addHtml += `style='font-family:"${setting}"'`;
  }

  // O diretório pode ser redesenhado várias vezes: não duplicar os botões.
  if(rodape.find("button.import-all").length > 0) return;

  rodape.append(`<button type="button" class='import-all mm3-import-btn' ${addHtml}><i class="fa-solid fa-file-import"></i> ${game.i18n.localize('MM3.IMPORTATIONS.Portfolio')}</button>`);

  rodape.find("button.import-all").on( "click", async function() {
    const whatMenu = game.settings.get("mutants-and-masterminds-3e", "menu");

    const html = `
      <label for="import-portfolio" ${addHtml}>${game.i18n.localize('MM3.IMPORTATIONS.ChoisirPortfolio')}</label>
      <input type="file" id="import-portfolio" name="import-portfolio" class="import-all" accept="text/xml">
    `;

    // A janela fecha logo; a importação segue por conta própria.
    const importar = async dialog => {
      try {
        const target = dialog.element.querySelector('#import-portfolio').files[0];
        const file = await readTextFromFile(target);
        let temp = file.replace(/&quot;/g, '#quot;');
        temp = temp.replace(/&[^;]+;/g, '');

        if (temp[0] == "\"") { // Remove the wrapping doublequotes
          temp = temp.substr(1, temp.length - 2);
        }

        const json = JSON.parse(xml2json(parseXML(temp), "\t"));
        const data = json.document.public.character;

        if(Array.isArray(data)) {
          // Iterate over each character in the DC file and create a new   actor
          for (const characterData of data) {
            await processCharacterData(characterData);
          }
        } else {
          await processCharacterData(data);
        }

      } catch (error) {
        ui.notifications.error(game.i18n.localize('MM3.IMPORTATIONS.PortfolioError'));
      }
    };

    new DialogoMM3({
      window: {title: game.i18n.localize('MM3.IMPORTATIONS.Portfolio')},
      classes: ["mm3-import-all"],
      classeDialog: false,
      position: {width: 400},
      content: DialogoMM3.conteudo(html),
      buttons: [{
        action: "one",
        label: 'MM3.IMPORTATIONS.Importer',
        callback: (event, button, dialog) => {
          importar(dialog);
          return true;
        },
      }],
    }).render({force: true});
  });

  addJabImportButtonToActorDirectory(setting, rodape);

});



//import { parseInput } from './parse_simple_character.mjs';



function addJabImportButtonToActorDirectory(setting, rodape) {
  let addHtml = ``;

  if(setting !== 'default') {
    addHtml += `style='font-family:"${setting}"'`;
  }

  rodape.append(`<button type="button" class='import-simple mm3-import-btn' ${addHtml}><i class="fa-solid fa-paste"></i> ${game.i18n.localize("MM3.IMPORTATIONS.JabsBtn")}</button>`);

  rodape.find("button.import-simple").on( "click", async function() {
    const whatMenu = game.settings.get("mutants-and-masterminds-3e", "menu");

    let html = ``;

      /*html+=`
      <label for="import-simple" ${addHtml}>Choose folder to import json files</label>
      <input type="file" id="import-simple" name="import-simple" class="import-all" accept="text/txt" webkitdirectory mozdirectory>
      </p>
      `*/

      html+=`<label for ="import-simple-text" ${addHtml}>${game.i18n.localize("MM3.IMPORTATIONS.JabsDescription")}
      <textarea id="import-simple-text" name="import-simple-text" rows="40" cols="50"></textarea>
    `;

    // A janela fecha logo; a importação segue por conta própria.
    const importar = async dialog => {
      // Um texto que o leitor não entende avisa na tela em vez de falhar em silêncio.
      try {
        const text = dialog.element.querySelector('#import-simple-text').value;
        const actorJson = parseInput(text);
        let characterData = convertToProcessableCharacterData(actorJson)
        await processCharacterData(characterData);
      } catch (error) {
        console.error('MM3 | importação de texto', error);
        ui.notifications.error(game.i18n.localize('MM3.IMPORTATIONS.PortfolioError'));
      }
    };

    new DialogoMM3({
      window: {title: game.i18n.localize("MM3.IMPORTATIONS.JabsTitle")},
      classes: ["mm3-import-all"],
      classeDialog: false,
      position: {width: 520},
      content: DialogoMM3.conteudo(html),
      buttons: [
      /* commented out as we don't want to open up web site crawling without the website's permission
        one: {
         label: "Start Import From Folder",
         callback: async (html) => {

            const files = html.find('#import-simple')[0].files;
            for (let i = 0; i < files.length; i++) {
              try{
              const target = files[i];
              const file = await readTextFromFile(target);
              const actorJson = JSON.parse(file, "\t");

              let characterData = convertToProcessableCharacterData(actorJson)
              await processCharacterData(characterData);
            }
            catch (error) {
              ui.notifications.error(error + error.stack);
              console.log(error + error.stack);
              console.log
              continue
            }
          }

          }


        },*/
        {
          action: "two",
          label: "MM3.IMPORTATIONS.JabsValider",
          callback: (event, button, dialog) => {
            importar(dialog);
            return true;
          },
        }
      ],
    }).render({force: true});
  });
}

function convertToProcessableCharacterData(parsedData){
  let characterData ={};
  characterData.attributes = {};

  characterData.attributes.attribute = [];
  characterData.active = "yes";
  characterData.nature = "normal";
  characterData.role=parsedData.role;
  characterData.type= "";
  characterData.name = parsedData.name + "(Jab's Build)";
  characterData.de

  characterData.powerpoints={};
  if(parsedData.total==null){
    // likely a bogus file
    return characterData;
  }
  characterData.powerpoints.text = parsedData.total.total+" PP";
  characterData.powerpoints = parsedData.total.total;

  characterData.powerLevel = {};
  characterData.powerLevel.value = parsedData.powerLevel;
  characterData.powerLevel.text = "PL "+parsedData.powerLevel;

  characterData.resources={};
  characterData.resources.resource=  [];
  characterData.resources.resource.push({name:"Abilities",spent:parsedData.total.abilities});
  characterData.resources.resource.push({name:"Powers",spent:parsedData.total.powers});
  characterData.resources.resource.push({name:"Advantages",spent:parsedData.total.advantages});
  characterData.resources.resource.push({name:"Skills",spent:parsedData.total.skills});
  characterData.resources.resource.push({name:"Defenses",spent:parsedData.total.defenses});

  characterData.resources.currentpl = parsedData.powerLevel;

  characterData.personal={};
  characterData.attributes={}
  characterData.attributes.attribute=[];
  characterData.attributes.attribute.push(
    {
      name:"Strength",
      base:parsedData.strength.base,
      text:parsedData.strength.base,
      modified:parsedData.strength.totalWithPowers ==0? parsedData.strength.base : parsedData.strength.totalWithPowers,
      cost:{}
  });
  characterData.attributes.attribute.push({name:"Stamina",base:parsedData.stamina.base,text:parsedData.stamina.base, modified:parsedData.stamina.totalWithPowers==null? parsedData.stamina.base : parsedData.stamina.totalWithPowers,cost:{} });
  characterData.attributes.attribute.push({name:"Agility",base:parsedData.agility.base,text:parsedData.agility.base,  modified: parsedData.agility.totalWithPowers==null? parsedData.agility.base : parsedData.agility.totalWithPowers,cost:{} });
  characterData.attributes.attribute.push({name:"Dexterity",base:parsedData.dexterity.base,text:parsedData.dexterity.base, modified:parsedData.dexterity.totalWithPowers==null? parsedData.dexterity.base : parsedData.dexterity.totalWithPowers,cost:{} });
  characterData.attributes.attribute.push({name:"Fighting",base:parsedData.fighting.base,text:parsedData.fighting.base, modified:parsedData.fighting.totalWithPowers==null? parsedData.fighting.base : parsedData.fighting.totalWithPowers,cost:{} });
  characterData.attributes.attribute.push({name:"Intellect",base:parsedData.intelligence.base,text:parsedData.intelligence.base, modified:parsedData.intelligence.totalWithPowers==null? parsedData.intelligence.base : parsedData.intelligence.totalWithPowers,cost:{} });
  characterData.attributes.attribute.push({name:"Awareness",base:parsedData.awareness.base,text:parsedData.awareness.base, modified:parsedData.awareness.totalWithPowers==null? parsedData.awareness.base : parsedData.awareness.totalWithPowers,cost:{} });
  characterData.attributes.attribute.push({name:"Presence",base:parsedData.presence.base,text:parsedData.presence.base, modified:parsedData.presence.totalWithPowers==null? parsedData.presence.base : parsedData.presence.totalWithPowers,cost:{} });
  characterData.attributes.attribute.push({name:"Strength",base:parsedData.strength.base,text:parsedData.strength.base, modified:parsedData.strength.totalWithPowers==null? parsedData.strength.base : parsedData.strength.totalWithPowers,cost:{} });

  characterData.defenses={};
  characterData.defenses.defense=[];
  //loop over parsedData.defenses and add to characterData.defenses.defense


  for (let i = 0; i < parsedData.defenses[0].defenseTypes.length; i++) {
    let cost={};
    let defense = parsedData.defenses[0].defenseTypes[i];

    let firstDefenseNumber = defense.defenseNumber;
    let secondDefenseNumber = 0;
    let defenseModifiers = defense.defenseModifiers;

    if (defenseModifiers.length==2)
    {
        firstDefenseNumber = defenseModifiers[0].modifier;
        secondDefenseNumber = defenseModifiers[1].modifier;
        cost.value = secondDefenseNumber - firstDefenseNumber
        cost.value = secondDefenseNumber - cost.value - defense.defenseNumber;

    }
    else
    {
      if (defenseModifiers.length==1)
      {
          secondDefenseNumber = defenseModifiers[0].modifier;
          cost.value = secondDefenseNumber - defense.defenseNumber
          //cost.value = secondDefenseNumber - cost.value - defense.defenseNumber


      }
    }
    if(secondDefenseNumber==0)
    {
      secondDefenseNumber = firstDefenseNumber;
    }

    if (defenseModifiers.length==0)
    {
      let defenseBaseStat;
      if(defense.defenseType=="Dodge")
      {
          defenseBaseStat = characterData.attributes.attribute.find(element => element.name === "Agility");
      }
      if(defense.defenseType=="Parry")
      {
          defenseBaseStat = characterData.attributes.attribute.find(element => element.name === "Fighting");
      }
      if(defense.defenseType=="Fortitude")
      {
          defenseBaseStat = characterData.attributes.attribute.find(element => element.name === "Stamina");
      }
      if(defense.defenseType=="Toughness")
      {
          defenseBaseStat = characterData.attributes.attribute.find(element => element.name === "Stamina");
      }
      if(defense.defenseType=="Will")
      {
          defenseBaseStat = characterData.attributes.attribute.find(element => element.name === "Awareness");
      }
      //secondDefenseNumber = defenseBaseStat.modified;
      if(defenseBaseStat){
        cost.value =   defense.defenseNumber - defenseBaseStat.modified
        characterData.defenses.defense.push({name:defense.defenseType,  abbr: defense.defenseType, base: firstDefenseNumber, modified: secondDefenseNumber, impervious: 0, text: firstDefenseNumber+"/"+secondDefenseNumber, cost: cost});

      }


    }

      characterData.defenses.defense.push({name:defense.defenseType,  abbr: defense.defenseType, base: firstDefenseNumber, modified: secondDefenseNumber, impervious: 0, text: firstDefenseNumber+"/"+secondDefenseNumber, cost: cost});
    //to do check impervious
  }

  characterData.initiative={};
  let initiative =null;
  try{
    initiative = parsedData.offense.find(element => element.name === "Initiative");
  }catch(error){
  }
  let attackWithPower =0;
  if(initiative!=null){
    attackWithPower = initiative.attackWithPower;
    if(attackWithPower==0)
    {
      attackWithPower = initiative.attack;
    }
  }
  characterData.initiative.total = attackWithPower;


  characterData.attacks={};
  characterData.attacks.attack=[];

  for (let i = 0; i < parsedData.offense.length; i++) {
    let attack = parsedData.offense[i];
    if(attack!=null && attack.name!="Initiative"){

      characterData.attacks.attack.push({name:attack.name, attack:attack.attack, effect:attack.effect,
        area:attack.area, type:attack.type, range:attack.range, effectType:attack.effectType, damageClass:attack.damageClass});
    }
  }
  characterData.skills={};
  characterData.skills.skill=[];
  for (let i = 0; i < parsedData.skills.length; i++) {
    let skill = parsedData.skills[i];
    if(skill!=null){
      let power = skill.powerName;
      let value="";

      if(power){
        value = "+" + skill.totalWithStat +"/" + skill.totalWithPower
      }
      else{
        value = "+" + skill.totalWithStat
      }
      let cost = {};
      cost.value = skill.ranks / 2;
      let attrbonus = skill.totalWithStat - skill.ranks;
      characterData.skills.skill.push({name:skill.name, attrbonus:attrbonus, value, base:skill.ranks, description:"", cost:cost});
    }
  }
  characterData.advantages={};
  characterData.advantages.advantage=[];
  for (let i = 0; i < parsedData.advantages.length; i++) {
    let advantage = parsedData.advantages[i];
    if(advantage!=null){
      let advantageName = advantage.name;
      if(advantage.rank!=null){
        advantageName = advantage.name +" "+ advantage.rank;
      }
      else{
        advantageName = advantage.name;
      }

      // Vantagem sem número no texto tem uma graduação (e custa 1 PP), não zero.
      const graduacao = advantage.rank ?? 1;
      let cost={ value:graduacao};

      characterData.advantages.advantage.push({name:advantageName, ranks:graduacao, description:"", cost:cost});
    }
  }
  //TO DO figure out advantage category

  characterData.powers={};
  characterData.powers.power=[];
  convertPowersToCharacterData(characterData.powers.power, parsedData.powers.powers, characterData);


  characterData.gear={}
  characterData.gear.item=[];

  for (let i = 0; i < parsedData.equipment.length; i++) {
    let equipment = parsedData.equipment[i];
    if(equipment!=null){

      characterData.gear.item.push({name:equipment.name, description:"", cost:{text:"", value:""}});
    }
  }

  characterData.complications={};
  characterData.complications.complication=[];
  for (let i = 0; i < parsedData.complications.length; i++) {
    let complication = parsedData.complications[i];
    if(complication!=null){
      characterData.complications.complication.push({name:complication.name, description: complication.subject +","+ complication.description});
    }
  }

  return characterData;
}

function convertPowersToCharacterData(powers, simplePowers, characterData){
  if(simplePowers!=undefined && simplePowers!=null){
      for (let i = 0; i < simplePowers.length; i++) {
      let simplePower = simplePowers[i];
      if(simplePower!=null){
        let power = {};
        if(simplePower.alias){
          power.name = simplePower.alias + ":" + simplePower.name;

        }
        else{
          power.name = simplePower.name;
        }
        power.ranks = simplePower.rank;
        power.name = power.name + " " + power.ranks;
        power.cost = {text:"", value:""};
        power.descriptors ={};
        power.descriptors.descriptor = [];

        convertDescriptors(power, simplePower);
        if(simplePower.effect){

          power.descriptors.descriptor.push({name:simplePower.effect.value});
          power.description = simplePower.effect.value;
        }
        convertExtras(power, simplePower);
        convertFlaws(power, simplePower);
        convertFeats(power, simplePower);
        //parse childer in loop
        if(simplePower.children!=null){
          power.otherpowers = {};
          power.otherpowers.power = [];

          convertPowersToCharacterData(power.otherpowers.power, simplePower.children , characterData);
        }

        if(simplePower.affliction){
          let affliction = simplePower.affliction;
          if(affliction.resistedBy){
            if(power.description==undefined)
            {
              power.description='';
            }
            power.description+=" Affliction resisted by " + affliction.resistedBy + "; "
            for(let k =0; k < affliction.degrees.length; k++){
              let degree = affliction.degrees[k];
              if(degree!=null){
                power.description+="/"+ degree
              }
            }
          }

        }


        if(simplePower.advantages && simplePower.advantages[0]){
          power.chainedadvantages={};
          power.chainedadvantages.chainedadvantage=[];
          for (let i = 0; i < simplePower.advantages[0].length; i++) {
            let advantage = simplePower.advantages[0][i];
            if(advantage){
              let advantageName = simplePower.advantages[0][i].name;
              if(simplePower.advantages[0][i].rank!=null){
                advantageName = simplePower.advantages[0][i].name +" "+ simplePower.advantages[0][i].rank;
              }
              else{
                advantageName = simplePower.advantages[0][i].name;
              }
              let advantage = {name:advantageName, ranks:simplePower.advantages[0][i].rank, description:"", cost:{text:"", value:""}};
              power.chainedadvantages.chainedadvantage.push(advantage);
              characterData.advantages.advantage.push(advantage);
            }
          }
        }
        if(simplePower.childSkills){
          if(!power.description){
            power.description='';
          }
          for (let j =0; j < simplePower.childSkills.length; j++){
            let skill = simplePower.childSkills[j];
            power.description+=" "+ skill.name + " +" + skill.ranks + " (" + skill.totalWithStatAndPowers +" )";
          }

        }
        if(simplePower.linkedTo)
        {
          power.description +=" \n Linked to " + simplePower.linkedTo.name + " " + simplePower.linkedTo.rank

        }
        powers.push(power);
      }
    }
  }
}

function convertDescriptors(power, simplePower){
  power.descriptors = {};
  power.descriptors.descriptor = [];
  let descriptors = simplePower.descriptors;
  if(descriptors!=null && descriptors!=undefined){
    for (let i = 0; i < descriptors.length; i++) {
      let descriptor = descriptors[i];
      if(descriptor!=null){
        power.descriptors.descriptor.push({name:descriptor.name});
      }
    }
  }
}

function convertExtras(power, simplePower){
  power.extras = {};
  power.extras.extra = [];
  let extras = simplePower.extras;
  for (let i = 0; i < extras.length; i++) {
    let extra = extras[i];
    if(extra!=null){
      if(extra.modifier!=null){
        extra.name = extra.name + " " + extra.modifier;
      }
      power.extras.extra.push({name:extra.name, ranks:extra.modifier});
    }
  }
}

  function convertFlaws(power, simplePower){
    power.flaws = {};
    power.flaws.flaw = [];
    let flaws = simplePower.flaws;
    if(flaws!=null && flaws!=undefined){
      for (let i = 0; i < flaws.length; i++) {
        let flaw = flaws[i];
        if(flaw!=null){
          if(flaw.modifier!=null){
            flaw.name = flaw.name + " " + flaw.modifier;
          }

          power.flaws.flaw.push({name:flaw.name, ranks:flaw.modifier});
        }
      }
    }
  }

  function convertFeats(power, simplePower){
  let extras = simplePower.feats;
  if(extras){
    for (let i = 0; i < extras.length; i++) {
      let extra = extras[i];
      if(extra!=null){
        if(extra.modifier!=null){
          extra.name = extra.name + " " + extra.modifier;
        }
        power.extras.extra.push({name:extra.name, ranks:extra.modifier});
      }
    }
  }
}

Hooks.on('deleteItem', (doc, options, userId) => {
  toggler.clearForId(doc.id);
  clearFolds(doc.id, doc.parent?.id ?? null);

  // Apagar uma individualidade da ficha leva junto tudo o que ela deu ao personagem.
  if(doc.type === 'quirk' && userId === game.user.id) aoApagarQuirk(doc);
});

Hooks.on('deleteActor', doc => {
  toggler.clearForId(doc.id);
  clearFolds(doc.id);
});

/** Identifica um botão do cartão para marcar que já foi usado (sem pontos: vira chave de flag). */
function chaveDoBotao(botao) {
  const tgt = botao.data('target');

  return botao.hasClass('btnBlessure') ? `${tgt}-lesao` : `${tgt}-${botao.data('type')}-${botao.data('vs')}`;
}

/**
 * Marca no cartão que um botão já foi resolvido, para o mestre e o jogador não aplicarem o mesmo golpe duas vezes.
 * Quem não pode alterar a mensagem pede ao mestre conectado, pelo socket do sistema.
 */
async function marcarResolvido(message, chave) {
  if(!message?.id || !chave) return;

  if(message.canUserModify(game.user, 'update')) await message.setFlag(SYS, 'resolvidos', {[chave]:true});
  else game.socket.emit(`system.${SYS}`, {acao:'resolvido', mensagem:message.id, chave:chave});
}

Hooks.on('renderChatMessageHTML', (message, element, data) => {
  const html = $(element);
  const isInitiative = message?.flags?.core?.initiativeRoll ?? false;
  const user = game.user;

  // O que só o mestre vê sai antes de tudo: nada do que vem abaixo pode impedir isso.
  if(!user.isGM) html.find('div.toHide').remove();

  // O cartão usa a cor de destaque (e as fontes) do personagem que rolou.
  let speaker = null;
  try { speaker = ChatMessage.implementation.getSpeakerActor(message?.speaker ?? {}); } catch (e) { /* sem orador */ }

  accessibility(speaker ?? null, html)

  // Botões de salvamento e de lesão: só para quem é dono do alvo. Se o alvo saiu de todas as cenas, só o mestre
  // continua vendo o botão (e o clique avisa).
  html.find('button.btnRoll, button.btnBlessure').each(function() {
    const botao = $(this);
    const token = tokenPorId(botao.data('target'));
    const dono = token?.actor ? token.actor.isOwner : user.isGM;

    if(!dono) {
      botao.parent().hide();
      return;
    }

    if(message?.flags?.[SYS]?.resolvidos?.[chaveDoBotao(botao)]) {
      botao.addClass('is-resolved').attr('data-tooltip', game.i18n.localize('MM3.SALV.Resolvido'));
    }
  });

  // Clique no cartão: abre ou fecha o detalhe dos dados, como nas rolagens nativas do Foundry.
  html.find('.mm3-roll div.dice-result, .mm3-rollpwr div.dice-result').click(ev => {
    if(ev.target.closest('button, a')) return;

    ev.currentTarget.closest('.dice-roll')?.classList.toggle('expanded');
  });

  html.find('button.btnRoll').click(async ev => {
      ev.stopPropagation();
      const target = $(ev.currentTarget);
      const savetype = target.data('savetype');
      const dataAtk = target.data('datk') || {};
      const dataStr = target.data('dstr') || {};
      const typeAtk = target.data('type');
      const token = tokenPorId(target.data('target'));
      const chave = chaveDoBotao(target);
      let vs = Number(target.data('vs')) || 0;

      if(!token?.actor) return ui.notifications.warn(game.i18n.localize('MM3.SALV.SemAlvo'));
      if(!token.actor.isOwner) return;

      // Já rolado por alguém: só de propósito (Shift) rola de novo.
      if(message?.flags?.[SYS]?.resolvidos?.[chave] && !ev.shiftKey) {
        return ui.notifications.info(game.i18n.localize('MM3.SALV.Resolvido'));
      }

      const saveScore = salvamentoDoAlvo(token.actor, savetype);
      if(saveScore === null) return;

      let name = `${game.i18n.localize(CONFIG.MM3.defenses[savetype])}`;

      // Impenetrável: efeito fraco demais não passa, a não ser pelo que o ataque tiver de Penetrante.
      const imp = checarImpenetravel(token.actor, savetype, typeAtk, dataAtk, vs);

      if(imp?.bloqueia) {
        await createMessage({
          speaker: {actor:token.actor.id, token:token.id, alias:token.name},
          style: CONST.CHAT_MESSAGE_STYLES.OTHER,
          content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', {
            flavor:name,
            text:game.i18n.format('MM3.SALV.Impenetravel', {n:imp.imp, r:imp.grad}),
          }),
        });
        await marcarResolvido(message, chave);
        return;
      }

      if(imp) {
        vs = imp.cd;
        name = `${name} · ${game.i18n.format('MM3.SALV.Penetrante', {n:imp.pen})}`;
      }

      const rolou = await rollVs(token.actor, name, saveScore, vs, {typeAtk:typeAtk, atk:dataAtk, str:dataStr, tkn:token}, {alt:ev.altKey});

      if(rolou) await marcarResolvido(message, chave);
  });

  html.find('button.btnBlessure').click(async ev => {
      ev.stopPropagation();
      const target = $(ev.currentTarget);
      const type = target.data('type');
      const token = tokenPorId(target.data('target'));
      const marcas = message?.flags?.[SYS] ?? {};
      const incremento = Number(marcas.incremento) || 0;
      const chave = chaveDoBotao(target);

      if(!token?.actor) return ui.notifications.warn(game.i18n.localize('MM3.SALV.SemAlvo'));
      if(!token.actor.isOwner || !marcas.blessures || incremento <= 0) return;

      // Letal e não letal são o mesmo golpe: escolhido um, o outro só de propósito (Shift).
      if(marcas.resolvidos?.[chave] && !ev.shiftKey) {
        return ui.notifications.info(game.i18n.localize('MM3.SALV.Resolvido'));
      }

      // A lesão soma ao contador escolhido, que pode ter mudado desde a rolagem.
      const campo = type === 'NL' ? 'blessureNL' : 'blessure';
      const txtType = game.i18n.localize(type === 'NL' ? 'MM3.ROLL.TypeBlessureNL' : 'MM3.ROLL.TypeBlessureL');

      await token.actor.update({[`system.${campo}`]:(Number(token.actor.system?.[campo]) || 0) + incremento});

      const saveMsgData = {
        speaker: {
          actor: token.actor?.id || null,
          token: token?.id || null,
          alias: token?.name || null,
        },
        style: CONST.CHAT_MESSAGE_STYLES.OTHER,
        content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', {
          flavor:token?.name,
          text:game.i18n.format('MM3.ROLL.SubitBlessure', {value:incremento, type:txtType}),
        }),
      };
      await createMessage(saveMsgData);
      await marcarResolvido(message, chave);
  });

  if(isInitiative) {
    $(html.find('span.flavor-text')).remove();
    $(html.find('div.dice-roll')).addClass('mm3-roll');
    $(html.find('div.dice-roll h4:last-of-type')).addClass('result');

    const diceFormula = $(html.find('div.dice-roll div.dice-formula'));
    const diceTotal = $(`<h4 class="dice-total flavor">${game.i18n.localize("MM3.ROLL.Initiative")} !</h4>`);
    const diceTotalFormula = $(`<h4 class="dice-total formula">${diceFormula.text().toUpperCase()}</h4>`);
    const diceResult = $(html.find('div.dice-roll h4.dice-total.result'));
    const diceBottom = $(`<h4 class="bottom"></h4>`);

    if(diceTotalFormula.text().toLowerCase().includes("3d20dldh")) {
      diceTotalFormula.text(diceTotalFormula.text().replace("3D20DLDH", "3D20"));
    }

    diceFormula.after(diceTotal);
    diceTotal.after(diceTotalFormula);
    diceResult.after(diceBottom);
    diceFormula.remove();
  }

  decorarMensagem(message, element, speaker);
});

/** Imagem de quem fala na mensagem: o token (se tiver arte própria) ou o retrato do ator. */
function imagemDoOrador(message, actor) {
  const sp = message?.speaker ?? {};
  const token = sp.token ? (game.scenes.get(sp.scene) ?? canvas?.scene)?.tokens?.get(sp.token) : null;
  const video = src => /\.(webm|mp4|m4v|ogv)(\?|$)/i.test(src ?? '');
  const padrao = src => !src || src === CONST.DEFAULT_TOKEN || video(src);

  const arte = [token?.texture?.src, actor?.prototypeToken?.texture?.src].find(src => !padrao(src));
  if(arte && arte !== actor?.img) return {src:arte, token:true};
  if(actor?.img && !video(actor.img)) return {src:actor.img, token:false};

  return null;
}

/**
 * Mensagem com cartão do sistema: ganha o fio na cor do herói (classe mm3-msg; a cor vem de
 * --mm3-accent-user, posta por accessibility) e o retrato de quem rolou no cabeçalho.
 */
function decorarMensagem(message, element, actor) {
  if(!element?.querySelector?.('.mm3-roll, .mm3-rollpwr, .mm3-msgdata')) return;

  element.classList.add('mm3-msg');

  const header = element.querySelector('.message-header');
  if(!header || header.querySelector('.mm3-avatar')) return;

  const imagem = imagemDoOrador(message, actor);
  if(!imagem) return;

  const img = document.createElement('img');
  img.className = imagem.token ? 'mm3-avatar is-token' : 'mm3-avatar';
  img.src = imagem.src;
  img.alt = '';
  // Sem loading="lazy": o ChatLog espera todas as imagens do registro (waitForImages) antes de
  // rolar até o fim, e uma imagem preguiçosa fora da tela nunca carrega. A renderização do chat
  // ficava pendurada e travava a barra lateral inteira (abas sem resposta ao clique).
  header.prepend(img);
}

Hooks.on('userConnected', (User, boolean) => {
  const whatMenu = game.settings.get("mutants-and-masterminds-3e", "menu");
  $("section#ui-left").removeClass(['bleuclair', 'violetclair', 'violet', 'bleufonce']);
  $("div#sidebar.app").removeClass(['bleuclair', 'violetclair', 'violet', 'bleufonce']);

  $("section#ui-left").addClass(whatMenu);
  $("div#sidebar.app").addClass(whatMenu);
});

// Condição combinada removida: tira as condições que ela tinha criado (marcadas com origin "status"), menos as
// que outra condição que continua no ator também dá. Só o cliente que fez a mudança age, para não duplicar com
// mestre e jogador conectados.
Hooks.on("deleteActiveEffect", async (effect, options, userId) => {
  if(userId !== game.user.id) return;
  const actor = effect.parent;
  if(!(actor instanceof Actor)) return;
  const combinadas = id => (CONFIG.statusEffects.find(se => se.id === id)?.changes ?? []).map(c => c.key);
  const restantes = actor.effects.filter(e => e.id !== effect.id);
  const dadasPorOutras = new Set(restantes.flatMap(e => [...e.statuses].flatMap(combinadas)));
  const apagar = [];

  for(const id of effect.statuses) {
    for(const sub of combinadas(id)) {
      if(dadasPorOutras.has(sub)) continue;
      // Criada pela combinação: o Foundry 14 guarda o origin "status" em flags.core.originText.
      const fx = restantes.find(e => e.statuses.has(sub) && (e.origin === 'status' || e.flags?.core?.originText === 'status'));
      if(fx && !apagar.includes(fx.id)) apagar.push(fx.id);
    }
  }

  const vivos = apagar.filter(id => actor.effects.has(id));

  if(vivos.length === 0) return;

  // Quem apaga os efeitos um a um (uma macro, um módulo) pode chegar antes: a filha que já saiu não é erro.
  try {
    await actor.deleteEmbeddedDocuments("ActiveEffect", vivos);
  } catch (erro) {
    if(!/does not exist/i.test(String(erro?.message ?? erro))) throw erro;
  }
});

Hooks.on("createActiveEffect", async (effect, data, userId) => {
  if(userId !== game.user.id) return;
  if(!(effect.parent instanceof Actor)) return;

  setCombinedEffects(effect.parent, effect.statuses, true);
});

// Atualização do ator que traz a lista de efeitos inteira (importar dados por cima de uma ficha): os efeitos que
// estavam no ator saem, para não ficarem em dobro com os que os itens já aplicam. Só o cliente que fez a mudança
// age; com todos agindo, cada um tentava apagar os mesmos efeitos.
Hooks.on("updateActor", async (actor, data, options, userId) => {
  if(userId !== game.user.id) return;
  if(!Array.isArray(data?.effects) || data.effects.length === 0) return;

  const ids = actor.effects.map(e => e.id);

  if(ids.length > 0) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
});

/** Tipos de rolagem das fichas que viram macro ao serem soltos na barra. */
const ROLAGENS_DE_FICHA = new Set(['caracteristique', 'defense', 'competence', 'attaque', 'pouvoir']);

async function createMacro(bar, data, slot) {
  // Só as rolagens das fichas: macros, itens, diários e tabelas seguem o caminho do Foundry.
  if(!data?.actorId || !ROLAGENS_DE_FICHA.has(data.type)) return;
  // Create the macro command
  const type = data.type;
  const label = data.label;
  const actorId = data.actorId;
  const sceneId = data.sceneId;
  const tokenId = data.tokenId;
  const what = data?.what ?? "";
  const id = data?.id ?? -1;
  const author = data?.author ?? 'personnage';
  const command = type === 'pouvoir' ? `game.mm3.RollMacroPwr("${actorId}", "${sceneId}", "${tokenId}", "${id}", "${author}", event);` : `game.mm3.RollMacro("${actorId}", "${sceneId}", "${tokenId}", "${type}", "${what}", "${id}", "${author}", event);`;

  let img = data.img;
  if(img === "") img = "systems/mutants-and-masterminds-3e/assets/icons/dice.svg";

  // Um espaço vazio clicado antes pode estar esperando uma macro nova: esta tem destino próprio.
  bar?.esquecerPendente?.();

  let macro = await Macro.create({
    name: label,
    type: "script",
    img: img,
    command: command,
    flags: { "mm3.attributMacro": true }
  });
  // A barra do sistema guarda a macro na barra do personagem mostrado.
  if(bar?.atribuir) await bar.atribuir(macro, slot);
  else await game.user.assignHotbarMacro(macro, slot);
  return false;
}

/** Ator de uma macro de rolagem: o do token em que ela foi criada ou, se o token já não existe, o ator da lista. */
function atorDaMacro(actorId, sceneId, tokenId) {
  if(tokenId && tokenId !== 'null') {
    const token = game.scenes.get(sceneId)?.tokens.get(tokenId);

    if(token?.actor) return token.actor;
  }

  return game.actors.get(actorId) ?? null;
}

async function RollMacro(actorId, sceneId, tokenId, type, what, id, author, event) {
  const actor = atorDaMacro(actorId, sceneId, tokenId);

  if(!actor) {
    ui.notifications.warn(game.i18n.localize('MM3.ROLL.SemAtor'));
    return;
  }

  const data = actor.system;
  const hasShift = event?.shiftKey ?? false;
  const hasAlt = event?.altKey ?? false;

  // Ataque: o mesmo caminho da ficha (nome e bônus do próprio ataque, manobras, alvos marcados).
  if(type === 'attaque') return rolarAtaque(actor, getAtk(actor, id)?.data, {alt:hasAlt});

  let name = "";
  let total = 0;

  switch(type) {
    case 'caracteristique':
      name = author === 'vehicule' ? game.i18n.localize(CONFIG.MM3.vehicule[what]) : game.i18n.localize(CONFIG.MM3.caracteristiques[what]);
      total = data.caracteristique?.[what]?.total;
      break;

    case 'defense':
      name = game.i18n.localize(CONFIG.MM3.defenses[what]);
      total = data.defense?.[what]?.total;
      break;

    case 'competence': {
      const comp = data.competence?.[what];
      const sub = comp?.list?.[id];

      if(sub && (what === 'combatcontact' || what === 'combatdistance' || what === 'expertise' || what === 'new')) {
        name = sub.label;
        total = sub.total;
      } else {
        name = id === 'new' ? comp?.label : game.i18n.localize(CONFIG.MM3.competences[what]);
        total = comp?.total;
      }
      break;
    }
  }

  // A perícia, habilidade ou defesa da macro pode ter saído da ficha desde que a macro foi criada.
  if(total === undefined || total === null) {
    ui.notifications.warn(game.i18n.localize('MM3.ROLL.SemTraco'));
    return;
  }

  await rollStd(actor, name ?? "", total, {shift:hasShift, alt:hasAlt});
};

async function RollMacroPwr(actorId, sceneId, tokenId, id, author, event) {
  const actor = atorDaMacro(actorId, sceneId, tokenId);

  if(!actor) {
    ui.notifications.warn(game.i18n.localize('MM3.ROLL.SemAtor'));
    return;
  }

  await rollPwr(actor, id, {shift:event?.shiftKey ?? false, alt:event?.altKey ?? false});
};

Hooks.on("renderGamePause", function () {
  const whatPause = game.settings.get("mutants-and-masterminds-3e", "pauselogo");

  if(whatPause !== 'default') {
    $("#pause img").remove();
    $("#pause figcaption").remove();

    const pause = $("#pause video");

    if(pause.length === 0) $("#pause").append(`<video width="300" height="200" loop autoplay="autoplay"><source src="systems/mutants-and-masterminds-3e/assets/pause/${whatPause}.webm" type="video/webm" /></video>`);
    else $("#pause video").attr('src', `systems/mutants-and-masterminds-3e/assets/pause/${whatPause}.webm`);
    $("#pause video")[0].load();
    $("#pause video")[0].play();
  }
});

Hooks.once("dragRuler.ready", (SpeedProvider) => {
  class MM3SpeedProvider extends SpeedProvider {
      get colors() {
          return [
              {id: "walk", default: 0x00FF00, name: "MM3.Base"},
          ]
      }

      getRanges(token) {
        const baseSpeed = token.actor.system.vitesse.actuel;
        const speed = game.settings.get("mutants-and-masterminds-3e", "speedcalculate") ? speedCalc(baseSpeed) : baseSpeed;

        const ranges = [
          {range: speed, color: "walk"},
        ]

        return ranges
      }
  }

  dragRuler.registerSystem("mutants-and-masterminds-3e", MM3SpeedProvider)
});

Hooks.on('renderTokenHUD', (hud, html, actor) => {
  let toUpdate = undefined;

  if(actor.bar1.attribute === 'blessure') toUpdate = 'bar1';
  if(actor.bar2.attribute === 'blessure') toUpdate = 'bar2';

  if(toUpdate !== undefined) $(html).find(`input[name="${toUpdate}.value"]`).prop("type", "number");
});
