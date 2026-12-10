/** Custo das graduações de um poder, sem o custo fixo: por graduação ou, abaixo de 1 PP, 1 PP a cada N graduações. */
function custoDasGraduacoes(rang, porGrad) {
    const r = Number(rang) || 0;

    return porGrad > 0 ? r * porGrad : Math.ceil(r / (2 - porGrad));
}

export class PouvoirDataModel extends foundry.abstract.TypeDataModel {
	static defineSchema() {
		const {SchemaField, StringField, NumberField, BooleanField, ObjectField, HTMLField} = foundry.data.fields;

		return {
            activate:new BooleanField({ initial: true, nullable:false}),
            special:new StringField({ initial: "standard"}),
            type:new StringField({ initial: "generaux"}),
            action:new StringField({ initial: "aucune"}),
            portee:new StringField({ initial: "personnelle"}),
            duree:new StringField({ initial: "instantane"}),
            effetsprincipaux:new StringField({ initial: ""}),
            effets:new HTMLField({ initial: ""}),
            notes:new HTMLField({ initial: ""}),
            link:new StringField({ initial: ""}),
            descripteurs:new ObjectField(),
            extras:new ObjectField(),
            defauts:new ObjectField(),
            effectsVarianteSelected:new StringField({ initial: ""}),
            listEffectsVariantes:new ObjectField(),
            edit:new BooleanField({ initial:false}),
            cout:new SchemaField({
                rangDyn:new NumberField({ initial: 0}),
                rangDynMax:new NumberField({ initial: 0}),
                rang:new NumberField({ initial: 0}),
                parrang:new NumberField({ initial: 0}),
                divers:new NumberField({ initial: 0}),
                modrang:new NumberField({ initial: 0}),
                modfixe:new NumberField({ initial: 0}),
                total:new NumberField({ initial: 0}),
                totalTheorique:new NumberField({ initial: 0}),
                parrangtotal:new StringField({ initial: '0'}),
            }),
        };
	}

	_initialize(options = {}) {
		super._initialize(options);
	}

    get actor() {
        return this.parent.actor;
    }

    get item() {
        return this.parent;
    }

    get extraCost() {
        const extras = this.extras;
        const defauts = this.defauts;
        let modfixe = 0;
        let modrang = 0;

        for(let e in extras) {
            const dataE = extras[e].data.cout;

            if(dataE.fixe) modfixe += dataE.value;
            else if(!dataE.fixe) modrang += dataE.value;
        }

        for(let d in defauts) {
            const dataD = defauts[d].data.cout;

            if(dataD.fixe) modfixe -= dataD.value;
            else if(!dataD.fixe) modrang -= dataD.value;
        }

        return {
            fixe:modfixe,
            rang:modrang,
        }
    }

    get effects() {
        return this.item.effects;
    }

    prepareBaseData() {
        this.#_sanitize();
        this.#_activate();
        this.#_cout();
    }

    // Os modificadores (efeitos ativos) ligam e desligam sozinhos com o poder e a variante escolhida: é um estado
    // derivado em MM3ActiveEffect, sem nenhuma escrita durante a preparação dos dados.
    prepareDerivedData() {
        this.#_dyn();
    }

