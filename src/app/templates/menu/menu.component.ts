import { Component, DestroyRef, Injector, afterNextRender, inject } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';

import { ADMIN, DO_HOSPITAL, ENFERMAGEM, FARMACIA, FATURAMENTO, MEDICO, MOTORISTA, POSTO, RECEPCAO, TRANSPORTE } from '../../constantes/perfis';
import { AuthService } from '../../seguranca/auth.service';
import { SairSemSalvarService } from '../sair-sem-salvar/sair-sem-salvar.service';

interface ItemMenu {
  titulo: string;
  icone: string;
  rota: string;
  perfis: string[];
}

interface GrupoMenu {
  titulo: string;
  icone: string;
  itens: ItemMenu[];
}

// Com muitas telas, o módulo as divide em grupos; com poucas, lista direto. Grupo com um item só vira o próprio item.
// O título do grupo não se repete entre os módulos
interface ModuloMenu {
  titulo: string;
  icone: string;
  itens?: ItemMenu[];
  grupos?: GrupoMenu[];
}

const CHAVE_ESCONDIDO = 'gestao-saude.menu-escondido';
// Quem vê até este número de itens no módulo não precisa abrir grupos
const MAXIMO_SEM_GRUPOS = 7;

const TODOS = [ADMIN, FARMACIA];
const DO_TRANSPORTE = [ADMIN, TRANSPORTE];

