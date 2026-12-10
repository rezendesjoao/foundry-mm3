import {
  prepareEffects,
  loadEffectsContext,
  loadEffectsHTML,
  loadEffectsClose,
} from "../helpers/common.mjs";

import { apagarCampo } from "../helpers/dados.mjs";
import { powerGuide } from "../helpers/hero.mjs";
import { MM3ItemSheet } from "./base-item-sheet.mjs";

const TextEditor = foundry.applications.ux.TextEditor.implementation;

/**
 * @extends {MM3ItemSheet}
 */
export class PouvoirItemSheet extends MM3ItemSheet {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["pouvoir"],
    position: {width: 860, height: 800},
  };

  /** @inheritDoc */
  static PARTS = {
    ficha: {
      template: "systems/mutants-and-masterminds-3e/templates/pouvoir-item-sheet.html",
      // A ficha é redesenhada a cada valor alterado: a rolagem fica onde estava.
      scrollable: [".sheet-body"],
    },
  };

  /** @inheritDoc */
  static ABAS = [{navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "pouvoirs"}];

  /* -------------------------------------------- */

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    prepareEffects(this.item, context);
    loadEffectsContext(context);
    this._prepareList(context);

    // Custo exibido no cabeçalho: o que de fato entra na conta do personagem.
    const system = context.systemData;
    const reduced = system.special === 'alternatif' || (system.special === 'dynamique' && system.link !== '');
    context.costShown = reduced ? system.cout.total : system.cout.totalTheorique;

    // Guia do editor: o que cada escolha significa e a conta do custo, em palavras.
    const cout = system.cout ?? {};
    const per = String(cout.parrangtotal ?? 0);
    context.hxp = {
      ...powerGuide(system, {cost: context.costShown, theorique: reduced ? cout.totalTheorique : null}),
      perRank: per,
      perRankLabel: per.includes(':') ? game.i18n.format('MM3.HX.EDITOR.PerRanks', {n: per.split(':')[1]}) : game.i18n.localize('MM3.HX.EDITOR.PerRank'),
      fixed: (Number(cout.modfixe) || 0) + (Number(cout.divers) || 0),
      special: ['standard', 'alternatif', 'dynamique'].map(key => ({
        key,
        selected: system.special === key,
        icon: {standard: 'fa-bolt', alternatif: 'fa-shuffle', dynamique: 'fa-sliders'}[key],
        label: game.i18n.localize({standard: 'MM3.POUVOIR.Standard', alternatif: 'MM3.POUVOIR.Alternatif', dynamique: 'MM3.POUVOIR.Dynamique'}[key]),
        hint: game.i18n.localize(`MM3.HX.EDITOR.SPECIAL.${key}`),
      })),
    };

    return context;
  }

  /* -------------------------------------------- */

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    const html = $(this.form);

    loadEffectsHTML(html, this.item);

    html.find('select.duration').change(ev => {
      const target = $(ev.currentTarget);
      const value = target.val();

      if(value === 'permanent') this.item.update({[`system.activate`]:true});
      else this.item.update({[`system.activate`]:false});
    });

    html.find('a.add').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');

      switch(type) {
        case 'descripteurs':
          const dataDescripteurs = Object.keys(this.item.system.descripteurs);
          const maxKeysComplication = dataDescripteurs.length ? Math.max(...dataDescripteurs) : 0;

          this.item.update({[`system.descripteurs.${maxKeysComplication+1}`]:""});
          break;
      }
    });

    html.find('i.delete').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');
      const id = target.data('id');

      switch(type) {
        case 'descripteurs':
        case 'extras':
        case 'defauts':
          await this.item.update(apagarCampo({}, `system.${type}.${id}`));
          break;
      }
    });

    html.find('div.modificateurs a.btn').click(async ev => {
      const target = $(ev.currentTarget);
      const mod = target.data('mod');
      const id = target.data('id');
      const type = target.data('type');

      this._setCostType(`system.${mod}.${id}.data.cout`, type);
    });

    html.find('a.special').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');

      this.item.update({[`system.special`]:type});
    });

    html.find('i.create').click(async ev => {
      const target = $(ev.currentTarget);
      const mod = target.data('mod');
      const data = this.item.system[mod];

      const dataMod = Object.keys(data);
      const maxKeysMod = dataMod.length ? Math.max(...dataMod) : 0;

      this.item.update({[`system.${mod}.${maxKeysMod+1}`]:{
        name:"",
        data:{
          description:"",
          cout:{
            fixe:true,
            rang:false,
            value:0
          }
        }
      }});
    });
  }

  async _onDrop(event) {
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    const cls = getDocumentClass(data?.type);
    if ( !cls || !(cls.collectionName in Adventure.contentFields) ) return;
    const document = await cls.fromDropData(data);
    const getData = this.item.system;
    const type = document.type;

    if(type === 'modificateur') {
      const getType = document.system.type;
      const dataMod = Object.keys(getData[`${getType}s`]);
      const maxKeysMod = dataMod.length ? Math.max(...dataMod) : 0;

      const update = {};
      update[`system.${getType}s.${maxKeysMod+1}`] = {
        name:document.name,
        data:document.system
      };

      this.item.update(update);
    }
  }

  _prepareList(context) {
    const fullList = ['Types', 'Actions', 'Portees', 'Durees'];
    const toAdd = {};

    for(let l of fullList) {
      const tra = CONFIG.MM3.pouvoirs[l.toLowerCase()];
      const list = {};

      for(let t in tra) {
        list[t] = game.i18n.localize(tra[t]);
      }

      const sortedList = Object.keys(list).sort((a, b) => list[a].localeCompare(list[b])).reduce((obj, key) => {
        obj[key] = list[key];
        return obj;
      }, {});

      toAdd[`list${l}`] = sortedList;
    }

    context.systemData = foundry.utils.mergeObject(context.systemData, toAdd);
  }

  /** @inheritDoc */
  _canDragStart(selector) {
    return this.isEditable;
  }

  /* -------------------------------------------- */

  /** @inheritDoc */
  _canDragDrop(selector) {
    return this.isEditable;
  }

  /** @inheritDoc Ao fechar, o que ficou digitado nos modificadores é gravado. */
  async _preClose(options) {
    if ( (options.submit !== false) && this.isEditable ) await loadEffectsClose(this.item);
    await super._preClose(options);
  }
}
