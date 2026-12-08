/**
 * Catálogo de vantagens usadas nas fichas do compêndio.
 * Os resumos são lembretes de mesa escritos para este projeto; a regra completa está no livro indicado.
 *
 * Campos: descricao, fonte (quando não é o Livro Base), equipamento (concede pontos de equipamento),
 * mods (efeito mecânico aplicado automaticamente pela ficha; `porGrad` multiplica pela graduação).
 */
export const VANTAGENS = {
  "Ação em Movimento": {
    descricao: "Ao se mover, você pode agir em qualquer ponto do trajeto: mova-se, use a ação padrão e continue, sem passar do seu deslocamento total.",
  },
  "Agarrar Rápido": {
    descricao: "Quando acerta um ataque desarmado, você pode tentar agarrar o alvo imediatamente, como ação livre.",
  },
  "Ataque Acurado": {
    descricao: "Troque efeito por precisão: até −5 na graduação do efeito em troca de até +5 no ataque (sem a vantagem, o limite é ±2). Na ficha, use a manobra Ataque Acurado.",
  },
  "Ataque Dominó": {
    descricao: "Ao incapacitar um capanga com um ataque, ataque de imediato outro capanga ao alcance. Na graduação 2, você pode se mover entre um ataque e outro.",
  },
  "Ataque Poderoso": {
    descricao: "Troque precisão por efeito: até −5 no ataque em troca de até +5 na graduação do efeito (sem a vantagem, o limite é ±2). Na ficha, use a manobra Ataque Poderoso.",
  },
  "Ataque Preciso": {
    descricao: "Para cada graduação, escolha corpo-a-corpo ou à distância e cobertura ou camuflagem: você ignora as penalidades dessa combinação nos testes de ataque.",
  },
  "Atraente": {
    descricao: "+2 de circunstância em Enganação e Persuasão contra quem acha você atraente; +5 na graduação 2.",
  },
  "Avaliação": {
    descricao: "Com um teste de Intuição contra a Enganação do alvo, você estima as capacidades de combate dele em relação às suas.",
  },
  "Benefício": {
    descricao: "Um privilégio social ou material — riqueza, patente, status, identidade alternativa — combinado com o mestre. Cada graduação amplia o benefício ou acrescenta outro.",
  },
  "Crítico Aprimorado": {
    descricao: "Para cada graduação, a margem de crítico de um ataque específico aumenta em 1 (de 20 para 19–20 e assim por diante, até 16–20).",
  },
  "Defesa Aprimorada": {
    descricao: "Ao usar a ação defender, você recebe +2 no teste da defesa ativa.",
  },
  "De Pé": {
    descricao: "Você se levanta de caído como ação livre, sem precisar de teste.",
  },
  "Desarmar Aprimorado": {
    descricao: "Você não sofre a penalidade de −2 no ataque ao tentar desarmar.",
  },
  "Destemido": {
    descricao: "Você é imune a efeitos de medo, venham eles de perícias, vantagens ou poderes.",
  },
  "Duro de Matar": {
    descricao: "Quando fica moribundo, você estabiliza automaticamente no turno seguinte, sem precisar de teste.",
  },
  "Equipamento": {
    descricao: "Cada graduação concede 5 pontos de equipamento para gastar em itens mundanos.",
    equipamento: true,
  },
  "Esforço Extraordinário": {
    descricao: "Ao usar esforço extra, escolha dois benefícios em vez de um (pode ser o mesmo duas vezes), ao custo de dois níveis de fadiga.",
  },
  "Esquiva Fabulosa": {
    descricao: "Você não fica vulnerável quando é surpreendido ou pego desprevenido.",
  },
  "Evasão": {
    descricao: "+2 de circunstância nos testes de Esquiva para evitar efeitos de área; +5 na graduação 2.",
  },
  "Imobilizar Aprimorado": {
    descricao: "Seu agarrão é difícil de romper: o oponente sofre −5 de circunstância nos testes para escapar.",
  },
  "Iniciativa Aprimorada": {
    descricao: "+4 nos testes de iniciativa por graduação. A ficha já soma o bônus.",
    mods: { iniciativa: { porGrad: 4 } },
  },
  "Inspirar": {
    descricao: "Gaste um ponto heroico e uma ação padrão: os aliados que possam interagir com você recebem +1 por graduação (máximo +5) em todos os testes até o início do seu próximo turno.",
  },
  "Interpor-se": {
    descricao: "Uma vez por rodada, quando um aliado adjacente é atingido por um ataque, você pode trocar de lugar com ele e receber o ataque.",
  },
  "Liderança": {
    descricao: "Gaste um ponto heroico e uma ação padrão para remover de um aliado a condição tonto, fatigado ou atordoado.",
  },
  "Quebrar Arma": {
    descricao: "Ao se defender com sucesso de um ataque armado corpo-a-corpo, você pode atacar a arma do oponente como reação.",
  },
  "Saque Rápido": {
    descricao: "Você saca uma arma como ação livre.",
  },
  "Sorte": {
    descricao: "Uma vez por rodada, rerrole um teste gastando um uso desta vantagem no lugar de um ponto heroico. Há um uso por graduação (máximo: metade do NP) e eles voltam a cada sessão.",
  },
  "Tolerância Maior": {
    descricao: "+5 nos testes para resistir a fadiga, fome, sede, sufocamento e ambientes hostis.",
  },
  "Trabalho em Equipe": {
    descricao: "+5 de circunstância nos testes para ajudar aliados, inclusive em ataques e testes em equipe.",
  },
  "Zombar": {
    descricao: "Você pode desmoralizar um oponente usando Enganação no lugar de Intimidação.",
  },

  // --- Academia Heroica (Hero High, Revised Edition) ---------------------------
  "Maneiro": {
    descricao: "+5 de circunstância em uma perícia baseada em Presença (Enganação, Intimidação, Persuasão ou uma Especialidade com PRE) ao lidar com adolescentes; adultos não se impressionam. Cada graduação cobre mais uma perícia.",
    fonte: "Academia Heroica (Hero High, Revised Edition), p. 21.",
  },
  "Potencial Desconhecido": {
    descricao: "Quando usa esforço extra para aumentar um poder, você ganha +3 graduações em vez de +2.",
    fonte: "Academia Heroica (Hero High, Revised Edition), p. 22.",
  },
  "Retenção": {
    descricao: "Você esconde um poder maior que o da série. Gaste 1 ponto heroico e passe num teste de Vontade (CD 10 + sua Vontade; +1 por graduação depois da primeira) quando a situação permitir: por um encontro, seu NP sobe 4 e você ganha 60 PP para gastar em características (use a segunda ficha). Depois o mestre aplica uma complicação pelo descontrole, sem ponto heroico.",
    fonte: "Academia Heroica (Hero High, Revised Edition), p. 21.",
  },

  // --- Terceiros ----------------------------------------------------------------
  "Chosen One": {
    descricao: "Exige uma complicação de Destino. Quando o esforço extra serve diretamente a esse destino, você pode resistir à fadiga com um teste de Vontade (CD 15 para não ficar fatigado, CD 20 exausto, CD 25 incapacitado) em vez de gastar um ponto heroico.",
    fonte: "† Livro de terceiros: Metahuman Martial Arts (Misfit Studios), p. 59.",
  },
  "Iaijutsu": {
    descricao: "Escolha uma arma. Na rodada em que ela é sacada pela primeira vez no encontro, você pode usar o teste de Combate Corpo-a-Corpo com essa arma no lugar da rolagem normal de iniciativa.",
    fonte: "† Livro de terceiros: Metahuman Martial Arts (Misfit Studios), p. 77.",
  },
};
