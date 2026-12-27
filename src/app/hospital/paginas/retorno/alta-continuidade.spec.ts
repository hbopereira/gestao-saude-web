import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { hoje } from '../../../util/validacoes';
import { AltaComponent } from '../pronto-atendimento/components/alta/alta.component';
import { FichaConsultaComponent } from '../pronto-atendimento/components/ficha-consulta/ficha-consulta.component';
import { ConsultaComponent } from '../pronto-atendimento/consulta/consulta.component';
import { RegistrarRetornoComponent } from './components/registrar-retorno/registrar-retorno.component';
import { RetornoComponent } from './retorno.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const FICHA = {
  id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: '2026-12-24T08:00:00', queixa: 'Dor', risco: 'VERDE', classificadoPor: null,
  paciente: { id: 9, nome: 'Maria da Silva', cpf: null, cns: null, dataNascimento: '1959-01-01', alergias: 'dipirona' },
  pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null,
  avaliacao: 'Estável', diagnostico: 'Gripe', cid: null, orientacoes: null, conduta: null, transferenciaDestino: null, pedidoAmbulanciaId: null,
};
const RETORNO = {
  id: 4, pacienteNome: 'Maria da Silva', telefone: '43999990000', posto: 'Posto Central', ate: '2020-01-01', recado: 'Medir a pressão',
  status: 'PENDENTE', observacao: null, registradoEm: null, registradoPor: null, farmacia: { itens: 2, entregues: 1 },
};

describe('Alta com continuidade', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const abrirAlta = () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(FICHA);
    fixture.detectChanges();
    const tela = fixture.debugElement.query(By.directive(FichaConsultaComponent)).componentInstance as FichaConsultaComponent;
    tela.consulta.conduta = 'ALTA';
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/pronto-atendimento/1/historico').flush(pagina([]));
    http.match((r) => ['/api/exames', '/api/documentos'].includes(r.url)).forEach((r) => r.flush(pagina([])));
    const alta: AltaComponent = fixture.debugElement.query(By.directive(AltaComponent)).componentInstance;
    return { fixture, tela, alta };
  };

  it('médico monta a receita, marca o retorno e a receita abre para imprimir', () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { fixture, tela, alta } = abrirAlta();
    expect(tela.faltaNaAlta()).toContain('precisa voltar');

    alta.buscar('dip', 0).subscribe();
    http.expectOne((r) => r.url === '/api/pronto-atendimento/consulta/medicamentos').flush(pagina([{ id: 5, nome: 'Dipirona', saldo: 0, controlado: false }]));
    alta.produtoId = 5;
    alta.comoUsar = '1 de 8 em 8 horas';
    alta.quantidade = 21;
    expect(tela.faltaNaAlta()).toContain('Falta adicionar');
    alta.adicionar();
    expect(alta.selo(tela.consulta.alta.receita[0])!.texto).toBe('Sem estoque hoje');
    alta.produtoId = 5;
    expect(alta.repetido()).toBe(true);
    alta.trocarModo();
    alta.nome = ' Vitamina X ';
    alta.comoUsar = '1 ao dia';
    alta.quantidade = 1;
    alta.adicionar();

    alta.escolherVolta('POSTO');
    http.expectOne((r) => r.url === '/api/retornos/postos').flush(pagina([{ id: 3, nome: 'Posto Central' }]));
    expect(tela.valido()).toBe(false);
    tela.consulta.alta.ate = hoje();
    expect(tela.valido()).toBe(true);

    tela.concluir(true);
    const envio = http.expectOne({ method: 'PUT', url: '/api/pronto-atendimento/consulta/1' });
    expect(envio.request.body.receita).toEqual([
      { produtoId: 5, medicamento: 'Dipirona', comoUsar: '1 de 8 em 8 horas', dias: null, quantidade: 21 },
      { produtoId: null, medicamento: 'Vitamina X', comoUsar: '1 ao dia', dias: null, quantidade: 1 }]);
    expect(envio.request.body.retorno).toEqual({ local: 'POSTO', unidadeSaudeId: 3, ate: hoje(), recado: null });
    expect(envio.request.body.alta).toBeUndefined();
    envio.flush(null);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta/1/receita').flush({
      paciente: 'Maria da Silva', nascimento: '1959-01-01', endereco: null, orientacoes: 'Repouso',
      receita: { emitidaEm: '2026-12-24T10:00:00', validaAte: '2027-01-23', prescritor: 'Dra. Teste', registroPrescritor: null, itens: envio.request.body.receita },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Retirar na farmácia até 23/01/2027');
    expect(fixture.nativeElement.textContent).toContain('O CRM não está no cadastro');
    TestBed.tick();
    expect(imprimir).toHaveBeenCalled();
    fixture.destroy();
  });

  it('sem retorno e sem receita, só dá alta', () => {
    const { fixture, tela, alta } = abrirAlta();
    alta.escolherVolta('NAO');
    expect(tela.valido()).toBe(true);
    tela.concluir();
    const envio = http.expectOne((r) => r.method === 'PUT');
    expect(envio.request.body).toMatchObject({ receita: [], retorno: null, transferencia: null });
    envio.flush(null);
    expect(fixture.componentInstance.imprimindo).toBeNull();
    fixture.destroy();
  });

  it('posto vê quem não voltou e remarca', () => {
    const fixture = TestBed.createComponent(RetornoComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/retornos/POSTO').flush(pagina([RETORNO]));
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('Não voltou');
    expect(texto).toContain('Retirou 1 de 2 medicamentos');
    expect(texto).toContain('(43) 99999-0000');

    fixture.nativeElement.querySelector('tbody .btn-outline-primary').click();
    fixture.detectChanges();
    const janela: RegistrarRetornoComponent = fixture.debugElement.query(By.directive(RegistrarRetornoComponent)).componentInstance;
    janela.resultado = 'REMARCADO';
    expect(janela.valido()).toBe(false);
    janela.novaData = hoje();
    janela.registrar();
    const envio = http.expectOne('/api/retornos/POSTO/4/registro');
    expect(envio.request.body).toEqual({ resultado: 'REMARCADO', novaData: hoje(), observacao: null });
    envio.flush(null);
    http.expectOne((r) => r.url === '/api/retornos/POSTO').flush(pagina([]));
    fixture.destroy();
  });
});
