import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { SituacaoBackup } from '../../../../model/backup';
import { AvisoBackupComponent } from './aviso-backup.component';

describe('AvisoBackupComponent', () => {
  function texto(backup: SituacaoBackup): string {
    const fixture = TestBed.createComponent(AvisoBackupComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/backup').flush(backup);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  }

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));

  it('mostra a falha com o último backup que deu certo e o motivo', () => {
    const aviso = texto({ situacao: 'FALHOU', ultimoEm: '2026-12-24T22:00:05', motivo: 'disco cheio' });
    expect(aviso).toContain('O último backup do banco falhou.');
    expect(aviso).toContain('24/12/2026 às 22:00');
    expect(aviso).toContain('Motivo: disco cheio');
  });

  it('avisa sem registro e fica quieto quando não é acompanhado', () => {
    expect(texto({ situacao: 'SEM_REGISTRO', ultimoEm: null, motivo: null })).toContain('Nenhum backup');
    expect(texto({ situacao: 'NAO_ACOMPANHADO', ultimoEm: null, motivo: null }).trim()).toBe('');
  });
});
