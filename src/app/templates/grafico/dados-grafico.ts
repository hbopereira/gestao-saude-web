import { TotalPainel } from '../../model/painel';
import { SerieGrafico } from './grafico.component';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export interface DadosGrafico {
  rotulos: string[];
  series: SerieGrafico[];
}

export const SEM_DADOS: DadosGrafico = { rotulos: [], series: [] };

// "2026-07" -> "jul/26"
export function nomeMes(mes: string): string {
  const [ano, numero] = mes.split('-');
  return `${MESES[Number(numero) - 1]}/${ano.slice(2)}`;
}

const LARGURA_ROTULO = 22;

// Nome comprido vai para a segunda linha; no celular, o começo saía cortado
export function quebrarRotulo(texto: string): string | string[] {
  const corte = texto.lastIndexOf(' ', LARGURA_ROTULO);
  return texto.length <= LARGURA_ROTULO || corte <= 0 ? texto : [texto.slice(0, corte), texto.slice(corte + 1)];
}

export function graficoTotais(lista: TotalPainel[], serie = 'Quantidade'): DadosGrafico {
  return {
    rotulos: lista.map((t) => t.nome),
    series: [{ nome: serie, valores: lista.map((t) => t.quantidade) }],
  };
}
