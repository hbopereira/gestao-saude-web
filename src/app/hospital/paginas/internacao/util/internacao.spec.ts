import { NovaPrescricao } from '../../../model/internacao';
import { diaInternacao, podeAplicar, prazoTarefa, textoPrescricao } from './internacao';

const PRESCRICAO: NovaPrescricao = {
  produtoId: 3, medicamento: 'Ceftriaxona 1 g', dose: '1 g', via: 'INTRAVENOSA', cadaHoras: 12, seNecessario: false, condicao: null, primeiraEm: '2026-12-24T20:00',
};

describe('Funções de internação', () => {
  it('mostra o prazo de cada tarefa e só libera a dose uma hora antes', () => {
    const agora = new Date(2026, 11, 24, 12, 0);
    expect(prazoTarefa('2026-12-24T11:30:00', agora).texto).toBe('Atrasado 30 min');
    expect(prazoTarefa('2026-12-24T11:55:00', agora).texto).toBe('Agora');
    expect(prazoTarefa('2026-12-24T12:45:00', agora).texto).toBe('Em 45 min');
    expect(podeAplicar('2026-12-24T13:00:00', agora)).toBe(true);
    expect(podeAplicar('2026-12-24T13:01:00', agora)).toBe(false);
    expect(diaInternacao('2026-12-23T23:50:00', agora)).toBe('2º dia');
  });

  it('escreve a prescrição por extenso', () => {
    expect(textoPrescricao(PRESCRICAO)).toContain('de 12 em 12 horas, a partir de');
    expect(textoPrescricao({ ...PRESCRICAO, cadaHoras: null })).toContain('dose única');
    expect(textoPrescricao({ ...PRESCRICAO, seNecessario: true, condicao: 'se tiver febre', cadaHoras: 6, primeiraEm: null }))
      .toContain('se tiver febre, no máximo de 6 em 6 horas');
  });
});
