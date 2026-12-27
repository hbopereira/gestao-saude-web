import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { AnexoExame } from '../../../../model/exame';
import { AnexosExameComponent } from './anexos-exame.component';

const ANEXO: AnexoExame = {
  id: 3, nome: 'laudo.pdf', tamanho: 2_500_000, enviadoEm: '2026-12-24T09:00:00', enviadoPorId: 2, enviadoPor: 'Enf. Rita', anuladoEm: null, motivoAnulacao: null,
};

describe('AnexosExameComponent', () => {
  let http: HttpTestingController;
  let perfis: string[];

  beforeEach(() => {
    perfis = ['ENFERMAGEM'];
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: (p: string[]) => p.some((x) => perfis.includes(x)) } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const desenhar = (fixture: ComponentFixture<unknown>) => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const criar = <T>(tipo: Type<T>, entradas: Record<string, unknown> = {}): ComponentFixture<T> => {
    const fixture = TestBed.createComponent(tipo);
    Object.entries(entradas).forEach(([nome, valor]) => fixture.componentRef.setInput(nome, valor));
    fixture.detectChanges();
    return fixture;
  };
  const responder = (url: string, corpo: object | null) => http.expectOne((r) => r.url === url).flush(corpo);
  // O envio espera a foto ser preparada
  const esperar = () => new Promise((pronto) => setTimeout(pronto));

  it('envia um arquivo de cada vez e recusa outro formato', async () => {
    const fixture = criar(AnexosExameComponent, { exameId: 7 });
    responder('/api/exames/7/anexos', []);
    const pdf = new File(['%PDF-'], 'laudo.pdf', { type: 'application/pdf' });
    fixture.componentInstance.anexar([pdf, new File(['x'], 'planilha.xlsx', { type: 'application/zip' })]);
    await esperar();
    const envio = http.expectOne({ method: 'POST', url: '/api/exames/7/anexos' });
    expect((envio.request.body as FormData).get('arquivo')).toMatchObject({ name: 'laudo.pdf' });
    envio.flush(null);
    await esperar();
    responder('/api/exames/7/anexos', [ANEXO]);
    desenhar(fixture);
    expect(fixture.nativeElement.textContent).toContain('planilha.xlsx: escolha um PDF ou uma foto');
    expect(fixture.nativeElement.textContent).toContain('2,4 MB');
    fixture.destroy();
  });

  it('arquivo grande nem sai do computador', async () => {
    const fixture = criar(AnexosExameComponent, { exameId: 7 });
    responder('/api/exames/7/anexos', []);
    fixture.componentInstance.anexar([new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.pdf', { type: 'application/pdf' })]);
    await esperar();
    responder('/api/exames/7/anexos', []);
    expect(fixture.componentInstance.erro).toContain('passa de 5 MB');
    fixture.destroy();
  });

  it('só quem enviou anula, com motivo', () => {
    const fixture = criar(AnexosExameComponent, { exameId: 7 });
    responder('/api/exames/7/anexos', [ANEXO, { ...ANEXO, id: 4, nome: 'outro.pdf', enviadoPorId: 8 }]);
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelector('[aria-label="Anular outro.pdf"]')).toBeNull();
    tela.querySelector<HTMLButtonElement>('[aria-label="Anular laudo.pdf"]')!.click();
    fixture.componentInstance.motivo = ' Paciente errado ';
    fixture.componentInstance.anular();
    const envio = http.expectOne('/api/exames/anexos/3/anulacao');
    expect(envio.request.body).toEqual({ motivo: 'Paciente errado' });
    envio.flush(null);
    responder('/api/exames/7/anexos', []);
    fixture.destroy();
  });

  it('se o arquivo não abrir, fecha a aba vazia e avisa', async () => {
    const aba = { close: vi.fn(), location: { href: '' } };
    const abrir = vi.spyOn(window, 'open').mockReturnValue(aba as unknown as Window);
    const fixture = criar(AnexosExameComponent, { exameId: 7 });
    responder('/api/exames/7/anexos', [ANEXO]);
    fixture.componentInstance.abrir(ANEXO);
    http.expectOne('/api/exames/anexos/3').flush(new Blob(), { status: 404, statusText: 'Not Found' });
    await esperar();
    expect(aba.close).toHaveBeenCalled();
    expect(fixture.componentInstance.erro).toContain('Não foi possível abrir');
    abrir.mockRestore();
    fixture.destroy();
  });
});
