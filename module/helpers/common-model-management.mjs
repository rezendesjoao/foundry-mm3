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