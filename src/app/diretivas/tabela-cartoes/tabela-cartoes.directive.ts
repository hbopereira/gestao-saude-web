import { AfterViewChecked, Directive, ElementRef, inject } from '@angular/core';

// No celular, cada linha da tabela vira um cartão (estilo .tabela-cartoes em styles.css).
// O título da coluna vai para a célula, porque o cabeçalho não aparece na tela pequena
@Directive({
  selector: 'table[appTabelaCartoes]',
  host: { class: 'tabela-cartoes' },
})
export class TabelaCartoesDirective implements AfterViewChecked {
  private tabela: HTMLTableElement = inject(ElementRef).nativeElement;

  ngAfterViewChecked(): void {
    const titulos = [...(this.tabela.tHead?.rows[0]?.cells ?? [])].map((th) => th.textContent?.trim() ?? '');
    for (const linha of [...this.tabela.tBodies].flatMap((corpo) => [...corpo.rows])) {
      let coluna = 0;
      for (const celula of [...linha.cells]) {
        // Célula que ocupa várias colunas ("Nenhum registro", totais) fica sem título
        const titulo = celula.colSpan > 1 ? '' : titulos[coluna] ?? '';
        if (titulo && celula.dataset['titulo'] !== titulo) {
          celula.dataset['titulo'] = titulo;
        }
        coluna += celula.colSpan;
      }
    }
  }
}
