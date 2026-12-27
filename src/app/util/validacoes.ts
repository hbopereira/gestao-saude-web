// Remove pontuação e deixa as letras maiúsculas (CNPJ novo pode ter letras)
export function limparCnpj(cnpj: string | null): string {
  return (cnpj ?? '').replace(/[.\/\s-]/g, '').toUpperCase();
}

// Confere os dígitos verificadores; aceita o CNPJ numérico e o alfanumérico (a partir de 2026)
export function cnpjValido(cnpj: string | null): boolean {
  const valor = limparCnpj(cnpj);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(valor) || /^(.)\1+$/.test(valor)) {
    return false;
  }
  const digito = (base: string) => {
    let peso = base.length - 7;
    let soma = 0;
    for (const caractere of base) {
      soma += (caractere.charCodeAt(0) - 48) * peso;
      peso = peso === 2 ? 9 : peso - 1;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const primeiro = digito(valor.substring(0, 12));
  const segundo = digito(valor.substring(0, 12) + primeiro);
  return valor.endsWith(`${primeiro}${segundo}`);
}

// 11222333000181 -> 11.222.333/0001-81
export function formatarCnpj(cnpj: string | null): string {
  const valor = limparCnpj(cnpj);
  if (valor.length !== 14) {
    return cnpj ?? '';
  }
  return `${valor.substring(0, 2)}.${valor.substring(2, 5)}.${valor.substring(5, 8)}/${valor.substring(8, 12)}-${valor.substring(12)}`;
}

export function preenchido(texto: string | null | undefined): boolean {
  return !!texto && texto.trim().length > 0;
}

// Vazio, nulo e espaços nas pontas não contam como mudança
export function textoMudou(texto: string | null | undefined, original: string | null | undefined): boolean {
  return (texto ?? '').trim() !== (original ?? '').trim();
}

export function inteiroPositivo(numero: number | null, aceitaZero = false): boolean {
  return Number.isInteger(numero) && (aceitaZero ? numero! >= 0 : numero! > 0);
}

export function somenteDigitos(texto: string | null | undefined): string {
  return (texto ?? '').replace(/\D/g, '');
}

export function cpfValido(cpf: string | null): boolean {
  const valor = somenteDigitos(cpf);
  if (valor.length !== 11 || /^(.)\1+$/.test(valor)) {
    return false;
  }
  const digito = (base: string) => {
    const soma = [...base].reduce((total, d, i) => total + Number(d) * (base.length + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(valor.substring(0, 9)) === Number(valor[9]) && digito(valor.substring(0, 10)) === Number(valor[10]);
}

// Cartão do SUS: 15 dígitos com soma ponderada múltipla de 11
export function cnsValido(cns: string | null): boolean {
  const valor = somenteDigitos(cns);
  return /^[12789]\d{14}$/.test(valor)
    && [...valor].reduce((total, d, i) => total + Number(d) * (15 - i), 0) % 11 === 0;
}

// 11144477735 -> 111.444.777-35
export function formatarCpf(cpf: string | null | undefined): string {
  return (cpf ?? '').replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
}

// 700000000000005 -> 700 0000 0000 0005
export function formatarCns(cns: string | null | undefined): string {
  return (cns ?? '').replace(/^(\d{3})(\d{4})(\d{4})(\d{4})$/, '$1 $2 $3 $4');
}

// 43999990000 -> (43) 99999-0000; o que não tiver 10 ou 11 dígitos fica como foi gravado
export function formatarTelefone(telefone: string | null | undefined): string {
  return (telefone ?? '').replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
}

// Data local de hoje no formato da API (aaaa-mm-dd)
export function hoje(): string {
  return new Date().toLocaleDateString('sv-SE');
}

// Data e hora locais no formato do campo datetime-local (aaaa-mm-ddThh:mm)
export function agora(): string {
  return new Date().toLocaleString('sv-SE').substring(0, 16).replace(' ', 'T');
}

// Placa antiga (ABC-1234) ou Mercosul (ABC1D23)
export function placaValida(placa: string | null): boolean {
  return /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test((placa ?? '').replace(/[\s-]/g, '').toUpperCase());
}

// Só a placa antiga leva hífen
export function formatarPlaca(placa: string): string {
  return placa.replace(/^([A-Z]{3})(\d{4})$/, '$1-$2');
}

export function ontem(): string {
  const data = new Date();
  data.setDate(data.getDate() - 1);
  return data.toLocaleDateString('sv-SE');
}

// 2026-12-31 + 1 -> 2027-01-01. Ao meio-dia, para o horário de verão não mudar o dia
export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return d.toLocaleDateString('sv-SE');
}
