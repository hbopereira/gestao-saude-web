import { Medicamento } from '../model/medicacao';

// O que o médico lê ao escolher o medicamento
export function textoSaldo(m: Medicamento): string {
  const naPrincipal = m.naPrincipal ?? 0;
  if (m.saldo > 0) {
    return `Com a enfermagem: ${m.saldo}` + (m.naPrincipal == null ? '' : `. Na farmácia principal: ${naPrincipal}`);
  }
  return naPrincipal > 0
    ? `Acabou com a enfermagem, mas a farmácia principal tem ${naPrincipal}. Dá para prescrever, mas combine com a enfermagem.`
    : 'O hospital está sem estoque. Dá para prescrever, mas combine com a enfermagem.';
}
