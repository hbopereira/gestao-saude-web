import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { By } from '@angular/platform-browser';

import { QuemRetiraComponent } from './components/quem-retira/quem-retira.component';
import { ReceitasHospitalComponent } from './components/receitas-hospital/receitas-hospital.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { DispensacaoComponent } from './dispensacao.component';

const pagina = (content: object[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});

const LOTE = {
  id: 12, numero: 'A1', validade: '2090-01-01', quantidade: 20, unidadeSaude: { id: 3 },
  produto: { id: 1, nome: 'Losartana', concentracao: '50 mg', tipo: 'MEDICAMENTO' },
} as never;

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('DispensacaoComponent', () => {
  let component: DispensacaoComponent;
  let fixture: ComponentFixture<DispensacaoComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DispensacaoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DispensacaoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => r.method === 'GET').flush(pagina([]));
  });

  afterEach(() => http.verify());

  const desenhar = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  // O histórico e as receitas do hospital são buscados quando o paciente muda
  const mostrarPaciente = () => {
    desenhar();
    http.expectOne((r) => r.url === '/api/dispensacoes').flush(pagina([]));
    http.expectOne((r) => r.url === '/api/receitas').flush(pagina([]));
  };

  const consultaRetirada = () => http.expectOne((r) => r.url === '/api/dispensacoes/retirada-recente');

  it('deve exigir receita e motivo quando o paciente já retirou', () => {
    component.unidadeSaudeId = 3;
    component.pacienteId = 9;
    mostrarPaciente();
    component.mudarItens([{ lote: LOTE, quantidade: 10, diasTratamento: 30 }]);
    consultaRetirada().flush({ data: '2026-12-01T10:00:00', produto: 'Losartana 50 mg', unidade: 'Posto', quantidade: 30, tratamentoAte: '2026-12-30' });

    expect(component.problema()).toContain('data da receita');
    component.receita.dataReceita = component.hoje;
    component.receita.prescritor = 'Dr. José';
    expect(component.problema()).toContain('motivo');
    component.observacao = 'Perdeu a cartela';
    expect(component.formValido()).toBe(true);

    component.salvar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/dispensacoes' });
    expect(requisicao.request.body).toEqual({
      pacienteId: 9, unidadeSaudeId: 3, dataReceita: component.hoje, numeroReceita: null, prescritor: 'Dr. José',
      registroPrescritor: null, compradorNome: null, compradorDocumento: null, justificativa: null, observacao: 'Perdeu a cartela', receitaId: null, itens: [{ loteId: 12, quantidade: 10, diasTratamento: 30 }],
    });
    requisicao.flush({ paciente: { nome: 'Maria' } });
    desenhar();
    http.expectOne((r) => r.url === '/api/dispensacoes').flush(pagina([]));
    expect(toast()).toContain('Maria');
    expect(component.unidadeSaudeId).toBe(3);
    expect(component.pacienteId).toBeNull();
    expect(component.itens).toEqual([]);
  });

  it('controlado exige receita completa, quem retira e os dias', () => {
    const controlado = { ...(LOTE as object), produto: { id: 2, nome: 'Diazepam', tipo: 'MEDICAMENTO', listaControle: 'B1' } } as never;
    component.unidadeSaudeId = 3;
    component.pacienteId = 9;
    mostrarPaciente();
    component.mudarItens([{ lote: controlado, quantidade: 10, diasTratamento: null }]);
    consultaRetirada().flush(null);
    Object.assign(component.receita, { dataReceita: component.hoje, prescritor: 'Dr. José' });
    expect(component.problema()).toContain('número da receita');
    Object.assign(component.receita, { numeroReceita: 'N1', registroPrescritor: 'CRM-PR 1' });
    expect(component.problema()).toContain('quem retira');

    desenhar();
    const quemRetira: QuemRetiraComponent = fixture.debugElement.query(By.directive(QuemRetiraComponent)).componentInstance;
    quemRetira.usarPaciente();
    http.expectOne('/api/pacientes/resumos/9').flush({ id: 9, nome: 'Maria', cpf: '11144477735' });
    expect(component.receita.compradorDocumento).toBe('CPF 111.444.777-35');
    expect(component.problema()).toContain('dias de tratamento');
    component.itens = [{ lote: controlado, quantidade: 10, diasTratamento: 10 }];
    expect(component.formValido()).toBe(true);

    component.salvar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/dispensacoes' });
    expect(requisicao.request.body).toMatchObject({ compradorNome: 'Maria', justificativa: null });
    requisicao.flush({ detail: 'Informe a justificativa' }, { status: 400, statusText: 'Bad Request' });
    consultaRetirada().flush(null);
    expect(toast()).toBe('Informe a justificativa');
  });

  it('trocar o paciente limpa itens e receita e busca o histórico dele', () => {
    component.pacienteId = 9;
    component.mudarItens([{ lote: LOTE, quantidade: 1, diasTratamento: null }]);
    consultaRetirada().flush(null);
    component.receita.prescritor = 'Dr. José';
    component.pacienteId = 10;
    component.trocarPaciente();
    desenhar();
    expect(component.itens).toEqual([]);
    expect(component.receita.prescritor).toBe('');
    const historico = http.expectOne((r) => r.url === '/api/dispensacoes');
    expect(historico.request.params.get('pacienteId')).toBe('10');
    historico.flush(pagina([{
      id: 1, paciente: { id: 10, nome: 'João', cpf: '52998224725' }, unidadeSaude: { nome: 'UBS' }, usuario: { nome: 'Ana' },
      dataDispensacao: '2026-12-01T10:00:00', itens: [{ id: 5, lote: LOTE, quantidade: 7, diasTratamento: 7 }],
    }]));
    desenhar();
    expect(fixture.nativeElement.textContent).toContain('7 de Losartana 50 mg, lote A1');
    http.expectOne((r) => r.url === '/api/receitas').flush(pagina([]));
  });

  it('usa a receita do hospital com os lotes que vencem primeiro', () => {
    const item = (id: number, produtoId: number | null, entregue: number) => ({
      id, produtoId, medicamento: 'Remédio ' + id, comoUsar: '1 ao dia', dias: 30, quantidade: 30, entregue, controlado: false });
    component.unidadeSaudeId = 3;
    component.pacienteId = 9;
    desenhar();
    http.expectOne((r) => r.url === '/api/dispensacoes').flush(pagina([]));
    http.expectOne((r) => r.url === '/api/receitas').flush(pagina([{
      id: 7, emitidaEm: '2026-12-01T14:20:00', validaAte: '2090-01-01', prescritor: 'Dra. Teste', registroPrescritor: 'CRM-PR 1',
      itens: [item(1, 1, 5), item(2, 2, 0), item(3, null, 0)],
    }]));
    const receitas: ReceitasHospitalComponent = fixture.debugElement.query(By.directive(ReceitasHospitalComponent)).componentInstance;
    receitas.escolher(receitas.receitas[0]);
    const lotes = http.match((r) => r.url === '/api/lotes');
    expect(lotes.map((l) => l.request.params.get('produtoId'))).toEqual(['1', '2']);
    // Vencido não entra; faltam 25: 20 do primeiro lote e 5 do segundo
    lotes[0].flush(pagina([{ ...(LOTE as object), id: 11, validade: '2020-01-01' }, LOTE, { ...(LOTE as object), id: 13, quantidade: 50 }]));
    lotes[1].flush(pagina([]));
    consultaRetirada().flush(null);
    expect(component.itens.map((i) => [i.lote.id, i.quantidade])).toEqual([[12, 20], [13, 5]]);
    expect(component.observacao).toBe('Restante da receita');
    desenhar();
    expect(fixture.nativeElement.textContent).toContain('Sem estoque, fica pendente');
    expect(fixture.nativeElement.querySelector('#prescritor').readOnly).toBe(true);

    component.itens[0].quantidade = 21;
    expect(component.problema()).toContain('Confira as quantidades');
    component.itens[0].quantidade = 10;
    component.salvar();
    const envio = http.expectOne({ method: 'POST', url: '/api/dispensacoes' });
    expect(envio.request.body).toMatchObject({ receitaId: 7, prescritor: 'Dra. Teste', dataReceita: '2026-12-01' });
    envio.flush({ paciente: { nome: 'Maria' } });
    desenhar();
    http.expectOne((r) => r.url === '/api/dispensacoes').flush(pagina([]));
    expect(component.receitaId).toBeNull();
  });
});
