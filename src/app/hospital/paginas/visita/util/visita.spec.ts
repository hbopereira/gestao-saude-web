import { direitoAcompanhante } from './visita';

describe('Funções de visita', () => {
  it('direito a acompanhante: menor de 18 e a partir de 60', () => {
    const agora = new Date(2026, 11, 24);
    expect(direitoAcompanhante('2008-12-25', agora)).toBe(true);
    expect(direitoAcompanhante('2008-12-24', agora)).toBe(false);
    expect(direitoAcompanhante('1966-12-25', agora)).toBe(false);
    expect(direitoAcompanhante('1966-12-24', agora)).toBe(true);
  });
});
