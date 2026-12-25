export interface Modulo {
  chave: string;
  titulo: string;
  icone: string;
}

// O começo do endereço diz de que módulo é a tela. A cor de cada um está em tema.css (data-modulo)
const MODULOS: Record<string, Modulo> = {
  farmacia: { chave: 'farmacia', titulo: 'Assistência Farmacêutica', icone: 'bi-capsule' },
  hospital: { chave: 'hospital', titulo: 'Sistema Hospitalar', icone: 'bi-hospital' },
  transporte: { chave: 'transporte', titulo: 'Transporte Sanitário', icone: 'bi-truck-front' },
  'minhas-viagens': { chave: 'transporte', titulo: 'Transporte Sanitário', icone: 'bi-truck-front' },
  administracao: { chave: 'administracao', titulo: 'Administração', icone: 'bi-gear' },
  pacientes: { chave: 'comum', titulo: 'Farmácia e hospital', icone: 'bi-person-vcard' },
};

export function moduloDaRota(url: string): Modulo | null {
  return MODULOS[url.split(/[/?#]/)[1]] ?? null;
}
