import { TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

import { Pagina } from '../../model/pagina';
import { BuscaSelectComponent } from './busca-select.component';

interface Item {
  id: number;
  nome: string;
}

// 45 itens, 20 por página, filtrando pelo texto
const TODOS: Item[] = Array.from({ length: 45 }, (_, i) => ({ id: i + 1, nome: `Item ${i + 1}` }));
function buscarFalso(texto: string, pagina: number): Observable<Pagina<Item>> {
  const filtrados = TODOS.filter((i) => i.nome.includes(texto));
  return of({
    content: filtrados.slice(pagina * 20, pagina * 20 + 20),
    page: { size: 20, number: pagina, totalElements: filtrados.length, totalPages: Math.ceil(filtrados.length / 20) },
  });
}

describe('BuscaSelectComponent', () => {
  function criar() {
    TestBed.configureTestingModule({ imports: [BuscaSelectComponent] });
    const fixture = TestBed.createComponent(BuscaSelectComponent<Item>);
    fixture.componentRef.setInput('buscar', vi.fn(buscarFalso));
    fixture.componentRef.setInput('rotulo', (i: Item) => i.nome);
    fixture.detectChanges();
    return fixture;
  }

  it('carrega uma página por vez e a próxima sob demanda', () => {
    const componente = criar().componentInstance;
    componente.abrir();
    expect(componente.itens.length).toBe(20);
    expect(componente.temMais).toBe(true);
    componente.carregarMais();
    componente.carregarMais();
    expect(componente.itens.length).toBe(45);
    expect(componente.temMais).toBe(false);
  });

  it('busca o texto digitado e devolve o id escolhido', () => {
    vi.useFakeTimers();
    const componente = criar().componentInstance;
    const valores: (number | null)[] = [];
    componente.registerOnChange((v) => valores.push(v));

    componente.digitar('Item 4');
    vi.advanceTimersByTime(300);
    expect(componente.itens.map((i) => i.id)).toEqual([4, 40, 41, 42, 43, 44, 45]);
    componente.escolher(componente.itens[1]);
    expect(valores).toEqual([40]);
    expect(componente.texto).toBe('Item 40');

    // A tela limpou o valor (ex.: depois de salvar)
    componente.writeValue(null);
    expect(componente.texto).toBe('');
    vi.useRealTimers();
  });
});
