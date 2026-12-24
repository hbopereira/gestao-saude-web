import { Routes } from '@angular/router';

import { ADMIN, ENFERMAGEM, MEDICO } from '../constantes/perfis';

// Sistema Hospitalar. app.routes.ts exige um perfil do hospital; aqui, só o que é mais restrito.
// A tela da TV fica fora daqui porque não tem login
export const HOSPITAL_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'recepcao' },
  {
    path: 'recepcao',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/recepcao/recepcao.component').then((m) => m.RecepcaoComponent),
    title: 'Recepção',
  },
  {
    path: 'classificacao',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/classificacao/classificacao.component').then((m) => m.ClassificacaoComponent),
    title: 'Classificação de risco',
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO] },
  },
  {
    path: 'consulta',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/consulta/consulta.component').then((m) => m.ConsultaComponent),
    title: 'Atendimento médico',
    data: { perfis: [ADMIN, MEDICO] },
  },
  {
    path: 'medicacao',
    loadComponent: () => import('./paginas/medicacao/medicacao.component').then((m) => m.MedicacaoComponent),
    title: 'Medicação',
    data: { perfis: [ADMIN, ENFERMAGEM] },
  },
  {
    path: 'configuracoes',
    loadComponent: () =>
      import('./paginas/configuracao-hospital/configuracao-hospital.component').then((m) => m.ConfiguracaoHospitalComponent),
    title: 'Configurações do hospital',
    data: { perfis: [ADMIN] },
  },
  {
    path: 'acessos',
    loadComponent: () => import('./paginas/acesso-ficha/acesso-ficha.component').then((m) => m.AcessoFichaComponent),
    title: 'Acessos às fichas',
    data: { perfis: [ADMIN] },
  },
];
