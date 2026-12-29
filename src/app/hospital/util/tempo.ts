export function minutosDesde(data: string, agora = new Date()): number {
  return Math.max(0, Math.floor((agora.getTime() - new Date(data).getTime()) / 60_000));
}

// 45 min, 2 h, 2 h 05
export function textoMinutos(minutos: number): string {
  if (minutos < 60) {
    return `${minutos} min`;
  }
  const resto = minutos % 60;
  return `${Math.floor(minutos / 60)} h${resto ? ' ' + String(resto).padStart(2, '0') : ''}`;
}

// Bebês em meses: a idade em anos não diz o bastante
export function idade(nascimento: string, agora = new Date()): string {
  const [ano, mes, dia] = nascimento.split('-').map(Number);
  let meses = (agora.getFullYear() - ano) * 12 + agora.getMonth() + 1 - mes;
  if (agora.getDate() < dia) {
    meses--;
  }
  if (meses < 24) {
    return meses === 1 ? '1 mês' : `${Math.max(0, meses)} meses`;
  }
  return `${Math.floor(meses / 12)} anos`;
}

// Só a hora se foi hoje; com o dia se foi antes, e com o ano se foi em outro
export function horaOuDia(data: string, agora = new Date()): string {
  const d = new Date(data);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === agora.toDateString() ? hora
    : `${d.toLocaleDateString('pt-BR', {
      day: '2-digit', month: '2-digit', ...(d.getFullYear() !== agora.getFullYear() && { year: 'numeric' }),
    })} ${hora}`;
}

export function outroDia(data: string, agora = new Date()): boolean {
  return new Date(data).toDateString() !== agora.toDateString();
}

// Ontem, 22:40; antes disso, com o dia
export function textoOutroDia(data: string, agora = new Date()): string {
  const ontem = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1);
  return outroDia(data, ontem) ? horaOuDia(data, agora) : `Ontem, ${horaOuDia(data, ontem)}`;
}
