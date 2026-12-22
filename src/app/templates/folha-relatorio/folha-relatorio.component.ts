import { Component, LOCALE_ID, inject, input } from '@angular/core';
import { DatePipe, NgFor, NgIf, formatDate, formatNumber } from '@angular/common';

import { Relatorio, TipoColuna, ValorRelatorio } from '../../model/relatorio';
import { AuthService } from '../../seguranca/auth.service';

// Relatório pronto para imprimir: é a parte da tela que sai no papel
@Component({
  selector: 'app-folha-relatorio',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './folha-relatorio.component.html',
})
export class FolhaRelatorioComponent {
  relatorio = input.required<Relatorio>();
  // Texto sob a linha de assinatura; vazio, sai sem a linha
  assinatura = input('');

  auth = inject(AuthService);
  geradoEm = new Date();
  private locale = inject(LOCALE_ID);

  numerica(tipo: TipoColuna): boolean {
    return tipo === 'NUMERO' || tipo === 'VALOR';
  }

  formatar(valor: ValorRelatorio, tipo: TipoColuna): string {
    if (valor === null) {
      return '';
    }
    // O total pode trazer um texto em qualquer coluna
    switch (tipo) {
      case 'NUMERO':
        return typeof valor === 'number' ? formatNumber(valor, this.locale) : valor;
      case 'VALOR':
        return typeof valor === 'number' ? `R$ ${formatNumber(valor, this.locale, '1.2-4')}` : valor;
      case 'DATA':
        return formatDate(valor, 'dd/MM/yyyy', this.locale);
      case 'DATA_HORA':
        return formatDate(valor, 'dd/MM/yyyy HH:mm', this.locale);
      default:
        return String(valor);
    }
  }
}
