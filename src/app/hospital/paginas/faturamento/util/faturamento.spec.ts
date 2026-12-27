import { somarMeses } from '../../../../templates/escolha-mes/escolha-mes.component';
import { enviarAte, formatarProcedimento, prazoAcabando } from './faturamento';

describe('Funções de faturamento', () => {
  it('calcula o prazo da AIH e passa pela virada do ano', () => {
    expect(enviarAte('2026-11-13T08:00:00')).toBe('2027-02');
    expect(prazoAcabando('2026-09-01T00:00:00', '2026-12')).toBe(true);
    expect(prazoAcabando('2026-10-01T00:00:00', '2026-12')).toBe(false);
    expect(somarMeses('2027-01', -1)).toBe('2026-12');
    expect(formatarProcedimento('0303140151')).toBe('03.03.14.015-1');
  });
});
