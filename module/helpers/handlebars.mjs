import { nomeDaCondicao } from "./ui.mjs";
import {
    getDataSubSkill,
    listFont,
} from "./common.mjs";
import { powerIcon } from "./hero.mjs";

export const RegisterHandlebars = function () {
    Handlebars.registerHelper('translate', function(where, tra) {
        try {
            let translation = CONFIG.MM3;
            const levels = where.split(".");
            for(let i = 0; i < levels.length; i++) {
            translation = translation[levels[i]];
            }
            return game.i18n.localize(translation[tra]);

        } catch (error) {
            console.error(`Error translating ${tra} in ${where}: ${error}`);
            return "";
        }
    });

    Handlebars.registerHelper('singularOrPlural', function(count, successOrFail) {
        let result = "";

        if(count > 1) {
            if(successOrFail === 'success') result = game.i18n.localize("MM3.ROLL.DegresReussite");
            else  result = game.i18n.localize("MM3.ROLL.DegresEchec");
        } else {
            if(successOrFail === 'success') result = game.i18n.localize("MM3.ROLL.DegreReussite");
            else  result = game.i18n.localize("MM3.ROLL.DegreEchec");
        }

        return result;
    });

    Handlebars.registerHelper('mm3concat', function(base, id, last) {
    return `${base}.${id}.${last}`;
    });

    // Texto rico de um campo do documento: o editor <prose-mirror> do Foundry, com o botão de editar.
    // Sem permissão de edição fica só o texto. O conteúdo é mostrado como está gravado.
    Handlebars.registerHelper('mm3editor', function(content, options) {
        const raiz = options.data?.root ?? {};
        const html = content ?? "";
        const esc = Handlebars.escapeExpression;

        if(!(options.hash.editable ?? raiz.editable ?? false)) {
            return new Handlebars.SafeString(`<div class="editor"><div class="editor-content">${html}</div></div>`);
        }

        return new Handlebars.SafeString(
            `<prose-mirror class="editor" name="${esc(options.hash.target)}" value="${esc(html)}" data-document-uuid="${esc(raiz.document?.uuid ?? "")}" toggled>${html}</prose-mirror>`);
    });

    Handlebars.registerHelper('isHigherThan', function(base, compare) {
    return base > compare ? true : false;
    });

    Handlebars.registerHelper('isHigherOrEqual', function(base, compare) {
    return base >= compare ? true : false;
    });

    Handlebars.registerHelper('marge', function(base, toSubstract) {
    return Math.floor((base - toSubstract) / 5);
    });

    Handlebars.registerHelper('isValue', function(base, compare) {
    return base === compare ? true : false;
    });

    Handlebars.registerHelper('isNotValue', function(base, compare) {
    return base !== compare ? true : false;
    });

    Handlebars.registerHelper('hasLinkAndAlt', function(id, actor) {
    let links = actor?.pwrLink?.[id]?.length ?? 0;
    links += actor?.pwrAlternatif?.[id]?.length ?? 0;
    links += actor?.pwrDynamique?.[id]?.length ?? 0;

    return links > 0 ? true : false;
    });

    Handlebars.registerHelper('hasLink', function(id, actor) {
    let links = actor?.pwrLink?.[id]?.length ?? 0;

    return links > 0 ? true : false;
    });

    Handlebars.registerHelper('hasAlt', function(id, actor) {
    let links = actor?.pwrAlternatif?.[id]?.length ?? 0;
    links += actor?.pwrDynamique?.[id]?.length ?? 0;

    return links > 0 ? true : false;
    });

    Handlebars.registerHelper('hasSkillLink', function(root, what, id) {
        let getSkill = false;
        let result = true;

        if(id !== '' && what !== '' && id !== undefined && what !== undefined) getSkill = getDataSubSkill(root.actor, what, id);
        if(!getSkill) result = false;

        return result;
    });

    Handlebars.registerHelper('getAtt', function(root, what, id, data) {
        let result = getDataSubSkill(root.actor, what, id);
        if(!result) result = '';
        else result = result[data];

        return result;
    });

    Handlebars.registerHelper('getPwrAlt', function(root, folder, key) {
    return root.actor[folder][key];
    });

    Handlebars.registerHelper('getPwr', function(root, id, what) {
    const result = root.systemData?.pwr?.[id]?.cout?.[what] ?? 0;

    return result;
    });

    Handlebars.registerHelper('isOwner', function(data) {
    let result = false;

    if(game.user.isGM || (data.actor.isOwner && !data.actor.isLimited)) result = true;

    return result;
    });

    Handlebars.registerHelper('isTrusted', function() {
    let result = false;

    if(game.user.isGM || game.user.isTrusted) result = true;

    return result;
    });

    Handlebars.registerHelper('etatExist', function(Array, id) {
        let result = false;
        let array = Array ?? [];

        if(array.some(etat => etat.id === id)) result = true;

        return result;
    });

    Handlebars.registerHelper('hasOptShift', function() {
        let result = false;

        if(game.settings.get("mutants-and-masterminds-3e", "dcroll") === 'shift') result = true;

        return result;
    });

    Handlebars.registerHelper('labelize', function(str) {
        const all = Object.assign({},
            CONFIG.MM3.listmods);

        return game.i18n.localize(all?.[str] ?? str);
    });

    Handlebars.registerHelper('getLast', function(str) {
        let result = '';

        if(str.includes('surchargeranks')) result = 'surchargeranks';
        else if(str.includes('surcharge')) result = 'surcharge';
        else if(str.includes('ranks')) result = 'ranks';

        return result;
    });

    Handlebars.registerHelper('getLabelTranslate', function(str) {
        let split = str.split('.');

        if(split.includes('ranks') || split.includes('surchargeranks')) {
            split.pop();
            split.pop();
        } else if(split.includes('bonuses') || split.includes('surcharge')) {
            split.pop();
        }

        return split.join('.');
    });

    Handlebars.registerHelper('getVarianteName', function(system, name) {
        return system?.listEffectsVariantes?.[name] ?? '';
    });

    Handlebars.registerHelper('ObjectIsEmpty', function(object) {
        return foundry.utils.isEmpty(object);
    });

    Handlebars.registerHelper('translateStatues', function(str) {
        return nomeDaCondicao(str);
    });

    Handlebars.registerHelper('numRepeat', function(num) {
        return parseInt(num)+1;
    });

    Handlebars.registerHelper('listcarac', function() {
        return CONFIG.MM3.caracteristiquesshort;
    });

    // A opção vazia usa a fonte da ficha; "var(--font-primary)" usa a do Foundry.
    Handlebars.registerHelper('listfont', function() {
        return foundry.utils.mergeObject({
            '':'MM3.SETTING.Defaut',
            'var(--font-primary)':'MM3.SETTING.FontFoundry',
        }, listFont);
    });

    Handlebars.registerHelper('listfontother', function() {
        return foundry.utils.mergeObject({
            '':'MM3.SETTING.Defaut',
            'var(--font-primary)':'MM3.SETTING.FontFoundry',
        }, listFont);
    });

    Handlebars.registerHelper('listmodtype', function() {
        return CONFIG.MM3.ModType;
    });

    // Poderes que podem servir de principal para o poder `id` (a opção vazia = poder independente).
    Handlebars.registerHelper('listpwr', function(pwr, id) {
        const data = {'':'—'};

        for(let p in pwr) {
            if(id !== p) data[p] = pwr[p];
        }

        return data;
    });
    // Ícone de tipo, ação, alcance ou duração de um poder (cartões do chat).
    Handlebars.registerHelper('hxIcon', function(kind, key) {
        return powerIcon(kind, key);
    });

}