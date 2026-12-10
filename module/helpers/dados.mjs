/**
 * Pequenos auxiliares para escrever em documentos do Foundry sem repetir, em cada lugar, os detalhes
 * que mudaram no Foundry 14 (operadores de atualização, mudanças de efeito em `system.changes`).
 */

/** Marca um campo para ser apagado num update: `apagarCampo(update, "system.attaque.3")`. */
export function apagarCampo(update, caminho) {
  update[caminho] = new foundry.data.operators.ForcedDeletion();

  return update;
}

/** Marca um campo para ser trocado por inteiro, sem mesclar com o valor que já estava lá. */
export function trocarCampo(update, caminho, valor) {
  update[caminho] = foundry.data.operators.ForcedReplacement.create(valor);

  return update;
}

/** Próxima chave numérica livre de uma lista guardada como objeto ({"1": ..., "2": ...}). */
export function proximaChave(lista, {prefixo = ''} = {}) {
  const usadas = Object.keys(lista ?? {})
    .map(k => Number(prefixo ? String(k).replace(prefixo, '') : k))
    .filter(Number.isFinite);

  return `${prefixo}${Math.max(0, ...usadas) + 1}`;
}

/** Mudanças de um efeito ativo (documento ou dados crus), onde quer que a versão do Foundry as guarde. */
export function mudancasDoEfeito(efeito) {
  return efeito?.system?.changes ?? efeito?.changes ?? [];
}

const SUFIXO_DE_GRADUACAO = /\.(surchargeranks|ranks)\.([^.]+)$/;

/**
 * Bônus "por graduação" de um item apontam para o id do próprio item ("...ranks.<id>"). Quando o item ganha
 * um id novo (copiado para uma ficha, aplicado por uma Individualidade), as chaves precisam acompanhar.
 * Altera `efeitos` (dados crus) no lugar e devolve quantas chaves mudaram.
 */
export function apontarGraduacoesPara(efeitos, idNovo) {
  let mudou = 0;

  for(const efeito of efeitos ?? []) {
    for(const mudanca of mudancasDoEfeito(efeito)) {
      const achado = SUFIXO_DE_GRADUACAO.exec(mudanca?.key ?? '');

      if(!achado || achado[2] === idNovo) continue;

      mudanca.key = `${mudanca.key.slice(0, achado.index)}.${achado[1]}.${idNovo}`;
      mudou++;
    }
  }

  return mudou;
}

/** Id de 16 caracteres que é sempre o mesmo para as mesmas partes (para o que precisa sobreviver a recriações). */
export function idEstavel(...partes) {
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const texto = partes.join('::');
  let id = '';

  // Dezesseis rodadas de um hash de 32 bits (FNV-1a com a rodada como semente): um caractere por rodada.
  for(let rodada = 0; rodada < 16; rodada++) {
    let h = 0x811c9dc5 ^ (rodada * 0x9e3779b1);

    for(let i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }

    id += alfabeto[(h >>> 0) % alfabeto.length];
  }

  return id;
}
