import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';

import { AuthService } from '../../seguranca/auth.service';
import { MenuComponent } from './menu.component';

function criarMenu(perfis: string[]) {
  TestBed.inject(AuthService).usuario = { id: 1, nome: 'Maria', login: 'maria', perfis, trocarSenha: false };
  const fixture = TestBed.createComponent(MenuComponent);
  fixture.detectChanges();
  return fixture;
}

const titulos = (elemento: HTMLElement) =>
  [...elemento.querySelectorAll('.titulo-modulo')].map((t) => t.textContent?.trim());

describe('MenuComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuComponent],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('admin vê os três módulos da proposta e a administração', () => {
    expect(titulos(criarMenu(['ADMIN']).nativeElement)).toEqual([
      'Assistência Farmacêutica', 'Sistema Hospitalar', 'Transporte Sanitário', 'Administração',
    ]);
  });

  it('esconde o menu, lembra a escolha e mostra de novo ao clicar na faixa', () => {
    localStorage.clear();
    const clicar = (fixture: ReturnType<typeof criarMenu>, id: string) => {
      (fixture.nativeElement.querySelector(id) as HTMLButtonElement).click();
      fixture.detectChanges();
    };
    clicar(criarMenu(['ADMIN']), '#esconderMenu');
    const outra = criarMenu(['ADMIN']);
    const escondido = () => outra.nativeElement.querySelector('nav').classList.contains('d-md-none');
    expect(escondido()).toBe(true);
    clicar(outra, '#mostrarMenu');
    expect(escondido()).toBe(false);
    expect(outra.nativeElement.querySelector('#mostrarMenu')).toBeNull();
    localStorage.clear();
  });

  it('farmácia vê só a Assistência Farmacêutica', () => {
    expect(titulos(criarMenu(['FARMACIA']).nativeElement)).toEqual(['Assistência Farmacêutica']);
  });

  it('transporte vê só o próprio módulo', () => {
    expect(titulos(criarMenu(['TRANSPORTE']).nativeElement)).toEqual(['Transporte Sanitário']);
  });

  it('perfis do hospital veem só o próprio módulo', () => {
    expect(titulos(criarMenu(['RECEPCAO']).nativeElement)).toEqual(['Sistema Hospitalar']);
  });

  const links = (elemento: HTMLElement) =>
    [...elemento.querySelectorAll('.nav-link:not(.nav-inicio)')].map((l) => l.textContent?.trim());

  it('deve abrir e fechar o módulo e cada grupo ao clicar', () => {
    const fixture = criarMenu(['FARMACIA']);
    const elemento = fixture.nativeElement as HTMLElement;
    const clicar = (botao: HTMLButtonElement) => {
      botao.click();
      fixture.detectChanges();
    };
    const modulo = elemento.querySelector('.botao-modulo') as HTMLButtonElement;
    const grupos = () => [...elemento.querySelectorAll<HTMLButtonElement>('.botao-grupo')];

    expect(grupos().length).toBe(0);
    clicar(modulo);
    expect(modulo.getAttribute('aria-expanded')).toBe('true');
    expect(grupos().map((g) => g.textContent?.trim())).toEqual([
      'Atendimento', 'Estoque', 'Compras', 'Entre unidades', 'Relatórios e envios', 'Cadastros',
    ]);
    expect(links(elemento)).toEqual([]);

    clicar(grupos()[0]);
    expect(links(elemento)).toEqual(['Dispensação', 'Pacientes']);
    clicar(grupos()[0]);
    expect(links(elemento)).toEqual([]);
    grupos().forEach(clicar);
    expect(links(elemento).length).toBe(17);
    clicar(modulo);
    expect(grupos().length).toBe(0);
  });

  const abrirHospital = (perfis: string[]) => {
    const fixture = criarMenu(perfis);
    const elemento = fixture.nativeElement as HTMLElement;
    const botao = [...elemento.querySelectorAll<HTMLButtonElement>('.botao-modulo')].find((b) => b.textContent!.includes('Hospitalar'))!;
    botao.click();
    fixture.detectChanges();
    const grupos = [...elemento.querySelectorAll<HTMLButtonElement>('.botao-grupo')];
    const nomes = grupos.map((g) => g.textContent?.trim());
    const diretos = links(elemento);
    grupos.forEach((g) => g.click());
    fixture.detectChanges();
    return { nomes, diretos, links: links(elemento) };
  };

  it('o hospital divide em grupos só para quem vê muitos itens', () => {
    const admin = abrirHospital(['ADMIN']);
    expect(admin.nomes).toEqual(['Pronto atendimento', 'Internação', 'Histórico', 'Gestão', 'Controle do hospital']);
    expect(admin.diretos).toEqual(['Exames', 'Medicação', 'Pacientes']);
    expect(admin.links.length).toBe(18);
    const enfermagem = abrirHospital(['ENFERMAGEM']);
    expect(enfermagem.nomes).toEqual(['Pronto atendimento', 'Internação']);
    expect(enfermagem.diretos).toEqual(['Exames', 'Medicação', 'Pacientes', 'Histórico clínico', 'Indicadores']);
    expect(enfermagem.links.length).toBe(11);
  });

  it('quem vê poucos itens do hospital tem a lista direta', () => {
    expect(abrirHospital(['RECEPCAO'])).toMatchObject({ nomes: [], links: ['Recepção', 'Visitas', 'Pacientes'] });
    expect(abrirHospital(['MEDICO'])).toMatchObject({ nomes: [], links: ['Classificação de risco', 'Atendimento médico', 'Leitos', 'Visitas', 'Exames',
      'Histórico clínico', 'Indicadores'] });
    expect(abrirHospital(['POSTO']).links).toEqual(['Para acompanhar']);
  });

  it('os títulos dos grupos não se repetem, senão abririam juntos', () => {
    const nomes = criarMenu(['ADMIN']).componentInstance.modulos.flatMap((m) => [m.titulo, ...(m.grupos ?? []).map((g) => g.titulo)]);
    expect(new Set(nomes).size).toBe(nomes.length);
  });

  it('deve abrir o módulo e o grupo da tela atual', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [MenuComponent],
      providers: [provideRouter([{ path: '**', children: [] }]), provideHttpClient()],
    }).compileComponents();
    await TestBed.inject(Router).navigateByUrl('/farmacia/transferencias');
    expect(links(criarMenu(['FARMACIA']).nativeElement)).toEqual(['Requisições', 'Transferências']);
  });
});
