import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { Medicacao } from '../../model/medicacao';
import { AplicarMedicacaoComponent } from './components/aplicar-medicacao/aplicar-medicacao.component';
import { MedicacaoComponent } from './medicacao.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const MEDICACAO: Medicacao = {
  id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria da Silva', alergias: 'dipirona', medicamento: 'Dipirona 500 mg/ml, injetável',
  dose: '1 ampola', via: 'INTRAVENOSA', status: 'PENDENTE', prescritoEm: '2026-12-24T08:32:00', prescritoPor: 'Dr. João', concluidoEm: null,
  concluidoPor: null, motivo: null, quantidade: null, lote: null,
};

describe('MedicacaoComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('enfermagem vê a alergia e aplica o lote que vence primeiro', () => {
    const fixture = TestBed.createComponent(MedicacaoComponent);
    fixture.detectChanges();
    const listas = http.match((r) => r.url === '/api/medicacoes');
    expect(listas[0].request.params.get('status')).toBe('PENDENTE');
    listas[0].flush(pagina([MEDICACAO]));
    listas[1].flush(pagina([]));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Alergia: dipirona');

    fixture.nativeElement.querySelector('tbody .btn-primary').click();
    fixture.detectChanges();
    http.expectOne('/api/medicacoes/7/locais').flush([{ id: 1, nome: 'Hospital', saldo: 11, aplica: true, padrao: true }]);
    fixture.detectChanges();
    // Sem farmácia satélite não há o que escolher
    expect(fixture.nativeElement.querySelector('#local')).toBeNull();
    http.expectOne((r) => r.url === '/api/medicacoes/7/lotes').flush(pagina([
      { id: 3, numero: 'A', validade: '2027-01-01', quantidade: 2 }, { id: 4, numero: 'B', validade: '2028-01-01', quantidade: 9 }]));
    const janela: AplicarMedicacaoComponent = fixture.debugElement.query(By.directive(AplicarMedicacaoComponent)).componentInstance;
    const escolha = janela.escolha()!;
    expect(escolha.loteId).toBe(3);
    escolha.quantidade = 3;
    expect(janela.valido()).toBe(false);
    escolha.quantidade = 2;
    janela.confirmar();
    const envio = http.expectOne('/api/medicacoes/7/aplicacao');
    expect(envio.request.body).toEqual({ loteId: 3, quantidade: 2 });
    envio.flush(null);
    expect(fixture.componentInstance.aplicando).toBeNull();
    http.match((r) => r.url === '/api/medicacoes').forEach((r) => r.flush(pagina([])));
    fixture.destroy();
  });

  it('desfaz a aplicação lançada errado e atualiza as listas', () => {
    const fixture = TestBed.createComponent(MedicacaoComponent);
    fixture.detectChanges();
    const listas = http.match((r) => r.url === '/api/medicacoes');
    expect(listas[1].request.params.get('status')).toContain('DESFEITA');
    listas[0].flush(pagina([]));
    const aplicada = { ...MEDICACAO, status: 'APLICADA', concluidoEm: '2026-12-24T09:00:00', concluidoPor: 'Ana', quantidade: 2, lote: 'A', localEstoque: 'Postinho' };
    listas[1].flush(pagina([{ ...aplicada, podeDesfazer: true },
      { ...aplicada, id: 8, status: 'DESFEITA', motivo: 'Paciente errado', desfeitaEm: '2026-12-24T09:05:00', desfeitaPor: 'Bia', podeDesfazer: false }]));
    fixture.detectChanges();
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('Bia: Paciente errado');
    const botoes = tela.querySelectorAll<HTMLButtonElement>('tbody .btn-outline-danger');
    expect(botoes.length).toBe(1);

    botoes[0].click();
    fixture.detectChanges();
    expect(tela.textContent).toContain('Volta ao estoque: 2 do lote A, Postinho.');
    fixture.debugElement.query(By.directive(EstornoComponent)).componentInstance.confirmar.emit('Lote errado');
    const envio = http.expectOne('/api/medicacoes/7/desfazer-aplicacao');
    expect(envio.request.body).toEqual({ motivo: 'Lote errado' });
    envio.flush({ voltouParaLista: true });
    expect(fixture.componentInstance.desfazendo).toBeNull();
    const atualizadas = http.match((r) => r.url === '/api/medicacoes');
    expect(atualizadas.length).toBe(2);
    atualizadas.forEach((r) => r.flush(pagina([])));
    fixture.destroy();
  });

  it('sai do postinho, e na emergência a enfermagem troca para o carrinho', () => {
    const fixture = TestBed.createComponent(AplicarMedicacaoComponent);
    fixture.componentRef.setInput('medicacao', MEDICACAO);
    fixture.detectChanges();
    const lotesDe = (local: string) => http.expectOne((r) => r.url === '/api/medicacoes/7/lotes' && r.params.get('localId') === local);
    http.expectOne('/api/medicacoes/7/locais').flush([
      { id: 2, nome: 'Postinho', saldo: 0, aplica: true, padrao: true }, { id: 3, nome: 'Carrinho', saldo: 5, aplica: true, padrao: false },
      { id: 1, nome: 'Farmácia principal', saldo: 120, aplica: false, padrao: false }]);
    lotesDe('2').flush(pagina([]));
    fixture.detectChanges();
    const tela: HTMLElement = fixture.nativeElement;
    // A principal não pode ser escolhida, mas aparece como lugar que tem
    expect(tela.querySelector('#local')!.textContent).not.toContain('Farmácia principal');
    expect(tela.textContent).toContain('Sem saldo aqui. Tem em Carrinho: 5; Farmácia principal: 120 (peça à farmácia).');

    const janela = fixture.componentInstance.escolha()!;
    janela.trocarLocal(3);
    lotesDe('3').flush(pagina([{ id: 9, numero: 'C', validade: '2027-01-01', quantidade: 5 }]));
    expect(janela.loteId).toBe(9);
    // A resposta atrasada do postinho não pode trocar os lotes do carrinho
    janela.trocarLocal(2);
    const atrasada = lotesDe('2');
    janela.trocarLocal(3);
    expect(atrasada.cancelled).toBe(true);
    lotesDe('3').flush(pagina([{ id: 9, numero: 'C', validade: '2027-01-01', quantidade: 5 }]));
    expect(janela.loteId).toBe(9);
  });

  it('sem um local padrão, espera a escolha antes de buscar os lotes', () => {
    const fixture = TestBed.createComponent(AplicarMedicacaoComponent);
    fixture.componentRef.setInput('medicacao', MEDICACAO);
    fixture.detectChanges();
    http.expectOne('/api/medicacoes/7/locais').flush([
      { id: 2, nome: 'Postinho', saldo: 1, aplica: true, padrao: false }, { id: 3, nome: 'Carrinho', saldo: 5, aplica: true, padrao: false }]);
    expect(fixture.componentInstance.valido()).toBe(false);
    http.expectNone((r) => r.url.endsWith('/lotes'));
  });
});
