import { InternadoVisita, RegrasVisita, TipoVisita } from '../model/visita';

// Criança, adolescente e pessoa idosa têm direito a acompanhante por lei
export function direitoAcompanhante(nascimento: string, agora = new Date()): boolean {
  const [ano, mes, dia] = nascimento.split('-').map(Number);
  const fezAniversario = agora.getMonth() + 1 > mes || (agora.getMonth() + 1 === mes && agora.getDate() >= dia);
  const anos = agora.getFullYear() - ano - (fezAniversario ? 0 : 1);
  return anos < 18 || anos >= 60;
}

// Só avisos: a recepção pode liberar mesmo assim
export function avisosEntrada(tipo: TipoVisita, internado: InternadoVisita, regras: RegrasVisita | null, agora = new Date()): string[] {
  if (tipo === 'ACOMPANHANTE') {
    return internado.acompanhantes > 0 ? ['Este paciente já está com acompanhante.'] : [];
  }
  const avisos: string[] = [];
  if (regras?.inicio && regras.fim) {
    const hora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
    const [inicio, fim] = [regras.inicio.substring(0, 5), regras.fim.substring(0, 5)];
    if (hora < inicio || hora > fim) {
      avisos.push(`Fora do horário de visita, das ${inicio} às ${fim}.`);
    }
  }
  if (regras && internado.visitantes >= regras.visitantes) {
    avisos.push(`Este paciente já está com ${internado.visitantes} ${internado.visitantes === 1 ? 'visita' : 'visitas'}. O limite é ${regras.visitantes}.`);
  }
  return avisos;
}
