import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { concatMap, from, toArray } from 'rxjs';

import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { inteiroPositivo } from '../../../util/validacoes';
import { RISCOS } from '../../constantes/hospital';
import { PrazoRisco } from '../../model/atendimento';
import { ConfiguracaoHospitalService } from './configuracao-hospital.service';

@Component({
  selector: 'app-configuracao-hospital',
  imports: [FormsModule, NgFor, NgIf],
  templateUrl: './configuracao-hospital.component.html',
})
export class ConfiguracaoHospitalComponent implements OnInit {
  private configuracaoService = inject(ConfiguracaoHospitalService);
  private toast = inject(ToastService);

  prazos: PrazoRisco[] = [];
  salvando = false;
  enderecoTv = '';

  risco = (valor: string) => RISCOS.find((r) => r.valor === valor)!;

  ngOnInit(): void {
    this.configuracaoService.prazos().subscribe({
      next: (prazos) => (this.prazos = prazos),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
    this.configuracaoService.enderecoTv().subscribe({
      next: (endereco) => this.mostrarEndereco(endereco),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  prazosValidos(): boolean {
    return this.prazos.length > 0 && this.prazos.every((p) => inteiroPositivo(p.minutos, true) && p.minutos <= 1440);
  }

  salvarPrazos(): void {
    if (!this.prazosValidos() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    from(this.prazos).pipe(concatMap((p) => this.configuracaoService.alterarPrazo(p.risco, p.minutos)), toArray()).subscribe({
      next: () => {
        this.toast.sucesso('Prazos atualizados.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  trocarEndereco(): void {
    this.toast.limpar();
    this.configuracaoService.trocarEnderecoTv().subscribe({
      next: (endereco) => {
        this.mostrarEndereco(endereco);
        this.toast.sucesso('Endereço trocado. Abra o novo na TV.');
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  private mostrarEndereco(endereco: string): void {
    this.enderecoTv = window.location.origin + endereco;
  }
}