    #_activate() {
        if(this.duree === 'permanent') {
            Object.defineProperty(this, 'activate', {
                value: true,
            });
        }
    }

    #_cout() {
        let modfixe = 0;
        let cout = this.cout;
        let coutParRang = 0;
        let coutRang = 0;
        let coutParRangTotal = 0;
        let total = 0;
        let trueTotal = 0;

        if(this.special === 'dynamique') modfixe += 1;

        modfixe += this.extraCost.fixe;

        Object.defineProperty(cout, 'modrang', {
            value: this.extraCost.rang,
        });

        Object.defineProperty(cout, 'modfixe', {
            value: modfixe,
        });

        coutParRang = cout.parrang+cout.modrang;

        coutRang = custoDasGraduacoes(cout.rang, coutParRang);
        coutParRangTotal = coutParRang > 0 ? coutParRang : `1:${2 - coutParRang}`;

        trueTotal = Math.max(coutRang+cout.divers+cout.modfixe, 1);

        if(this.special === 'standard') total = trueTotal;
        else if(this.special === 'alternatif') total = 1;
        else if(this.special === 'dynamique') {
            total = 2;
        }

        Object.defineProperty(cout, 'parrangtotal', {
            value: coutParRangTotal,
        });

        Object.defineProperty(cout, 'total', {
            value: total,
        });

        Object.defineProperty(cout, 'totalTheorique', {
            value: trueTotal,
        });
    }

    #_dyn() {
        const actor = this.actor;
        const item = this.item;
        const link = this.link;
        const special = this.special;
        const cout = this.cout;
        const coutParRang = cout.parrang+cout.modrang;
        const isDynamique = special === 'dynamique' ? true : false;
        let rangDynMax = 0;
        let totalUsed = 0;
        let rankCalc = 0;

        // Poder fora de uma ficha (lista de itens, compêndio): não há arranjo para medir.
        if(!actor) {
            Object.defineProperty(this.cout, 'rangDynMax', {
                value: 0,
            });
            return;
        }

        if((link === "" || !actor.items.get(link)) && isDynamique) {
            Object.defineProperty(this, 'link', {
                value: '',
            });

            totalUsed = this.calculateLinkedPwrCostUsed(item.id);
            totalUsed += cout.modfixe;
            totalUsed += cout.divers;

            rankCalc = this.calculatePwrRankAvailable(totalUsed);

            rangDynMax = Math.min(cout.rang, rankCalc);
        }
        else if(link !== "" && isDynamique) {
            totalUsed = this.calculateLinkedPwrCostUsed(link, false);
            totalUsed += cout.modfixe;
            totalUsed += cout.divers;
            rankCalc = this.calculatePwrRankAvailable(totalUsed);

            rangDynMax = Math.min(cout.rang, rankCalc);
        }

        Object.defineProperty(this.cout, 'rangDynMax', {
            value: Math.max(rangDynMax, 0),
        });

        if(actor && isDynamique) {
            const parentId = item?.id ?? 0;
            const rangDyn = actor.system?.pwr?.[parentId] ?? 0;

            if(rangDyn) {
                const rang = Math.min(rangDyn?.cout?.rang ?? 0, rangDynMax);

                if(rangDyn.cout) rangDyn.cout.actuel = custoDasGraduacoes(rang, coutParRang)+cout.divers+cout.modfixe-1;

                if(rangDyn.cout) rangDyn.cout.rang = Math.max(rang, 0);

                Object.defineProperty(cout, 'rangDyn', {
                    value: Math.max(rang, 0),
                });
            }
        }
    }

    calculateLinkedPwrCostUsed(id, excludeMain=true) {
        const actor = this.actor;
        const filter = excludeMain ? actor.items.filter(itm => itm.system.link === id) : actor.items.filter(itm => (itm.system.link === id || itm.id === id) && itm.id !== this.item.id);
        const pwrById = actor.system?.pwr ?? {};
        let totalUsed = 0;

        for(let c in filter) {
            const itm = filter[c];
            const rank = pwrById[itm.id]?.cout?.rang ?? 0;
            if(rank > 0) {
                const cost = itm.system.cout
                const extracost = itm.system.extraCost;

                // Extras por graduação multiplicam pela graduação, e custo abaixo de 1 PP vale 1 PP a cada N.
                totalUsed += custoDasGraduacoes(rank, (Number(cost?.parrang) || 0) + extracost.rang);
                totalUsed += cost?.divers ?? 0;
                totalUsed += extracost.fixe;
            }
        }

        return totalUsed;
    }

    calculatePwrRankAvailable(alreadyUsed) {
        const cout = this.cout;
        const costPerRank = cout.parrang+cout.modrang;
        let calc = 0

        if(costPerRank === 0) {
           calc = Math.ceil(parseInt((cout.totalTheorique-alreadyUsed))*2);
        } else if(costPerRank < 0) {
            calc = Math.ceil((cout.totalTheorique-alreadyUsed)*((costPerRank*-1)+2));
        } else calc += Math.floor((cout.totalTheorique-alreadyUsed)/cout.parrangtotal);

        return calc;
    }

    #_sanitize() {
        const variantes = this.listEffectsVariantes;
        const effects = this.effects;

        // Récupère toutes les variantes utilisées dans les effects
        const usedVariantes = new Set(
            effects.map(e => e.flags?.["mutants-and-masterminds-3e"]?.variante)
                .filter(v => v) // enlève undefined/null
        );

        // Supprime les variantes non utilisées
        for (const key of Object.keys(variantes)) {
            if (!usedVariantes.has(key)) {
                delete variantes[key];
            }
        }
    }
}