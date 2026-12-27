import { TipoDocumento } from '../model/documento';

export const DOCUMENTOS: Record<TipoDocumento, { descricao: string; titulo: string }> = {
  ATESTADO: { descricao: 'Atestado', titulo: 'Atestado médico' },
  COMPARECIMENTO: { descricao: 'Comparecimento', titulo: 'Declaração de comparecimento' },
  ENCAMINHAMENTO: { descricao: 'Encaminhamento', titulo: 'Encaminhamento' },
};
