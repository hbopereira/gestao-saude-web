import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { SairSemSalvarService } from '../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { ItemFila } from '../../../model/atendimento';
import { EscolherLoteComponent } from '../../medicacao/components/escolher-lote/escolher-lote.component';
import { DigitarFichaComponent } from '../components/digitar-ficha/digitar-ficha.component';
import { ExamesFichaComponent } from '../components/exames-ficha/exames-ficha.component';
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
  const responderTipos = () => http.match((r) => r.url === '/api/tipos-exame/resumos').filter((r) => !r.cancelled)
    .forEach((r) => r.flush(pagina([{ id: 1, nome: 'Hemograma' }])));
  // O envio dos arquivos espera cada resposta
  const esperar = () => new Promise((pronto) => setTimeout(pronto));
  const digitar = (dados: object = {}, pendentes: object[] = []): DigitarFichaComponent => {
    tela.querySelector<HTMLButtonElement>('tbody .btn-primary')!.click();
    desenhar();
    http.expectOne('/api/pronto-atendimento/1/ficha').flush(ficha(dados));
    desenhar();
    responderTipos();
    const anteriores = http.expectOne((r) => r.url === '/api/exames');
    expect(anteriores.request.params.get('anterioresA')).toBe('1');
    expect(anteriores.request.params.get('status')).toBe('PEDIDO,FEITO');
    anteriores.flush(pagina(pendentes));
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

  it('começa os sinais com a data e a hora do sistema', () => {
    responderFila([item({})]);
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 31, 14, 5) });
    const digitando = digitar();
    vi.useRealTimers();
    expect([digitando.diaClassificado, digitando.horaClassificado]).toEqual(['2026-12-31', '14:05']);
    // O que o sistema preencheu não conta como digitado
    expect(TestBed.inject(SairSemSalvarService).temAlteracao()).toBe(false);
    // Já salvos, continua a hora deles
    digitando.ficha!.classificadoEm = '2026-12-30T22:50:00';
    digitando.corrigirSinais();
    expect([digitando.diaClassificado, digitando.horaClassificado]).toEqual(['2026-12-30', '22:50']);
  });

  it('salva só os sinais, na hora que está na ficha', () => {
    responderFila([item({})]);
    const digitando = digitar();
    expect(tela.textContent).toContain('Alergias: dipirona');
    expect(TestBed.inject(SairSemSalvarService).temAlteracao()).toBe(false);
    digitando.classificacao!.risco = 'AMARELO';
    expect(TestBed.inject(SairSemSalvarService).temAlteracao()).toBe(true);
    expect(digitando.classificacaoCompleta()).toBe(true);
    digitando.diaClassificado = ontem().slice(0, 10);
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

  it('digita tudo de uma vez, com o medicamento saindo do lote', async () => {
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
    http.expectOne('/api/pronto-atendimento/1/papel').flush([]);
    await esperar();
    desenhar();
    responderFila([]);
  });

  it('registra sem cor quem foi direto ao médico', async () => {
    responderFila([item({})]);
    const digitando = digitar();
    medico(digitando);
    digitando.classificacao!.risco = 'VERDE';
    tela.querySelector<HTMLInputElement>('#diretoAoMedico')!.click();
    desenhar();
    expect(TestBed.inject(SairSemSalvarService).temAlteracao()).toBe(true);
    // Sem a cor, a hora nem o salvar só os sinais; a queixa e a alergia continuam
    expect(tela.textContent).not.toContain('Classificação escolhida pela enfermagem');
    expect(tela.textContent).not.toContain('Salvar só os sinais');
    expect(tela.querySelector('#horaClassificado')).toBeNull();
    expect(tela.querySelector('#alergias')).not.toBeNull();
    digitando.classificacao!.queixa = ' ';
    expect(digitando.falta()).toBe('Falta a queixa.');
    digitando.classificacao!.queixa = 'Corte na mão';
    expect(digitando.falta()).toBe('');
    digitando.salvar();
    const envio = http.expectOne('/api/pronto-atendimento/1/papel');
    expect(envio.request.body).toMatchObject({ diretoAoMedico: true, classificacao: { queixa: 'Corte na mão', risco: null, classificadoEm: null } });
    envio.flush([]);
    await esperar();
    desenhar();
    responderFila([]);
  });

  it('mostra o exame pendente de outro atendimento, para informar o resultado nele', () => {
    responderFila([item({ risco: 'VERDE' })]);
    const titulo = 'Exames pendentes de atendimentos anteriores';
    const bloco = () => [...tela.querySelectorAll('h6')].find((h) => h.textContent === titulo)!.parentElement!;
    const digitando = digitar({ risco: 'VERDE' }, [{
      id: 30, atendimentoId: 8, nome: 'Tomografia', pacienteNome: 'Maria da Silva', status: 'PEDIDO', pedidoEm: ontem(), pedidoPor: 'Dra. Ana',
      fazerAte: '2099-01-01', ondeFazer: 'Ivaiporã', anexos: 0,
    }]);
    expect(bloco().hidden).toBe(false);
    expect(bloco().textContent).toContain('Para depois da alta, em Ivaiporã');
    // Não é da ficha: não impede registrar
    medico(digitando);
    expect(digitando.falta()).toBe('');
    bloco().querySelector<HTMLButtonElement>('[aria-label^="Informar o resultado de Tomografia"]')!.click();
    desenhar();
    http.expectOne('/api/exames/30/anexos').flush([]);
    expect(tela.textContent).toContain('Resultado do exame');
  });

  it('copia os exames e envia os arquivos depois de registrar', async () => {
    responderFila([item({ risco: 'VERDE' })]);
    const digitando = digitar({ risco: 'VERDE' });
    medico(digitando);
    const exames: ExamesFichaComponent = fixture.debugElement.query(By.directive(ExamesFichaComponent)).componentInstance;
    const incluir = (dados: Partial<ExamesFichaComponent>) => {
      Object.assign(exames, dados);
      desenhar();
      expect(digitando.falta()).toContain('exame');
      exames.adicionar();
      responderTipos();
    };
    // Vale o nome da lista
    incluir({ nome: 'hemograma', situacao: 'RESULTADO', resultado: ' Normal ' });
    exames.nome = 'Raio-X';
    exames.situacao = 'RESULTADO';
    desenhar();
    expect(exames.valido()).toBe(false);
    await exames.escolherArquivos([new File(['x'], 'planilha.xlsx', { type: 'application/zip' })]);
    expect(exames.erro).toContain('escolha um PDF ou uma foto');
    await exames.escolherArquivos([new File(['%PDF-'], 'laudo.pdf', { type: 'application/pdf' })]);
    incluir({});
    incluir({ nome: 'Urina', situacao: 'RESULTADO', arquivos: [new File(['%PDF-'], 'urina.pdf', { type: 'application/pdf' })] });
    incluir({ nome: 'Tomografia', situacao: 'DEPOIS', ondeFazer: 'Ivaiporã' });
    desenhar();
    expect(tela.textContent).toContain('Com resultado, 1 arquivo');
    expect(tela.textContent).toContain('Para fazer depois da alta, em Ivaiporã');

    expect(digitando.falta()).toBe('');
    digitando.salvar();
    const envio = http.expectOne('/api/pronto-atendimento/1/papel');
    expect(envio.request.body.exames).toEqual([
      { nome: 'Hemograma', resultado: 'Normal', comArquivo: false, depoisDaAlta: false, ondeFazer: null },
      { nome: 'Raio-X', resultado: null, comArquivo: true, depoisDaAlta: false, ondeFazer: null },
      { nome: 'Urina', resultado: null, comArquivo: true, depoisDaAlta: false, ondeFazer: null },
      { nome: 'Tomografia', resultado: null, comArquivo: false, depoisDaAlta: true, ondeFazer: 'Ivaiporã' },
    ]);
    envio.flush([10, 11, 12, 13]);
    expect(TestBed.inject(SairSemSalvarService).temAlteracao()).toBe(true);
    http.expectOne('/api/exames/11/anexos').flush(null);
    await esperar();
    const resultado = http.expectOne('/api/exames/11/resultado');
    expect(resultado.request.body).toEqual({ resultado: '', prontoEm: `${ontem().slice(0, 10)}T23:10` });
    resultado.flush(null);
    await esperar();
    // Um arquivo que falha não segura os outros nem o atendimento
    http.expectOne('/api/exames/12/anexos').flush(null, { status: 500, statusText: 'x' });
    await esperar();
    desenhar();
    const mensagens = TestBed.inject(ToastService).mensagens();
    expect(mensagens.find((m) => m.erro)!.texto).toContain('não foi enviado: Urina.');
    responderFila([]);
  });
});
