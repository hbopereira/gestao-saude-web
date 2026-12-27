import { Routes } from '@angular/router';

import { ADMIN, DO_HOSPITAL, ENFERMAGEM, FARMACIA, FATURAMENTO, MOTORISTA, POSTO, RECEPCAO, TRANSPORTE } from './constantes/perfis';
import { LoginComponent } from './paginas/login/login.component';
import { authGuard } from './seguranca/auth.guard';

const SO_ADMIN = { perfis: [ADMIN] };
const DA_FARMACIA = { perfis: [ADMIN, FARMACIA] };
const DO_TRANSPORTE = { perfis: [ADMIN, TRANSPORTE] };

// Cada tela é carregada sob demanda (lazy loading): o navegador só baixa o código
// dela quando o usuário abre a tela. Só o login vem no pacote inicial.
export const routes: Routes = [
  { path: 'login', component: LoginComponent, title: 'Entrar' },

  // TV da sala de espera: sem login; a API confere a chave do endereço
  {
    path: 'tv/:chave',
    loadComponent: () => import('./hospital/paginas/pronto-atendimento/tv/tv.component').then((m) => m.TvComponent),
    title: 'Chamadas',
  },

  // Tudo abaixo exige login; data.perfis restringe a tela a certos perfis
  {
    path: '',
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () => import('./paginas/inicio/inicio.component').then((m) => m.InicioComponent),
        title: 'Início',
      },

      // Cadastro comum à farmácia e ao hospital
      {
        path: 'pacientes',
        loadComponent: () => import('./paginas/paciente/paciente.component').then((m) => m.PacienteComponent),
        title: 'Pacientes',
        data: { perfis: [ADMIN, FARMACIA, RECEPCAO, ENFERMAGEM] },
      },

      // Um arquivo de rotas por módulo; o perfil vale para todas as telas dele
      {
        path: 'farmacia',
        loadChildren: () => import('./farmacia/farmacia.routes').then((m) => m.FARMACIA_ROUTES),
        data: DA_FARMACIA,
      },
      {
        path: 'hospital',
        loadChildren: () => import('./hospital/hospital.routes').then((m) => m.HOSPITAL_ROUTES),
        data: { perfis: [...DO_HOSPITAL, POSTO, FATURAMENTO] },
      },
      {
        path: 'transporte',
        loadChildren: () => import('./transporte/transporte.routes').then((m) => m.TRANSPORTE_ROUTES),
        data: DO_TRANSPORTE,
      },

      // Celular do motorista: fora do módulo, que é da coordenação
      {
        path: 'minhas-viagens',
        loadComponent: () =>
          import('./transporte/paginas/minhas-viagens/minhas-viagens.component').then((m) => m.MinhasViagensComponent),
        title: 'Minhas viagens',
        data: { perfis: [MOTORISTA] },
      },

      // Administração
      {
        path: 'administracao/usuarios',
        loadComponent: () => import('./paginas/usuario/usuario.component').then((m) => m.UsuarioComponent),
        title: 'Usuários',
        data: SO_ADMIN,
      },
      {
        path: 'administracao/historico',
        loadComponent: () => import('./paginas/historico/historico.component').then((m) => m.HistoricoComponent),
        title: 'Histórico de alterações',
        data: SO_ADMIN,
      },

      {
        path: 'trocar-senha',
        loadComponent: () =>
          import('./paginas/trocar-senha/trocar-senha.component').then((m) => m.TrocarSenhaComponent),
        title: 'Trocar senha',
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
