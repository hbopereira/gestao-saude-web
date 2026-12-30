import { Routes } from '@angular/router';

import { ADMIN, DO_HOSPITAL, ENFERMAGEM, FATURAMENTO, MEDICO, POSTO, RECEPCAO } from '../constantes/perfis';
import { sairSemSalvarGuard } from '../templates/sair-sem-salvar/sair-sem-salvar.guard';

// Sistema Hospitalar. app.routes.ts exige um perfil do hospital; aqui, só o que é mais restrito.
// A tela da TV fica fora daqui porque não tem login
export const HOSPITAL_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'recepcao' },
  {
    path: 'recepcao',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/recepcao/recepcao.component').then((m) => m.RecepcaoComponent),
    title: 'Recepção',
    data: { perfis: [ADMIN, RECEPCAO] },
  },
  {
    path: 'classificacao',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/classificacao/classificacao.component').then((m) => m.ClassificacaoComponent),
    title: 'Classificação de risco',
    canDeactivate: [sairSemSalvarGuard],
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO] },
  },
  {
    path: 'fichas',
    loadComponent: () => import('./paginas/pronto-atendimento/fichas/fichas.component').then((m) => m.FichasComponent),
    title: 'Fichas para digitar',
    canDeactivate: [sairSemSalvarGuard],
    data: { perfis: [ADMIN, ENFERMAGEM] },
  },
  {
    path: 'consulta',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/consulta/consulta.component').then((m) => m.ConsultaComponent),
    title: 'Atendimento médico',
    canDeactivate: [sairSemSalvarGuard],
    data: { perfis: [ADMIN, MEDICO] },
  },
  {
    path: 'anteriores',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/anteriores/anteriores.component').then((m) => m.AnterioresComponent),
    title: 'Atendimentos anteriores',
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO] },
  },
  {
    path: 'historico-fichas',
    loadComponent: () =>
      import('./paginas/pronto-atendimento/fichas-digitadas/fichas-digitadas.component').then((m) => m.FichasDigitadasComponent),
    title: 'Fichas digitadas',
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO] },
  },
  {
    path: 'medicacao',
    loadComponent: () => import('./paginas/medicacao/medicacao.component').then((m) => m.MedicacaoComponent),
    title: 'Medicação',
    data: { perfis: [ADMIN, ENFERMAGEM] },
  },
  {
    path: 'exames',
    loadComponent: () => import('./paginas/exame/exame.component').then((m) => m.ExameComponent),
    title: 'Exames',
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO] },
  },
  {
    path: 'leitos',
    loadComponent: () => import('./paginas/internacao/leitos/leitos.component').then((m) => m.LeitosComponent),
    title: 'Leitos',
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO] },
  },
  {
    path: 'internacao/:id',
    loadComponent: () => import('./paginas/internacao/internado/internado.component').then((m) => m.InternadoComponent),
    title: 'Paciente internado',
    canDeactivate: [sairSemSalvarGuard],
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO] },
  },
  {
    path: 'visitas',
    loadComponent: () => import('./paginas/visita/visita.component').then((m) => m.VisitaComponent),
    title: 'Visitas e acompanhantes',
    data: { perfis: DO_HOSPITAL },
  },
  {
    path: 'enfermagem',
    loadComponent: () => import('./paginas/internacao/enfermagem/enfermagem.component').then((m) => m.EnfermagemComponent),
    title: 'Enfermagem dos internados',
    data: { perfis: [ADMIN, ENFERMAGEM] },
  },
  {
    path: 'plantao',
    loadComponent: () => import('./paginas/internacao/plantao/plantao.component').then((m) => m.PlantaoComponent),
    title: 'Passagem de plantão',
    canDeactivate: [sairSemSalvarGuard],
    data: { perfis: [ADMIN, ENFERMAGEM] },
  },
  {
    path: 'acompanhamento',
    loadComponent: () => import('./paginas/retorno/retorno.component').then((m) => m.RetornoComponent),
    title: 'Pacientes para acompanhar',
    data: { perfis: [ADMIN, POSTO] },
  },
  {
    path: 'faturamento',
    loadComponent: () => import('./paginas/faturamento/faturamento.component').then((m) => m.FaturamentoComponent),
    title: 'Faturamento do mês',
    data: { perfis: [ADMIN, FATURAMENTO] },
  },
  {
    path: 'faturamento/:id',
    loadComponent: () =>
      import('./paginas/faturamento/internacao-faturar/internacao-faturar.component').then((m) => m.InternacaoFaturarComponent),
    title: 'Internação para faturar',
    canDeactivate: [sairSemSalvarGuard],
    data: { perfis: [ADMIN, FATURAMENTO] },
  },
  {
    path: 'procedimentos',
    loadComponent: () => import('./paginas/faturamento/procedimento/procedimento.component').then((m) => m.ProcedimentoComponent),
    title: 'Procedimentos do SUS',
    data: { perfis: [ADMIN, FATURAMENTO] },
  },
  {
    path: 'indicadores',
    loadComponent: () => import('./paginas/indicadores/indicadores.component').then((m) => m.IndicadoresComponent),
    title: 'Indicadores do hospital',
    data: { perfis: [ADMIN, ENFERMAGEM, MEDICO, FATURAMENTO] },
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
