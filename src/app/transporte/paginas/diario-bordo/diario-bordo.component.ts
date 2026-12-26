import { Component, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { AuthService } from '../../../seguranca/auth.service';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EscolhaMesComponent, nomeDoMes } from '../../../templates/escolha-mes/escolha-mes.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { formatarPlaca, hoje } from '../../../util/validacoes';
import { Abastecimento, DiarioBordo, LinhaDiario } from '../../model/diario-bordo';
import { MotoristaResumo, VeiculoResumo, Viagem } from '../../model/transporte';
import { MotoristaService } from '../motorista/motorista.service';
import { VeiculoService } from '../veiculo/veiculo.service';
import { CorrigirHorariosComponent } from '../viagem/components/corrigir-horarios/corrigir-horarios.component';
import { ViagemService } from '../viagem/viagem.service';
import { RegistrarAbastecimentoComponent } from './components/registrar-abastecimento/registrar-abastecimento.component';
import { DiarioBordoService } from './diario-bordo.service';

// O mês de um veículo, pronto para imprimir e assinar. Sem nome de paciente: a folha circula fora da saúde
@Component({
  selector: 'app-diario-bordo',
  imports: [
    BuscaSelectComponent, CorrigirHorariosComponent, DatePipe, DecimalPipe, EscolhaMesComponent, EstornoComponent, FormsModule, NgFor, NgIf,
    RegistrarAbastecimentoComponent,
  ],
  templateUrl: './diario-bordo.component.html',
  styleUrl: './diario-bordo.component.css',
})
export class DiarioBordoComponent {
  private service = inject(DiarioBordoService);
  private veiculoService = inject(VeiculoService);
  private motoristaService = inject(MotoristaService);
  private viagemService = inject(ViagemService);
  private toast = inject(ToastService);
  auth = inject(AuthService);

  veiculoId: number | null = null;
  motoristaId: number | null = null;
  mes = hoje().substring(0, 7);

  diario: DiarioBordo | null = null;
  geradoEm = new Date();
  carregando = false;
  erro = '';
  private consulta?: Subscription;

  corrigindo: Viagem | null = null;
  abastecendo = false;
  cancelando: Abastecimento | null = null;
  salvando = false;
  erroCancelamento = '';

  // Entram também os inativos, que podem ter viagens antigas
  buscarVeiculos = (texto: string, pagina: number) => this.veiculoService.listarResumos(pagina, 20, texto);
  buscarMotoristas = (texto: string, pagina: number) => this.motoristaService.listarResumos(pagina, 20, texto);
  rotuloVeiculo = (v: VeiculoResumo) => `${v.modelo} - ${formatarPlaca(v.placa)}`;
  rotuloMotorista = (m: MotoristaResumo) => m.nome;
  formatarPlaca = formatarPlaca;
  nomeDoMes = nomeDoMes;
  porId = (_: number, item: { id: number }) => item.id;

  mudarMes(mes: string): void {
    this.mes = mes;
    this.carregar();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.erro = '';
    if (!this.veiculoId) {
      this.diario = null;
      this.carregando = false;
      return;
    }
    this.carregando = true;
    this.consulta = this.service.buscar(this.veiculoId, this.mes, this.motoristaId).subscribe({
      next: (diario) => {
        this.diario = diario;
        this.geradoEm = new Date();
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.diario = null;
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  imprimir(): void {
    window.print();
  }

  // Com o filtro, a folha avisa que não é o mês inteiro do veículo
  get soDe(): string | null {
    return this.motoristaId ? (this.diario?.viagens[0] ?? this.diario?.abastecimentos[0])?.motorista ?? 'um motorista' : null;
  }

  // Voltou em outro dia: mostra o dia junto
  formatoHora(data: string, saida: string): string {
    return data.substring(0, 10) === saida.substring(0, 10) ? 'HH:mm' : 'dd/MM HH:mm';
  }

  rodados(l: LinhaDiario): number | null {
    return l.kmSaida === null || l.kmRetorno === null ? null : l.kmRetorno - l.kmSaida;
  }

  corrigir(l: LinhaDiario): void {
    this.toast.limpar();
    this.viagemService.buscarPorId(l.id).subscribe({
      next: (viagem) => (this.corrigindo = viagem),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  corrigida(viagem: Viagem): void {
    this.corrigindo = null;
    this.toast.sucesso(`Viagem para ${viagem.destino} corrigida.`);
    this.carregar();
  }

  abastecido(): void {
    this.abastecendo = false;
    this.toast.sucesso('Abastecimento registrado.');
    this.carregar();
  }

  pedirCancelamento(a: Abastecimento): void {
    this.erroCancelamento = '';
    this.cancelando = a;
  }

  cancelar(motivo: string): void {
    this.salvando = true;
    this.service.cancelarAbastecimento(this.cancelando!.id, motivo).subscribe({
      next: () => {
        this.salvando = false;
        this.cancelando = null;
        this.toast.sucesso('Abastecimento cancelado.');
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.salvando = false;
        this.erroCancelamento = textoErro(e);
      },
    });
  }
}
