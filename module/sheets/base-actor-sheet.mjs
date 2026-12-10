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
} from "../helpers/ui.mjs";

import { soltarQuirk } from "../helpers/quirk.mjs";
import { trocarCampo } from "../helpers/dados.mjs";

import {
  readModes,
  activateModes,
  prepareAttacks,
  decoratePowers,
} from "../helpers/hero.mjs";

import { FichaMM3 } from "../apps/janela.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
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
 * @extends {ActorSheetV2}
 */
export class MM3ActorSheet extends FichaMM3(HandlebarsApplicationMixin(ActorSheetV2)) {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["actor"],
  };

  /** @inheritDoc Só o que tem o que arrastar: as abas também têm a classe "item". */
  static ARRASTAR = {dragSelector: ".draggable, .item[data-item-id], .reorder", dropSelector: null};

  /** Tipos de item que este ator não aceita ao soltar. */
  static REJECTED_ITEM_TYPES = ["modificateur"];

  /** Veículos e QGs não têm modo Jogar: os campos ficam sempre à vista. */
  static ALWAYS_EDIT = true;

  /** Blocos de interação ligados por commonHTML. */
  static COMMON_HTML = {hasItem:true, hasAtk:true, hasPwr:true, hasStr:true, hasSpd:true, hasRoll:true, hasAdd:true};

  /* -------------------------------------------- */

  /** @override O nome do personagem (com a marca de token, na ficha de um token sem vínculo). */
  get title() {
    if ( !this.actor.isToken ) return this.actor.name;
    return `[${game.i18n.localize("DOCUMENT.Token")}] ${this.actor.name}`;
  }

  /** @inheritDoc A barra de título tem também o botão do token (ou do token protótipo). */
  _getHeaderControls() {
    const controles = super._getHeaderControls();
    const podeConfigurar = game.user.isGM || (this.actor.isOwner && game.user.can("TOKEN_CONFIGURE"));

    if ( this.actor.isOwner && podeConfigurar ) {
      controles.push(this.token
        ? {action: "configureToken", icon: "fa-solid fa-circle-user", label: "Token", classe: "configure-token"}
        : {action: "configurePrototypeToken", icon: "fa-solid fa-circle-user", label: "TOKEN.TitlePrototype", classe: "configure-token"});
    }

    return controles;
  }

  /** @inheritDoc Ao fechar, as janelinhas abertas por cima da ficha (PP, condições) não ficam lembradas. */
  _onClose(options) {
    super._onClose(options);
    this._hxPops?.clear();
    this._hxPopAbort?.abort();
  }

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    context.actor = this.actor;
    context.items = context.data.items;
    context.items.sort((a, b) => (a.sort || 0) - (b.sort || 0));
    context.effects = context.data.effects;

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

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);

    const html = $(this.form);

    initFolds(this, html);
    accessibility(this.actor, html);
    activateModes(html, this.actor, this);

    // Everything below here is only needed if the sheet is editable
    if ( !this.isEditable ) return;

    // Campo dentro de uma linha arrastável: enquanto o mouse está nele, a linha não arrasta. Sem isso não dá
    // para selecionar o texto do campo com o mouse (o navegador começa a arrastar a linha inteira).
    for(const campo of html[0].querySelectorAll('[draggable="true"] input, [draggable="true"] textarea, [draggable="true"] select')) {
      const linha = campo.closest('[draggable="true"]');

      campo.addEventListener('pointerenter', () => linha.setAttribute('draggable', 'false'));
      campo.addEventListener('pointerleave', () => linha.setAttribute('draggable', 'true'));
    }

    html.find('.item-create').click(this._onItemCreate.bind(this));
    commonHTML(html, this.actor, this.constructor.COMMON_HTML);
    activateAccentControls(html, this.actor);
  }

  /* -------------------------------------------- */

  /** @inheritDoc A aba aberta entra com um movimento curto (só na troca, não a cada valor alterado). */
  _onChangeTab(event, tabs, active) {
    super._onChangeTab(event, tabs, active);

    const tab = this.element?.querySelector(`.sheet-body > .tab[data-tab="${active}"]`);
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
    const lote = (itemData instanceof Array ? itemData : [itemData]).filter(Boolean);
    const rejeitados = this.constructor.REJECTED_ITEM_TYPES;
    // Uma pasta solta na ficha traz tipos misturados: cada item segue o caminho do seu tipo.
    const quirks = lote.filter(i => i.type === 'quirk');
    const comuns = lote.filter(i => i.type !== 'quirk' && !rejeitados.includes(i.type));
    const criados = [];

    // Individualidade: cria o item e aplica o estágio 1 (com os poderes, ataques e vantagens dele).
    // Só personagens têm Individualidade; soltarQuirk avisa nos outros casos.
    for(const dados of quirks) {
      const quirk = await soltarQuirk(this.actor, dados, {perguntar:quirks.length === 1});

      if(quirk) criados.push(quirk);
    }

    if(comuns.length > 0) {
      const novos = await this.actor.createEmbeddedDocuments("Item", comuns);
      const update = {};

      // Todo poder novo ganha a sua graduação dinâmica (só os efeitos dinâmicos a usam).
      for(const item of novos) {
        if(item.type === 'pouvoir') update[`system.pwr.${item.id}`] = {cout:{rang:0}};
      }

      if(!foundry.utils.isEmpty(update)) await this.actor.update(update);

      criados.push(...novos);
    }

    return criados;
  }

  /* -------------------------------------------- */

  /** @override O que um efeito ativo está sobrepondo não é gravado como valor do ator. */
  _dadosDoFormulario(formData, updateData) {
    const dados = super._dadosDoFormulario(formData, updateData);

    for ( const chave of Object.keys(foundry.utils.flattenObject(this.actor.overrides ?? {})) ) delete dados[chave];

    return dados;
  }

  /* -------------------------------------------- */
  /*  Arrastar e soltar                           */
  /* -------------------------------------------- */

  /** @override Só arrasta quem pode editar a ficha. */
  _canDragStart(selector) {
    return this.isEditable;
  }

  /** @override */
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

      // Só a identificação viaja: o conteúdo é lido da ficha na hora de soltar.
      switch(type) {
        case 'attaque':
        case 'complications':
          dragData = {type:type, sort:sort, actorUuid:this.actor.uuid};
          break;

        case 'competence':
          dragData = {type:type, sort:sort, actorUuid:this.actor.uuid, comp:li.dataset.comp ?? row?.dataset.comp};
          break;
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
        // A cena do próprio token: a ficha pode continuar aberta depois de a cena na tela mudar.
        sceneId: this.actor.isToken ? (this.actor.token.parent?.id ?? null) : null,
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

  /** @override */
  async _onDrop(event) {
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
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

  /** @override Efeito ativo solto na ficha: o ator ganha uma cópia. */
  async _onDropActiveEffect(event, data) {
    const effect = await ActiveEffect.implementation.fromDropData(data);

    if ( !this.actor.isOwner || !effect || (effect.target === this.actor) ) return false;
    return ActiveEffect.implementation.create(effect.toObject(), {parent: this.actor});
  }

  /** @override Soltar um ator na ficha não faz nada. */
  async _onDropActor(event, data) {
    return false;
  }

  /** @override Item solto na ficha: muda de lugar, se já é dela; senão é criado nela. */
  async _onDropItem(event, data) {
    if ( !this.actor.isOwner ) return false;

    const item = await Item.implementation.fromDropData(data);
    const itemData = item.toObject();

    if ( this.actor.uuid === item.parent?.uuid ) return this._onSortItem(event, itemData);
    return this._onDropItemCreate(itemData, event);
  }

  /** @override Pasta de itens solta na ficha: todos os itens dela são criados na ficha. */
  async _onDropFolder(event, data) {
    if ( !this.actor.isOwner ) return [];

    const folder = await Folder.implementation.fromDropData(data);
    if ( folder.type !== "Item" ) return [];

    const itens = await Promise.all(folder.contents.map(async item => {
      if ( !(item instanceof Item) ) item = await foundry.utils.fromUuid(item.uuid);
      return item.toObject();
    }));

    return this._onDropItemCreate(itens, event);
  }

  /** @override Item da própria ficha solto sobre outro: passa a vir logo depois dele na lista. */
  _onSortItem(event, itemData) {
    const items = this.actor.items;
    const source = items.get(itemData._id);
    const dropTarget = event.target.closest("[data-item-id]");
    if ( !dropTarget ) return;

    const target = items.get(dropTarget.dataset.itemId);
    if ( source.id === target.id ) return;

    const siblings = [];
    for ( const el of dropTarget.parentElement.children ) {
      const siblingId = el.dataset.itemId;
      if ( siblingId && (siblingId !== source.id) ) siblings.push(items.get(siblingId));
    }

    const updates = foundry.utils.performIntegerSort(source, {target, siblings}).map(u => ({...u.update, _id: u.target._id}));

    return this.actor.updateEmbeddedDocuments("Item", updates);
  }

  /**
   * Troca de posição duas entradas de uma lista da ficha (ataques, complicações, perícias).
   * A entrada pode ser solta em qualquer ponto da linha de destino.
   */
  async _onDropReorder(event, data) {
    const row = event.target.closest('[data-sort]');
    if(!row || row.dataset.type !== data.type) return;

    // Só dentro da mesma ficha: a linha de outra ficha aberta não entra aqui.
    const actor = this.actor;
    if(data.actorUuid !== actor.uuid) return;

    const sort = row.dataset.sort;
    if(`${sort}` === `${data.sort}`) return;

    let caminho = `system.${data.type}`;

    if(data.type === 'competence') {
      if(row.dataset.comp !== data.comp) return;

      caminho = `system.competence.${data.comp}.list`;
    }

    // Os dois valores vêm do que está gravado e são trocados por inteiro. Mesclar deixava em cada posição
    // os campos que só a outra entrada tinha (a marca de quirk de um ataque passava para o outro).
    const lista = foundry.utils.getProperty(actor._source, caminho) ?? {};
    const origem = lista[data.sort];
    const destino = lista[sort];

    if(origem === undefined || destino === undefined) return;

    const update = {};
    trocarCampo(update, `${caminho}.${sort}`, foundry.utils.deepClone(origem));
    trocarCampo(update, `${caminho}.${data.sort}`, foundry.utils.deepClone(destino));

    return actor.update(update);
  }
}
