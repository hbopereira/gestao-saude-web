import { preenchido } from '../../../../util/validacoes';
import { Classificacao, FichaAtendimento } from '../../../model/atendimento';

export function classificacaoDaFicha(f: FichaAtendimento): Classificacao {
  return {
    queixa: f.queixa, risco: f.risco, alergias: f.paciente.alergias, pressaoSistolica: f.pressaoSistolica,
    pressaoDiastolica: f.pressaoDiastolica, batimentos: f.batimentos, respiracao: f.respiracao,
    temperatura: f.temperatura, saturacao: f.saturacao, glicemia: f.glicemia,
    peso: f.peso, acidenteTrabalho: f.acidenteTrabalho,
  };
}

export function classificacaoValida(dados: Classificacao | null): boolean {
  return !!dados?.risco && preenchido(dados.queixa);
}
