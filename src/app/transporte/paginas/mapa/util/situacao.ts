import { VeiculoNoMapa } from '../../../model/rastreamento';

// O celular envia a cada 30 segundos andando e a cada 5 minutos parado
const SEM_SINAL_APOS = 10 * 60;

export function semSinal(v: VeiculoNoMapa): boolean {
  return !!v.posicao && v.posicao.semSinalHa > SEM_SINAL_APOS;
}

export function situacao(v: VeiculoNoMapa): { descricao: string; classe: string } {
  if (!v.posicao) {
    return { descricao: 'Esperando o celular', classe: 'text-bg-secondary' };
  }
  if (semSinal(v)) {
    return { descricao: 'Sem sinal', classe: 'text-bg-warning' };
  }
  if (v.chegouDestinoEm) {
    return { descricao: 'Chegou ao destino', classe: 'text-bg-success' };
  }
  // Só a ambulância pedida pelo hospital tem a chegada ao destino registrada
  return { descricao: v.pedidoHospital ? 'Indo para o destino' : 'Em viagem', classe: 'text-bg-success' };
}

export function haQuanto(segundos: number): string {
  if (segundos < 60) {
    return 'agora há pouco';
  }
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) {
    return `há ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
  }
  const horas = Math.floor(minutos / 60);
  if (horas < 24) {
    return `há ${horas} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`;
  }
  const dias = Math.floor(horas / 24);
  return `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
}