@Component({
  selector: 'app-menu',
  imports: [NgFor, NgIf, NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.css',
})
export class MenuComponent {
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private injector = inject(Injector);
  private saida = inject(SairSemSalvarService);
  auth = inject(AuthService);

  // No celular
  menuAberto = false;
  // No computador; o navegador lembra a escolha
  escondido = localStorage.getItem(CHAVE_ESCONDIDO) === 'sim';

  // Títulos dos módulos e dos grupos abertos no menu
  abertos = new Set<string>();

  // Os três módulos da proposta comercial, mais a administração do sistema
  modulos: ModuloMenu[] = [
    {
      titulo: 'Assistência Farmacêutica',
      icone: 'bi-capsule',
      grupos: [
        {
          titulo: 'Atendimento',
          icone: 'bi-person-heart',
          itens: [
            { titulo: 'Dispensação', icone: 'bi-prescription2', rota: '/farmacia/dispensacao', perfis: TODOS },
            { titulo: 'Pacientes', icone: 'bi-person-vcard', rota: '/pacientes', perfis: TODOS },
          ],
        },
        {
          titulo: 'Estoque',
          icone: 'bi-boxes',
          itens: [
            { titulo: 'Saldo por lote', icone: 'bi-box-seam', rota: '/farmacia/saldo', perfis: TODOS },
            { titulo: 'Notas fiscais', icone: 'bi-receipt', rota: '/farmacia/notas-fiscais', perfis: TODOS },
            { titulo: 'Entradas', icone: 'bi-box-arrow-in-down', rota: '/farmacia/entradas', perfis: TODOS },
            { titulo: 'Saídas', icone: 'bi-box-arrow-up', rota: '/farmacia/saidas', perfis: TODOS },
            { titulo: 'Inventário', icone: 'bi-clipboard-check', rota: '/farmacia/inventario', perfis: TODOS },
            { titulo: 'Importar planilha', icone: 'bi-file-earmark-spreadsheet', rota: '/farmacia/importacao', perfis: TODOS },
          ],
        },
        {
          titulo: 'Compras',
          icone: 'bi-cart',
          itens: [
            { titulo: 'Sugestão de compra', icone: 'bi-lightbulb', rota: '/farmacia/sugestao-compra', perfis: TODOS },
            { titulo: 'Pedidos de compra', icone: 'bi-cart-check', rota: '/farmacia/pedidos-compra', perfis: TODOS },
          ],
        },
        {
          titulo: 'Entre unidades',
          icone: 'bi-shuffle',
          itens: [
            { titulo: 'Requisições', icone: 'bi-clipboard-plus', rota: '/farmacia/requisicoes', perfis: TODOS },
            { titulo: 'Transferências', icone: 'bi-arrow-left-right', rota: '/farmacia/transferencias', perfis: TODOS },
          ],
        },
        {
          titulo: 'Relatórios e envios',
          icone: 'bi-bar-chart',
          itens: [
            { titulo: 'Relatórios', icone: 'bi-file-earmark-text', rota: '/farmacia/relatorios', perfis: TODOS },
            { titulo: 'BNAFAR', icone: 'bi-cloud-arrow-up', rota: '/farmacia/bnafar', perfis: TODOS },
          ],
        },
        {
          titulo: 'Cadastros',
          icone: 'bi-folder2-open',
          itens: [
            { titulo: 'Produtos', icone: 'bi-capsule-pill', rota: '/farmacia/produtos', perfis: TODOS },
            { titulo: 'Fornecedores', icone: 'bi-truck', rota: '/farmacia/fornecedores', perfis: TODOS },
            { titulo: 'Unidades de saúde', icone: 'bi-hospital', rota: '/farmacia/unidades-saude', perfis: TODOS },
          ],
        },
      ],
    },
    {
      titulo: 'Sistema Hospitalar',
      icone: 'bi-hospital',
      grupos: [
        {
          titulo: 'Pronto atendimento',
          icone: 'bi-heart-pulse',
          itens: [
            { titulo: 'Recepção', icone: 'bi-person-plus', rota: '/hospital/recepcao', perfis: [ADMIN, RECEPCAO] },
            { titulo: 'Classificação de risco', icone: 'bi-heart-pulse', rota: '/hospital/classificacao', perfis: [ADMIN, ENFERMAGEM, MEDICO] },
            { titulo: 'Fichas para digitar', icone: 'bi-pencil-square', rota: '/hospital/fichas', perfis: [ADMIN, ENFERMAGEM] },
            { titulo: 'Atendimento médico', icone: 'bi-clipboard2-pulse', rota: '/hospital/consulta', perfis: [ADMIN, MEDICO] },
          ],
        },
        {
          titulo: 'Internação',
          icone: 'bi-grid-3x3-gap',
          itens: [
            { titulo: 'Leitos', icone: 'bi-grid-3x3-gap', rota: '/hospital/leitos', perfis: [ADMIN, ENFERMAGEM, MEDICO] },
            { titulo: 'Internados', icone: 'bi-list-check', rota: '/hospital/enfermagem', perfis: [ADMIN, ENFERMAGEM] },
            { titulo: 'Passagem de plantão', icone: 'bi-arrow-left-right', rota: '/hospital/plantao', perfis: [ADMIN, ENFERMAGEM] },
            { titulo: 'Visitas', icone: 'bi-people', rota: '/hospital/visitas', perfis: DO_HOSPITAL },
          ],
        },
        {
          titulo: 'Exames',
          icone: 'bi-droplet',
          itens: [
            { titulo: 'Exames', icone: 'bi-droplet', rota: '/hospital/exames', perfis: [ADMIN, ENFERMAGEM, MEDICO] },
          ],
        },
        {
          titulo: 'Medicação',
          icone: 'bi-capsule',
          itens: [
            { titulo: 'Medicação', icone: 'bi-capsule', rota: '/hospital/medicacao', perfis: [ADMIN, ENFERMAGEM] },
          ],
        },
        {
          titulo: 'Pacientes',
          icone: 'bi-person-vcard',
          itens: [
            { titulo: 'Pacientes', icone: 'bi-person-vcard', rota: '/pacientes', perfis: [ADMIN, RECEPCAO, ENFERMAGEM] },
          ],
        },
        {
          titulo: 'Histórico',
          icone: 'bi-clock-history',
          itens: [
            { titulo: 'Histórico clínico', icone: 'bi-clock-history', rota: '/hospital/anteriores', perfis: [ADMIN, ENFERMAGEM, MEDICO] },
            { titulo: 'Para acompanhar', icone: 'bi-person-check', rota: '/hospital/acompanhamento', perfis: [ADMIN, POSTO] },
          ],
        },
        {
          titulo: 'Gestão',
          icone: 'bi-bar-chart',
          itens: [
            { titulo: 'Faturamento', icone: 'bi-file-earmark-medical', rota: '/hospital/faturamento', perfis: [ADMIN, FATURAMENTO] },
            { titulo: 'Procedimentos SUS', icone: 'bi-card-list', rota: '/hospital/procedimentos', perfis: [ADMIN, FATURAMENTO] },
            { titulo: 'Indicadores', icone: 'bi-bar-chart', rota: '/hospital/indicadores', perfis: [ADMIN, ENFERMAGEM, MEDICO, FATURAMENTO] },
          ],
        },
        {
          titulo: 'Controle do hospital',
          icone: 'bi-sliders',
          itens: [
            { titulo: 'Acessos às fichas', icone: 'bi-shield-check', rota: '/hospital/acessos', perfis: [ADMIN] },
            { titulo: 'Configurações', icone: 'bi-sliders', rota: '/hospital/configuracoes', perfis: [ADMIN] },
          ],
        },
      ],
    },
    {
      titulo: 'Transporte Sanitário',
      icone: 'bi-truck-front',
      itens: [
        { titulo: 'Minhas viagens', icone: 'bi-phone', rota: '/minhas-viagens', perfis: [MOTORISTA] },
        { titulo: 'Agenda dos veículos', icone: 'bi-calendar-week', rota: '/transporte/agenda', perfis: DO_TRANSPORTE },
        { titulo: 'Mapa ao vivo', icone: 'bi-geo-alt', rota: '/transporte/mapa', perfis: DO_TRANSPORTE },
        { titulo: 'Veículos', icone: 'bi-car-front', rota: '/transporte/veiculos', perfis: DO_TRANSPORTE },
        { titulo: 'Motoristas', icone: 'bi-person-badge', rota: '/transporte/motoristas', perfis: DO_TRANSPORTE },
        { titulo: 'Histórico de viagens', icone: 'bi-clock-history', rota: '/transporte/viagens', perfis: DO_TRANSPORTE },
        { titulo: 'Diário de bordo', icone: 'bi-journal-text', rota: '/transporte/diario-bordo', perfis: DO_TRANSPORTE },
      ],
    },
    {
      titulo: 'Administração',
      icone: 'bi-gear',
      itens: [
        { titulo: 'Usuários', icone: 'bi-people', rota: '/administracao/usuarios', perfis: [ADMIN] },
        { titulo: 'Histórico de alterações', icone: 'bi-clock-history', rota: '/administracao/historico', perfis: [ADMIN] },
      ],
    },
  ];

  constructor() {
    // Abre o módulo da tela atual, inclusive ao navegar por link ou pelo endereço
    this.abrirModuloDaRota(this.router.url);
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => this.abrirModuloDaRota((e as NavigationEnd).urlAfterRedirects));
  }

  podeVer(item: ItemMenu): boolean {
    return this.auth.temPerfil(item.perfis);
  }

  // Módulo ou grupo aparece se o perfil vê ao menos um item dele
  podeVerAlgum(menu: ModuloMenu): boolean {
    return this.todosItens(menu).some((i) => this.podeVer(i));
  }

  usaGrupos(modulo: ModuloMenu): boolean {
    return !!modulo.grupos && this.todosItens(modulo).filter((i) => this.podeVer(i)).length > MAXIMO_SEM_GRUPOS;
  }

  temUmItem(grupo: GrupoMenu): boolean {
    return grupo.itens.filter((i) => this.podeVer(i)).length === 1;
  }

  alternar(titulo: string): void {
    if (this.abertos.has(titulo)) {
      this.abertos.delete(titulo);
    } else {
      this.abertos.add(titulo);
    }
  }

  esconder(escondido: boolean): void {
    this.escondido = escondido;
    localStorage.setItem(CHAVE_ESCONDIDO, escondido ? 'sim' : 'nao');
    // O botão clicado some da tela: passa o foco para o que faz o contrário
    afterNextRender(() => document.getElementById(escondido ? 'mostrarMenu' : 'esconderMenu')?.focus({ preventScroll: true }),
      { injector: this.injector });
  }

  sair(): void {
    this.saida.confirmar().subscribe((pode) => pode && this.auth.sair());
  }

  todosItens(menu: ModuloMenu): ItemMenu[] {
    return [...(menu.itens ?? []), ...(menu.grupos ?? []).flatMap((g) => g.itens)];
  }

  // Abre também o grupo em que a tela está
  private abrirModuloDaRota(url: string): void {
    const temRota = (menu: ModuloMenu) => this.todosItens(menu).some((i) => this.podeVer(i) && url.startsWith(i.rota));
    // Pacientes está em dois módulos: fica no que a pessoa já abriu
    const modulos = this.modulos.filter(temRota);
    const modulo = modulos.find((m) => this.abertos.has(m.titulo)) ?? modulos[0];
    const grupo = modulo?.grupos?.find(temRota);
    [modulo, grupo].forEach((menu) => menu && this.abertos.add(menu.titulo));
  }
}
