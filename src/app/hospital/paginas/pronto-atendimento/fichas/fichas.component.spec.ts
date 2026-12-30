import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { SairSemSalvarService } from '../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ItemFila } from '../../../model/atendimento';
import { EscolherLoteComponent } from '../../medicacao/components/escolher-lote/escolher-lote.component';
import { DigitarFichaComponent } from '../components/digitar-ficha/digitar-ficha.component';
import { PrescricaoComponent } from '../components/prescricao/prescricao.component';
import { FichasComponent } from './fichas.component';

describe('FichasComponent', () => {
  const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
  const ontem = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 22, 40).toLocaleString('sv-SE').replace(' ', 'T');
  };
  const item = (dados: Partial<ItemFila>): ItemFila => ({
    id: 1, senha: 'A001', pacienteId: 9, pacienteNome: 'Maria da Silva', status: 'AGUARDANDO_CLASSIFICACAO', risco: null, queixa: 'Febre',
    chegadaEm: ontem(), medicoId: null, medicoNome: null, chamadoEm: null, exames: 0, examesProntos: 0, ambulancia: null, noPapel: true, ...dados,
  });
  const ficha = (dados: object = {}) => ({
    id: 1, senha: 'A001', status: 'AGUARDANDO_CLASSIFICACAO', chegadaEm: ontem(), queixa: 'Febre', risco: null, classificadoEm: null,
    paciente: { nome: 'Maria da Silva', dataNascimento: '1959-01-01', alergias: 'dipirona' }, peso: null, acidenteTrabalho: null,
    pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null, ...dados,
  });
  const DIPIRONA = { id: 7, nome: 'Dipirona 500 mg/ml', saldo: 20, controlado: false };

  let http: HttpTestingController;
  let fixture: ComponentFixture<FichasComponent>;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FichasComponent);
    tela = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    http.verify();
  });

  const desenhar = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const responderFila = (itens: ItemFila[]) => {
    http.match('/api/prazos-risco').forEach((r) => r.flush([]));
    const fila = http.expectOne((r) => r.url === '/api/pronto-atendimento');
    expect(fila.request.params.get('noPapel')).toBe('true');
    fila.flush(pagina(itens));
    desenhar();
  };
  const digitar = (dados: object = {}): DigitarFichaComponent => {
    tela.querySelector<HTMLButtonElement>('tbody .btn-primary')!.click();
    desenhar();
    http.expectOne('/api/pronto-atendimento/1/ficha').flush(ficha(dados));
    desenhar();
    return fixture.debugElement.query(By.directive(DigitarFichaComponent)).componentInstance;
  };
  const medico = (digitando: DigitarFichaComponent) => {
    digitando.medicoId = 5;
    digitando.hora = '23:10';
    digitando.diagnostico = 'Gripe';
    digitando.conduta = 'ALTA';
  };

  it('mostra o que falta em cada ficha e destaca a de outro dia', () => {
    const agora = new Date().toLocaleString('sv-SE').replace(' ', 'T');
    responderFila([item({}), item({ id: 2, risco: 'VERDE', status: 'AGUARDANDO_MEDICO', chegadaEm: agora })]);
    const linhas = [...tela.querySelectorAll('tbody tr')];
    expect(linhas[0].textContent).toContain('Sinais e parte do médico');
    expect(linhas[0].querySelector('.text-bg-danger')!.textContent).toBe('Ontem, 22:40');
    expect(linhas[1].textContent).toContain('Falta a parte do médico');
    expect(linhas[1].querySelector('.text-bg-danger')).toBeNull();
    // Quem já tem os sinais vai direto para a fila do médico
    expect(linhas[0].textContent).toContain('Passar para classificação');
    expect(linhas[1].textContent).toContain('Passar para o médico');
    expect(tela.querySelector('app-paginacao')!.textContent).toContain('Total de fichas: 2');
    expect(tela.querySelector('app-paginacao')!.textContent).toContain('Página 1 de 1');
  });

  it('passa para o sistema quando troca o plantão', () => {
    responderFila([item({ risco: 'VERDE' })]);
    tela.querySelector<HTMLButtonElement>('tbody .btn-outline-primary')!.click();
    http.expectOne('/api/pronto-atendimento/1/passar-para-sistema').flush(null);
    responderFila([]);
    expect(tela.textContent).toContain('Nenhuma ficha para digitar');
  });

  it('salva só os sinais, na hora que está na ficha', () => {
    responderFila([item({})]);
    const digitando = digitar();
    expect(tela.textContent).toContain('Alergias: dipirona');
    expect(TestBed.inject(SairSemSalvarService).temAlteracao()).toBe(false);
    digitando.classificacao!.risco = 'AMARELO';
    expect(TestBed.inject(SairSemSalvarService).temAlteracao()).toBe(true);
    expect(digitando.classificacaoCompleta()).toBe(false);
    digitando.horaClassificado = '22:50';
    digitando.salvarSinais();
    const envio = http.expectOne('/api/pronto-atendimento/1/classificacao');
    expect(envio.request.body).toMatchObject({ risco: 'AMARELO', classificadoEm: `${ontem().slice(0, 10)}T22:50` });
    envio.flush(null);
    desenhar();
    responderFila([]);
  });

  it('salva os sinais e imprime a ficha com eles, para levar ao médico', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    responderFila([item({})]);
    const digitando = digitar();
    digitando.classificacao!.risco = 'AMARELO';
    digitando.horaClassificado = '22:50';
    desenhar();
    [...tela.querySelectorAll('button')].find((b) => b.textContent!.includes('imprimir ficha'))!.click();
    http.expectOne('/api/pronto-atendimento/1/classificacao').flush(null);
    desenhar();
    responderFila([item({ risco: 'AMARELO' })]);
    const impressa = {
      ...ficha({ risco: 'AMARELO', temperatura: 38.2, peso: 62.5, acidenteTrabalho: false }), nome: 'Maria da Silva', cns: null, dataNascimento: '1959-01-01',
      nomeMae: 'Ana', endereco: null, telefone: null, municipio: null, uf: null, alergias: 'dipirona', classificadoPor: 'Enfermeira',
    };
    http.expectOne('/api/pronto-atendimento/1/ficha-impressa').flush(impressa);
    desenhar();
    TestBed.tick();
    const texto = tela.querySelector('.ficha')!.textContent!;
    expect(texto).toContain('38,2 °C');
    expect(texto).toContain('X3. Urgente');
    expect(texto).toContain('XNão');
    // O que não foi medido fica para anotar à mão; maior de idade não leva o nome da mãe
    expect(texto).toContain('____ irpm');
    expect(texto).not.toContain('Ana');
    expect(print).toHaveBeenCalledTimes(1);

    // Volta para a lista, de onde também imprime
    [...tela.querySelectorAll('button')].find((b) => b.textContent!.includes('Voltar'))!.click();
    desenhar();
    tela.querySelector<HTMLButtonElement>('[aria-label="Imprimir a ficha de Maria da Silva"]')!.click();
    desenhar();
    http.expectOne('/api/pronto-atendimento/1/ficha-impressa').flush(impressa);
    desenhar();
    print.mockRestore();
  });

  it('salvar os sinais não perde o que já foi digitado do médico', () => {
    responderFila([item({})]);
    const digitando = digitar();
    digitando.classificacao!.risco = 'AMARELO';
    digitando.horaClassificado = '22:50';
    medico(digitando);
    digitando.salvarSinais();
    http.expectOne('/api/pronto-atendimento/1/classificacao').flush(null);
    http.expectOne('/api/pronto-atendimento/1/ficha').flush(ficha({ risco: 'AMARELO', classificadoEm: `${ontem().slice(0, 10)}T22:50:00`, temperatura: 38.2 }));
    desenhar();
    expect(digitando.diagnostico).toBe('Gripe');
    expect(digitando.classificacao).toBeNull();
    expect(tela.textContent).toContain('Amarelo');
    expect(tela.textContent).toContain('Temperatura 38.2');
    expect(digitando.falta()).toBe('');
  });

  it('digita tudo de uma vez, com o medicamento saindo do lote', () => {
    responderFila([item({})]);
    const digitando = digitar();
    digitando.classificacao!.risco = 'AMARELO';
    digitando.horaClassificado = '22:50';
    medico(digitando);
    digitando.conduta = 'TRANSFERENCIA';
    expect(digitando.falta()).toContain('transferência');
    digitando.conduta = 'ALTA';

    const prescricao: PrescricaoComponent = fixture.debugElement.query(By.directive(PrescricaoComponent)).componentInstance;
    prescricao.buscar('dip', 0).subscribe();
    http.expectOne((r) => r.url === '/api/medicacoes/medicamentos').flush(pagina([DIPIRONA]));
    prescricao.produtoId = 7;
    prescricao.dose = '1 ampola';
    prescricao.via = 'INTRAVENOSA';
    desenhar();
    http.expectOne('/api/medicacoes/produtos/7/locais').flush([{ id: 2, nome: 'Postinho', saldo: 20, aplica: true, padrao: true }]);
    http.expectOne((r) => r.url === '/api/medicacoes/produtos/7/lotes').flush(pagina([{ id: 3, numero: 'L1', validade: '2027-01-01', quantidade: 20 }]));
    expect(digitando.falta()).toContain('medicamento');
    const lote: EscolherLoteComponent = fixture.debugElement.query(By.directive(EscolherLoteComponent)).componentInstance;
    lote.quantidade = 21;
    expect(prescricao.valido()).toBe(false);
    lote.quantidade = 2;
    prescricao.adicionar();
    desenhar();
    expect(tela.textContent).toContain('Lote L1, quantidade 2');

    digitando.salvar();
    const envio = http.expectOne('/api/pronto-atendimento/1/papel');
    expect(envio.request.body).toMatchObject({
      medicoId: 5, atendidoEm: `${ontem().slice(0, 10)}T23:10`, conduta: 'ALTA', classificacao: { risco: 'AMARELO' },
      medicamentos: [{ produtoId: 7, dose: '1 ampola', via: 'INTRAVENOSA', loteId: 3, quantidade: 2 }],
    });
    // O erro de um sinal aparece no campo dele
    envio.flush({ detail: 'x', campos: { 'classificacao.temperatura': 'inválida' } }, { status: 400, statusText: 'x' });
    expect(digitando.campos['temperatura']).toBe('inválida');
    digitando.salvar();
    http.expectOne('/api/pronto-atendimento/1/papel').flush(null);
    desenhar();
    responderFila([]);
  });
});
