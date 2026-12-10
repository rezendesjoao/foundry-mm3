import {
  accessibility,
  speedCalc,
  commonHTML,
} from "../helpers/common.mjs";

import {
  initFolds,
  prepareActorItems,
  activateAccentControls,
  appearanceContext,
  captureFocus,
  restoreFocus,
} from "../helpers/ui.mjs";

import { soltarQuirk } from "../helpers/quirk.mjs";

import {
  readModes,
  activateModes,
  prepareAttacks,
  decoratePowers,
} from "../helpers/hero.mjs";

const { ActorSheet } = foundry.appv1.sheets;
const TextEditor = foundry.applications.ux.TextEditor.implementation;

const ITEM_ICONS = {
  equipement: "systems/mutants-and-masterminds-3e/assets/icons/equipement.svg",
  modificateur: "systems/mutants-and-masterminds-3e/assets/icons/modificateur.svg",
  pouvoir: "systems/mutants-and-masterminds-3e/assets/icons/pouvoir.svg",
  talent: "systems/mutants-and-masterminds-3e/assets/icons/talent.svg",
};

/**
 * Base das três fichas de ator (personagem, veículo e QG): tudo o que elas
 * têm em comum — itens, velocidade, arrastar e soltar, reordenação.
 * @extends {ActorSheet}
 */
export class MM3ActorSheet extends ActorSheet {

  /** Template usado quando o usuário só tem permissão limitada. */
  static LIMITED_TEMPLATE = null;

  /** Tipos de item que este ator não aceita ao soltar. */
  static REJECTED_ITEM_TYPES = ["modificateur"];

  /** Veículos e QGs não têm modo Jogar: os campos ficam sempre à vista. */
  static ALWAYS_EDIT = true;

  /** Blocos de interação ligados por commonHTML. */
  static COMMON_HTML = {hasItem:true, hasAtk:true, hasPwr:true, hasStr:true, hasSpd:true, hasRoll:true, hasAdd:true};

  /* -------------------------------------------- */

  /**
   * Return a light sheet if in "limited" state
   * @override
   */
  get template() {
    const limited = this.constructor.LIMITED_TEMPLATE;

    if (limited && !game.user.isGM && this.actor.limited) return limited;
    return this.options.template;
  }

  /** @inheritdoc O campo em que o cursor estava continua com o foco depois de redesenhar. */
  async _render(force, options) {
    const focus = captureFocus(this);
    await super._render(force, options);
    restoreFocus(this, focus);
  }

  /** @inheritdoc Ao fechar, as janelinhas abertas por cima da ficha (PP, condições) não ficam lembradas. */
  async close(options) {
    this._hxPops?.clear();
    this._hxPopAbort?.abort();
    return super.close(options);
  }

  /** @inheritdoc */
  getData() {
    const context = super.getData();

    prepareActorItems(context);
    this._prepareSpeed(context);
    context.systemData = context.data.system;
    context.appearance = appearanceContext(this);

    // Estilo herói: dicas, modo de edição e o "como funciona" de ataques e poderes.
    context.hx = {
      ...readModes(this.actor, this.isEditable, {alwaysEdit: this.constructor.ALWAYS_EDIT}),
      // O nome encolhe para caber inteiro na faixa: a folha de estilos faz a conta com a
      // largura real e este número de letras.
      nameLen: Math.max(6, (this.actor.name ?? "").length),
    };
    context.attacksByPower = prepareAttacks(context, this.actor);
    decoratePowers(context, context.attacksByPower);

    // Veículos e QGs não têm bônus por graduação nos limites de manobra: o total de bônus é o simples.
    for(const limite of Object.values(context.systemData.strategie?.limite ?? {})) {
      for(const part of ['atk', 'def', 'eff']) {
        if(limite?.[part] && limite[part].allbonuses === undefined) limite[part].allbonuses = limite[part].bonuses ?? 0;
      }
    }

    return context;
  }

  /* -------------------------------------------- */

  /** @inheritdoc */
  activateListeners(html) {
    super.activateListeners(html);

    initFolds(this, html);
    accessibility(this.actor, html);
    activateModes(html, this.actor, this);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    html.find('.item-create').click(this._onItemCreate.bind(this));
    commonHTML(html, this.actor, this.constructor.COMMON_HTML);
    activateAccentControls(html, this.actor);
  }

  /* -------------------------------------------- */

  /** A aba aberta entra com um movimento curto (só na troca, não a cada valor alterado). */
  _onChangeTab(event, tabs, active) {
    super._onChangeTab(event, tabs, active);

    const tab = this.element?.[0]?.querySelector(`.sheet-body > .tab[data-tab="${active}"]`);
    if (!tab) return;
    tab.classList.remove("hx-tab-in");
    void tab.offsetWidth;
    tab.classList.add("hx-tab-in");
    tab.addEventListener("animationend", () => tab.classList.remove("hx-tab-in"), { once: true });
  }

  /* -------------------------------------------- */

  _prepareSpeed(context) {
    const system = game.settings.get("mutants-and-masterminds-3e", "measuresystem");
    const auto = game.settings.get("mutants-and-masterminds-3e", "speedcalculate");
    const vitesse = context.data.system.vitesse;
    const data = vitesse.list;
    let divide = 1000;

    if(system === 'metric') {
      vitesse.mlabel2 = game.i18n.localize('MM3.VITESSE.Kmh');
      vitesse.mlabel1 = game.i18n.localize('MM3.VITESSE.Metre-short');
    } else {
      vitesse.mlabel2 = game.i18n.localize('MM3.VITESSE.Mph');
      vitesse.mlabel1 = game.i18n.localize('MM3.VITESSE.Pied-short');
      divide = 5280;
    }

    for(let v in data) {
      const vData = data[v];
      const autotrade = vData?.autotrade ?? false;

      if(autotrade !== false) vData.label = game.i18n.localize(CONFIG.MM3.vitesse[autotrade]);

      if(auto) {
        const rang = Number(vData.rang);

        vData.round = speedCalc(rang).toLocaleString();
        vData.kmh = (speedCalc(rang+9)/divide).toLocaleString();
      }
      else vData.manuel = true;
    }
  }

