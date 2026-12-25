import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { VeiculoNoMapa } from '../../model/rastreamento';
import { CelularMotoristaComponent } from '../motorista/components/celular-motorista/celular-motorista.component';
import { MapaAoVivoComponent } from './mapa-ao-vivo.component';
import { haQuanto, situacao } from './util/situacao';

const posicao = { latitude: -24.2, longitude: -51.9, velocidade: 74, semSinalHa: 20 };
const veiculo = (viagemId: number, dados: Partial<VeiculoNoMapa> = {}): VeiculoNoMapa => ({
  viagemId, modelo: 'Ducato ' + viagemId, placa: 'TST1A05', motorista: 'M', telefone: null, destino: 'Londrina', passageiros: 2,
  saidaEm: '2026-01-10T05:00:00', retornoPrevisto: '2026-01-10T12:00:00', chegouDestinoEm: null, pedidoHospital: false, posicao, ...dados,
});
const ponto = (id: number, latitude: number, hora: string) => ({ id, latitude, longitude: -51.9, registradaEm: '2026-01-10T' + hora });

describe('Mapa ao vivo', () => {
  let http: HttpTestingController;

  const configurar = (viagem?: string) => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(viagem ? { viagem } : {}) } } }],
    });
    http = TestBed.inject(HttpTestingController);
  };
  const tela = (fixture: ComponentFixture<unknown>) => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const caminho = (id: number) => http.expectOne((r) => r.url === `/api/rastreamento/viagens/${id}/caminho`);

  afterEach(() => {
    http?.verify();
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('descreve a situação e há quanto tempo foi o sinal', () => {
    const descricao = (dados: Partial<VeiculoNoMapa>) => situacao(veiculo(1, dados)).descricao;
    expect(descricao({ posicao: null })).toBe('Esperando o celular');
    expect(descricao({ posicao: { ...posicao, semSinalHa: 601 }, chegouDestinoEm: 'x' })).toBe('Sem sinal');
    expect(descricao({ pedidoHospital: true })).toBe('Indo para o destino');
    expect(descricao({ pedidoHospital: true, chegouDestinoEm: 'x' })).toBe('Chegou ao destino');
    expect(descricao({})).toBe('Em viagem');
    expect([10, 60, 150, 3600, 4000, 90000].map(haQuanto)).toEqual(['agora há pouco', 'há 1 minuto', 'há 2 minutos', 'há 1 h', 'há 1 h 6 min', 'há 1 dia']);
  });

  it('abre na viagem da agenda, atualiza sozinho e põe o ponto atrasado no lugar certo', () => {
    configurar('2');
    const fixture = TestBed.createComponent(MapaAoVivoComponent);
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
    http.expectOne('/api/rastreamento/viagens').flush([veiculo(1), veiculo(2), veiculo(3, { posicao: null })]);
    caminho(2).flush([ponto(10, -24.1, '05:00:00'), ponto(11, -24.3, '05:10:00')]);
    expect(tela(fixture).querySelectorAll('.marcador').length).toBe(2);
    expect(tela(fixture).querySelector('[aria-pressed="true"]')!.textContent).toContain('Ducato 2');
    expect(tela(fixture).textContent).toContain('74 km/h');

    vi.advanceTimersByTime(15_000);
    http.expectOne('/api/rastreamento/viagens').flush([veiculo(1), veiculo(2)]);
    const novos = caminho(2);
    expect(novos.request.params.get('aposId')).toBe('11');
    novos.flush([ponto(12, -24.2, '05:05:00')]);
    const pagina = fixture.componentInstance;
    expect(pagina.caminho.map((c) => c[0])).toEqual([-24.1, -24.2, -24.3]);
    pagina.mostrarCaminho = false;
    pagina.montarCaminho();
    expect(pagina.caminho).toEqual([]);

    // Terminou: sai do mapa e a tela avisa
    vi.advanceTimersByTime(15_000);
    http.expectOne('/api/rastreamento/viagens').flush([veiculo(1)]);
    expect(tela(fixture).textContent).toContain('Esta viagem já terminou');
    expect(tela(fixture).querySelectorAll('.marcador').length).toBe(1);

    // Clicar no veículo do mapa escolhe a viagem
    (tela(fixture).querySelector('.marcador') as HTMLElement).click();
    caminho(1).flush([]);
    expect(pagina.escolhidoId).toBe(1);
  });

  it('sem conexão, mantém o mapa e continua tentando', () => {
    configurar();
    const fixture = TestBed.createComponent(MapaAoVivoComponent);
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
    http.expectOne('/api/rastreamento/viagens').flush([veiculo(1)]);
    vi.advanceTimersByTime(15_000);
    http.expectOne('/api/rastreamento/viagens').flush({ detail: 'Fora do ar.' }, { status: 503, statusText: 'x' });
    expect(tela(fixture).textContent).toContain('Fora do ar.');
    expect(tela(fixture).querySelectorAll('.marcador').length).toBe(1);
    vi.advanceTimersByTime(15_000);
    http.expectOne('/api/rastreamento/viagens').flush([]);
    expect(tela(fixture).textContent).not.toContain('Fora do ar.');
    expect(tela(fixture).textContent).toContain('Nenhum veículo em viagem agora');
  });

  it('mostra o QR code do motorista e avisa quando o celular conecta', () => {
    configurar();
    const fixture = TestBed.createComponent(CelularMotoristaComponent);
    fixture.componentRef.setInput('motorista', { id: 7, nome: 'João' });
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
    http.expectOne('/api/rastreamento/motoristas/7').flush({ codigo: 'abc', semContatoHa: null });
    expect(tela(fixture).querySelector('img')!.src).toContain('data:image/gif');
    expect(tela(fixture).textContent).toContain('Esperando o celular');
    vi.advanceTimersByTime(5_000);
    http.expectOne('/api/rastreamento/motoristas/7').flush({ codigo: 'abc', semContatoHa: 3 });
    expect(tela(fixture).textContent).toContain('Celular configurado');

    // Trocar pede confirmação
    (tela(fixture).querySelector('.btn-outline-danger') as HTMLElement).click();
    (tela(fixture).querySelector('.btn-danger') as HTMLElement).click();
    http.expectOne({ method: 'POST', url: '/api/rastreamento/motoristas/7/codigo' }).flush({ codigo: 'novo', semContatoHa: null });
    expect(tela(fixture).textContent).toContain('novo');
    expect(tela(fixture).textContent).toContain('Esperando o celular');
  });
});
