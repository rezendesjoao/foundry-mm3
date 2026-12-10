import { isSurcharge, powerCost, etatsModifiers, sumRanks, maxRanks, derivarAtaques } from '../../helpers/common-model-management.mjs';
import { getFullCarac } from '../../helpers/common.mjs';

export class PersonnageDataModel extends foundry.abstract.TypeDataModel {
	static defineSchema() {
		const {SchemaField, StringField, NumberField, BooleanField, ObjectField, HTMLField} = foundry.data.fields;
        let base = {};
        let caracteristique = {};
        let competence = {};
        let defense = {};
        let strategie = {};
        let limite = {};

        for(let b of CONFIG.MM3.LIST.Base) {
            base[b] = new StringField({ initial: ""});
        }

        for(let c of CONFIG.MM3.LIST.Caracteristiques) {
            caracteristique[c] = new SchemaField({
                total:new NumberField({ initial: 0}),
                base:new NumberField({ initial: 0}),
                divers:new NumberField({ initial: 0}),
                absente:new BooleanField({initial: false}),
                bonuses:new NumberField({ initial: 0}),
                surcharge:new NumberField({ initial: 0}),
                ranks:new ObjectField(),
                surchargeranks:new ObjectField(),
            });
        }

        for(let c of CONFIG.MM3.LIST.Competences) {
            const dataCmp = CONFIG.MM3.LIST.DataCompetences[c];

            const baseSchema = {
                rang:new NumberField({ initial: 0}),
                autre:new NumberField({ initial: 0}),
                total:new NumberField({ initial: 0}),
            };
            if(dataCmp.canAdd) {
                if(dataCmp.carCanChange) {
                    competence[c] = new SchemaField({
                        canAdd:new BooleanField({ initial: true}),
                        modele:new SchemaField(foundry.utils.mergeObject({
                            car:new StringField({ initial: dataCmp.car}),
                            carCanChange:new BooleanField({ initial: true}),
                            label:new StringField({ initial: ""}),
                            carac:new NumberField({ initial: 0}),
                        }, baseSchema)),
                        list:new ObjectField(),
                        bonuses:new NumberField({ initial: 0}),
                        surcharge:new NumberField({ initial: 0}),
                        ranks:new ObjectField(),
                        surchargeranks:new ObjectField(),
                    });
                } else {
                    competence[c] = new SchemaField({
                        canAdd:new BooleanField({ initial: true}),
                        car:new StringField({ initial: dataCmp.car}),
                        modele:new SchemaField(foundry.utils.mergeObject({
                            label:new StringField({ initial: ""}),
                            carac:new NumberField({ initial: 0}),
                        }, baseSchema)),
                        list:new ObjectField(),
                        bonuses:new NumberField({ initial: 0}),
                        surcharge:new NumberField({ initial: 0}),
                        ranks:new ObjectField(),
                        surchargeranks:new ObjectField(),
                    });
                }
            }
            else {
                if(c === "new"){
                competence[c] = new SchemaField({
                    modele:new SchemaField(foundry.utils.mergeObject({
                        carCanChange:new BooleanField({ initial: true}),
                        car:new StringField({ initial: dataCmp.car}),
                        label:new StringField({ initial: ""}),
                        carac:new NumberField({ initial: 0}),
                    }, baseSchema)),
                    list:new ObjectField(),
                    bonuses:new NumberField({ initial: 0}),
                    surcharge:new NumberField({ initial: 0}),
                    ranks:new ObjectField(),
                    surchargeranks:new ObjectField(),
                    new: new BooleanField({ initial: true})

                })
            }
            else{
                competence[c] = new SchemaField(foundry.utils.mergeObject({
                carac:new NumberField({ initial: 0}),
                car:new StringField({ initial: dataCmp.car}),
                bonuses:new NumberField({ initial: 0}),
                surcharge:new NumberField({ initial: 0}),
                ranks:new ObjectField(),
                surchargeranks:new ObjectField(),
            }, baseSchema));
        }
    }
}

        for(let d of CONFIG.MM3.LIST.Defenses) {
            defense[d] = new SchemaField({
                car:new StringField({ initial: CONFIG.MM3.LIST.CarDefenses[d]}),
                carac:new NumberField({ initial: 0}),
                base:new NumberField({ initial: 0}),
                divers:new NumberField({ initial: 0}),
                total:new NumberField({ initial: 0}),
                defenseless:new BooleanField({ initial: false}),
                // Graduação de Impenetrável nesta defesa (Livro Base, p. 136); efeitos ativos podem somar aqui.
                impenetravel:new NumberField({ initial: 0, min:0}),
                bonuses:new NumberField({ initial: 0}),
                surcharge:new NumberField({ initial: 0}),
                ranks:new ObjectField(),
                surchargeranks:new ObjectField(),
            });
        }

        for(let s of CONFIG.MM3.LIST.Strategie) {
            strategie[s] = new SchemaField({
                attaque:new NumberField({ initial: 0}),
                defense:new NumberField({ initial: 0}),
                effet:new NumberField({ initial: 0}),
            });

            limite[s] = new SchemaField({
                atk:new SchemaField({
                    base:new NumberField({ initial: CONFIG.MM3.LIST.LimiteStrategie[s].attaque}),
                    bonuses:new NumberField({ initial: 0}),
                    surcharge:new NumberField({ initial: 0}),
                    ranks:new ObjectField(),
                    surchargeranks:new ObjectField(),
                    allbonuses:new NumberField({ initial: 0}),
                }),
                eff:new SchemaField({
                    base:new NumberField({ initial: CONFIG.MM3.LIST.LimiteStrategie[s].effet}),
                    bonuses:new NumberField({ initial: 0}),
                    surcharge:new NumberField({ initial: 0}),
                    ranks:new ObjectField(),
                    surchargeranks:new ObjectField(),
                    allbonuses:new NumberField({ initial: 0}),
                }),
                def:new SchemaField({
                    base:new NumberField({ initial: CONFIG.MM3.LIST.LimiteStrategie[s].defense}),
                    bonuses:new NumberField({ initial: 0}),
                    surcharge:new NumberField({ initial: 0}),
                    ranks:new ObjectField(),
                    surchargeranks:new ObjectField(),
                    allbonuses:new NumberField({ initial: 0}),
                }),
                attaque:new NumberField({ initial: CONFIG.MM3.LIST.LimiteStrategie[s].attaque}),
                defense:new NumberField({ initial: CONFIG.MM3.LIST.LimiteStrategie[s].defense}),
                effet:new NumberField({ initial: CONFIG.MM3.LIST.LimiteStrategie[s].effet}),
            });
        }

        strategie['etats'] = new SchemaField({
            attaque:new NumberField({ initial: 0}),
            defense:new NumberField({ initial: 0}),
            effet:new NumberField({ initial: 0}),
        });

        strategie['total'] = new SchemaField({
            attaque:new NumberField({ initial: 0, nullable:false}),
            defense:new NumberField({ initial: 0, nullable:false}),
            effet:new NumberField({ initial: 0, nullable:false}),
        });

        strategie['limite'] = new SchemaField(limite);

        let data = {
            version:new NumberField({ initial: 2}),
            identite:new SchemaField({
                name:new StringField({ initial: ""}),
                secret:new BooleanField({ initial: false}),
            }),
            description:new HTMLField({ initial: ""}),
            historique:new HTMLField({ initial: ""}),
            puissance:new NumberField({ initial: 0, min:0}),
            heroisme:new NumberField({ initial: 0, min:0}),
            blessure:new NumberField({ initial: 0, min:0}),
            blessureNL:new NumberField({ initial: 0, min:0}),
            // Capanga (Livro Base, p. 186): falhou no salvamento, sofre o pior grau; não faz crítico em não capanga.
            capanga:new BooleanField({ initial: false}),
            ddparade:new NumberField({ initial: 0, min:0}),
            ddesquive:new NumberField({ initial: 0, min:0}),
            ptsEquipements:new SchemaField({
                max:new NumberField({ initial: 0}),
                use:new NumberField({ initial: 0}),
            }),
            filtre:new StringField({ initial: "tous"}),
            complications:new ObjectField(),
            caracteristique:new SchemaField(caracteristique),
            competence:new SchemaField(competence),
            pp:new SchemaField({
                base:new NumberField({ initial: 0, min:0}),
                gain:new NumberField({ initial: 0, min:0}),
                used:new NumberField({ initial: 0, min:0}),
                divers:new NumberField({ initial: 0}),
                caracteristiques:new NumberField({ initial: 0}),
                pouvoirs:new NumberField({ initial: 0, min:0}),
                talents:new NumberField({ initial: 0, min:0}),
                competences:new NumberField({ initial: 0, min:0}),
                defenses:new NumberField({ initial: 0, min:0}),
                total:new NumberField({ initial: 0, min:0}),
            }),
            attaque:new ObjectField(),
            defense:new SchemaField(defense),
            initiative:new SchemaField({
                base:new NumberField({ initial: 0}),
                carac:new NumberField({ initial: 0}),
                bonuses:new NumberField({ initial: 0}),
                surcharge:new NumberField({ initial: 0}),
                ranks:new ObjectField(),
                surchargeranks:new ObjectField(),
                total:new NumberField({ initial: 0}),
            }),
            strategie:new SchemaField(strategie),
            pwr:new ObjectField(),
            accessibility:new ObjectField(),
            vitesse:new SchemaField({
                list:new ObjectField({initial:{
                        base:{
                            autotrade:"base",
                            rang:0,
                            round:0,
                            kmh:0,
                            selected:true,
                        },
                        course:{
                            autotrade: "course",
                            rang:1,
                            round:0,
                            kmh:0,
                            selected:false,
                        },
                        natation:{
                            autotrade:"natation",
                            rang:-2,
                            round:0,
                            kmh:0,
                            selected:false,
                        },
                    }
                }),
                actuel:new NumberField({ initial: 0}),
            }),
        };

		return foundry.utils.mergeObject(data, base);
	}

