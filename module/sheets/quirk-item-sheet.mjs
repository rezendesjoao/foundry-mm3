import { definirEstagio, atualizarDaOrigem } from "../helpers/quirk.mjs";
import { MM3ItemSheet } from "./base-item-sheet.mjs";

const TextEditor = foundry.applications.ux.TextEditor.implementation;

/** Tipos de item que podem entrar num estágio. */
const ACEITOS = ["pouvoir", "talent", "equipement"];

/**
 * Ficha da Individualidade: os estágios, o que cada um dá e a forma especial.
 * Os campos dos estágios não têm `name`: cada mudança reescreve a lista inteira de estágios,
 * porque o Foundry trata arrays como um valor só.
 * @extends {MM3ItemSheet}
 */
export class QuirkItemSheet extends MM3ItemSheet {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["quirk"],
    position: { width: 880, height: 820 },
  };

  /** @inheritDoc */
  static PARTS = {
    ficha: {
      template: "systems/mutants-and-masterminds-3e/templates/quirk-item-sheet.html",
      scrollable: [".sheet-body"],
    },
  };

  /** @inheritDoc */
  static ABAS = [{ navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "stages" }];

  /** @inheritDoc Nada é arrastado daqui; solta-se em qualquer ponto (a área do estágio decide). */
  static ARRASTAR = { dragSelector: null, dropSelector: null };

  /* -------------------------------------------- */

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.item.system;
    const resumo = item => ({
      name: item.name,
      img: item.img,
      type: item.type,
      resumo: item.system?.effetsprincipaux || (item.type === "talent" ? game.i18n.format("MM3.QUIRK.Rank", { rank: item.system?.rang ?? 1 }) : ""),
      rank: item.type === "pouvoir" ? item.system?.cout?.rang : null,
      alt: item.system?.special === "alternatif",
    });
    const lista = parte => ({
      items: (parte?.items ?? []).map((it, j) => ({ j, ...resumo(it) })),
      attacks: (parte?.attacks ?? []).map((a, j) => ({ j, label: a.label })),
    });

    context.hxq = {
      embedded: Boolean(this.item.parent),
      stage: system.stage,
      gm: game.user.isGM,
      stages: system.stages.map((st, i) => ({
        i,
        n: i + 1,
        name: st.name,
        arc: st.arc,
        np: st.np,
        description: st.description,
        applied: Boolean(this.item.parent) && system.stage === i + 1,
        ...lista(st),
        counters: (st.counters ?? []).map((c, j) => ({ j, ...c })),
        form: { name: st.form?.name, npBonus: st.form?.npBonus, ppBonus: st.form?.ppBonus, description: st.form?.description, ...lista(st.form) },
      })),
    };

    return context;
  }

  /* -------------------------------------------- */

  /** Reescreve a lista de estágios aplicando uma mudança. */
  async _mudarEstagios(mudanca) {
    const estagios = foundry.utils.deepClone(this.item.system.toObject().stages);
    mudanca(estagios);
    return this.item.update({ "system.stages": estagios });
  }

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);
    if (!this.isEditable) return;

    const root = this.form;

    root.querySelectorAll("[data-stage-field]").forEach(input => {
      input.addEventListener("change", ev => {
        ev.stopPropagation();
        const i = Number(input.dataset.stage);
        const campo = input.dataset.stageField;
        const valor = input.type === "number" ? Number(input.value) || 0 : input.value;
        this._mudarEstagios(estagios => {
          foundry.utils.setProperty(estagios[i], campo, valor);

          // Contador recém-criado: a chave (o que identifica o contador de um estágio para o outro e o que os
          // ataques usam) sai do nome, enquanto ainda for a provisória.
          const achado = /^counters\.(\d+)\.label$/.exec(campo);
          const contador = achado ? estagios[i].counters?.[Number(achado[1])] : null;

          if (contador && /^contador\d+$/.test(contador.key ?? "")) {
            const chave = String(valor).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

            if (chave && !estagios[i].counters.some(c => c !== contador && c.key === chave)) contador.key = chave;
          }
        });
      });
    });

    root.querySelectorAll("[data-remove]").forEach(botao => {
      botao.addEventListener("click", ev => {
        ev.preventDefault();
        const i = Number(botao.dataset.stage);
        const parte = botao.dataset.part;
        const j = Number(botao.dataset.index);
        this._mudarEstagios(estagios => foundry.utils.getProperty(estagios[i], parte)?.splice(j, 1));
      });
    });

    root.querySelectorAll("[data-add-counter]").forEach(botao => {
      botao.addEventListener("click", ev => {
        ev.preventDefault();
        const i = Number(botao.dataset.stage);

        this._mudarEstagios(estagios => {
          const lista = estagios[i].counters ??= [];
          let n = lista.length + 1;

          while (lista.some(c => c.key === `contador${n}`)) n++;
          lista.push({ key: `contador${n}`, label: "", max: 0, start: 0, hint: "", full: "" });
        });
      });
    });

    root.querySelector("[data-reapply]")?.addEventListener("click", ev => {
      ev.preventDefault();
      const actor = this.item.parent;
      if (!actor || !game.user.isGM) return;
      definirEstagio(actor, this.item, this.item.system.stage, { ajustarNP: false });
    });

    root.querySelector("[data-update-source]")?.addEventListener("click", ev => {
      ev.preventDefault();
      const actor = this.item.parent;
      if (!actor || !game.user.isGM) return;
      atualizarDaOrigem(actor, this.item);
    });
  }

  /** Solta um poder, vantagem ou equipamento na área de um estágio (ou da forma). */
  async _onDrop(event) {
    const alvo = event.target.closest("[data-drop]");
    if (!alvo || !this.isEditable) return;

    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    if (data?.type !== "Item") return;

    const item = await Item.implementation.fromDropData(data);
    if (!item || !ACEITOS.includes(item.type)) {
      ui.notifications.warn(game.i18n.localize("MM3.QUIRK.DropOnlyPowers"));
      return;
    }

    const dados = item.toObject();
    delete dados.folder;
    delete dados.sort;
    delete dados._stats;
    delete dados.ownership;
    if (dados.flags?.["mutants-and-masterminds-3e"]?.quirk) delete dados.flags["mutants-and-masterminds-3e"].quirk;

    const i = Number(alvo.dataset.stage);
    const parte = alvo.dataset.part;
    return this._mudarEstagios(estagios => {
      const lista = foundry.utils.getProperty(estagios[i], parte) ?? [];
      lista.push(dados);
      foundry.utils.setProperty(estagios[i], parte, lista);
    });
  }
}
