import {
    listFont,
    listBg
  } from "./helpers/common.mjs";

import { refreshAppearance } from "./helpers/ui.mjs";

const SYSTEM = "mutants-and-masterminds-3e";

/** Troca o ícone de pausa pelo vídeo escolhido (ou volta ao padrão do Foundry). */
function applyPauseLogo(value) {
    if(value !== 'default') {
        $("#pause img").remove();
        $("#pause figcaption").remove();

        const pause = $("#pause video");
        if(pause.length === 0) {
            $("#pause").append(`<video width="300" height="200" loop autoplay="autoplay"><source src="systems/mutants-and-masterminds-3e/assets/pause/${value}.webm" type="video/webm" /></video>`);
        } else {
            $("#pause video").attr('src', `systems/mutants-and-masterminds-3e/assets/pause/${value}.webm`);
            $("#pause video")[0].load();
            $("#pause video")[0].play();
        }
    } else {
        $("#pause video").remove();

        if($("#pause img").length === 0) {
            $("#pause").append(`<img src="icons/svg/clockwork.svg" class="fa-spin">`);
            $("#pause").append(`<figcaption>${game.i18n.localize("GAME.Paused")}</figcaption>`);
        }
    }
}

export const RegisterSettings = function () {
    const version = game.version.split('.')[0];
    /* ------------------------------------ */
    /* Regras                               */
    /* ------------------------------------ */
    game.settings.register(SYSTEM, "typeroll", {
        name: "MM3.SETTING.Typejet",
        hint: "",
        scope: "world",
        config: true,
        default: "1D20",
        type: String,
        choices:{
            "1D20":"MM3.SETTING.Standard1d20",
            "3D20":"MM3.SETTING.Guide3d20",
            "3D6":"MM3.SETTING.3d6",
        }
    });

    game.settings.register(SYSTEM, "stackeddmg", {
        name: "MM3.SETTING.StackedDmg",
        hint: "MM3.SETTING.StackedDmgHint",
        scope: "world",
        config: true,
        type: Boolean,
        default:false,
        onChange: value => {
            foundry.utils.debouncedReload();
        }
    });

    game.settings.register(SYSTEM, "dcroll", {
        name: "MM3.SETTING.DCRoll",
        hint: "MM3.SETTING.DCRollHint",
        scope: "client",
        config: true,
        default: "shift",
        type: String,
        choices:{
            "shift":"MM3.SETTING.ShiftClicgauche",
            "clic":"MM3.SETTING.Clicgauche",
        }
    });

    game.settings.register(SYSTEM, "speedcalculate", {
        name: "MM3.SETTING.SpeedAutocalc",
        hint: "MM3.SETTING.SpeedAutocalcHint",
        scope: "world",
        config: true,
        default: true,
        type: Boolean,
        onChange: value => {
            foundry.utils.debouncedReload();
        }
    });

    game.settings.register(SYSTEM, "measuresystem", {
        name: "MM3.SETTING.MeasureSystem",
        hint: "MM3.SETTING.MeasureSystemHint",
        scope: "world",
        config: true,
        default: "metric",
        type: String,
        choices:{
            "metric":"MM3.SETTING.Metric",
            "imperial":"MM3.SETTING.Imperial",
        },
    });

    /* ------------------------------------ */
    /* Aparência                            */
    /* ------------------------------------ */
    // As fichas são sempre claras. A configuração continua registrada (oculta) só para que
    // mundos e macros antigos que a leem não quebrem; o valor é ignorado.
    game.settings.register(SYSTEM, "theme", {
        name: "MM3.SETTING.Theme",
        scope: "client",
        config: false,
        default: "light",
        type: String,
    });

    game.settings.register(SYSTEM, "accent", {
        name: "MM3.SETTING.Accent",
        hint: "MM3.SETTING.AccentHint",
        scope: "client",
        config: true,
        default: "",
        type: new foundry.data.fields.ColorField({required: false, nullable: true, blank: true, initial: ""}),
        onChange: () => refreshAppearance()
    });

    // Condição posta ou tirada anima no token (medalhão que voa até o ícone) em vez do
    // texto "+(Tonto)" do Foundry. Por cliente: quem tem computador fraco pode desligar.
    game.settings.register(SYSTEM, "statusAnimation", {
        name: "MM3.SETTING.StatusAnimation",
        hint: "MM3.SETTING.StatusAnimationHint",
        scope: "client",
        config: true,
        default: true,
        type: Boolean,
    });

    const mFont = foundry.utils.mergeObject({
        "default":"MM3.Non",
        "var(--font-primary)":"MM3.SETTING.FontFoundry",
    }, listFont);

    game.settings.register(SYSTEM, "font", {
        name: "MM3.SETTING.ForceFont",
        scope: "world",
        config: true,
        default: "default",
        type: String,
        choices:mFont,
        onChange: value => {
            foundry.utils.debouncedReload();
        }
    });

    // Enfeites opcionais de interface herdados do visual original (quadrinhos).
    // Desligados por padrão para o sistema servir a qualquer cenário.
    game.settings.register(SYSTEM, "comicui", {
        name: "MM3.SETTING.ComicUI",
        hint: "MM3.SETTING.ComicUIHint",
        scope: "client",
        config: true,
        default: false,
        type: Boolean,
        onChange: value => document.body.classList.toggle("mm3-comic", value)
    });

    game.settings.register(SYSTEM, "pauselogo", {
        name: "MM3.SETTING.Pause",
        hint: "MM3.SETTING.PauseHint",
        scope: "client",
        config: true,
        default: "default",
        type: String,
        choices:{
            "default":"MM3.SETTING.Defaut",
            "Pause_Icon_1":"MM3.SETTING.Pause1",
            "Pause_Icon_2":"MM3.SETTING.Pause2",
            "Pause_Icon_3":"MM3.SETTING.Pause3",
        },
        onChange: value => applyPauseLogo(value)
    });

    game.settings.register(SYSTEM, "menu", {
        name: "MM3.SETTING.Menu",
        hint: "MM3.SETTING.MenuHint",
        scope: "client",
        config: true,
        default: "default",
        type: String,
        choices:{
            "default":"MM3.SETTING.Defaut",
            "bleuclair":"MM3.SETTING.BleuClair",
            "violetclair":"MM3.SETTING.VioletClair",
            "violet":"MM3.SETTING.Violet",
            "bleufonce":"MM3.SETTING.BleuFonce",
        },
        onChange: value => {
            $("div#interface").removeClass(listBg);
            $("div#interface").addClass(value);
        }
    });

    if(version < 12) {
        game.settings.register(SYSTEM, "diagonalMovement", {
            name: "MM3.SETTING.DiagonalMovement.Name",
            hint: "MM3.SETTING.DiagonalMovement.Hint",
            scope: "world",
            config: true,
            default: "EQUIDISTANT",
            type: String,
            choices: {
                "MANHATTAN": "MM3.SETTING.DiagonalMovement.Manhattan",
                "EQUIDISTANT": "MM3.SETTING.DiagonalMovement.Equidistant",
                "PATHFINDER": "MM3.SETTING.DiagonalMovement.Pathfinder",
            },
            onChange: value => canvas.grid.diagonalRule = value
        });
    }
};
