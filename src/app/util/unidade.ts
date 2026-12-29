// A farmácia satélite aparece junto da unidade em que fica. Ex.: Hospital Municipal › Postinho de enfermagem
export function nomeUnidade(unidade: { nome: string; principalNome?: string | null }): string {
  return unidade.principalNome ? `${unidade.principalNome} › ${unidade.nome}` : unidade.nome;
}
