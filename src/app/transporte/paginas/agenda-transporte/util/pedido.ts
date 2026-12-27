import { PedidoAmbulancia } from '../../../model/transporte';

// Ex.: Vai de maca, oxigênio
export function necessidades(p: PedidoAmbulancia): string {
  const lista = [p.maca && 'vai de maca', p.oxigenio && 'oxigênio', p.enfermagem && 'enfermagem junto'].filter((n) => n).join(', ');
  return lista && lista[0].toUpperCase() + lista.substring(1);
}
