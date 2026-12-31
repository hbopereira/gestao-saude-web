import { reduzirFoto, textoTamanho } from '../../../../util/arquivos';
import { ANEXO_ACEITOS, ANEXO_TAMANHO_MAXIMO } from '../constantes/exame';

// Confere e diminui o arquivo antes de enviar. O erro já vem com o texto para a pessoa
export async function prepararAnexo(arquivo: File): Promise<File> {
  if (!ANEXO_ACEITOS.includes(arquivo.type)) {
    throw new Error(`${arquivo.name}: escolha um PDF ou uma foto (JPG ou PNG).`);
  }
  const reduzido = await reduzirFoto(arquivo);
  if (reduzido.size > ANEXO_TAMANHO_MAXIMO) {
    throw new Error(`${arquivo.name}: o arquivo passa de ${textoTamanho(ANEXO_TAMANHO_MAXIMO)}.`);
  }
  return reduzido;
}
