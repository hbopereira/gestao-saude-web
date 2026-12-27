// 0 = número, A = letra, * = letra ou número; o resto é escrito sozinho
const FORMATOS = {
  cpf: '000.000.000-00',
  // O CNPJ novo pode ter letras, menos nos dois últimos
  cnpj: '**.***.***/****-00',
  cns: '000 0000 0000 0000',
  cnes: '0000000',
  cnh: '00000000000',
  numeroNota: '000000000',
  serieNota: '000',
  cbo: '0000-00',
  aih: '0000000000000',
  procedimento: '00.00.00.000-0',
};

export type Mascara = keyof typeof FORMATOS | 'telefone' | 'placa' | 'catmat';

export function aplicarMascara(mascara: Mascara, texto: string): string {
  const limpo = texto.replace(/[^0-9a-z]/gi, '').toUpperCase();
  switch (mascara) {
    case 'telefone':
      return mascararTelefone(limpo.replace(/\D/g, ''));
    case 'placa':
      // Só a placa antiga leva hífen, e o quinto caractere é que mostra qual é
      return preencher(/^.{4}\d/.test(limpo) ? 'AAA-0000' : 'AAA0A00', limpo);
    case 'catmat':
      return mascararCatmat(limpo);
    default:
      return preencher(FORMATOS[mascara], limpo);
  }
}

// Se o campo só recebe números, o celular abre o teclado numérico
export function soNumeros(mascara: Mascara): boolean {
  return !['cnpj', 'placa', 'catmat'].includes(mascara);
}

function mascararTelefone(digitos: string): string {
  // Número colado com o código do Brasil
  const numero = digitos.length > 11 && digitos.startsWith('55') ? digitos.substring(2) : digitos;
  if (numero.startsWith('0800')) {
    return preencher('0000 000 0000', numero);
  }
  return preencher(numero.length > 10 ? '(00) 00000-0000' : '(00) 0000-0000', numero);
}

// BR0342320 ou BR0342320U0041; quem digita só os números não precisa escrever o BR
function mascararCatmat(texto: string): string {
  if (texto === 'B' || texto === 'BR') {
    return texto;
  }
  const digitos = texto.replace(/\D/g, '').substring(0, 11);
  if (!digitos) {
    return '';
  }
  const unidade = digitos.length > 7 || (digitos.length === 7 && texto.endsWith('U')) ? 'U' + digitos.substring(7) : '';
  return 'BR' + digitos.substring(0, 7) + unidade;
}

function preencher(formato: string, texto: string): string {
  const aceita: Record<string, RegExp> = { '0': /\d/, A: /[A-Z]/, '*': /[0-9A-Z]/ };
  let saida = '';
  // Pontuação só entra quando vem algo depois dela, senão não daria para apagar
  let pontuacao = '';
  let i = 0;
  for (const posicao of formato) {
    if (!aceita[posicao]) {
      pontuacao += posicao;
      continue;
    }
    // Pula o que não cabe nesta posição
    while (i < texto.length && !aceita[posicao].test(texto[i])) {
      i++;
    }
    if (i === texto.length) {
      break;
    }
    saida += pontuacao + texto[i++];
    pontuacao = '';
  }
  return saida;
}
