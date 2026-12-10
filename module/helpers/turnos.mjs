/**
 * O que acontece sozinho quando o turno muda num combate (regras do Livro Base, p. 95 e 183):
 *  - condições com prazo expiram: o tonto do dano no fim do próximo turno do alvo, e a condição que um
 *    ataque cobra de quem o usa (falha Distração) no começo do turno seguinte de quem atacou;
 *  - quem carrega uma aflição de 1º ou 2º grau recebe, no fim do próprio turno, o cartão do teste para se
 *    livrar dela.
 * Só o mestre ativo executa, para nada acontecer duas vezes. Fora de combate nada expira sozinho.
 *
 * As marcas ficam nas flags do efeito ativo: `expira` ({quando, pular}) e `aflicao` ({chave, ataque, grau,
 * cd, salvamento}), postas por `aplicarFalha` e `aoUsarAtaque` em common.mjs.
 */

const SYS = 'mutants-and-masterminds-3e';
const CARTAO = `systems/${SYS}/templates/roll/std.html`;

/** Este cliente é o do mestre que cuida das automações? */
function souOMestreAtivo() {
  return Boolean(game.users.activeGM?.isSelf);
}

/** Apaga do ator as condições cujo prazo venceu neste momento do turno (ou desconta um turno do prazo). */
async function expirar(actor, quando) {
  const apagar = [];
  const adiar = [];

  for(const efeito of actor.effects) {
    const prazo = efeito.flags?.[SYS]?.expira;

    if(!prazo || prazo.quando !== quando) continue;

    const pular = Number(prazo.pular) || 0;

    if(pular > 0) adiar.push({_id:efeito.id, [`flags.${SYS}.expira.pular`]:pular - 1});
    else apagar.push(efeito.id);
  }

  if(adiar.length > 0) await actor.updateEmbeddedDocuments('ActiveEffect', adiar);
  if(apagar.length > 0) await actor.deleteEmbeddedDocuments('ActiveEffect', apagar);
}

/** Aflições de 1º e 2º grau que o ator carrega, uma entrada por ataque. */
export function aflicoesRecuperaveis(actor) {
  const grupos = new Map();

  for(const efeito of actor?.effects ?? []) {
    const dados = efeito.flags?.[SYS]?.aflicao;

    // Sem teste de fim de turno: 3º grau, e o que só sai de outro jeito (agarrão, efeito mantido por concentração).
    if(!dados?.chave || (Number(dados.grau) || 0) > 2 || dados.salvamento === 'none') continue;

    const grupo = grupos.get(dados.chave) ?? {...dados, condicoes:[]};

    grupo.condicoes.push(efeito.name);
    grupos.set(dados.chave, grupo);
  }

  return [...grupos.values()];
}

/** Manda ao chat o teste do fim do turno para cada aflição que o combatente ainda carrega. */
async function pedirRecuperacao(combatant) {
  const actor = combatant?.actor;
  const token = combatant?.token;

  if(!actor || !token) return;

  for(const aflicao of aflicoesRecuperaveis(actor)) {
    const content = await foundry.applications.handlebars.renderTemplate(CARTAO, {
      flavor:game.i18n.format('MM3.AFLICAO.FimDoTurno', {ataque:aflicao.ataque || '—'}),
      tgtName:token.name,
      isCombat:true,
      isSuccess:true,
      text:game.i18n.format('MM3.AFLICAO.Recuperar', {condicoes:aflicao.condicoes.join(', ')}),
      dataAtk:JSON.stringify({chave:aflicao.chave, label:aflicao.ataque}),
      dataStr:JSON.stringify({}),
      btn:[{typeAtk:'recuperar', target:token.id, saveType:aflicao.salvamento, vs:aflicao.cd}],
    });

    // Público de propósito: o dono do personagem precisa ver o botão, qualquer que seja o modo de rolagem do mestre.
    await ChatMessage.create({
      speaker:{actor:actor.id, token:token.id, alias:token.name},
      style:CONST.CHAT_MESSAGE_STYLES.OTHER,
      content:content,
    });
  }
}

/** Liga as automações de turno e o pedido de marcar botões já usados. */
export function registrarTurnos() {
  Hooks.on('combatTurnChange', async (combat, anterior, atual) => {
    if(!souOMestreAtivo() || !combat?.started) return;

    // Só quando o combate avança: voltar um turno não desfaz nem repete nada.
    const avancou = atual.round > anterior.round || (atual.round === anterior.round && atual.turn > anterior.turn);
    if(!avancou) return;

    const quemTerminou = anterior.combatantId ? combat.combatants.get(anterior.combatantId) : null;
    const quemComeca = atual.combatantId ? combat.combatants.get(atual.combatantId) : null;

    try {
      if(quemTerminou?.actor) {
        await expirar(quemTerminou.actor, 'fimDoTurno');
        await pedirRecuperacao(quemTerminou);
      }

      if(quemComeca?.actor) await expirar(quemComeca.actor, 'inicioDoTurno');
    } catch (erro) {
      console.error('MM3 | automação de turno', erro);
    }
  });

  // Jogador que resolveu um botão de um cartão que não é dele pede ao mestre para marcar.
  game.socket.on(`system.${SYS}`, async dados => {
    if(!souOMestreAtivo() || dados?.acao !== 'resolvido' || !dados.chave) return;

    const mensagem = game.messages.get(dados.mensagem);

    if(mensagem) await mensagem.setFlag(SYS, 'resolvidos', {[String(dados.chave)]:true});
  });
}
