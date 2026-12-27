import { Observable } from 'rxjs';

import { Viagem } from '../../../model/transporte';
import { totalPessoas } from '../../viagem/util/lista-motorista';

export type Passageiro = { nome: string; acompanhante: boolean };

// Nomes já buscados, por viagem: só das que apareceram na tabela
export class NomesPassageiros {
  private nomes = new Map<number, Passageiro[]>();
  private buscando = new Set<number>();
  private falhou = false;

  constructor(private buscar: (ids: number[]) => Observable<(Passageiro & { viagemId: number })[]>) {}

  // Busca só os que faltam. Se falhar, tenta de novo na próxima atualização da agenda
  carregar(ids: number[]): void {
    const faltam = ids.filter((id) => !this.nomes.has(id) && !this.buscando.has(id));
    if (!faltam.length) {
      return;
    }
    faltam.forEach((id) => this.buscando.add(id));
    this.buscar(faltam).subscribe({
      next: (pessoas) => {
        this.falhou = false;
        for (const id of faltam) {
          this.buscando.delete(id);
          // Quem foi incluído durante a consulta já está na lista mais nova
          if (!this.nomes.has(id)) {
            this.nomes.set(id, pessoas.filter((p) => p.viagemId === id));
          }
        }
      },
      error: () => {
        this.falhou = true;
        faltam.forEach((id) => this.buscando.delete(id));
      },
    });
  }

  definir(viagemId: number, pessoas: Passageiro[]): void {
    this.nomes.set(viagemId, pessoas);
  }

  esquecer(viagemId: number): void {
    this.nomes.delete(viagemId);
  }

  limpar(): void {
    this.nomes.clear();
  }

  texto(v: Viagem): string {
    const pessoas = this.nomes.get(v.id);
    if (!pessoas) {
      return this.falhou ? 'não foi possível carregar os nomes' : 'carregando...';
    }
    if (!pessoas.length) {
      return 'nomes não informados';
    }
    const semNome = v.passageiros - totalPessoas(pessoas);
    return pessoas.map((p) => p.nome + (p.acompanhante ? ' (com acompanhante)' : '')).join(', ')
      + (semNome > 0 ? ` e mais ${semNome} sem nome` : '');
  }
}
