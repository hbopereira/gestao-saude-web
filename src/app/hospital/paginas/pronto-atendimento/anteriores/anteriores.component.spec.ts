import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { AtendimentoAnterior } from '../../../model/atendimento';
import { AnterioresComponent } from './anteriores.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const ANTERIOR: AtendimentoAnterior = {
  id: 7, pacienteId: 1, pacienteNome: 'Maria da Silva', status: 'FINALIZADO', conduta: 'ALTA', destino: null, chegadaEm: '2026-12-08T09:00:00', encerradoEm: '2026-12-08T11:00:00', queixa: 'Tosse',
  diagnostico: 'Pneumonia', motivoDesistencia: null, medico: 'Dra. Ana', digitadoPor: null, digitadoEm: null, comReceita: true, internacaoId: null, exames: 1, arquivos: 1,
};
const FICHA = {
  id: 7, senha: 'A001', status: 'FINALIZADO', chegadaEm: ANTERIOR.chegadaEm, queixa: 'Tosse', risco: 'AMARELO', pressaoSistolica: 120, pressaoDiastolica: 80,
  batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null, peso: null, acidenteTrabalho: null,
  paciente: { nome: 'Maria da Silva', dataNascimento: '1980-01-01', alergias: 'dipirona' }, avaliacao: 'Pulmão com ruído', diagnostico: 'Pneumonia', cid: 'J189',
  orientacoes: null, conduta: 'ALTA', transferenciaDestino: null, pedidoAmbulanciaId: null,
};
const EXAME = {
  id: 3, atendimentoId: 7, senha: 'A001', pacienteNome: 'Maria da Silva', setor: null, leito: null, nome: 'Raio-X', motivo: null, urgente: false, status: 'PRONTO',
  pedidoEm: '2026-12-08T09:30:00', pedidoPor: 'Dra. Ana', fazerAte: null, ondeFazer: null, feitoEm: null, prontoEm: '2026-12-08T10:00:00', resultado: 'Mancha no pulmão',
  resultadoPorId: 2, resultadoPor: 'Enf. Rui', motivoEncerrado: null, anexos: 1,
};

