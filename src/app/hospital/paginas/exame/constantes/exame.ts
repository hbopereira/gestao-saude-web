import { StatusExame } from '../../../model/exame';

export const STATUS_EXAME: Record<StatusExame, { descricao: string; classe: string }> = {
  PEDIDO: { descricao: 'A fazer', classe: 'text-bg-warning' },
  FEITO: { descricao: 'Esperando resultado', classe: 'text-bg-info' },
  PRONTO: { descricao: 'Pronto', classe: 'text-bg-success' },
  CANCELADO: { descricao: 'Cancelado', classe: 'text-bg-secondary' },
  ANULADO: { descricao: 'Resultado anulado', classe: 'text-bg-secondary' },
};

// Os mesmos limites da API (TipoAnexo, AnexoExameService e application.properties)
export const ANEXO_ACEITOS = ['application/pdf', 'image/jpeg', 'image/png'];
export const ANEXO_MAXIMO_POR_EXAME = 5;
export const ANEXO_TAMANHO_MAXIMO = 5 * 1024 * 1024;
