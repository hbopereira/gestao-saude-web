import { Etapa, KmViagem, NovoAbastecimento, ViagemMotorista } from '../../../model/minhas-viagens';

export function etapaSeguinte(v: ViagemMotorista): Etapa | null {
  if (v.status === 'AGENDADA') {
    return 'saida';
  }
  if (v.status !== 'EM_ANDAMENTO') {
    return null;
  }
  return v.chegouDestinoEm ? 'volta' : 'destino';
}

// Data e hora do celular, no formato em que a API devolve
export function horaDoToque(em: number): string {
  return new Date(em).toLocaleString('sv-SE').replace(' ', 'T');
}

export function comAbastecimento(v: ViagemMotorista, dados: NovoAbastecimento, em: number): ViagemMotorista {
  return { ...v, abastecimentos: [...v.abastecimentos, { ...dados, quando: horaDoToque(em) }] };
}

// Mostra o registro na hora, antes da resposta da API
export function aplicar(v: ViagemMotorista, etapa: Etapa, em: number, km: KmViagem | null): ViagemMotorista {
  const quando = horaDoToque(em);
  switch (etapa) {
    case 'saida':
      return { ...v, ...km, status: 'EM_ANDAMENTO', saidaEm: quando };
    case 'destino':
      return { ...v, chegouDestinoEm: quando };
    case 'volta':
      return { ...v, ...km, status: 'CONCLUIDA', retornoEm: quando };
  }
}
