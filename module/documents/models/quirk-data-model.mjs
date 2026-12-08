/**
 * Individualidade (quirk): um poder que evolui em estágios.
 *
 * Cada estágio guarda o conteúdo completo daquela fase (poderes, vantagens, ataques e as
 * perícias de combate que os ataques usam) e, opcionalmente, uma forma especial (como o Breu da
 * Dark Shadow) que substitui esse conteúdo por um encontro e soma NP e PP.
 *
 * Num ator, `stage` diz qual estágio está aplicado e `formActive` se a forma está solta.
 */
export const QUIRK_STAGES = 5;

function conteudo(fields) {
  const { ArrayField, ObjectField } = fields;
  return {
    items: new ArrayField(new ObjectField()),    // dados completos de itens (poderes, vantagens)
    attacks: new ArrayField(new ObjectField()),  // ataques, no formato de system.attaque
  };
}

export class QuirkDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;
    const { SchemaField, StringField, NumberField, BooleanField, HTMLField, ArrayField } = fields;

    const estagio = () => new SchemaField({
      name: new StringField({ initial: "" }),
      arc: new StringField({ initial: "" }),
      np: new NumberField({ initial: 0, integer: true, min: 0 }),
      description: new HTMLField({ initial: "" }),
      ...conteudo(fields),
      form: new SchemaField({
        name: new StringField({ initial: "" }),
        npBonus: new NumberField({ initial: 0, integer: true }),
        ppBonus: new NumberField({ initial: 0, integer: true }),
        description: new HTMLField({ initial: "" }),
        ...conteudo(fields),
      }),
    });

    // O valor inicial de um campo não passa pela limpeza: cada estágio já nasce completo.
    const modelo = estagio();

    return {
      description: new HTMLField({ initial: "" }),
      stage: new NumberField({ initial: 0, integer: true, min: 0, max: QUIRK_STAGES }),
      formActive: new BooleanField({ initial: false }),
      stages: new ArrayField(estagio(), {
        initial: () => Array.from({ length: QUIRK_STAGES }, (_, i) => ({ ...modelo.getInitialValue(), name: `Estágio ${i + 1}` })),
      }),
    };
  }

  get actor() {
    return this.parent.actor;
  }

  /** Dados do estágio aplicado (ou do primeiro, fora de um ator). */
  get current() {
    return this.stages[Math.max(this.stage, 1) - 1] ?? null;
  }
}
