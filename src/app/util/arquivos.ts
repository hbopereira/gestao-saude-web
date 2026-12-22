// Entrega ao navegador um arquivo recebido da API
export function baixarArquivo(conteudo: Blob, nome: string): void {
  const url = URL.createObjectURL(conteudo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  // Espera o navegador começar a baixar antes de liberar a memória
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
