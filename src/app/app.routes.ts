import { Routes } from '@angular/router';

import { ADMIN, FARMACIA, TRANSPORTE } from './constantes/perfis';
import { LoginComponent } from './paginas/login/login.component';
import { authGuard } from './seguranca/auth.guard';

const SO_ADMIN = { perfis: [ADMIN] };
const DA_FARMACIA = { perfis: [ADMIN, FARMACIA] };
const DO_TRANSPORTE = { perfis: [ADMIN, TRANSPORTE] };

// Cada tela é carregada sob demanda (lazy loading): o navegador só baixa o código
// dela quando o usuário abre a tela. Só o login vem no pacote inicial.
export const routes: Routes = [
  { path: 'login', component: LoginComponent, title: 'Entrar' },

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

      // Assistência Farmacêutica (cadastros: farmácia só consulta)
      {
        path: 'farmacia/produtos',
        loadComponent: () => import('./paginas/produto/produto.component').then((m) => m.ProdutoComponent),
        title: 'Produtos',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/saldo',
        loadComponent: () => import('./paginas/saldo-lote/saldo-lote.component').then((m) => m.SaldoLoteComponent),
        title: 'Saldo por lote',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/notas-fiscais',
        loadComponent: () => import('./paginas/nota-fiscal/nota-fiscal.component').then((m) => m.NotaFiscalComponent),
        title: 'Notas fiscais',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/entradas',
        loadComponent: () =>
          import('./paginas/entrada-estoque/entrada-estoque.component').then((m) => m.EntradaEstoqueComponent),
        title: 'Entradas de estoque',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/saidas',
        loadComponent: () =>
          import('./paginas/saida-estoque/saida-estoque.component').then((m) => m.SaidaEstoqueComponent),
        title: 'Saídas de estoque',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/pacientes',
        loadComponent: () => import('./paginas/paciente/paciente.component').then((m) => m.PacienteComponent),
        title: 'Pacientes',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/dispensacao',
        loadComponent: () =>
          import('./paginas/dispensacao/dispensacao.component').then((m) => m.DispensacaoComponent),
        title: 'Dispensação',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/sugestao-compra',
        loadComponent: () => import('./paginas/sugestao-compra/sugestao-compra.component').then((m) => m.SugestaoCompraComponent),
        title: 'Sugestão de compra',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/pedidos-compra',
        loadComponent: () => import('./paginas/pedido-compra/pedido-compra.component').then((m) => m.PedidoCompraComponent),
        title: 'Pedidos de compra',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/requisicoes',
        loadComponent: () => import('./paginas/requisicao/requisicao.component').then((m) => m.RequisicaoComponent),
        title: 'Requisições',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/transferencias',
        loadComponent: () =>
          import('./paginas/transferencia/transferencia.component').then((m) => m.TransferenciaComponent),
        title: 'Transferências',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/inventario',
        loadComponent: () => import('./paginas/inventario/inventario.component').then((m) => m.InventarioComponent),
        title: 'Inventário',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/relatorios',
        loadComponent: () => import('./paginas/relatorio/relatorio.component').then((m) => m.RelatorioComponent),
        title: 'Relatórios',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/bnafar',
        loadComponent: () => import('./paginas/bnafar/bnafar.component').then((m) => m.BnafarComponent),
        title: 'BNAFAR',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/fornecedores',
        loadComponent: () => import('./paginas/fornecedor/fornecedor.component').then((m) => m.FornecedorComponent),
        title: 'Fornecedores',
        data: DA_FARMACIA,
      },
      {
        path: 'farmacia/unidades-saude',
        loadComponent: () =>
          import('./paginas/unidade-saude/unidade-saude.component').then((m) => m.UnidadeSaudeComponent),
        title: 'Unidades de saúde',
        data: DA_FARMACIA,
      },

      // Sistema Hospitalar: ainda sem perfil próprio
      {
        path: 'hospital',
        loadComponent: () =>
          import('./paginas/em-construcao/em-construcao.component').then((m) => m.EmConstrucaoComponent),
        title: 'Sistema Hospitalar',
        data: SO_ADMIN,
      },

      // Transporte Sanitário
      { path: 'transporte', pathMatch: 'full', redirectTo: 'transporte/agenda' },
      {
        path: 'transporte/agenda',
        loadComponent: () => import('./paginas/agenda-transporte/agenda-transporte.component').then((m) => m.AgendaTransporteComponent),
        title: 'Agenda dos veículos',
        data: DO_TRANSPORTE,
      },
      {
        path: 'transporte/viagens',
        loadComponent: () => import('./paginas/viagem/viagem.component').then((m) => m.ViagemComponent),
        title: 'Viagens',
        data: DO_TRANSPORTE,
      },
      {
        path: 'transporte/veiculos',
        loadComponent: () => import('./paginas/veiculo/veiculo.component').then((m) => m.VeiculoComponent),
        title: 'Veículos',
        data: DO_TRANSPORTE,
      },
      {
        path: 'transporte/motoristas',
        loadComponent: () => import('./paginas/motorista/motorista.component').then((m) => m.MotoristaComponent),
        title: 'Motoristas',
        data: DO_TRANSPORTE,
      },

      // Administração
      {
        path: 'administracao/usuarios',
        loadComponent: () => import('./paginas/usuario/usuario.component').then((m) => m.UsuarioComponent),
        title: 'Usuários',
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
