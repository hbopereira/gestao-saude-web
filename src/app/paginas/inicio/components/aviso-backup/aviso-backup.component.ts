import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { SituacaoBackup } from '../../../../model/backup';
import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { BackupService } from './backup.service';

// Só aparece quando há problema com o backup do banco
@Component({
  selector: 'app-aviso-backup',
  imports: [DatePipe, NgIf],
  templateUrl: './aviso-backup.component.html',
})
export class AvisoBackupComponent implements OnInit {
  private backupService = inject(BackupService);
  private toast = inject(ToastService);

  backup: SituacaoBackup | null = null;

  ngOnInit(): void {
    this.backupService.situacao().subscribe({
      next: (backup) => (this.backup = backup),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  get titulo(): string {
    switch (this.backup?.situacao) {
      case 'FALHOU':
        return 'O último backup do banco falhou.';
      case 'ATRASADO':
        return 'O backup do banco está atrasado.';
      case 'SEM_REGISTRO':
        return 'Nenhum backup do banco foi encontrado.';
      default:
        return '';
    }
  }
}
