import { Routes } from '@angular/router';

// Sistema Hospitalar. As telas entram aqui quando o módulo for desenvolvido
export const HOSPITAL_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./paginas/em-construcao/em-construcao.component').then((m) => m.EmConstrucaoComponent),
    title: 'Sistema Hospitalar',
  },
];
