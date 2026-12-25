import { NovoAbastecimento } from '../model/minhas-viagens';
import { inteiroPositivo } from '../../util/validacoes';

export interface CamposAbastecimento {
  km: number | null;
  litros: number | null;
  valor: number | null;
}

// Os limites da API
const MAXIMO = { km: 9_999_999, litros: 9_999.99, valor: 999_999.99 };

const entre = (numero: number | null, maximo: number) => numero !== null && numero >= 0.01 && numero <= maximo;
const centavos = (numero: number) => Math.round(numero * 100) / 100;

// Nulo enquanto falta algo ou está fora do limite
export function lerAbastecimento({ km, litros, valor }: CamposAbastecimento): NovoAbastecimento | null {
  if (!inteiroPositivo(km, true) || km! > MAXIMO.km || !entre(litros, MAXIMO.litros) || !entre(valor, MAXIMO.valor)) {
    return null;
  }
  return { km: km!, litros: centavos(litros!), valor: centavos(valor!) };
}
