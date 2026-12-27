import { Type } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { textoTamanho } from '../../../util/arquivos';
import { AnexoExame, Exame } from '../../model/exame';
import { InternadoVisita, Visita } from '../../model/visita';
import { avisosEntrada, direitoAcompanhante } from '../../util/visita';
import { RegrasVisitaComponent } from '../configuracao-hospital/components/regras-visita/regras-visita.component';
import { AnexosExameComponent } from '../exame/components/anexos-exame/anexos-exame.component';
import { InformarResultadoComponent } from '../exame/components/informar-resultado/informar-resultado.component';
import { LiquidosComponent } from '../internacao/components/liquidos/liquidos.component';
import { RegistrarLiquidoComponent } from '../internacao/components/registrar-liquido/registrar-liquido.component';
import { RegistrarEntradaComponent } from './components/registrar-entrada/registrar-entrada.component';
import { VisitaComponent } from './visita.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const EXAME: Exame = {
  id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria', setor: null, leito: null, nome: 'Hemograma', motivo: null, urgente: false,
  status: 'FEITO', pedidoEm: '2026-12-24T08:00:00', pedidoPor: 'Dra. Ana', fazerAte: null, ondeFazer: null, feitoEm: null, prontoEm: null, resultado: null, resultadoPorId: null,
  resultadoPor: null, motivoEncerrado: null, anexos: 0,
};
const ANEXO: AnexoExame = {
  id: 3, nome: 'laudo.pdf', tamanho: 2_500_000, enviadoEm: '2026-12-24T09:00:00', enviadoPorId: 2, enviadoPor: 'Enf. Rita', anuladoEm: null, motivoAnulacao: null,
};
const INTERNADO: InternadoVisita = {
  id: 5, pacienteNome: 'Maria', nascimento: '1950-01-01', setor: 'Enfermaria', leito: 'Leito 2', aviso: 'Só com máscara', acompanhantes: 1, visitantes: 2,
};
const JOAO: Visita = {
  id: 9, tipo: 'ACOMPANHANTE', nome: 'João', documento: '123', parentesco: 'Filho', pacienteNome: 'Maria', setor: 'Enfermaria', leito: 'Leito 2',
  entradaEm: '2026-12-24T09:00:00', saidaEm: null,
};
const BALANCO = { dia: '2026-12-24', inicio: '2026-12-24T07:00:00', fim: '2026-12-25T07:00:00', entrou: 700, saiu: 900, saldo: -200 };
const LIQUIDO = { id: 4, tipo: 'URINA', quantidade: 900, medidoEm: '2026-12-24T10:00:00', observacao: null, autorId: 2, autor: 'Enf. Rita', anuladoEm: null, motivoAnulacao: null };

