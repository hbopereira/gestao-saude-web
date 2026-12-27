import { semanasDoMes } from './calendario.component';

describe('CalendarioComponent', () => {
  it('o calendário completa as semanas, inclusive em fevereiro', () => {
    expect(semanasDoMes('2026-02-10').length).toBe(4);
    const agosto = semanasDoMes('2026-08-31');
    expect(agosto.length).toBe(6);
    expect([agosto[0][0], agosto[5][6]]).toEqual(['2026-07-26', '2026-09-05']);
  });
});
