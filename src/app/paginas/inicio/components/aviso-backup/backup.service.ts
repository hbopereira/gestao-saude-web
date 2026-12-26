import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../../constantes/api';
import { SituacaoBackup } from '../../../../model/backup';

@Injectable({ providedIn: 'root' })
export class BackupService {
  private http = inject(HttpClient);

  situacao(): Observable<SituacaoBackup> {
    return this.http.get<SituacaoBackup>(`${API_URL}/backup`);
  }
}
