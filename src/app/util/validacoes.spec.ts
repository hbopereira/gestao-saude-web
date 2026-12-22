import { cnpjValido, formatarCnpj, limparCnpj } from './validacoes';

describe('validacoes', () => {
  it('deve aceitar CNPJ válido, com ou sem pontuação', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11222333000181')).toBe(true);
  });

  it('deve aceitar o CNPJ novo, com letras', () => {
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12abc34501de35')).toBe(true);
  });

  it('deve recusar CNPJ inválido', () => {
    expect(cnpjValido('11.222.333/0001-82')).toBe(false);
    expect(cnpjValido('00000000000000')).toBe(false);
    expect(cnpjValido('123')).toBe(false);
    expect(cnpjValido('')).toBe(false);
  });

  it('deve limpar e formatar o CNPJ', () => {
    expect(limparCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35');
    expect(formatarCnpj('11222333000181')).toBe('11.222.333/0001-81');
  });
});
