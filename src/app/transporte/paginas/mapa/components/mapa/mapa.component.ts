import { AfterViewInit, Component, ElementRef, NgZone, OnChanges, OnDestroy, SimpleChanges, inject, input, output, viewChild } from '@angular/core';
import * as L from 'leaflet';

import { MAPA_CENTRO, MAPA_CREDITO, MAPA_IMAGENS, MAPA_ZOOM_MAXIMO } from '../../../../constantes/mapa';

export interface Marcador {
  id: number;
  latitude: number;
  longitude: number;
  titulo: string;
  semSinal: boolean;
}

// Só desenha: quem busca as posições é a tela
@Component({
  selector: 'app-mapa',
  template: '<div #area class="mapa" role="group" aria-label="Mapa com os veículos em viagem"></div>',
  styleUrl: './mapa.component.css',
})
export class MapaComponent implements AfterViewInit, OnChanges, OnDestroy {
  private zona = inject(NgZone);
  private area = viewChild.required<ElementRef<HTMLElement>>('area');

  marcadores = input.required<Marcador[]>();
  escolhido = input<number | null>(null);
  caminho = input<[number, number][]>([]);
  escolher = output<number>();

  private mapa?: L.Map;
  private linha?: L.Polyline;
  private desenhados = new Map<number, L.Marker>();
  private enquadrado = false;

  ngAfterViewInit(): void {
    // Fora do Angular: mover o mapa não precisa atualizar a tela inteira
    this.zona.runOutsideAngular(() => {
      this.mapa = L.map(this.area().nativeElement, { zoomControl: false }).setView(MAPA_CENTRO, 10);
      L.control.zoom({ zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(this.mapa);
      this.mapa.attributionControl.setPrefix(false);
      L.tileLayer(MAPA_IMAGENS, {
        attribution: MAPA_CREDITO,
        maxZoom: MAPA_ZOOM_MAXIMO,
        // O site não informa o próprio endereço a outros, mas o OpenStreetMap recusa quem não se identifica
        referrerPolicy: 'strict-origin-when-cross-origin',
      }).addTo(this.mapa);
      this.linha = L.polyline([], { color: '#1763b6', weight: 5, opacity: 0.75, interactive: false }).addTo(this.mapa);
      this.desenhar();
      this.enquadrar();
    });
  }

  ngOnChanges(mudancas: SimpleChanges): void {
    if (!this.mapa) {
      return;
    }
    this.zona.runOutsideAngular(() => {
      this.desenhar();
      if (!this.enquadrado) {
        this.enquadrar();
      } else if (mudancas['escolhido']) {
        this.irParaEscolhido();
      }
    });
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }

  private desenhar(): void {
    const ids = new Set(this.marcadores().map((m) => m.id));
    for (const [id, marcador] of this.desenhados) {
      if (!ids.has(id)) {
        marcador.remove();
        this.desenhados.delete(id);
      }
    }
    for (const m of this.marcadores()) {
      let marcador = this.desenhados.get(m.id);
      if (!marcador) {
        marcador = L.marker([m.latitude, m.longitude], {
          icon: L.divIcon({ className: 'marcador', html: '<i class="bi bi-truck-front-fill" aria-hidden="true"></i>', iconSize: [36, 36] }),
          title: m.titulo,
        }).on('click', () => this.zona.run(() => this.escolher.emit(m.id))).addTo(this.mapa!);
        this.desenhados.set(m.id, marcador);
      }
      marcador.setLatLng([m.latitude, m.longitude]).setZIndexOffset(m.id === this.escolhido() ? 1000 : 0);
      const elemento = marcador.getElement();
      elemento?.classList.toggle('marcador-sem-sinal', m.semSinal);
      elemento?.classList.toggle('marcador-escolhido', m.id === this.escolhido());
    }
    this.linha?.setLatLngs(this.caminho());
  }

  // Só uma vez, para o mapa não pular enquanto a pessoa olha outro lugar
  private enquadrar(): void {
    const lugares = this.marcadores().map((m) => [m.latitude, m.longitude] as [number, number]);
    if (!lugares.length) {
      return;
    }
    this.enquadrado = true;
    if (this.desenhados.has(this.escolhido() ?? 0)) {
      this.irParaEscolhido();
    } else {
      this.mapa!.fitBounds(L.latLngBounds(lugares), { padding: [50, 50], maxZoom: 14 });
    }
  }

  private irParaEscolhido(): void {
    const marcador = this.desenhados.get(this.escolhido() ?? 0);
    if (marcador) {
      this.mapa!.setView(marcador.getLatLng(), Math.max(this.mapa!.getZoom(), 12));
    }
  }
}
