import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { STATUS_VIAGEM } from '../../../constantes/transporte';
import { Relatorio } from '../../../../model/relatorio';
import { FiltroViagem, VeiculoResumo, Viagem } from '../../../model/transporte';
import { BuscaSelectComponent } from '../../../../templates/busca-select/busca-select.component';
import { FolhaRelatorioComponent } from '../../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../../util/lista-paginada';
import { formatarPlaca } from '../../../../util/validacoes';
import { VeiculoService } from '../../veiculo/veiculo.service';
import { listaMotorista } from '../util/lista-motorista';
import { atraso, diaNaAgenda, saidaAtrasada } from '../util/ocupacao';
import { ViagemService } from '../viagem.service';
import { textoErro } from '../../../../util/erros';

// Histórico, só para consulta: agendar, registrar e cancelar ficam na agenda
@Component({
  selector: 'app-historico-viagens',
  imports: [
    BuscaSelectComponent, DatePipe, DecimalPipe, FolhaRelatorioComponent, FormsModule, NgFor, NgIf,
    PaginacaoComponent, RouterLink, TabelaCartoesDirective,
  ],
  templateUrl: './historico-viagens.component.html',
})
export class HistoricoViagensComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private veiculoService = inject(VeiculoService);
  private rota = inject(ActivatedRoute);
  private toast = inject(ToastService);

  // Entram também os inativos, que podem ter viagens antigas
  buscarTodosVeiculos = (texto: string, pagina: number) => this.veiculoService.listarResumos(pagina, 20, texto);
  rotuloVeiculo = (v: VeiculoResumo) => `${v.modelo} - ${formatarPlaca(v.placa)} (${v.capacidade} lugares)`;
  formatarPlaca = formatarPlaca;
  atraso = atraso;
  diaNaAgenda = diaNaAgenda;
  saidaAtrasada = saidaAtrasada;

  // Folha para o motorista, no lugar da tela enquanto é impressa
  folha: Relatorio | null = null;

  viagens = new ListaPaginada<Viagem>((pagina, tamanho) =>
    this.viagemService.listar(pagina, tamanho, this.filtro), 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  // O painel abre direto nas que estão em aberto
  filtro: FiltroViagem = { inicio: '', fim: '', emAberto: this.rota.snapshot.queryParamMap.has('abertas'), veiculoId: null };

  ngOnInit(): void {
    this.viagens.carregar();
  }

  abrirLista(v: Viagem): void {
    this.toast.limpar();
    this.viagemService.listarPessoas(v.id).subscribe({
      next: (pessoas) => {
        if (!pessoas.length) {
          this.toast.erro(`A viagem para ${v.destino} não tem os nomes das pessoas.`);
        } else {
          this.folha = listaMotorista(v, pessoas);
        }
        window.scrollTo({ top: 0 });
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  imprimir(): void {
    window.print();
  }

  status(valor: string) {
    return STATUS_VIAGEM.find((s) => s.valor === valor);
  }

  kmRodados(v: Viagem): number | null {
    return v.kmSaida === null || v.kmRetorno === null ? null : v.kmRetorno - v.kmSaida;
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
  }
}
