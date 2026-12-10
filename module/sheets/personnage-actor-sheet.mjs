import {
  xml2json,
  parseXML,
  processImport,
  processMinions,
} from "../helpers/common.mjs";

import { sheetClasses } from "../helpers/ui.mjs";
import {
  decorateAbilities,
  prepareDefenses,
  decorateSkills,
  decorateTalents,
  abilityRadar,
  prepareConditions,
  isCutout,
  activatePortrait,
  activateSteppers,
  activateConditions,
  activateInitiative,
} from "../helpers/hero.mjs";
import { contextoQuirks, ativarPainelQuirks } from "../helpers/quirk.mjs";
import { MM3ActorSheet } from "./base-actor-sheet.mjs";

const { readTextFromFile } = foundry.utils;

/**
 * @extends {MM3ActorSheet}
 */
export class PersonnageActorSheet extends MM3ActorSheet {

  static LIMITED_TEMPLATE = "systems/mutants-and-masterminds-3e/templates/limited-personnage-sheet.html";

  static ALWAYS_EDIT = false;

  /** @inheritdoc */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: sheetClasses(["mm3", "sheet", "actor", "personnage"]),
      template: "systems/mutants-and-masterminds-3e/templates/personnage-actor-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollY: [".sheet-body", ".hx-side"],
      width: 1000,
      height: 820,
      tabs: [{navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "caracteristiques"}],
      dragDrop: [{dragSelector: [".draggable", ".item", ".reorder"], dropSelector: null}],
    });
  }

  /* -------------------------------------------- */

  /** @inheritdoc */
  getData() {
    const context = super.getData();

    this.__preparePhisicalDescription(context);
    this._prepareCompetences(context);
    this._prepareAbilities(context);
    this._prepareDefenses(context);

    if(game.settings.get("mutants-and-masterminds-3e", "stackeddmg")) context.systemData.stackeddmg = true;

    const pp = context.systemData.pp;
    context.ppPercent = pp.total > 0 ? Math.clamp(Math.round((pp.used / pp.total) * 100), 0, 100) : (pp.used > 0 ? 100 : 0);

    // Ficha de herói: dicas, "como funciona" de ataques e poderes, gráfico e modos.
    decorateAbilities(context.abilities);
    prepareDefenses(context);
    decorateSkills(context.systemData.competence.list);
    decorateTalents(context.actor.talents, context.actor.equipements);
    context.quirks = contextoQuirks(this.actor, this.isEditable);
    context.conditions = prepareConditions(this.actor);
    context.hx = {
      ...context.hx,
      radar: abilityRadar(context.abilities),
      ppLeft: (Number(pp.total) || 0) - (Number(pp.used) || 0),
      cutout: isCutout(this.actor.img),
    };

    return context;
  }

  /* -------------------------------------------- */

  /** @inheritdoc */
  activateListeners(html) {
    super.activateListeners(html);

    // Painel de Individualidade: abrir vale para todos; forma e estágio checam permissão.
    ativarPainelQuirks(html, this.actor);

    // Retrato recortado (fundo transparente) fica solto na frente do medalhão.
    activatePortrait(html);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    activateSteppers(html, this.actor);
    activateConditions(html, this.actor);
    activateInitiative(html, this.actor);

    html.find('.pwrActivate').click(async ev => {
      ev.preventDefault();
      const target = $(ev.currentTarget);
      const header = target.parents('.summary');
      const id = header.data('item-id');
      const item = this.actor.items.get(id);
      const isActive = item.system?.activate ?? false;
      const value = isActive ? false : true;
      const link = item.system?.link ?? '';
      let linksFilter = [];

      if(value) {
        linksFilter = this.actor.items.filter(itm =>
          (itm.system.link === link && itm._id !== id && link !== '' && (item.system.special === 'alternatif' || itm.system.special === 'alternatif')) ||
          (itm._id === item.system.link && item.system.special === 'alternatif') ||
          (itm.system.link === item._id && itm.system.special === 'alternatif'));

        for(let l of linksFilter) {
          l.update({['system.activate']:false});
        }
      }

      await item.update({[`system.activate`]:value});
    });

    html.find('.variantepwr').change(async ev => {
      const target = $(ev.currentTarget);
      const header = target.parents('.summary');
      const id = header.data('item-id');
      const item = this.actor.items.get(id);

      item.update({[`system.effectsVarianteSelected`]:target.val()});
    });

    html.find('.import').change(async ev => {
      const target = ev.target.files[0];
      if(!target) return;

      const file = await readTextFromFile(target);
      let temp = file.replace(/&quot;/g, '#quot;');
      temp = temp.replace(/&[^;]+;/g, '');
      if (temp[0] == "\"") { // remove the wrapping doublequotes
        temp = temp.substr(1, temp.length - 2);
      }

      const json = JSON.parse(xml2json(parseXML(temp), "\t"));
      const data = json.document.public.character;
      processImport(this.actor, data);
      processMinions(this.actor, data);
    });

    html.find('span.switchIdentite').click(async ev => {
      const target = $(ev.currentTarget);
      const value = target.data("value") ? false : true;

      this.actor.update({[`system.identite.secret`]:value});
    });

    html.find('a.btnAbs').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');
      const what = target.data('what');
      const value = target?.data('value') ?? false ? false : true;
      let update = {};

      update[`system.${type}.${what}.absente`] = value;

      await this.actor.update(update);
    });
  }

  /* -------------------------------------------- */

  /**
   * Habilidades na ordem da ficha oficial (duas colunas: FOR/VIG/AGI/DES e LUT/INT/PRO/PRE).
   */
  _prepareAbilities(context) {
    const data = context.systemData.caracteristique;
    const short = CONFIG.MM3.LIST.CaracShort;

    context.abilities = CONFIG.MM3.LIST.CaracOrder
      .filter(key => data[key] && !data[key].absente)
      .map(key => {
        const bonus = (Number(data[key].total) || 0) - (Number(data[key].base) || 0) - (Number(data[key].divers) || 0);

        return {
          key,
          label: game.i18n.localize(CONFIG.MM3.caracteristiques[key]),
          abbr: game.i18n.localize(CONFIG.MM3.caracteristiquesshort[short[key]]),
          total: data[key].total,
          base: data[key].base,
          divers: data[key].divers,
          bonus,
          bonusTip: bonus ? this._bonusTip(bonus) : '',
        };
      });
  }

  /**
   * Marca as defesas cujo total inclui algo além de pontos, habilidade e diversos
   * (poderes, vantagens, manobras, lesões), para a ficha explicar a diferença.
   */
  _prepareDefenses(context) {
    for(const defense of Object.values(context.systemData.defense)) {
      const extra = (Number(defense.total) || 0) - (Number(defense.base) || 0) - (Number(defense.carac) || 0) - (Number(defense.divers) || 0);

      defense.extra = extra;
      defense.extraTip = extra ? this._bonusTip(extra) : '';
    }
  }

  _bonusTip(value) {
    return game.i18n.format('MM3.Modifie', {value: value > 0 ? `+${value}` : `${value}`});
  }

  _prepareCompetences(context) {
    const data = context.data.system.competence;
    const keys = Object.keys(data);
    const list = {};

    keys.forEach(key => {
      const get = data[key];
      const canAdd = get?.canAdd || false;
      const carCanChange = get?.carCanChange || false;
      const isNew = get?.new || false;

      list[key] = {
        order:isNew ? 'zzzzzz' : game.i18n.localize(CONFIG.MM3.competences[key]),
        label:isNew ? get.label : game.i18n.localize(CONFIG.MM3.competences[key]),
        total:get?.total || 0,
        carac:get?.carac || 0,
        car:get.car,
        rang:get.rang,
        autre:get.autre,
        canAdd:canAdd,
        carCanChange:carCanChange,
        new:isNew,
      }

      if(canAdd || isNew) {
        list[key].list = get?.list || {};
      }
    });

    const sortedList = Object.keys(list).sort((a, b) => list[a].order.localeCompare(list[b].order)).reduce((obj, key) => {
      obj[key] = list[key];
      return obj;
    }, {});

    context.systemData.competence.list = sortedList;
  }

  /**
   * Converte altura e peso para o sistema de medidas do mundo.
   * Campos vazios continuam vazios: a ficha não inventa medidas.
   */
  __preparePhisicalDescription(context) {
    const mesureSystem = game.settings.get("mutants-and-masterminds-3e", "measuresystem");
    const system = context.data.system;
    const heightStr = (system.taille ?? '').trim().toLowerCase();
    const weightStr = (system.poids ?? '').trim().toLowerCase();

    // --- HEIGHT PARSING ---
    if(heightStr !== '') {
      let heightMeters = 0;

      if (heightStr.includes("'")) {
        // format like 6'2
        const parts = heightStr.split("'");
        const feet = parseInt(parts[0]) || 0;
        const inches = parseInt(parts[1]) || 0;
        heightMeters = feet * 0.3048 + inches * 0.0254;
      } else if (heightStr.endsWith("cm")) {
        const cm = parseFloat(heightStr.replace(/[^\d.,]/g, '').replace(',', '.'));
        heightMeters = cm / 100;
      } else if (heightStr.endsWith("m")) {
        heightMeters = parseFloat(heightStr.replace(/[^\d.,]/g, '').replace(',', '.'));
      } else {
        // fallback: assume number in meters
        heightMeters = parseFloat(heightStr.replace(',', '.')) || 0;
      }

      // Texto livre ("variável", "gigante"...) é mantido como está.
      if(Number.isFinite(heightMeters) && heightMeters > 0) {
        if (mesureSystem === "metric") {
          system.taille = `${heightMeters.toFixed(2)}m`;
        } else {
          const totalInches = Math.round(heightMeters / 0.0254);
          system.taille = `${Math.floor(totalInches / 12)}'${totalInches % 12}`;
        }
      }
    }

    // --- WEIGHT PARSING ---
    if(weightStr !== '') {
      let weightKg = 0;

      if (weightStr.includes("lb")) {
        const lbs = parseFloat(weightStr.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
        weightKg = lbs * 0.45359237;
      } else if (weightStr.endsWith("kg")) {
        weightKg = parseFloat(weightStr.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
      } else {
        // fallback assume numeric already in kg
        weightKg = parseFloat(weightStr.replace(',', '.')) || 0;
      }

      if(Number.isFinite(weightKg) && weightKg > 0) {
        if (mesureSystem === "metric") system.poids = `${Math.round(weightKg)}kg`;
        else system.poids = `${Math.round(weightKg / 0.45359237)} lbs`;
      }
    }
  }
}
