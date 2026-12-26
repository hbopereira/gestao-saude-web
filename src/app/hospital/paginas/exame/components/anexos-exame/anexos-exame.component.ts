import { Component, ElementRef, OnInit, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { concatMap, from } from 'rxjs';

import { AuthService } from '../../../../../seguranca/auth.service';
import { mostrarArquivo, reduzirFoto, textoTamanho } from '../../../../../util/arquivos';
import { textoErro } from '../../../../../util/erros';
import { ANEXO_ACEITOS, ANEXO_TAMANHO_MAXIMO } from '../../../../constantes/exame';
import { AnexoExame } from '../../../../model/exame';
import { horaOuDia } from '../../../../util/tempo';
import { ExameService } from '../../exame.service';

// O PDF ou a foto do resultado. Cada arquivo é guardado assim que a pessoa escolhe
@Component({
  selector: 'app-anexos-exame',
  imports: [FormsModule, NgFor, NgIf],
  templateUrl: './anexos-exame.component.html',
})
export class AnexosExameComponent implements OnInit {
  private exameService = inject(ExameService);
  private usuarioId = inject(AuthService).usuario?.id;

  exameId = input.required<number>();
  podeAnexar = input(true);
  // Quantos valem agora
  quantidade = output<number>();
  // Entrou ou saiu um arquivo
  mudou = output<void>();

  private campo = viewChild<ElementRef<HTMLInputElement>>('campo');

  anexos: AnexoExame[] = [];
  anulando: AnexoExame | null = null;
  motivo = '';
  ocupado = false;
  erro = '';

  aceitos = ANEXO_ACEITOS.join(',');
  tamanho = textoTamanho;
  horaOuDia = horaOuDia;
  porId = (_: number, item: { id: number }) => item.id;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.exameService.anexos(this.exameId()).subscribe({
      next: (anexos) => {
        this.anexos = anexos;
        this.quantidade.emit(anexos.filter((a) => !a.anuladoEm).length);
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  // Um de cada vez: se um falhar, os anteriores já estão guardados
  anexar(arquivos: FileList | File[] | null): void {
    if (!arquivos?.length || this.ocupado) {
      return;
    }
    this.ocupado = true;
    this.erro = '';
    from(Array.from(arquivos)).pipe(concatMap((arquivo) => this.enviar(arquivo))).subscribe({
      error: (e: HttpErrorResponse | Error) => this.terminar(e instanceof HttpErrorResponse ? textoErro(e) : e.message),
      complete: () => this.terminar(),
    });
  }

  abrir(anexo: AnexoExame): void {
    this.erro = '';
    mostrarArquivo(this.exameService.abrirAnexo(anexo.id), anexo.nome)
      .catch((e: HttpErrorResponse) => (this.erro = textoErro(e, 'Não foi possível abrir o arquivo. Tente novamente.')));
  }

  podeAnular(anexo: AnexoExame): boolean {
    return this.podeAnexar() && !anexo.anuladoEm && anexo.enviadoPorId === this.usuarioId;
  }

  comecarAnulacao(anexo: AnexoExame): void {
    this.motivo = '';
    this.anulando = anexo;
  }

  anular(): void {
    this.ocupado = true;
    this.erro = '';
    this.exameService.anularAnexo(this.anulando!.id, this.motivo.trim()).subscribe({
      next: () => {
        this.anulando = null;
        this.terminar();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.ocupado = false;
      },
    });
  }

  private async enviar(arquivo: File): Promise<void> {
    if (!ANEXO_ACEITOS.includes(arquivo.type)) {
      throw new Error(`${arquivo.name}: escolha um PDF ou uma foto (JPG ou PNG).`);
    }
    const reduzido = await reduzirFoto(arquivo);
    if (reduzido.size > ANEXO_TAMANHO_MAXIMO) {
      throw new Error(`${arquivo.name}: o arquivo passa de ${textoTamanho(ANEXO_TAMANHO_MAXIMO)}.`);
    }
    return new Promise((pronto, falhou) => this.exameService.anexar(this.exameId(), reduzido).subscribe({ next: pronto, error: falhou }));
  }

  private terminar(erro = ''): void {
    this.erro = erro;
    this.ocupado = false;
    // Permite escolher o mesmo arquivo de novo
    const campo = this.campo()?.nativeElement;
    if (campo) {
      campo.value = '';
    }
    this.carregar();
    this.mudou.emit();
  }
}
