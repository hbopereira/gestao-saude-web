import { Routes } from '@angular/router';

// Assistência Farmacêutica. Os endereços começam com /farmacia e o perfil é exigido em app.routes.ts
export const FARMACIA_ROUTES: Routes = [
  {
    path: 'produtos',
    loadComponent: () => import('./paginas/produto/produto.component').then((m) => m.ProdutoComponent),
    title: 'Produtos',
  },
  {
    path: 'saldo',
    loadComponent: () => import('./paginas/saldo-lote/saldo-lote.component').then((m) => m.SaldoLoteComponent),
    title: 'Saldo por lote',
  },
  {
    path: 'notas-fiscais',
    loadComponent: () => import('./paginas/nota-fiscal/nota-fiscal.component').then((m) => m.NotaFiscalComponent),
    title: 'Notas fiscais',
  },
  {
    path: 'entradas',
    loadComponent: () =>
      import('./paginas/entrada-estoque/entrada-estoque.component').then((m) => m.EntradaEstoqueComponent),
    title: 'Entradas de estoque',
  },
  {
    path: 'saidas',
    loadComponent: () =>
      import('./paginas/saida-estoque/saida-estoque.component').then((m) => m.SaidaEstoqueComponent),
    title: 'Saídas de estoque',
  },
  {
    path: 'pacientes',
    loadComponent: () => import('./paginas/paciente/paciente.component').then((m) => m.PacienteComponent),
    title: 'Pacientes',
  },
  {
    path: 'dispensacao',
    loadComponent: () =>
      import('./paginas/dispensacao/dispensacao.component').then((m) => m.DispensacaoComponent),
    title: 'Dispensação',
  },
  {
    path: 'sugestao-compra',
    loadComponent: () => import('./paginas/sugestao-compra/sugestao-compra.component').then((m) => m.SugestaoCompraComponent),
    title: 'Sugestão de compra',
  },
  {
    path: 'pedidos-compra',
    loadComponent: () => import('./paginas/pedido-compra/pedido-compra.component').then((m) => m.PedidoCompraComponent),
    title: 'Pedidos de compra',
  },
  {
    path: 'requisicoes',
    loadComponent: () => import('./paginas/requisicao/requisicao.component').then((m) => m.RequisicaoComponent),
    title: 'Requisições',
  },
  {
    path: 'transferencias',
    loadComponent: () =>
      import('./paginas/transferencia/transferencia.component').then((m) => m.TransferenciaComponent),
    title: 'Transferências',
  },
  {
    path: 'inventario',
    loadComponent: () => import('./paginas/inventario/inventario.component').then((m) => m.InventarioComponent),
    title: 'Inventário',
  },
  {
    path: 'relatorios',
    loadComponent: () => import('./paginas/relatorio/relatorio.component').then((m) => m.RelatorioComponent),
    title: 'Relatórios',
  },
  {
    path: 'bnafar',
    loadComponent: () => import('./paginas/bnafar/bnafar.component').then((m) => m.BnafarComponent),
    title: 'BNAFAR',
  },
  {
    path: 'fornecedores',
    loadComponent: () => import('./paginas/fornecedor/fornecedor.component').then((m) => m.FornecedorComponent),
    title: 'Fornecedores',
  },
  {
    path: 'unidades-saude',
    loadComponent: () =>
      import('./paginas/unidade-saude/unidade-saude.component').then((m) => m.UnidadeSaudeComponent),
    title: 'Unidades de saúde',
  },
];