	_initialize(options = {}) {
		super._initialize(options);
	}

    get actor() {
        return this.parent;
    }

    get items() {
        return this.actor.items;
    }

    get skills() {
        return {
            combatcontact:this.competence.combatcontact.list,
            combatdistance:this.competence.combatdistance.list,
            expertise:this.competence.expertise.list,
        }
    }

    get effects() {
        return this.actor.statuses;
    }

    prepareDerivedData() {
        this.#_strValue();
        this.#_carValue();
        this.#_cmpValue();
        this.#_defense();
        this.#_initiative();
        this.#_pp();
        this.#_equipment();
        this.#_vitesse();
        this.#_atk();
    }

    static migrateData(source) {
        const attaque = source.attaque;

        let atk = {};

        if(source.version < 2) {
            for(let a in attaque) {
                const dAtt = attaque[a];
                const dmg1 = dAtt.dmgechec?.v1 ?? 1;
                const dmg2 = dAtt.dmgechec?.v2 ?? 1;
                const dmg3 = dAtt.dmgechec?.v3 ?? 1;
                const dmg4 = dAtt.dmgechec?.v4 ?? 1;

                if(!dAtt?.repeat) {
                    let update = {
                        _id:dAtt._id,
                        label:dAtt.label,
                        text:dAtt.text,
                        isDmg:dAtt?.isDmg ?? false,
                        isAffliction:dAtt?.isAffliction ?? false,
                        attaque:dAtt?.attaque ?? 0,
                        critique:dAtt?.critique ?? 20,
                        effet:dAtt?.effet ?? 0,
                        repeat:{
                            dmg:[{
                                value:dmg1,
                                status:[]
                            },
                            {
                                value:dmg2,
                                status:['dazed']
                            },
                            {
                                value:dmg3,
                                status:['chanceling']
                            },
                            {
                                value:dmg4,
                                status:['neutralized']
                            }],
                            affliction:[{
                                value:0,
                                status:(dAtt.afflictionechec?.e1 ?? []).map(e => e.label)
                            },
                            {
                                value:0,
                                status:(dAtt.afflictionechec?.e2 ?? []).map(e => e.label)
                            },
                            {
                                value:0,
                                status:(dAtt.afflictionechec?.e3 ?? []).map(e => e.label)
                            },
                            {
                                value:0,
                                status:[]
                            }],
                        },
                        links:{
                            skill:dAtt?.skill ?? '',
                            pwr:dAtt?.pwr ?? '',
                            aby:'',
                            ability:''
                        },
                        save:{
                            dmg:{
                                type:dAtt?.save ?? 'robustesse',
                                defense:dAtt?.basedef ?? 15,
                                effet:dAtt?.effet ?? 0,
                            },
                            other:{
                                type:dAtt?.save ?? 'robustesse',
                                defense:dAtt?.basedef ?? 15,
                            },
                            affliction:{
                                type:dAtt?.saveAffliction ?? 'volonte',
                                defense:dAtt?.afflictiondef ?? 10,
                                effet:dAtt?.afflictioneffet ?? 0,
                            },
                            passive:{
                                type:dAtt?.defpassive ?? 'parade',
                            }
                        },
                        area:{
                            has:dAtt?.area ?? false,
                            esquive:dAtt?.mod?.area ?? 0,
                        },
                        settings:{
                            noatk:dAtt?.noatk ?? false,
                            nocrit:dAtt?.nocrit ?? false,
                        }
                    };

                    atk[a] = Object.assign(atk[a] || {}, update);
                } else {
                    // Ataque que já está no formato novo fica como está (antes saía da ficha na conversão).
                    atk[a] = dAtt;
                }
            }
        }

        if(Object.keys(atk).length > 0 && source.version < 2) {
            source.attaque = atk;
        }

        if(source.version < 2) source.version = 2;

        return super.migrateData(source);
    }

