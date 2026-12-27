import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { Medicacao } from '../../model/medicacao';
import { FichaConsultaComponent } from '../pronto-atendimento/components/ficha-consulta/ficha-consulta.component';
import { ConsultaComponent } from '../pronto-atendimento/consulta/consulta.component';
import { AplicarMedicacaoComponent } from './components/aplicar-medicacao/aplicar-medicacao.component';
import { MedicacaoComponent } from './medicacao.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const MEDICACAO: Medicacao = {
  id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria da Silva', alergias: 'dipirona', medicamento: 'Dipirona 500 mg/ml, injetável',
  dose: '1 ampola', via: 'INTRAVENOSA', status: 'PENDENTE', prescritoEm: '2026-12-24T08:32:00', prescritoPor: 'Dr. João', concluidoEm: null,
  concluidoPor: null, motivo: null, quantidade: null, lote: null,
};
const NECESSIDADES = {
  destino: 'HU Londrina', urgente: false, previstaPara: '2026-12-24T09:00:00', maca: true, oxigenio: false, enfermagem: false, acompanhante: true,
};
const FICHA = {
  id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: '2026-12-24T08:00:00', queixa: 'Dor', risco: 'LARANJA', classificadoPor: null,
  paciente: { id: 9, nome: 'Maria da Silva', cpf: null, cns: null, dataNascimento: '1959-01-01', alergias: 'dipirona' },
  pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null,
  avaliacao: 'Estável', diagnostico: 'Infarto', cid: null, orientacoes: null, conduta: null, transferenciaDestino: null, pedidoAmbulanciaId: null,
};

describe('Medicação e transferência', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const fichaDe = (fixture: ComponentFixture<ConsultaComponent>) =>
    fixture.debugElement.query(By.directive(FichaConsultaComponent)).componentInstance as FichaConsultaComponent;
  const abrirConsulta = (ficha: object) => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(ficha);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/pronto-atendimento/1/historico').flush(pagina([]));
    http.match((r) => ['/api/exames', '/api/documentos'].includes(r.url)).forEach((r) => r.flush(pagina([])));
    return fixture;
  };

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
    http.expectOne((r) => r.url === '/api/medicacoes/7/lotes').flush(pagina([
      { id: 3, numero: 'A', validade: '2027-01-01', quantidade: 2 }, { id: 4, numero: 'B', validade: '2028-01-01', quantidade: 9 }]));
    const janela: AplicarMedicacaoComponent = fixture.debugElement.query(By.directive(AplicarMedicacaoComponent)).componentInstance;
    expect(janela.loteId).toBe(3);
    janela.quantidade = 3;
    expect(janela.valido()).toBe(false);
    janela.quantidade = 2;
    janela.confirmar();
    const envio = http.expectOne('/api/medicacoes/7/aplicacao');
    expect(envio.request.body).toEqual({ loteId: 3, quantidade: 2 });
    envio.flush(null);
    expect(fixture.componentInstance.aplicando).toBeNull();
    http.match((r) => r.url === '/api/medicacoes').forEach((r) => r.flush(pagina([])));
    fixture.destroy();
  });

  it('médico só envia a prescrição com medicamento na lista', () => {
    const fixture = abrirConsulta(FICHA);
    const tela = fichaDe(fixture);
    tela.consulta.conduta = 'MEDICACAO';
    expect(tela.valido()).toBe(false);
    expect(tela.rotuloConcluir()).toBe('Enviar para a enfermagem');
    tela.consulta.medicacoes.push({ produtoId: 5, medicamento: 'Dipirona', dose: '1 ampola', via: 'ORAL' });
    expect(tela.valido()).toBe(true);
    tela.concluir();
    const envio = http.expectOne((r) => r.method === 'PUT');
    expect(envio.request.body.medicacoes).toEqual([{ produtoId: 5, dose: '1 ampola', via: 'ORAL' }]);
    expect(envio.request.body.transferencia).toBeNull();
    envio.flush(null);
    fixture.destroy();
  });

  it('transferência com hora marcada exige a hora', () => {
    const fixture = abrirConsulta(FICHA);
    const tela = fichaDe(fixture);
    tela.consulta.conduta = 'TRANSFERENCIA';
    const t = tela.consulta.transferencia;
    expect(tela.valido()).toBe(false);
    t.destino = 'HU Londrina';
    expect(tela.valido()).toBe(true);
    t.urgente = false;
    expect(tela.valido()).toBe(false);
    t.externa = true;
    expect(tela.valido()).toBe(true);
    expect(tela.rotuloConcluir()).toBe('Concluir');
    fixture.destroy();
  });

  it('na reavaliação volta o que foi pedido à ambulância e prescrito', () => {
    const fixture = abrirConsulta({ ...FICHA, conduta: 'TRANSFERENCIA', transferenciaDestino: 'HU Londrina', pedidoAmbulanciaId: 2 });
    http.expectOne('/api/pronto-atendimento/1/ambulancia').flush(
      { solicitadoEm: '2026-12-24T08:40:00', agendada: true, saiu: false, saidaPrevista: '2026-12-24T09:00:00', necessidades: NECESSIDADES });
    http.expectOne((r) => r.url === '/api/medicacoes' && r.params.get('atendimentoId') === '1').flush(pagina([MEDICACAO]));
    expect(fichaDe(fixture).consulta.transferencia).toEqual({ ...NECESSIDADES, externa: false });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Suspender');
    fixture.destroy();
  });
});
