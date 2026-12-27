import { textoTamanho } from './arquivos';

describe('Funções de arquivos', () => {
  it('tamanho do arquivo em texto', () => {
    expect(textoTamanho(100)).toBe('1 KB');
    expect(textoTamanho(5 * 1024 * 1024)).toBe('5 MB');
  });
});
