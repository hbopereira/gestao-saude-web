import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { somarMeses } from '../../../templates/escolha-mes/escolha-mes.component';
import { FichaAih, ItemAih } from '../../model/faturamento';
import { enviarAte, formatarProcedimento, prazoAcabando } from '../../util/faturamento';
import { IndicadoresComponent } from '../indicadores/indicadores.component';
import { CorrigirDadosComponent } from './components/corrigir-dados/corrigir-dados.component';
import { FaturamentoComponent } from './faturamento.component';
import { InternacaoFaturarComponent } from './internacao-faturar/internacao-faturar.component';
import { ProcedimentoComponent } from './procedimento/procedimento.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const PNEUMONIA = { id: 7, codigo: '0303140151', nome: 'Pneumonia', registro: 'AIH' as const, ativo: true };
const RESUMO = {
  atendimentos: 10, prontos: 7, internacoesComAlta: 2, procedimentoAtendimento: null, pacientes: 2, profissionais: 1, atendimentosSemCid: 1, aihs: {},
};
const FICHA: FichaAih = {
  internacaoId: 5, situacao: 'FALTAM_DADOS',
  paciente: { id: 1, nome: 'Maria da Silva', cpf: '11144477735', cns: null, nascimento: '1959-01-01', nomeMae: null, telefone: null, endereco: null,
    sexo: null, racaCor: null, etnia: null, nacionalidade: null, municipio: null, completo: false },
  medico: { id: 2, nome: 'Dra. Ana', registroConselho: 'CRM-PR 1', cns: '700000000000005', cbo: '225125', completo: true },
  pedidaEm: '2026-11-10T08:00:00', internadaEm: '2026-11-10T09:00:00', encerradaEm: '2026-11-13T08:00:00', saida: 'ALTA', resumoAlta: null,
  diagnostico: 'Pneumonia', sintomas: 'Tosse e febre', justificativa: 'Antibiótico na veia', exames: null, cid: 'J18', carater: 'URGENCIA',
  procedimentoPedido: null, procedimentoRealizado: null, numero: null, autorizador: null, motivoSaida: null, enviadaEm: null, hospital: 'Hospital', cnes: '1234567',
};

describe('Faturamento e indicadores', () => {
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

  it('calcula o prazo da AIH e passa pela virada do ano', () => {
    expect(enviarAte('2026-11-13T08:00:00')).toBe('2027-02');
    expect(prazoAcabando('2026-09-01T00:00:00', '2026-12')).toBe(true);
    expect(prazoAcabando('2026-10-01T00:00:00', '2026-12')).toBe(false);
    expect(somarMeses('2027-01', -1)).toBe('2026-12');
    expect(formatarProcedimento('0303140151')).toBe('03.03.14.015-1');
  });

  it('mostra os números do mês, o que falta e as internações', () => {
    const tela = TestBed.createComponent(FaturamentoComponent);
    tela.detectChanges();
    responder('/api/faturamento/resumo', RESUMO);
    const item: ItemAih = { internacaoId: 5, paciente: 'Maria da Silva', internadaEm: '2020-01-01T10:00:00', encerradaEm: '2020-01-03T10:00:00', numero: null, situacao: 'VENCIDA' };
    responder('/api/faturamento/internacoes', pagina([item]));
    responder('/api/faturamento/pendencias/PACIENTE', pagina([{ id: 1, nome: 'João Pereira', quando: null, diagnostico: null, quantidade: 3 }]));
    const texto = atualizar(tela);
    expect(texto).toContain('Escolha com que procedimento');
    expect(texto).toContain('João Pereira');
    expect(texto).toContain('Prazo perdido');
    expect(texto).toContain('abril de 2020');

    tela.componentInstance.mudarMes('2026-10');
    expect(responder('/api/faturamento/resumo', RESUMO).params.get('mes')).toBe('2026-10');
    responder('/api/faturamento/internacoes', pagina([]));
    atualizar(tela);
    expect(responder('/api/faturamento/pendencias/PACIENTE', pagina([])).params.get('mes')).toBe('2026-10');
  });

  it('completa só os dados do SUS do paciente', () => {
    const tela = TestBed.createComponent(CorrigirDadosComponent);
    tela.componentRef.setInput('tipo', 'PACIENTE');
    tela.componentRef.setInput('id', 1);
    tela.componentRef.setInput('nome', 'João Pereira');
    tela.detectChanges();
    responder('/api/faturamento/pacientes/1', { sexo: null, racaCor: null, etnia: null, nacionalidade: null, municipioId: null });
    atualizar(tela);
    const c = tela.componentInstance;
    Object.assign(c.paciente, { sexo: 'MASCULINO', racaCor: 'INDIGENA', municipioId: 4108551 });
    expect(c.valido()).toBe(false);
    c.paciente.etnia = 'Kaingang';
    expect(c.valido()).toBe(true);
    c.salvar();
    expect(responder('/api/faturamento/pacientes/1', null, 'PUT').body).toEqual({
      sexo: 'MASCULINO', racaCor: 'INDIGENA', etnia: 'Kaingang', nacionalidade: 'BRASILEIRA', municipioId: 4108551,
    });
  });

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

  it('cadastra o procedimento só com o código completo', () => {
    const tela = TestBed.createComponent(ProcedimentoComponent);
    tela.detectChanges();
    responder('/api/procedimentos', pagina([PNEUMONIA]));
    expect(atualizar(tela)).toContain('03.03.14.015-1');
    const c = tela.componentInstance;
    c.novo = { codigo: '03.01.06', nome: 'Atendimento', registro: 'BPA_CONSOLIDADO' };
    expect(c.valido()).toBe(false);
    c.novo.codigo = '03.01.06.002-9';
    c.salvar();
    responder('/api/procedimentos', {}, 'POST');
    responder('/api/procedimentos', pagina([]));
    expect(c.novo.codigo).toBe('');
  });

  it('mostra os indicadores e a falta de dados sem inventar número', () => {
    const tela = TestBed.createComponent(IndicadoresComponent);
    tela.detectChanges();
    responder('/api/indicadores-hospital', {
      atendimentos: 12, desistencias: 1, ocupacao: 42.5, diasInternado: null, altas: 0, destinos: [],
      espera: [{ risco: 'AMARELO', atendidos: 10, esperaMedia: 75, prazo: 60, noPrazo: 6 }],
    });
    const texto = atualizar(tela);
    expect(texto).toContain('6 de 10');
    expect(texto).toContain('1 h 15');
    expect(texto).toContain('acima do prazo');
    expect(texto).toContain('Nenhum atendimento no mês');
    expect(texto).toMatch(/Tempo médio internado\s*-/);
  });
});
