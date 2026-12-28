import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { ImportacaoComponent } from './importacao.component';
import { ConferenciaImportacao } from './model/importacao';

const LIMPA: ConferenciaImportacao = {
  linhas: 3, produtosNovos: 2, produtosExistentes: 1, lotes: 3, saldosAlterados: 1, vencidos: 0, totalErros: 0, erros: [],
};

describe('ImportacaoComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<ImportacaoComponent>;
  let tela: ImportacaoComponent;
  const html = () => fixture.nativeElement as HTMLElement;
  const botao = (texto: string) =>
    Array.from(html().querySelectorAll('button')).find((b) => b.textContent!.trim() === texto) as HTMLButtonElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [ImportacaoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    TestBed.inject(AuthService).usuario = {
      id: 1, nome: 'Ana', login: 'ana', perfis: ['FARMACIA'], trocarSenha: false, unidadeSaudeId: 7,
    };
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ImportacaoComponent);
    tela = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne('/api/unidades-saude/7').flush({ id: 7, nome: 'Posto Central' });
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const conferir = (resposta: ConferenciaImportacao) => {
    tela.arquivo = new File(['x'], 'estoque.xlsx');
    tela.conferir();
    const pedido = http.expectOne('/api/importacoes-estoque/conferencia');
    expect((pedido.request.body as FormData).get('unidadeSaudeId')).toBe('7');
    pedido.flush(resposta);
    fixture.detectChanges();
  };

  it('já vem com a unidade do usuário, sem poder trocar', () => {
    const campo = html().querySelector<HTMLInputElement>('#unidade')!;
    expect(campo.value).toBe('Posto Central');
    expect(campo.disabled).toBe(true);
    expect(botao('Conferir planilha').disabled).toBe(true);
  });

  it('confere, mostra o que vai mudar e só então importa', () => {
    conferir(LIMPA);
    expect(html().textContent).toContain('Lotes que já têm outro saldo no sistema: 1');
    botao('Importar').click();
    http.expectOne('/api/importacoes-estoque').flush({ produtosNovos: 2, lotes: 3, inventarioId: 9 });
    fixture.detectChanges();
    expect(html().textContent).toContain('inventário nº 9');
    expect(tela.arquivo).toBeNull();
  });

  it('com erros mostra a linha de cada um e não deixa importar', () => {
    conferir({ ...LIMPA, totalErros: 1, erros: [{ linha: 12, mensagem: 'Validade: deve ser uma data' }] });
    expect(html().textContent).toContain('Validade: deve ser uma data');
    expect(botao('Importar')).toBeUndefined();
    tela.importar();
    http.expectNone('/api/importacoes-estoque');
  });

  it('trocar o arquivo descarta a conferência anterior', () => {
    conferir(LIMPA);
    tela.escolher(null);
    expect(tela.conferencia).toBeNull();
  });
});
