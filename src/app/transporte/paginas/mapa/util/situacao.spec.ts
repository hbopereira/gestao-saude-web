import { VeiculoNoMapa } from '../model/rastreamento';
import { haQuanto, situacao } from './situacao';

const posicao = { latitude: -24.2, longitude: -51.9, velocidade: 74, semSinalHa: 20 };
const veiculo = (viagemId: number, dados: Partial<VeiculoNoMapa> = {}): VeiculoNoMapa => ({
  viagemId, modelo: 'Ducato ' + viagemId, placa: 'TST1A05', motorista: 'M', telefone: null, destino: 'Londrina', passageiros: 2,
  saidaEm: '2026-01-10T05:00:00', retornoPrevisto: '2026-01-10T12:00:00', chegouDestinoEm: null, pedidoHospital: false, posicao, ...dados,
});

describe('Funções de situação', () => {
  it('descreve a situação e há quanto tempo foi o sinal', () => {
    const descricao = (dados: Partial<VeiculoNoMapa>) => situacao(veiculo(1, dados)).descricao;
    expect(descricao({ posicao: null })).toBe('Esperando o celular');
    expect(descricao({ posicao: { ...posicao, semSinalHa: 181 }, chegouDestinoEm: 'x' })).toBe('Sem sinal');
    expect(descricao({ pedidoHospital: true })).toBe('Indo para o destino');
    expect(descricao({ pedidoHospital: true, chegouDestinoEm: 'x' })).toBe('Chegou ao destino');
    expect(descricao({})).toBe('Em viagem');
    expect([10, 60, 150, 3600, 4000, 90000].map(haQuanto)).toEqual(['agora há pouco', 'há 1 minuto', 'há 2 minutos', 'há 1 h', 'há 1 h 6 min', 'há 1 dia']);
  });
});
