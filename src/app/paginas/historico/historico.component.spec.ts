import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { descricaoValor } from './constantes/historico';
import { HistoricoComponent } from './historico.component';

const BASE = { id: 1, alteradoEm: '2026-12-26T09:30:00', usuario: 'Maria', cadastro: 'Paciente', registroId: 7, registro: 'José', acao: 'ALTEROU' };

describe('HistoricoComponent', () => {
  let http: HttpTestingController;
  const pagina = (content: object[]) => ({ content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mostra o que mudou com os nomes que o usuário conhece', () => {
    const fixture = TestBed.createComponent(HistoricoComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/historico-cadastros').flush(pagina([
      { ...BASE, campo: 'dataNascimento', anterior: '1960-01-02', novo: '1961-01-02' },
      { ...BASE, usuario: null, registro: null, acao: 'CRIOU', campo: null, anterior: null, novo: null },
      { ...BASE, cadastro: 'Usuario', campo: 'senha', anterior: null, novo: null },
      { ...BASE, cadastro: 'Viagem', registro: 'Ivaiporã, 27/12/2026', campo: 'kmRetorno', anterior: '45300', novo: '45200' },
      { ...BASE, cadastro: 'Atendimento', campo: 'avaliacao', anterior: null, novo: null },
    ]));
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const linhas = [...fixture.nativeElement.querySelectorAll('tbody tr')].map((l: Element) => l.textContent?.replace(/\s+/g, ' '));
    expect(linhas[0]).toContain('Data de nascimento: 02/01/1960 para 02/01/1961');
    expect(linhas[1]).toContain('Sistema');
    expect(linhas[1]).toContain('Nº 7 (não existe mais)');
    expect(linhas[1]).toContain('Cadastro criado');
    expect(linhas[2]).toContain('Senha alterada');
    expect(linhas[2]).not.toContain('vazio');
    expect(linhas[3]).toContain('Ivaiporã, 27/12/2026Km final: 45.300 para 45.200');
    expect(linhas[4]).toContain('Avaliação médica: mudou');
    expect(linhas[4]).not.toContain('vazio');
  });

  it('envia só os filtros preenchidos e fica com a última consulta', () => {
    const fixture = TestBed.createComponent(HistoricoComponent);
    fixture.detectChanges();
    const primeira = http.expectOne((r) => r.url === '/api/historico-cadastros');
    const tela = fixture.componentInstance;
    tela.filtro = { ...tela.filtro, cadastro: 'Veiculo', inicio: '2026-12-01' };
    tela.alteracoes.ir(0);
    expect(primeira.cancelled).toBe(true);
    const segunda = http.expectOne((r) => r.url === '/api/historico-cadastros' && r.params.has('cadastro'));
    expect(segunda.request.params.keys()).toEqual(['page', 'size', 'cadastro', 'inicio']);
    segunda.flush(pagina([]));
  });

  it('traduz os códigos', () => {
    expect(descricaoValor('perfis', 'ADMIN, FARMACIA')).toBe('Administrador, Farmácia');
    expect(descricaoValor('ativo', 'false')).toBe('Não');
    expect(descricaoValor('formaFarmaceutica', 'SOLUCAO_ORAL')).toBe('Solução oral');
    expect(descricaoValor('tipo', 'MEDICAMENTO')).toBe('Medicamento');
    expect(descricaoValor('telefone', null)).toBe('vazio');
    expect(descricaoValor('saidaEm', '2026-12-27T06:05')).toBe('27/12/2026 06:05');
    expect(descricaoValor('altaPrevista', '2026-12-29')).toBe('29/12/2026');
    expect(descricaoValor('enviadaEm', '2026-11-01')).toBe('11/2026');
    expect(descricaoValor('plantaoDia', '07:00')).toBe('07:00');
    expect(descricaoValor('risco', 'AMARELO')).toBe('Amarelo');
    expect(descricaoValor('motivoSaida', 'ALTA_A_PEDIDO')).toBe('Alta a pedido');
    expect(descricaoValor('minimo', '35.5')).toBe('35,5');
  });
});
