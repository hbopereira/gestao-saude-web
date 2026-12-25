import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { AuthService } from '../../../seguranca/auth.service';
import { MinhasViagensService } from './minhas-viagens.service';
import { RegistrosService } from './registros.service';

interface Posicao {
  usuarioId: number;
  viagemId: number;
  latitude: number;
  longitude: number;
  // Metros
  precisao: number;
  // Km/h, quando o celular informa
  velocidade: number | null;
  // Momento em que o celular estava ali, em milissegundos
  em: number;
}

export type SituacaoLocalizacao = 'desligada' | 'procurando' | 'ligada' | 'bloqueada' | 'sem-gps';

const CHAVE = 'gestao-saude.posicoes-motorista';
const MARCAR_A_CADA = 30_000;
// Mais de 8 horas sem internet
const MAXIMO_GUARDADO = 1000;
const POR_ENVIO = 100;
// A API não aceita mais antigas
const VALIDADE = 7 * 24 * 60 * 60 * 1000;

// Envia ao mapa onde o motorista está, só durante a viagem e com a tela Minhas viagens aberta
@Injectable({ providedIn: 'root' })
export class LocalizacaoService {
  private auth = inject(AuthService);
  private service = inject(MinhasViagensService);
  private registros = inject(RegistrosService);

  situacao: SituacaoLocalizacao = 'desligada';
  // O último envio falhou: fica guardado no celular
  falhou = false;
  private viagemId: number | null = null;
  private relogio?: ReturnType<typeof setInterval>;
  private enviando = false;
  private telaAcesa: WakeLockSentinel | null = null;

  // Nulo quando não há viagem em andamento
  acompanhar(viagemId: number | null): void {
    if (viagemId === this.viagemId) {
      return;
    }
    clearInterval(this.relogio);
    this.viagemId = viagemId;
    if (viagemId === null) {
      this.situacao = 'desligada';
      this.telaAcesa?.release().catch(() => {});
      this.telaAcesa = null;
      return;
    }
    this.situacao = 'procurando';
    this.relogio = setInterval(() => this.marcar(), MARCAR_A_CADA);
    this.retomar();
  }

  // Ao começar, ao voltar para a tela e quando o motorista pede para tentar de novo
  retomar(): void {
    if (this.viagemId !== null) {
      this.manterTelaAcesa();
      this.marcar();
    }
  }

  enviar(): void {
    const primeira = this.minhas()[0];
    // Antes de a saída chegar à API, ela descartaria as posições
    if (!primeira || this.enviando
      || this.registros.pendentes().some((r) => r.viagemId === primeira.viagemId && r.etapa === 'saida')) {
      return;
    }
    const lote = this.minhas().filter((p) => p.viagemId === primeira.viagemId).slice(0, POR_ENVIO);
    this.enviando = true;
    const agora = Date.now();
    this.service.enviarPosicoes(primeira.viagemId, lote.map(({ latitude, longitude, precisao, velocidade, em }) => ({
      latitude, longitude, precisao, velocidade, haSegundos: Math.max(0, Math.round((agora - em) / 1000)),
    }))).subscribe({
      next: () => {
        this.enviando = false;
        this.falhou = false;
        this.tirar(lote);
        this.enviar();
      },
      error: (e: HttpErrorResponse) => {
        this.enviando = false;
        if (e.status === 0 || e.status === 401 || e.status === 429 || e.status >= 500) {
          this.falhou = true;
          return;
        }
        // A viagem não é mais dele: não adianta repetir
        this.tirar(lote);
        this.enviar();
      },
    });
  }

  private marcar(): void {
    const viagemId = this.viagemId;
    const usuarioId = this.auth.usuario?.id;
    if (viagemId === null || usuarioId === undefined || document.hidden) {
      return;
    }
    if (!navigator.geolocation) {
      this.situacao = 'sem-gps';
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Registrou a volta enquanto o celular procurava
        if (this.viagemId !== viagemId) {
          return;
        }
        this.situacao = 'ligada';
        this.gravar([...this.todas(), {
          usuarioId, viagemId, latitude: coords.latitude, longitude: coords.longitude, precisao: coords.accuracy,
          velocidade: coords.speed === null || !Number.isFinite(coords.speed) ? null : coords.speed * 3.6, em: Date.now(),
        }]);
        this.enviar();
      },
      (e) => {
        if (this.viagemId === viagemId) {
          this.situacao = e.code === 1 ? 'bloqueada' : 'sem-gps';
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 25_000 },
    );
  }

  // Com a tela apagada o navegador para de enviar. Nem todo celular permite; sem isso, continua funcionando
  private async manterTelaAcesa(): Promise<void> {
    if (document.hidden || !('wakeLock' in navigator) || (this.telaAcesa && !this.telaAcesa.released)) {
      return;
    }
    try {
      const trava = await navigator.wakeLock.request('screen');
      if (this.viagemId === null) {
        await trava.release();
      } else {
        this.telaAcesa = trava;
      }
    } catch {
      // Bateria fraca ou economia de energia
    }
  }

  private minhas(): Posicao[] {
    return this.todas().filter((p) => p.usuarioId === this.auth.usuario?.id);
  }

  private tirar(lote: Posicao[]): void {
    const enviadas = new Set(lote.map((p) => `${p.usuarioId}/${p.em}`));
    this.gravar(this.todas().filter((p) => !enviadas.has(`${p.usuarioId}/${p.em}`)));
  }

  private todas(): Posicao[] {
    try {
      const guardadas: Posicao[] = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
      return guardadas.filter((p) => Date.now() - p.em < VALIDADE);
    } catch {
      return [];
    }
  }

  private gravar(posicoes: Posicao[]): void {
    localStorage.setItem(CHAVE, JSON.stringify(posicoes.slice(-MAXIMO_GUARDADO)));
  }
}
