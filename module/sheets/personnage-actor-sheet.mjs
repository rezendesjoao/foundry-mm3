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
      // Só o que tem o que arrastar: as abas também têm a classe "item".
      dragDrop: [{dragSelector: ".draggable, .item[data-item-id], .reorder", dropSelector: null}],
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
    prepareDefenses(context, this.actor);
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
      const item = this.actor.items.get($(ev.currentTarget).parents('.summary').attr('data-item-id'));
      if(!item) return;

      const value = !(item.system?.activate ?? false);
      const link = item.system?.link ?? '';
      const grupo = item.getFlag('mutants-and-masterminds-3e', 'grupo') ?? '';
      const updates = new Map([[item.id, value]]);

      // Poderes do mesmo grupo de ativação ligam e desligam juntos.
      if(grupo !== '') {
        for(const itm of this.actor.items) {
          if(itm.type === 'pouvoir' && itm.getFlag('mutants-and-masterminds-3e', 'grupo') === grupo) updates.set(itm.id, value);
        }
      }

      // Num arranjo, ligar um efeito desliga os outros.
      if(value) {
        const outros = this.actor.items.filter(itm =>
          (itm.system.link === link && itm._id !== item.id && link !== '' && (item.system.special === 'alternatif' || itm.system.special === 'alternatif')) ||
          (itm._id === item.system.link && item.system.special === 'alternatif') ||
          (itm.system.link === item._id && itm.system.special === 'alternatif'));

        for(const itm of outros) if(!updates.has(itm.id)) updates.set(itm.id, false);
      }

      // Uma atualização só, para a ficha redesenhar uma vez.
      await this.actor.updateEmbeddedDocuments('Item', [...updates].map(([_id, ativo]) => ({_id, 'system.activate':ativo})));
    });

    html.find('.variantepwr').change(async ev => {
      const target = $(ev.currentTarget);
      const item = this.actor.items.get(target.parents('.summary').attr('data-item-id'));

      if(item) await item.update({[`system.effectsVarianteSelected`]:target.val()});
    });

    html.find('.import').change(async ev => {
      const target = ev.target.files[0];
      if(!target) return;

      try {
        const file = await readTextFromFile(target);
        let temp = file.replace(/&quot;/g, '#quot;');
        temp = temp.replace(/&[^;]+;/g, '');
        if (temp[0] == "\"") { // remove the wrapping doublequotes
          temp = temp.substr(1, temp.length - 2);
        }

        const json = JSON.parse(xml2json(parseXML(temp), "\t"));
        // Um portfólio com vários personagens vem como lista: nesta ficha entra o primeiro.
        const lista = json?.document?.public?.character;
        const data = Array.isArray(lista) ? lista[0] : lista;

        if(!data) throw new Error('portfólio sem personagem');

        await processImport(this.actor, data);
        await processMinions(this.actor, data);
      } catch (erro) {
        console.error('MM3 | importação do portfólio', erro);
        ui.notifications.error(game.i18n.localize('MM3.IMPORTATIONS.PortfolioError'));
      }
    });

    // Etiquetas de liga e desliga da faixa (capanga).
    html.find('[data-hx-toggle]').click(async ev => {
      const campo = ev.currentTarget.dataset.hxToggle;

      await this.actor.update({[campo]:!foundry.utils.getProperty(this.actor, campo)});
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
   * Converte altura e peso para o sistema de medidas do mundo, só quando o campo é uma medida limpa
   * ("1,70 m", "170cm", "5'7", "62kg", "140 lbs"). Texto livre ("variável", "1,70 m (4 m gigante)") fica como
   * foi digitado: o valor convertido aparece no próprio campo e é gravado no próximo envio da ficha.
   */
  __preparePhisicalDescription(context) {
    const metrico = game.settings.get("mutants-and-masterminds-3e", "measuresystem") === "metric";
    const system = context.data.system;
    const numero = texto => parseFloat(String(texto).replace(',', '.'));

    const altura = String(system.taille ?? '').trim().toLowerCase();
    let metros = null;
    let achado;

    if((achado = /^(\d+)\s*'\s*(\d+)?\s*(?:"|'')?$/.exec(altura))) metros = Number(achado[1]) * 0.3048 + (Number(achado[2]) || 0) * 0.0254;
    else if((achado = /^(\d+(?:[.,]\d+)?)\s*cm$/.exec(altura))) metros = numero(achado[1]) / 100;
    else if((achado = /^(\d+(?:[.,]\d+)?)\s*m$/.exec(altura))) metros = numero(achado[1]);
    // Número sem unidade: até 3 são metros; acima disso, centímetros.
    else if((achado = /^(\d+(?:[.,]\d+)?)$/.exec(altura))) metros = numero(achado[1]) > 3 ? numero(achado[1]) / 100 : numero(achado[1]);

    if(Number.isFinite(metros) && metros > 0) {
      if(metrico) system.taille = `${metros.toFixed(2)}m`;
      else {
        const polegadas = Math.round(metros / 0.0254);
        system.taille = `${Math.floor(polegadas / 12)}'${polegadas % 12}`;
      }
    }

    const peso = String(system.poids ?? '').trim().toLowerCase();
    let quilos = null;

    if((achado = /^(\d+(?:[.,]\d+)?)\s*(?:lbs?|libras?)$/.exec(peso))) quilos = numero(achado[1]) * 0.45359237;
    else if((achado = /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/.exec(peso))) quilos = numero(achado[1]);

    if(Number.isFinite(quilos) && quilos > 0) {
      if(metrico) system.poids = `${Math.round(quilos)}kg`;
      else system.poids = `${Math.round(quilos / 0.45359237)} lbs`;
    }
  }
}
