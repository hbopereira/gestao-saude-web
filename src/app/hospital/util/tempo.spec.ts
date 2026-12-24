import { idade, minutosDesde, textoMinutos } from './tempo';

describe('Tempo no pronto-atendimento', () => {
  const agora = new Date(2026, 11, 24, 10, 0);

  it('conta a espera e escreve em horas quando passa de 60 minutos', () => {
    expect(minutosDesde('2026-12-24T09:46:30', agora)).toBe(13);
    expect(minutosDesde('2026-12-24T10:00:20', agora)).toBe(0);
    expect(textoMinutos(59)).toBe('59 min');
    expect(textoMinutos(120)).toBe('2 h');
    expect(textoMinutos(125)).toBe('2 h 05');
  });

  it('mostra a idade em meses até dois anos', () => {
    expect(idade('2026-11-24', agora)).toBe('1 mês');
    expect(idade('2026-11-25', agora)).toBe('0 meses');
    expect(idade('1959-12-25', agora)).toBe('66 anos');
  });
});
