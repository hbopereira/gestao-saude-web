import { descricaoVia } from '../../../constantes/medicacao';
import { NovaPrescricao } from '../../../model/internacao';
import { horaOuDia, minutosDesde, textoMinutos } from '../../../util/tempo';

const ATRASO_MINUTOS = 10;
const QUASE_NA_HORA = 30;

// Primeiro dia = o da internação
export function diaInternacao(internadaEm: string, agora = new Date()): string {
  const inicio = new Date(internadaEm);
  const dia = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return `${Math.round((dia(agora) - dia(inicio)) / 86_400_000) + 1}º dia`;
}

export function prazoTarefa(quando: string, agora = new Date()): { texto: string; classe: string } {
  const falta = Math.ceil((new Date(quando).getTime() - agora.getTime()) / 60_000);
  if (falta < -ATRASO_MINUTOS) {
    return { texto: `Atrasado ${textoMinutos(minutosDesde(quando, agora))}`, classe: 'text-bg-danger' };
  }
  return falta <= QUASE_NA_HORA ? { texto: 'Agora', classe: 'text-bg-warning' }
    : { texto: `Em ${textoMinutos(falta)}`, classe: 'text-bg-secondary' };
}

// A API aceita a dose até uma hora antes
export function podeAplicar(quando: string, agora = new Date()): boolean {
  return new Date(quando).getTime() - agora.getTime() <= 60 * 60_000;
}

// Ex.: 1 g, na veia, de 12 em 12 horas, a partir das 20:00
export function textoPrescricao(p: NovaPrescricao): string {
  const inicio = `${p.dose}, ${descricaoVia(p.via).toLowerCase()}`;
  if (p.seNecessario) {
    return `${inicio}, ${p.condicao}, no máximo de ${p.cadaHoras} em ${p.cadaHoras} horas`;
  }
  const primeira = p.primeiraEm ? horaOuDia(p.primeiraEm) : '';
  return !p.cadaHoras ? `${inicio}, dose única, ${primeira}`
    : p.cadaHoras === 24 ? `${inicio}, uma vez por dia, a partir de ${primeira}`
      : `${inicio}, de ${p.cadaHoras} em ${p.cadaHoras} horas, a partir de ${primeira}`;
}
