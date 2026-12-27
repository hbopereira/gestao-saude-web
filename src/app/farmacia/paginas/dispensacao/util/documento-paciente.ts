import { PacienteResumo } from '../../../../model/paciente';
import { formatarCns, formatarCpf } from '../../../../util/validacoes';

export function documentoPaciente(p: Pick<PacienteResumo, 'cpf' | 'cns'>): string {
  return p.cpf ? `CPF ${formatarCpf(p.cpf)}` : `CNS ${formatarCns(p.cns)}`;
}
