/**
 * Barra de macros no estilo da ficha de herói: painel de papel com contorno de tinta,
 * espaços em quadrinhos, número de atalho em etiqueta inclinada e a cor do herói atual.
 *
 * Herda a barra do Foundry inteira (arrastar e soltar, menu do botão direito, atalhos 1–0,
 * páginas, travar, limpar, som e menu do jogo); só troca o desenho e acrescenta o herói:
 * o token controlado que o usuário possui ou, sem ele, o personagem do usuário. A cor de
 * destaque desse herói (opções da ficha) pinta a barra, e o retrato abre a ficha.
 */

import { getAccent } from "../helpers/ui.mjs";

const SYSTEM = "mutants-and-masterminds-3e";
const Hotbar = foundry.applications.ui.Hotbar;

/** O herói da barra: o token controlado que o usuário possui ou o personagem do usuário. */
export function heroiDaBarra() {
  const controlado = canvas?.ready ? canvas.tokens?.controlled?.find(t => t.actor?.isOwner)?.actor : null;
  return controlado ?? game.user?.character ?? null;
}

export class MM3Hotbar extends Hotbar {

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["faded-ui", "flexrow", "mm3-hotbar"],
    actions: {
      hero: MM3Hotbar.#onHero
    }
  };

  /** @override */
  static PARTS = {
    hotbar: {
      root: true,
      template: `systems/${SYSTEM}/templates/ui/hotbar.hbs`
    }
  };

  /** Ator mostrado no retrato na última renderização. */
  #heroi = null;

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const heroi = this.#heroi = heroiDaBarra();
    context.hero = heroi ? { name: heroi.name, img: heroi.img } : null;
    context.heroLabel = heroi
      ? game.i18n.format("MM3.HOTBAR.OpenSheet", { name: heroi.name })
      : game.i18n.localize("MM3.HOTBAR.NoHero");
    return context;
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    this.aplicarCor();
    this.#ajustarNomes();

    // Clique num espaço com macro: o quadrinho dá um "pop" com linhas de ação.
    for (const slot of this.element.querySelectorAll(".slot")) {
      slot.addEventListener("click", () => {
        if (!slot.classList.contains("full")) return;
        slot.classList.remove("is-fired");
        void slot.offsetWidth;
        slot.classList.add("is-fired");
      });
      slot.addEventListener("animationend", ev => {
        if (ev.animationName === "mm3hb-pop") slot.classList.remove("is-fired");
      });
    }
  }

  /** Nome com palavra comprida ("Resistência"): diminui a letra até a palavra caber inteira. */
  #ajustarNomes() {
    for (const nome of this.element.querySelectorAll(".mm3hb-name")) {
      nome.style.removeProperty("font-size");
      let tamanho = parseFloat(getComputedStyle(nome).fontSize) || 8.5;
      while ((nome.scrollWidth > nome.clientWidth + 0.5) && (tamanho > 6)) {
        tamanho -= 0.5;
        nome.style.fontSize = `${tamanho}px`;
      }
    }
  }

  /** Pinta a barra com a cor de destaque do herói (ou a do usuário, ou a padrão). */
  aplicarCor() {
    const el = this.element;
    if (!el) return;
    const cor = getAccent(this.#heroi);
    if (cor) el.style.setProperty("--mm3-accent-user", cor);
    else el.style.removeProperty("--mm3-accent-user");
  }

  /** Re-renderiza só se o herói mudou; senão basta repintar. */
  atualizarHeroi() {
    if (!this.rendered) return;
    if (heroiDaBarra() !== this.#heroi) this.render();
    else this.aplicarCor();
  }

  /** O ator do retrato, para os ganchos saberem quando redesenhar. */
  get heroi() {
    return this.#heroi;
  }

  /**
   * @override
   * Os botões de som e de trava trocam o ícone de dentro e o estado, sem as classes de
   * ícone no próprio botão (que é como a barra do Foundry faz).
   */
  _updateToggles() {
    const estados = {
      mute: {
        on: game.audio.globalMute,
        icon: ["fa-volume-xmark", "fa-volume"],
        tooltip: ["HOTBAR.ACTIONS.Unmute", "HOTBAR.ACTIONS.Mute"]
      },
      lock: {
        on: this.locked,
        icon: ["fa-lock", "fa-lock-open"],
        tooltip: ["HOTBAR.ACTIONS.Unlock", "HOTBAR.ACTIONS.Lock"]
      }
    };
    for (const [action, estado] of Object.entries(estados)) {
      const button = this.element?.querySelector(`button[data-action="${action}"]`);
      if (!button) continue;
      const i = estado.on ? 0 : 1;
      const icone = button.querySelector("i");
      icone?.classList.remove(...estado.icon);
      icone?.classList.add(estado.icon[i]);
      button.classList.toggle("active", estado.on);
      button.dataset.tooltip = estado.tooltip[i];
      button.setAttribute("aria-label", game.i18n.localize(estado.tooltip[i]));
    }
    this.element?.classList.toggle("is-locked", this.locked);
  }

  /** Clique no retrato: abre (ou fecha) a ficha do herói. */
  static async #onHero() {
    const heroi = this.#heroi;
    if (!heroi) return ui.notifications.info("MM3.HOTBAR.NoHeroHint", { localize: true });
    const sheet = heroi.sheet;
    if (sheet.rendered) await sheet.close();
    else await sheet.render(true);
  }
}

/** Liga a barra nova e os ganchos que mantêm o herói e a cor em dia. Chamar no init. */
export function registrarHotbar() {
  CONFIG.ui.hotbar = MM3Hotbar;

  const atualizar = foundry.utils.debounce(() => ui.hotbar?.atualizarHeroi?.(), 60);

  Hooks.on("controlToken", atualizar);
  Hooks.on("canvasReady", atualizar);

  Hooks.on("updateUser", (user, changes) => {
    if (user.isSelf && ("character" in changes)) atualizar();
  });

  Hooks.on("updateActor", (actor, changes) => {
    if (actor !== ui.hotbar?.heroi) return;
    const flags = changes.flags?.[SYSTEM];
    if (("img" in changes) || ("name" in changes)) ui.hotbar.render();
    else if (flags && (("accent" in flags) || ("-=accent" in flags))) ui.hotbar.aplicarCor();
  });
}
