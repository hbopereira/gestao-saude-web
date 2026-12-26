import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PacienteComponent } from './paciente.component';

const pagina = (content: object[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});

describe('PacienteComponent', () => {
  let component: PacienteComponent;
  let fixture: ComponentFixture<PacienteComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PacienteComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PacienteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => r.method === 'GET').flush(pagina([]));
  });

  afterEach(() => http.verify());

  it('deve exigir CPF ou CNS válido', () => {
    component.novoPaciente = { ...component.novoPaciente, nome: 'Maria', dataNascimento: '1960-01-01' };
    expect(component.formValido()).toBe(false);
    component.novoPaciente.cpf = '111.444.777-36';
    expect(component.formValido()).toBe(false);
    component.novoPaciente.cpf = '111.444.777-35';
    expect(component.formValido()).toBe(true);
    component.novoPaciente.cpf = '';
    component.novoPaciente.cns = '700 0000 0000 0005';
    expect(component.formValido()).toBe(true);
    component.novoPaciente.cns = '700 0000 0000 0006';
    expect(component.formValido()).toBe(false);
  });

  it('deve mostrar a lista e enviar opcionais vazios como nulo', () => {
    component.novoPaciente = { ...component.novoPaciente, nome: 'Maria', dataNascimento: '1960-01-01', cpf: '111.444.777-35' };
    component.salvarPaciente();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/pacientes' });
    expect(requisicao.request.body).toEqual({
      nome: 'Maria', dataNascimento: '1960-01-01', cpf: '111.444.777-35', cns: null, nomeMae: null, telefone: null, endereco: null, alergias: null,
      sexo: null, racaCor: null, etnia: null, nacionalidade: 'BRASILEIRA', municipioId: null,
    });
    requisicao.flush({});
    http.expectOne((r) => r.method === 'GET').flush(pagina([
      { id: 1, nome: 'Maria', dataNascimento: '1960-01-01', cpf: '11144477735', cns: null, ativo: true }]));
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('111.444.777-35');
  });

  // A lista não traz endereço e alergias: gravar só com ela apagaria os dois
  it('busca o cadastro completo antes de editar e de reativar', () => {
    const linha = { id: 7, nome: 'Maria', nomeMae: null, dataNascimento: '1960-01-01', cpf: '11144477735', cns: null, telefone: null, ativo: false };
    const completo = { ...linha, versao: 3, endereco: 'Rua A', alergias: 'Dipirona' };
    component.editarPaciente(linha);
    http.expectOne({ method: 'GET', url: '/api/pacientes/7' }).flush(completo);
    expect([component.editandoId, component.novoPaciente.endereco, component.novoPaciente.alergias]).toEqual([7, 'Rua A', 'Dipirona']);

    component.reativarPaciente(linha);
    http.expectOne({ method: 'GET', url: '/api/pacientes/7' }).flush(completo);
    const envio = http.expectOne({ method: 'PUT', url: '/api/pacientes/7' });
    expect(envio.request.body).toEqual({ ...completo, ativo: true });
    envio.flush({});
    http.expectOne((r) => r.url === '/api/pacientes').flush(pagina([]));
  });

  it('desistir da edição ignora o cadastro que ainda estava vindo', () => {
    component.editarPaciente({ id: 7, nome: 'Maria', nomeMae: null, dataNascimento: '1960-01-01', cpf: null, cns: null, telefone: null, ativo: true });
    const pedido = http.expectOne('/api/pacientes/7');
    component.novoPacienteForm();
    expect(pedido.cancelled).toBe(true);
    expect(component.editandoId).toBeNull();
  });
});
