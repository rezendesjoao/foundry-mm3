export class TalentDataModel extends foundry.abstract.TypeDataModel {
	static defineSchema() {
		const {StringField, NumberField, BooleanField, ObjectField, HTMLField} = foundry.data.fields;

		return {
            description:new HTMLField({ initial: ""}),
            equipement:new BooleanField({ initial: false}),
            rang:new NumberField({ initial: 0}),
            edit:new BooleanField({ initial:false}),
            listEffectsVariantes:new ObjectField(),
        };
	}

    get actor() {
        return this.parent.actor;
    }

    get item() {
        return this.parent;
    }

    get effects() {
        return this.item.effects;
    }
}
