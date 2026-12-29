import { horaOuDia, idade, minutosDesde, outroDia, textoMinutos, textoOutroDia } from './tempo';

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

  it('mostra o ano só quando não é o atual', () => {
    expect(horaOuDia('2026-12-24T08:05:00', new Date('2026-12-24T10:00:00'))).toBe('08:05');
    expect(horaOuDia('2026-12-04T08:05:00', new Date('2026-12-24T10:00:00'))).toBe('04/12 08:05');
    expect(horaOuDia('2025-12-24T08:05:00', new Date('2026-12-24T10:00:00'))).toBe('24/12/2025 08:05');
  });

  it('diz ontem e, antes disso, o dia', () => {
    expect(outroDia('2026-12-24T00:10:00', agora)).toBe(false);
    expect(outroDia('2026-12-23T22:40:00', agora)).toBe(true);
    expect(textoOutroDia('2026-12-23T22:40:00', agora)).toBe('Ontem, 22:40');
    expect(textoOutroDia('2026-12-22T22:40:00', agora)).toBe('22/12 22:40');
  });
});