describe('AnterioresComponent', () => {
  let http: HttpTestingController;
  let perfis: string[];
  let fixture: ComponentFixture<AnterioresComponent>;
  let tela: HTMLElement;

  beforeEach(() => {
    perfis = ['MEDICO'];
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(window, 'print').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: (p: string[]) => p.some((x) => perfis.includes(x)) } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const desenhar = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const criar = () => {
    fixture = TestBed.createComponent(AnterioresComponent);
    tela = fixture.nativeElement;
    desenhar();
  };
  const lista = () => http.expectOne((r) => r.url === '/api/pronto-atendimento/anteriores');

  // Escolhe a paciente e abre o atendimento, com o exame e o arquivo
  const abrir = () => {
    criar();
    fixture.componentInstance.pacienteId = 1;
    fixture.componentInstance.pesquisar();
    lista().flush(pagina([ANTERIOR]));
    desenhar();
    http.match((r) => r.url.includes('/pacientes/resumos')).forEach((r) => r.flush({ id: 1, nome: 'Maria da Silva', cpf: null, cns: null }));
    tela.querySelector<HTMLButtonElement>('[aria-label="Abrir o atendimento de 08/12/2026"]')!.click();
    desenhar();
    http.expectOne('/api/pronto-atendimento/7/ficha').flush(FICHA);
    desenhar();
    const exames = http.expectOne((r) => r.url === '/api/exames');
    expect(exames.request.params.get('atendimentoId')).toBe('7');
    exames.flush(pagina([EXAME]));
    http.expectOne((r) => r.url === '/api/medicacoes' && r.params.get('atendimentoId') === '7').flush(pagina([]));
  };

  it('só consulta depois de escolher o paciente, e com o período certo', () => {
    criar();
    http.expectNone((r) => r.url.endsWith('/anteriores'));
    expect(tela.textContent).toContain('Escolha o paciente');
    const c = fixture.componentInstance;
    c.pacienteId = 1;
    c.inicio = '2026-12-01';
    c.fim = '2026-12-10';
    c.pesquisar();
    const pedido = lista();
    expect(pedido.request.params.get('pacienteId')).toBe('1');
    expect(pedido.request.params.get('inicio')).toBe('2026-12-01');
    expect(pedido.request.params.get('fim')).toBe('2026-12-10');
    pedido.flush(pagina([ANTERIOR]));
    c.fim = '2026-11-01';
    c.pesquisar();
    expect(c.lista.itens).toEqual([]);
    c.pacienteId = null;
    desenhar();
    expect(tela.textContent).toContain('A data inicial está depois da final');
  });

  it('sem paciente, mostra todos do período, com o nome de cada um', () => {
    criar();
    const c = fixture.componentInstance;
    // Só uma data, ou o ano ainda pela metade: não consulta
    c.inicio = '2026-12-01';
    c.pesquisar();
    c.fim = '0002-12-10';
    c.pesquisar();
    c.inicio = '0002-12-01';
    c.pesquisar();
    http.expectNone((r) => r.url.endsWith('/anteriores'));
    c.inicio = '2026-12-01';
    c.fim = '2026-12-10';
    c.pesquisar();
    const pedido = lista();
    expect(pedido.request.params.has('pacienteId')).toBe(false);
    pedido.flush(pagina([ANTERIOR, { ...ANTERIOR, id: 8, pacienteId: 2, pacienteNome: 'João Souza' }]));
    desenhar();
    const linhas = [...tela.querySelectorAll('tbody tr')].map((l) => l.textContent!);
    expect(linhas[0]).toContain('Maria da Silva');
    expect(linhas[1]).toContain('João Souza');
    expect(tela.querySelector('[aria-label="Abrir o atendimento de João Souza em 08/12/2026"]')).not.toBeNull();
  });

  it('o médico vê o atendimento, abre o arquivo do exame e imprime de novo, sem mudar nada', () => {
    abrir();
    http.expectOne((r) => r.url === '/api/documentos').flush(pagina([
      { id: 5, tipo: 'ATESTADO', emitidoEm: '2026-12-08T11:00:00', emissorId: 2, emissor: 'Dra. Ana', dias: 2, especialidade: null, anuladoEm: null, motivoAnulacao: null },
    ]));
    desenhar();
    expect(tela.textContent).toContain('Pulmão com ruído');
    expect(tela.textContent).toContain('Pressão 120/80');
    expect(tela.textContent).toContain('Mancha no pulmão');
    expect(tela.textContent).toContain('Receita');
    for (const acao of ['Anular', 'Cancelar', 'Marcar', 'Informar']) {
      expect(tela.querySelector(`[aria-label^="${acao}"]`)).toBeNull();
    }
    expect(tela.querySelector('[aria-label^="Imprimir Atestado"]')).not.toBeNull();

    tela.querySelector<HTMLButtonElement>('[aria-label^="Arquivos de Raio-X"]')!.click();
    desenhar();
    http.expectOne('/api/exames/3/anexos').flush([
      { id: 9, nome: 'torax.pdf', tamanho: 1000, enviadoEm: '2026-12-08T10:00:00', enviadoPorId: 2, enviadoPor: 'Enf. Rui', anuladoEm: null, motivoAnulacao: null }]);
    desenhar();
    expect(document.querySelector('[aria-label="Abrir torax.pdf"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="Anular torax.pdf"]')).toBeNull();
    expect(document.querySelector('#arquivoExame')).toBeNull();
  });

  it('marca o que foi atendido no papel, com quem digitou e quando', () => {
    criar();
    fixture.componentInstance.pacienteId = 1;
    fixture.componentInstance.pesquisar();
    lista().flush(pagina([ANTERIOR, { ...ANTERIOR, id: 8, digitadoPor: 'Enf. Rui', digitadoEm: '2026-12-08T14:30:00' },
      { ...ANTERIOR, id: 9, digitadoPor: 'Enf. Rui' }]));
    desenhar();
    http.match((r) => r.url.includes('/pacientes/resumos')).forEach((r) => r.flush({ id: 1, nome: 'Maria da Silva', cpf: null, cns: null }));
    const linhas = [...tela.querySelectorAll('tbody tr')].map((l) => l.textContent!);
    expect(linhas[0]).not.toContain('No papel');
    expect(linhas[1]).toContain('No papel');
    expect(linhas[1]).toContain('Digitado por Enf. Rui em 08/12/2026 14:30');
    expect(linhas[2]).toContain('Digitado por Enf. Rui');
    expect(linhas[2]).not.toContain('Rui em');
  });

  it('o atendimento aberto não fica consultando a API', () => {
    vi.useFakeTimers();
    try {
      abrir();
      http.match(() => true);
      vi.advanceTimersByTime(120_000);
      http.expectNone(() => true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a enfermagem vê os exames, mas não a receita nem os documentos', () => {
    perfis = ['ENFERMAGEM'];
    abrir();
    desenhar();
    expect(tela.textContent).toContain('Mancha no pulmão');
    http.expectNone((r) => r.url === '/api/documentos');
    expect(tela.textContent).not.toContain('Receita');

    // Ao voltar, a busca continua
    Array.from(tela.querySelectorAll('button')).find((b) => b.textContent!.includes('Histórico clínico'))!.click();
    desenhar();
    expect(tela.querySelector('[aria-label^="Abrir o atendimento"]')).not.toBeNull();
  });
});