describe('Anexos, líquidos e visitas', () => {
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

  it('com arquivo, o texto do resultado é opcional', () => {
    const fixture = criar(InformarResultadoComponent, { exame: EXAME });
    responder('/api/exames/7/anexos', [{ ...ANEXO, anuladoEm: '2026-12-24T09:05:00' }]);
    const janela = fixture.componentInstance;
    expect(janela.valido()).toBe(false);
    fixture.debugElement.query(By.directive(AnexosExameComponent)).componentInstance.carregar();
    responder('/api/exames/7/anexos', [ANEXO]);
    desenhar(fixture);
    expect(janela.valido()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('laudo.pdf');
    fixture.destroy();
  });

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

  it('mostra o saldo do dia, volta um dia e anula', () => {
    const fixture = criar(LiquidosComponent, { internacaoId: 5, paciente: 'Leito 2, Maria' });
    responder('/api/internacoes/5/liquidos/balanco', BALANCO);
    responder('/api/internacoes/5/liquidos', pagina([LIQUIDO]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('-200 ml');
    expect(tela.textContent).toContain('Saiu 900 ml, urina');
    expect(tela.querySelector<HTMLButtonElement>('[aria-label="Próximo dia"]')!.disabled).toBe(true);

    tela.querySelector<HTMLButtonElement>('[aria-label="Dia anterior"]')!.click();
    const anterior = http.expectOne((r) => r.url === '/api/internacoes/5/liquidos/balanco');
    expect(anterior.request.params.get('dia')).toBe('2026-12-23');
    anterior.flush({ ...BALANCO, dia: '2026-12-23' });
    const lista = http.expectOne((r) => r.url === '/api/internacoes/5/liquidos');
    expect(lista.request.params.get('dia')).toBe('2026-12-23');
    lista.flush(pagina([LIQUIDO]));
    desenhar(fixture);
    expect(tela.querySelector<HTMLButtonElement>('[aria-label="Próximo dia"]')!.disabled).toBe(false);

    tela.querySelector<HTMLButtonElement>('[aria-label^="Anular 900"]')!.click();
    fixture.componentInstance.anular('Engano');
    responder('/api/internacoes/liquidos/4/anulacao', null);
    responder('/api/internacoes/5/liquidos/balanco', { ...BALANCO, dia: '2026-12-23' });
    responder('/api/internacoes/5/liquidos', pagina([]));
    fixture.destroy();
  });

  it('registra o líquido só com tipo e quantidade certos', () => {
    const fixture = criar(RegistrarLiquidoComponent, { internacaoId: 5, paciente: 'Maria' });
    const c = fixture.componentInstance;
    c.quantidade = 300;
    expect(c.valido()).toBe(false);
    c.tipo = 'SORO';
    expect(c.valido()).toBe(true);
    c.quantidade = 5001;
    expect(c.valido()).toBe(false);
    c.quantidade = 300;
    c.medidoEm = '2026-12-24T10:00';
    c.salvar();
    const envio = http.expectOne('/api/internacoes/5/liquidos');
    expect(envio.request.body).toEqual({ tipo: 'SORO', quantidade: 300, medidoEm: '2026-12-24T10:00', observacao: null });
    envio.flush(null);
    fixture.destroy();
  });

  it('recepção vê o aviso, registra a entrada e a saída', () => {
    perfis = ['RECEPCAO'];
    const fixture = criar(VisitaComponent);
    responder('/api/visitas/regras', { inicio: '14:00:00', fim: '16:00:00', visitantes: 2 });
    responder('/api/visitas/presentes', pagina([JOAO]));
    responder('/api/visitas/internados', pagina([INTERNADO]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('das 14:00 às 16:00');
    expect(tela.textContent).toContain('Só com máscara');
    expect(tela.textContent).toContain('1 acompanhante, 2 visitas');
    expect(tela.textContent).toContain('Tem direito a acompanhante');
    expect(tela.textContent).toContain('No hospital agora (1)');
    expect(tela.querySelector('[aria-label^="Aviso para a recepção"]')).toBeNull();

    tela.querySelector<HTMLButtonElement>('[aria-label^="Registrar entrada"]')!.click();
    desenhar(fixture);
    const janela: RegistrarEntradaComponent = fixture.debugElement.query(By.directive(RegistrarEntradaComponent)).componentInstance;
    expect(tela.textContent).toContain('O limite é 2');
    expect(janela.valido()).toBe(false);
    janela.nome = ' Ana ';
    janela.documento = '111';
    janela.salvar();
    const envio = http.expectOne('/api/visitas');
    expect(envio.request.body).toEqual({ internacaoId: 5, tipo: 'VISITA', nome: 'Ana', documento: '111', parentesco: null });
    envio.flush(null);
    responder('/api/visitas/presentes', pagina([JOAO]));
    responder('/api/visitas/internados', pagina([INTERNADO]));

    fixture.componentInstance.mudarAba('presentes');
    responder('/api/visitas/presentes', pagina([JOAO]));
    desenhar(fixture);
    tela.querySelector<HTMLButtonElement>('[aria-label="Registrar a saída de João"]')!.click();
    responder('/api/visitas/9/saida', null);
    responder('/api/visitas/presentes', pagina([]));
    desenhar(fixture);
    expect(tela.textContent).toContain('Ninguém com os pacientes agora');
    fixture.destroy();
  });

  it('avisa fora do horário, no limite e com outro acompanhante', () => {
    const regras = { inicio: '14:00:00', fim: '16:00:00', visitantes: 2 };
    const livre = { ...INTERNADO, acompanhantes: 0, visitantes: 1 };
    const as15 = new Date(2026, 11, 24, 15, 0);
    expect(avisosEntrada('VISITA', livre, regras, as15)).toEqual([]);
    expect(avisosEntrada('VISITA', livre, regras, new Date(2026, 11, 24, 16, 1))).toHaveLength(1);
    expect(avisosEntrada('VISITA', INTERNADO, regras, new Date(2026, 11, 24, 9, 0))).toHaveLength(2);
    expect(avisosEntrada('VISITA', livre, { inicio: null, fim: null, visitantes: 2 }, new Date(2026, 11, 24, 3, 0))).toEqual([]);
    expect(avisosEntrada('ACOMPANHANTE', livre, regras, new Date(2026, 11, 24, 3, 0))).toEqual([]);
    expect(avisosEntrada('ACOMPANHANTE', INTERNADO, regras, as15)).toHaveLength(1);
  });

  it('direito a acompanhante: menor de 18 e a partir de 60', () => {
    const agora = new Date(2026, 11, 24);
    expect(direitoAcompanhante('2008-12-25', agora)).toBe(true);
    expect(direitoAcompanhante('2008-12-24', agora)).toBe(false);
    expect(direitoAcompanhante('1966-12-25', agora)).toBe(false);
    expect(direitoAcompanhante('1966-12-24', agora)).toBe(true);
  });

  it('administrador define ou apaga o horário das visitas', () => {
    const fixture = criar(RegrasVisitaComponent);
    responder('/api/visitas/regras', { inicio: null, fim: null, visitantes: 2 });
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(true);
    c.inicio = '16:00';
    expect(c.valido()).toBe(false);
    c.fim = '14:00';
    expect(c.valido()).toBe(false);
    c.inicio = '13:00';
    c.salvar();
    const envio = http.expectOne('/api/configuracao-hospital/visitas');
    expect(envio.request.body).toEqual({ inicio: '13:00', fim: '14:00', visitantes: 2 });
    envio.flush(null);
    fixture.destroy();
  });

  it('tamanho do arquivo em texto', () => {
    expect(textoTamanho(100)).toBe('1 KB');
    expect(textoTamanho(5 * 1024 * 1024)).toBe('5 MB');
  });
});
