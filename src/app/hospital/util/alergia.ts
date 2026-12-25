// Marca o Sim ou o Não da ficha. Na dúvida ("não sabe"), nenhum dos dois: o texto sai escrito de qualquer jeito
export function temAlergia(alergias: string | null): boolean | null {
  const texto = (alergias ?? '').trim().toLowerCase();
  if (/^(nega|n[ãa]o|nenhuma?|nada|sem alergias?|nega alergias?|n[ãa]o tem)\.?$/.test(texto)) {
    return false;
  }
  return !texto || /^(n[ãa]o|nega|nenhum|sem|desconhe)/.test(texto) ? null : true;
}
