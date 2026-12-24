import { Component, OnInit, inject } from '@angular/core';
import { NgFor } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { concatMap, from, toArray } from 'rxjs';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { LimiteSinal } from '../../../../model/internacao';
import { ConfiguracaoInternacaoService } from '../../configuracao-internacao.service';

const NOMES: Record<string, string> = {
  PRESSAO_SISTOLICA: 'Pressão máxima', PRESSAO_DIASTOLICA: 'Pressão mínima', BATIMENTOS: 'Batimentos por minuto', RESPIRACAO: 'Respirações por minuto',
  TEMPERATURA: 'Temperatura (°C)', SATURACAO: 'Oxigênio (%)', GLICEMIA: 'Glicemia (mg/dL)', DOR: 'Dor (0 a 10)',
};

// Fora destes valores, o leito fica em alerta
@Component({
  selector: 'app-limites-sinais',
  imports: [FormsModule, NgFor],
  templateUrl: './limites-sinais.component.html',
})
export class LimitesSinaisComponent implements OnInit {
  private configuracaoService = inject(ConfiguracaoInternacaoService);
  private toast = inject(ToastService);

  faixas: { titulo: string; limites: LimiteSinal[] }[] = [];
  salvando = false;
  nome = (sinal: string) => NOMES[sinal] ?? sinal;

  private originais = new Map<number, LimiteSinal>();

  ngOnInit(): void {
    this.configuracaoService.limites().subscribe({
      next: (limites) => {
        limites.forEach((l) => this.originais.set(l.id, { ...l }));
        this.faixas = [
          { titulo: 'De 12 anos em diante', limites: limites.filter((l) => l.faixa === 'ADULTO') },
          { titulo: 'Até 11 anos', limites: limites.filter((l) => l.faixa === 'CRIANCA') },
        ];
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  invalido(l: LimiteSinal): boolean {
    return l.minimo !== null && l.maximo !== null && l.minimo > l.maximo;
  }

  private mudados(): LimiteSinal[] {
    return this.faixas.flatMap((f) => f.limites).filter((l) => {
      const antes = this.originais.get(l.id)!;
      return l.minimo !== antes.minimo || l.maximo !== antes.maximo;
    });
  }

  valido(): boolean {
    return !this.salvando && this.mudados().length > 0 && !this.mudados().some((l) => this.invalido(l));
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    from(this.mudados()).pipe(concatMap((l) => this.configuracaoService.mudarLimite(l)), toArray()).subscribe({
      next: (salvos) => {
        salvos.forEach((l) => this.originais.set(l.id, { ...l }));
        this.toast.sucesso('Limites atualizados. Valem para as próximas medidas.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