    #_strValue() {
        let attaque = 0;
        let defense = 0;
        let effet = 0;
        let strategie = this.strategie;

        for(let s of CONFIG.MM3.LIST.Strategie) {
            let limite = strategie.limite[s];
            let newValue = 0;
            const atkRangsValue = sumRanks(this.items, limite.atk.ranks);
            const effRangsValue = sumRanks(this.items, limite.eff.ranks);
            const defRangsValue = sumRanks(this.items, limite.def.ranks);
            const surchargeAtkRangsValue = maxRanks(this.items, limite.atk.surchargeranks);
            const surchargeEffRangsValue = maxRanks(this.items, limite.eff.surchargeranks);
            const surchargeDefRangsValue = maxRanks(this.items, limite.def.surchargeranks);

            Object.defineProperty(limite.atk, 'allbonuses', {
				value: limite.atk.bonuses+atkRangsValue,
			});

            Object.defineProperty(limite.def, 'allbonuses', {
				value: limite.def.bonuses+defRangsValue,
			});

            Object.defineProperty(limite.eff, 'allbonuses', {
				value: limite.eff.bonuses+effRangsValue,
			});

            const tAtk = isSurcharge(Math.max(limite.atk.surcharge, surchargeAtkRangsValue), limite.atk.base, limite.atk.allbonuses);
            const tDef = isSurcharge(Math.max(limite.def.surcharge, surchargeDefRangsValue), limite.def.base, limite.def.allbonuses);
            const tEff = isSurcharge(Math.max(limite.eff.surcharge, surchargeEffRangsValue), limite.eff.base, limite.eff.allbonuses);

            Object.defineProperty(limite, 'attaque', {
				value: tAtk,
			});

            Object.defineProperty(limite, 'defense', {
				value: tDef,
			});

            Object.defineProperty(limite, 'effet', {
				value: tEff,
			});

            switch(s) {
                case 'attaqueoutrance':
                    Object.defineProperty(strategie[s], 'attaque', {
                        value: Math.min(tAtk, strategie[s].attaque),
                    });

                    newValue -= strategie[s].attaque;

                    Object.defineProperty(strategie[s], 'defense', {
                        value: Math.max(newValue, tDef),
                    });
                    break;

                case 'attaquedefensive':
                    Object.defineProperty(strategie[s], 'defense', {
                        value: Math.min(tDef, strategie[s].defense),
                    });

                    newValue -= strategie[s].defense;

                    Object.defineProperty(strategie[s], 'attaque', {
                        value: Math.max(newValue, tAtk),
                    });
                    break;

                case 'attaqueprecision':
                    Object.defineProperty(strategie[s], 'attaque', {
                        value: Math.min(tAtk, strategie[s].attaque),
                    });

                    newValue -= strategie[s].attaque;

                    Object.defineProperty(strategie[s], 'effet', {
                        value: Math.max(newValue, tEff),
                    });
                    break;

                case 'attaquepuissance':
                    Object.defineProperty(strategie[s], 'effet', {
                        value: Math.min(tEff, strategie[s].effet),
                    });

                    newValue -= strategie[s].effet;

                    Object.defineProperty(strategie[s], 'attaque', {
                        value: Math.max(newValue, tAtk),
                    });
                    break;
            }

            attaque += strategie[s].attaque;
            defense += strategie[s].defense;
            effet += strategie[s].effet;
        }

