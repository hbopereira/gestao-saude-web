import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { FichaAih } from '../model/faturamento';
import { InternacaoFaturarComponent } from './internacao-faturar.component';

const PNEUMONIA = { id: 7, codigo: '0303140151', nome: 'Pneumonia', registro: 'AIH' as const, ativo: true };
const FICHA: FichaAih = {
  internacaoId: 5, situacao: 'FALTAM_DADOS',
  paciente: { id: 1, nome: 'Maria da Silva', cpf: '11144477735', cns: null, nascimento: '1959-01-01', nomeMae: null, telefone: null, endereco: null,
    sexo: null, racaCor: null, etnia: null, nacionalidade: null, municipio: null, completo: false },
  medico: { id: 2, nome: 'Dra. Ana', registroConselho: 'CRM-PR 1', cns: '700000000000005', cbo: '225125', completo: true },
  pedidaEm: '2026-11-10T08:00:00', internadaEm: '2026-11-10T09:00:00', encerradaEm: '2026-11-13T08:00:00', saida: 'ALTA', resumoAlta: null,
  diagnostico: 'Pneumonia', sintomas: 'Tosse e febre', justificativa: 'Antibiótico na veia', exames: null, cid: 'J18', carater: 'URGENCIA',
  procedimentoPedido: null, procedimentoRealizado: null, numero: null, autorizador: null, motivoSaida: null, enviadaEm: null, hospital: 'Hospital', cnes: '1234567',
};

describe('InternacaoFaturarComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const responder = (url: string, corpo: object | null, metodo = 'GET') => {
    const r = http.expectOne((q) => q.url === url && q.method === metodo);
    r.flush(corpo);
    return r.request;
  };
  const atualizar = (tela: ComponentFixture<unknown>) => {
    tela.changeDetectorRef.markForCheck();
    tela.detectChanges();
    return tela.nativeElement.textContent as string;
  };

  it('salva o laudo com o procedimento realizado igual ao pedido e só depois imprime', () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const tela = TestBed.createComponent(InternacaoFaturarComponent);
    tela.detectChanges();
    responder('/api/faturamento/internacoes/5', FICHA);
    let texto = atualizar(tela);
    expect(texto).toContain('3 dias');
    expect(texto).toContain('Enviar até fevereiro de 2027');
    expect(texto).toContain('cadastro do paciente está incompleto');
    expect(texto).toContain('Ainda falta: procedimento pedido, procedimento realizado, número da AIH, quem autorizou, motivo da saída.');

    const c = tela.componentInstance;
    c.laudo.numero = '123';
    c.salvar();
    http.expectNone((r) => r.method === 'PUT');
    c.laudo.numero = '';
    c.laudo.procedimentoPedidoId = 7;
    c.imprimir();
    expect(imprimir).not.toHaveBeenCalled();
    const corpo = responder('/api/faturamento/internacoes/5', { ...FICHA, procedimentoPedido: PNEUMONIA, procedimentoRealizado: PNEUMONIA }, 'PUT').body;
    expect(corpo.procedimentoRealizadoId).toBe(7);
    expect(corpo.numero).toBeNull();
    texto = atualizar(tela);
    expect(texto).toContain('Laudo para solicitação de internação hospitalar');
    expect(texto).toContain('03.03.14.015-1 Pneumonia');
    TestBed.tick();
    expect(imprimir).toHaveBeenCalled();
  });

  it('marca como enviada no mês escolhido', () => {
    const tela = TestBed.createComponent(InternacaoFaturarComponent);
    tela.detectChanges();
    responder('/api/faturamento/internacoes/5', { ...FICHA, situacao: 'PRONTA', encerradaEm: '2026-10-13T08:00:00' });
    atualizar(tela);
    const c = tela.componentInstance;
    c.mesEnvio = '2026-10';
    c.marcarEnviada();
    expect(responder('/api/faturamento/internacoes/5/envio', null, 'POST').params.get('mes')).toBe('2026-10');
    responder('/api/faturamento/internacoes/5', { ...FICHA, situacao: 'ENVIADA', enviadaEm: '2026-10-01' });
    const texto = atualizar(tela);
    expect(texto).toContain('Desfazer envio');
    expect(texto).toContain('em outubro de 2026');
    expect(tela.nativeElement.querySelector('fieldset').disabled).toBe(true);
  });
});
