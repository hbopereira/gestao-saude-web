import { Routes } from '@angular/router';

// Transporte Sanitário. Os endereços começam com /transporte e o perfil é exigido em app.routes.ts
export const TRANSPORTE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'agenda' },
  {
    path: 'agenda',
    loadComponent: () => import('./paginas/agenda-transporte/agenda-transporte.component').then((m) => m.AgendaTransporteComponent),
    title: 'Agenda dos veículos',
  },
  {
    path: 'mapa',
    loadComponent: () => import('./paginas/mapa/mapa-ao-vivo.component').then((m) => m.MapaAoVivoComponent),
    title: 'Mapa ao vivo',
  },
  {
    path: 'viagens',
    loadComponent: () => import('./paginas/viagem/historico-viagens/historico-viagens.component').then((m) => m.HistoricoViagensComponent),
    title: 'Histórico de viagens',
  },
  {
    path: 'diario-bordo',
    loadComponent: () => import('./paginas/diario-bordo/diario-bordo.component').then((m) => m.DiarioBordoComponent),
    title: 'Diário de bordo',
  },
  {
    path: 'veiculos',
    loadComponent: () => import('./paginas/veiculo/veiculo.component').then((m) => m.VeiculoComponent),
    title: 'Veículos',
  },
  {
    path: 'motoristas',
    loadComponent: () => import('./paginas/motorista/motorista.component').then((m) => m.MotoristaComponent),
    title: 'Motoristas',
  },
];