        // A linha "Condições" da ficha também entra no total.
        const etats = etatsModifiers(strategie);
        attaque += etats.attaque;
        defense += etats.defense;
        effet += etats.effet;

        Object.defineProperty(strategie.total, 'attaque', {
            value: attaque ?? 0,
        });

        Object.defineProperty(strategie.total, 'defense', {
            value: defense ?? 0,
        });

        Object.defineProperty(strategie.total, 'effet', {
            value: effet ?? 0,
        });
    }

    #_carValue() {
        let ppCarac = 0;

        for(let c of CONFIG.MM3.LIST.Caracteristiques) {
            const carac = this.caracteristique[c];
            const ranks = carac.ranks;
            const surchargeRanks = carac.surchargeranks;

            if(carac.absente) {
              ppCarac += -10;
              carac.total = -5;
            } else {
                ppCarac += carac.base*2;
                const ranksValue = sumRanks(this.items, ranks);
                const surchargeRanksValue = maxRanks(this.items, surchargeRanks);

                Object.defineProperty(carac, 'total', {
                    value: isSurcharge(Math.max(carac.surcharge, surchargeRanksValue), carac.base, carac.divers, carac.bonuses, ranksValue),
                });
            }
        }

        Object.defineProperty(this.pp, 'caracteristiques', {
            value: ppCarac,
        });
    }

    #_cmpValue() {
        let ppComp = 0;
        const cmp = this.competence;

        for(let c of CONFIG.MM3.LIST.Competences) {
            const currentCmp = cmp[c];
            const ranks = currentCmp.ranks;
            const surchargeRanks = currentCmp.surchargeranks;
            const dataCmp = CONFIG.MM3.LIST.DataCompetences[c];
            const ranksValue = sumRanks(this.items, ranks);
            const surchargeRanksValue = maxRanks(this.items, surchargeRanks);

            if(dataCmp.canAdd || currentCmp.new) {
                const cList = currentCmp.list;

                for(let list in cList) {
                    const getCarac = cList[list].carCanChange ? this.caracteristique[getFullCarac(cList[list].car)].total : this.caracteristique[getFullCarac(dataCmp.car)].total;


                    ppComp += cList[list].rang/2;
                    Object.defineProperty(cList[list], 'carac', {
                        value: getCarac,
                    });

                    Object.defineProperty(cList[list], 'total', {
                        value: isSurcharge(Math.max(currentCmp.surcharge, surchargeRanksValue), getCarac, cList[list].rang, cList[list].autre, currentCmp.bonuses, ranksValue),
                    });
                }
            } else {
                ppComp += currentCmp.rang/2;

                Object.defineProperty(currentCmp, 'carac', {
                    value: this.caracteristique[getFullCarac(dataCmp.car)].total,
                });

                Object.defineProperty(currentCmp, 'total', {
                    value: isSurcharge(Math.max(currentCmp.surcharge, surchargeRanksValue), this.caracteristique[getFullCarac(dataCmp.car)].total, currentCmp.rang, currentCmp.autre, currentCmp.bonuses, ranksValue),
                });
            }
        }

        Object.defineProperty(this.pp, 'competences', {
            value: Math.ceil(ppComp),
        });
    }

    #_defense() {
        const actor = this.actor;
        const effects = this.effects;

        let defense = this.defense;
        let ppDef = 0;

        for(let d of CONFIG.MM3.LIST.Defenses) {
            let currentDefense = defense[d];
            const ranks = currentDefense.ranks;
            const defRang = currentDefense.base;
            const carac = this.caracteristique[getFullCarac(CONFIG.MM3.LIST.CarDefenses[d])];
            const isAbs = carac.absente;
            const surchargeRanks = currentDefense.surchargeranks;
            let total = 0;
            let mod = 0;
            const ranksValue = sumRanks(this.items, ranks);
            const surchargeRanksValue = maxRanks(this.items, surchargeRanks);

            if(d === 'robustesse') {
                mod -= this.blessure;

                if(game.settings.get("mutants-and-masterminds-3e", "stackeddmg")) mod -= this.blessureNL;
            }
            if(d === 'esquive') mod += this.strategie.total.defense;
            if(d === 'parade') mod += this.strategie.total.defense;
            ppDef += defRang;

            Object.defineProperty(currentDefense, 'carac', {
                value: isAbs ? 0 : carac.total,
            });

            // Indefeso e vulnerável dizem, nas mudanças da condição, quais defesas atingem (Esquiva e Aparar).
            // A condição pode vir de um efeito de item, que não está na lista do ator: daí o "?.".
            if(effects.has('defenseless')) {
                const def = actor.effects.find(itm => itm.statuses.has('defenseless'));

                for(let e of (def?.changes ?? [])) {
                    if(e.key === d) {
                        Object.defineProperty(currentDefense, 'defenseless', {
                            value: true,
                        });
                    }
                }
            }

            if(!currentDefense.defenseless) total = isSurcharge(Math.max(currentDefense.surcharge, surchargeRanksValue), defRang, currentDefense.carac, currentDefense.divers, mod, currentDefense.bonuses, ranksValue);

            // Vulnerável: defesas ativas pela metade, arredondando para cima (Livro Base, p. 19).
            if(effects.has('vulnerability') && !currentDefense.defenseless) {
                const vul = actor.effects.find(itm => itm.statuses.has('vulnerability'));

                for(let e of (vul?.changes ?? [])) {
                    if(e.key === d && Number(e.value) > 0) total = Math.ceil(total/Number(e.value));
                }
            }

            if(d === 'esquive') Object.defineProperty(this, 'ddesquive', { value: 10+total });
            else if(d === 'parade') Object.defineProperty(this, 'ddparade', { value: 10+total });


            Object.defineProperty(currentDefense, 'total', {
                value: total,
            });
        }

        Object.defineProperty(this.pp, 'defenses', {
            value: ppDef,
        });
    }

    #_initiative() {
        const initiative = this.initiative;
        const ranks = initiative.ranks;
        const surchargeRanks = initiative.surchargeranks;
        const ranksValue = sumRanks(this.items, ranks);
        const surchargeRanksValue = maxRanks(this.items, surchargeRanks);

        Object.defineProperty(initiative, 'carac', {
            value: this.caracteristique.agilite.total,
        });

        Object.defineProperty(initiative, 'total', {
            value: isSurcharge(Math.max(initiative.surcharge, surchargeRanksValue), initiative.carac, initiative.base, initiative.bonuses, ranksValue),
        });
    }

    #_pp() {
        const pouvoir = this.items.filter(item => item.type === 'pouvoir').reduce((acc, item) => acc + powerCost(item), 0);
        const talent = this.items.filter(item => item.type === 'talent').reduce((acc, item) => acc + item.system.rang, 0);
        let pp = this.pp;

        Object.defineProperty(pp, 'pouvoirs', {
            value: pouvoir,
        });

        Object.defineProperty(pp, 'talents', {
            value: talent,
        });

        Object.defineProperty(pp, 'total', {
            value: pp.base+pp.gain,
        });

        Object.defineProperty(pp, 'used', {
            value: pp.caracteristiques+pp.pouvoirs+pp.talents+pp.competences+pp.defenses+pp.divers,
        });
    }

    #_equipment() {
        const coutEqp = this.items.filter(item => item.type === 'equipement').reduce((acc, item) => acc + item.system.cout, 0);
        const ptsEqp = this.items.filter(item => item.type === 'talent' && item.system.equipement).reduce((acc, item) => acc + (item.system.rang*5), 0);

        Object.defineProperty(this.ptsEquipements, 'use', {
            value: coutEqp,
        });

        Object.defineProperty(this.ptsEquipements, 'max', {
            value: ptsEqp,
        });
    }

    #_vitesse() {
        const find = Object.values(this.vitesse.list).find(itm => itm.selected);

        Object.defineProperty(this.vitesse, 'actuel', {
            value: game.settings.get("mutants-and-masterminds-3e", "speedcalculate") ? find.rang : find.round,
        });
    }

    #_atk() {
        derivarAtaques(this, {skills:this.skills, abilities:this.caracteristique, escala:atk => this.#_escala(atk)});
    }

    /**
     * Bônus de efeito de um ataque que escala (`atk.escala`): +`por` por lesão sofrida por quem ataca ou por ponto de
     * um contador da Individualidade, até `max` (0 = sem teto). `por` negativo é penalidade.
     */
    #_escala(atk) {
        const escala = atk?.escala;
        const por = Number(escala?.por) || 0;

        if(!escala?.fonte || por === 0) return 0;

        let pontos = 0;

        if(escala.fonte === 'lesoes') {
            pontos = (Number(this.blessure) || 0)
                + (game.settings.get("mutants-and-masterminds-3e", "stackeddmg") ? (Number(this.blessureNL) || 0) : 0);
        } else if(escala.fonte === 'contador') {
            // O contador é da quirk que deu o ataque; ataque feito à mão procura em todas as quirks da ficha.
            const quirks = this.items.filter(i => i.type === 'quirk' && (!atk.quirk?.id || i.id === atk.quirk.id));

            for(const q of quirks) {
                const valor = q.system.counters?.[escala.chave];

                if(valor !== undefined) { pontos = Number(valor) || 0; break; }
            }
        }

        const bonus = pontos * por;
        const max = Math.abs(Number(escala.max) || 0);

        if(max === 0) return bonus;

        return Math.max(-max, Math.min(max, bonus));
    }
}