  /* -------------------------------------------- */

  async _onItemCreate(event) {
    event.preventDefault();
    const type = event.currentTarget.dataset.type;

    return Item.create({
      name: game.i18n.localize(`TYPES.Item.${type}`),
      type: type,
      img: ITEM_ICONS[type],
    }, {parent: this.actor});
  }

  async _onDropItemCreate(itemData) {
    itemData = itemData instanceof Array ? itemData : [itemData];

    if(this.constructor.REJECTED_ITEM_TYPES.includes(itemData[0].type)) return;

    // Individualidade: cria o item e aplica o estágio 1 (com os poderes, ataques e vantagens dele).
    if(itemData[0].type === 'quirk') return soltarQuirk(this.actor, itemData[0]);

    const toCreate = await this.actor.createEmbeddedDocuments("Item", itemData);

    if(toCreate[0].type === 'pouvoir') {
      this.actor.update({[`system.pwr.${toCreate[0]._id}`]:{
        cout:{
          rang:0
        }
      }});
    }

    return toCreate;
  }

  /* -------------------------------------------- */

  _onDragStart(event) {
    const li = event.currentTarget;
    if ( event.target.classList.contains("content-link") ) return;

    // Create drag data
    let dragData;

    // Owned Items
    if ( li.dataset.itemId ) {
      const item = this.actor.items.get(li.dataset.itemId);
      dragData = item?.toDragData();
    }

    // Active Effect
    if ( li.dataset.effectId ) {
      const effect = this.actor.effects.get(li.dataset.effectId);
      dragData = effect?.toDragData();
    }

    // Alça de reordenação (ataques, complicações, perícias).
    if(li.classList.contains('reorder')) {
      const row = li.closest('[data-sort]');
      const sort = li.dataset.sort ?? row?.dataset.sort;
      const type = li.dataset.type ?? row?.dataset.type;

      switch(type) {
        case 'attaque':
        case 'complications':
          dragData = {
            type:type,
            data:this.actor.system[type]?.[sort],
            sort:sort,
          };
          break;

        case 'competence': {
          const comp = li.dataset.comp ?? row?.dataset.comp;

          dragData = {
            type:type,
            comp:comp,
            data:this.actor.system.competence?.[comp]?.list?.[sort],
            sort:sort,
          };
          break;
        }
      }
    }

    // Rolagens arrastadas para a barra de macros.
    if(li.classList.contains('draggable')) {
      const id = li.dataset.id;
      let item = this.actor.items.get(id);

      // Ataque: a macro leva a imagem do poder ligado a ele.
      if(li.dataset.type === 'attaque') {
        const atk = Object.values(this.actor.system.attaque ?? {}).find(a => a?._id === id);
        item = this.actor.items.get(atk?.links?.pwr) ?? null;
      }

      dragData = {
        actorId: this.actor.id,
        sceneId: this.actor.isToken ? canvas.scene?.id : null,
        tokenId: this.actor.isToken ? this.actor.token.id : null,
        label: li.dataset.name || "",
        type: li.dataset.type,
        what: li.dataset.what,
        id: id,
        author: li.dataset.author ?? this.actor.type,
        img: item?.img ?? "",
      };
    }

    if ( !dragData ) return;

    // O elemento mais interno decide o que está sendo arrastado.
    event.stopPropagation();

    // Set data transfer
    event.dataTransfer.setData("text/plain", JSON.stringify(dragData));
  }

  /** @inheritdoc */
  async _onDrop(event) {
    const data = TextEditor.getDragEventData(event);
    const actor = this.actor;
    const allowed = Hooks.call("dropActorSheetData", actor, this, data);
    if ( allowed === false ) return;

    // Handle different data types
    switch ( data.type ) {
      case "ActiveEffect":
        return this._onDropActiveEffect(event, data);
      case "Actor":
        return this._onDropActor(event, data);
      case "Item":
        return this._onDropItem(event, data);
      case "Folder":
        return this._onDropFolder(event, data);
      case "attaque":
      case "complications":
      case "competence":
        return this._onDropReorder(event, data);
    }
  }

  /**
   * Troca de posição duas entradas de uma lista da ficha (ataques, complicações, perícias).
   * A entrada pode ser solta em qualquer ponto da linha de destino.
   */
  async _onDropReorder(event, data) {
    const row = event.target.closest('[data-sort]');
    if(!row || row.dataset.type !== data.type) return;

    const sort = row.dataset.sort;
    if(`${sort}` === `${data.sort}` || data.data === undefined) return;

    const actor = this.actor;
    const update = {};

    if(data.type === 'competence') {
      if(row.dataset.comp !== data.comp) return;

      const target = actor.system.competence?.[data.comp]?.list?.[sort];
      if(target === undefined) return;

      update[`system.competence.${data.comp}.list.${sort}`] = data.data;
      update[`system.competence.${data.comp}.list.${data.sort}`] = target;
    } else {
      const target = actor.system[data.type]?.[sort];
      if(target === undefined) return;

      update[`system.${data.type}.${sort}`] = data.data;
      update[`system.${data.type}.${data.sort}`] = target;
    }

    return actor.update(update);
  }
}
