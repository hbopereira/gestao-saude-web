import { Injectable, inject } from '@angular/core';
import { NavigationError } from '@angular/router';

import { ToastService } from '../templates/toast/toast.service';

const CHAVE_RECARGA = 'gestao-saude.recarregou-em';
// Se a tela falhar de novo logo depois de recarregar, a versão nova não era o problema
const INTERVALO_RECARGA = 60_000;

// Como Chrome, Firefox e Safari avisam que o arquivo de uma tela não veio
const ARQUIVO_NAO_VEIO = /dynamically imported module|importing a module script failed/i;

// Publicada uma versão nova, os arquivos da anterior deixam de existir: quem estava com o sistema aberto não
// conseguiria abrir mais nenhuma tela nova. Aqui a página é recarregada já na tela que a pessoa pediu
@Injectable({ providedIn: 'root' })
export class NovaVersaoService {
  private toast = inject(ToastService);

  async tratar(erro: NavigationError): Promise<void> {
    if (!ARQUIVO_NAO_VEIO.test(String(erro.error?.message ?? ''))) {
      return;
    }
    // Sem internet, recarregar trocaria o sistema pela página de erro do navegador
    if (!(await this.siteResponde())) {
      this.toast.erro('Não foi possível abrir a tela. Confira a internet e tente de novo.');
      return;
    }
    if (Date.now() - Number(sessionStorage.getItem(CHAVE_RECARGA)) < INTERVALO_RECARGA) {
      this.toast.erro('Não foi possível abrir a tela. Tente de novo em instantes.');
      return;
    }
    sessionStorage.setItem(CHAVE_RECARGA, String(Date.now()));
    this.recarregarEm(erro.url);
  }

  protected recarregarEm(url: string): void {
    window.location.assign(url);
  }

  private async siteResponde(): Promise<boolean> {
    try {
      return (await fetch('/', { cache: 'no-store' })).ok;
    } catch {
      return false;
    }
  }
}
