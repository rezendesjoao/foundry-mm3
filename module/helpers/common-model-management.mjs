export function isSurcharge(surcharge, ...params) {
    const total = params.reduce((acc, param) => acc + param, 0);

    return surcharge ? surcharge : total;
}

/**
 * Custo com que um poder entra na soma do ator.
 * Efeitos alternativos (1 PP) e efeitos dinâmicos ligados a um poder principal (2 PP)
 * pagam o custo reduzido; todos os outros pagam o custo cheio.
 */
export function powerCost(item) {
    const system = item.system;
    const reduced = system.special === 'alternatif' || (system.special === 'dynamique' && system.link !== '');
    const cost = reduced ? system.cout.total : system.cout.totalTheorique;

    return Number(cost) || 0;
}

/**
 * Modificadores de ataque, defesa e efeito vindos de condições, somados aos das manobras.
 */
export function etatsModifiers(strategie) {
    const etats = strategie?.etats ?? {};

    return {
        attaque:Number(etats.attaque) || 0,
        defense:Number(etats.defense) || 0,
        effet:Number(etats.effet) || 0,
    };
}

/**
 * Graduação com que um item entra nos bônus "por graduação": a atual do efeito dinâmico, a do poder ou a da
 * vantagem. Item sem graduação (equipamento, modificador) conta como 1.
 */
export function rankOf(item) {
    const sys = item?.system ?? {};

    if(item?.type === 'pouvoir') return Number(sys.special === 'dynamique' ? sys.cout?.rangDyn : sys.cout?.rang) || 0;

    const rang = Number(sys.rang ?? 1);

    return Number.isFinite(rang) ? rang : 0;
}

/** Soma dos bônus por graduação de um traço ("ranks": id do item → bônus por graduação). Item que saiu da ficha não conta. */
export function sumRanks(items, ranks) {
    let total = 0;

    for(const id in (ranks ?? {})) {
        const itm = items?.get(id);

        if(itm) total += rankOf(itm) * (Number(ranks[id]) || 0);
    }

    return total;
}

/** O maior valor entre as substituições por graduação de um traço ("surchargeranks"). */
export function maxRanks(items, ranks) {
    let maior = 0;

    for(const id in (ranks ?? {})) {
        const itm = items?.get(id);

        if(itm) maior = Math.max(maior, rankOf(itm) * (Number(ranks[id]) || 0));
    }

    return maior;
}

/**
 * Deriva, em cada ataque do ator, o bônus de ataque e a graduação do efeito que vêm dos vínculos (perícia de
 * combate, poder, habilidade). É a mesma conta para personagem, veículo e QG; quem não tem perícias ou
 * habilidades passa as listas vazias.
 *
 * Vínculo com o que já saiu da ficha (poder apagado, perícia apagada, Individualidade que mudou de estágio)
 * deixa de valer: o ataque volta a usar o que está digitado nele, em vez de quebrar a preparação dos dados.
 *
 * @param {object} system               Dados do ator (o modelo).
 * @param {object} [opcoes]
 * @param {object} [opcoes.skills]      Perícias de combate por tipo de ataque: {combatcontact: {...}, combatdistance: {...}}.
 * @param {object} [opcoes.abilities]   Habilidades do ator: {force: {total}, ...}.
 * @param {function} [opcoes.escala]    Bônus de efeito que cresce com a ficha (lesões, contador), por ataque.
 */
export function derivarAtaques(system, {skills = {}, abilities = {}, escala = () => 0} = {}) {
    const atk = system.attaque ?? {};
    // Valor derivado que acompanha o ataque nas cópias e no JSON dos cartões (por isso enumerável).
    const derivar = (obj, chave, valor) => Object.defineProperty(obj, chave, {
        value:valor, enumerable:true, configurable:true, writable:true,
    });

    for(const a in atk) {
        const atkData = atk[a];
        if(!atkData || typeof atkData !== 'object') continue;
        if(!atkData.links || typeof atkData.links !== 'object') atkData.links = {skill:'', pwr:'', aby:'', ability:''};

        let pwr = atkData.links.pwr ?? '';
        let skill = atkData.links.skill ?? '';
        let ability = atkData.links.ability ?? '';
        const type = atkData.type ?? 'combatcontact';
        let dataPwr = undefined;
        let dataSkill = null;

        if(pwr !== '') {
            dataPwr = system.items?.get(pwr);

            if(!dataPwr) {
                derivar(atkData.links, 'pwr', '');
                pwr = '';
            }
        }

        if(skill !== '') {
            dataSkill = type === 'other' ? null : Object.values(skills[type] ?? {}).find(itm => itm?._id === skill);

            if(!dataSkill) {
                derivar(atkData.links, 'skill', '');
                skill = '';
            }
        }

        if(ability !== '' && !abilities[ability]) {
            derivar(atkData.links, 'ability', '');
            ability = '';
        }

        // Com dano e aflição ao mesmo tempo, cada efeito usa a graduação digitada no próprio salvamento.
        const umEfeitoSo = !(atkData.isDmg && atkData.isAffliction);

        if(umEfeitoSo && (ability !== '' || pwr !== '')) {
            let effet = 0;

            if(ability !== '') effet += Number(abilities[ability].total) || 0;

            if(pwr !== '') {
                effet += dataPwr.system?.special === 'dynamique'
                    ? (Number(system.pwr?.[pwr]?.cout?.rang) || 0)
                    : (Number(dataPwr.system?.cout?.rang) || 0);
            }

            // O ajuste de efeito do ataque entra uma vez só, mesmo com habilidade e poder ligados.
            effet += Number(atkData.mod?.eff) || 0;

            derivar(atkData, 'effet', effet);
        }

        // O bônus só vem da perícia enquanto ela existe; sem ela, vale o que está digitado no ataque.
        if(skill !== '') derivar(atkData, 'attaque', (Number(dataSkill.total) || 0)+(Number(atkData.mod?.atk) || 0));

        derivar(atkData, 'bonusEscala', Number(escala(atkData)) || 0);
    }
}
