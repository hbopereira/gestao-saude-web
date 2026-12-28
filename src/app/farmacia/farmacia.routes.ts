import { Routes } from '@angular/router';

import { sairSemSalvarGuard } from '../templates/sair-sem-salvar/sair-sem-salvar.guard';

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
    canDeactivate: [sairSemSalvarGuard],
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
  // O cadastro passou a ser comum aos módulos; mantém os favoritos antigos funcionando
  { path: 'pacientes', redirectTo: '/pacientes' },
  {
    path: 'dispensacao',
    loadComponent: () =>
      import('./paginas/dispensacao/dispensacao.component').then((m) => m.DispensacaoComponent),
    title: 'Dispensação',
    canDeactivate: [sairSemSalvarGuard],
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
    canDeactivate: [sairSemSalvarGuard],
  },
  {
    path: 'requisicoes',
    loadComponent: () => import('./paginas/requisicao/requisicao.component').then((m) => m.RequisicaoComponent),
    title: 'Requisições',
    canDeactivate: [sairSemSalvarGuard],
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
    path: 'importacao',
    loadComponent: () => import('./paginas/importacao/importacao.component').then((m) => m.ImportacaoComponent),
    title: 'Importar planilha',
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
