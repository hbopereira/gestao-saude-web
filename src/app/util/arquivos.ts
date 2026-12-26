import { Observable, firstValueFrom } from 'rxjs';

const FOTO_GRANDE = 1024 * 1024;
const LADO_MAXIMO = 2200;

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

// Abre em outra aba. A aba nasce no clique, antes da resposta, senão o navegador a bloqueia
export async function mostrarArquivo(busca: Observable<Blob>, nome: string): Promise<void> {
  const aba = window.open('', '_blank');
  try {
    const conteudo = await firstValueFrom(busca);
    if (!aba) {
      baixarArquivo(conteudo, nome);
      return;
    }
    const url = URL.createObjectURL(conteudo);
    aba.location.href = url;
    // Tempo para a aba carregar antes de liberar a memória
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (erro) {
    aba?.close();
    throw erro;
  }
}

// Foto de celular é maior do que o necessário para ler um laudo. Se não der para reduzir, vai a original
export async function reduzirFoto(arquivo: File): Promise<File> {
  if (!arquivo.type.startsWith('image/') || arquivo.size <= FOTO_GRANDE) {
    return arquivo;
  }
  try {
    const imagem = await createImageBitmap(arquivo);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
    const tela = document.createElement('canvas');
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    const desenho = tela.getContext('2d')!;
    // O JPG não tem transparência: sem o fundo branco, ela viraria preto
    desenho.fillStyle = '#fff';
    desenho.fillRect(0, 0, tela.width, tela.height);
    desenho.drawImage(imagem, 0, 0, tela.width, tela.height);
    imagem.close();
    const reduzida = await new Promise<Blob | null>((pronto) => tela.toBlob(pronto, 'image/jpeg', 0.85));
    return reduzida && reduzida.size < arquivo.size
      ? new File([reduzida], arquivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : arquivo;
  } catch {
    return arquivo;
  }
}

// 350 KB, 2,4 MB
export function textoTamanho(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
