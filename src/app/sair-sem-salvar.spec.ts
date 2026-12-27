import { Component, Type } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { DispensacaoComponent } from './farmacia/paginas/dispensacao/dispensacao.component';
import { LancarNotaComponent } from './farmacia/paginas/nota-fiscal/components/lancar-nota/lancar-nota.component';
import { NovoPedidoComponent } from './farmacia/paginas/pedido-compra/components/novo-pedido/novo-pedido.component';
import { NovaRequisicaoComponent } from './farmacia/paginas/requisicao/components/nova-requisicao/nova-requisicao.component';
import { InternacaoFaturarComponent } from './hospital/paginas/faturamento/internacao-faturar/internacao-faturar.component';
import { DiaInternacaoComponent } from './hospital/paginas/internacao/components/dia-internacao/dia-internacao.component';
import { SaidaInternacaoComponent } from './hospital/paginas/internacao/components/saida-internacao/saida-internacao.component';
import { PlantaoComponent } from './hospital/paginas/internacao/plantao/plantao.component';
import { ClassificacaoComponent } from './hospital/paginas/pronto-atendimento/classificacao/classificacao.component';
import { FichaConsultaComponent } from './hospital/paginas/pronto-atendimento/components/ficha-consulta/ficha-consulta.component';
import { AuthService } from './seguranca/auth.service';
import { MenuComponent } from './templates/menu/menu.component';
import { SairSemSalvarComponent } from './templates/sair-sem-salvar/sair-sem-salvar.component';
import { sairSemSalvarGuard } from './templates/sair-sem-salvar/sair-sem-salvar.guard';
import { SairSemSalvarService, avisarAoSair } from './templates/sair-sem-salvar/sair-sem-salvar.service';

let digitou = false;

@Component({ selector: 'app-formulario', template: 'Formulário' })
class FormularioComponent {
  constructor() {
    avisarAoSair(() => digitou);
  }
}

@Component({ selector: 'app-outra', template: 'Outra' })
class OutraComponent {}

const FICHA = {
  id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: '2026-12-27T08:00:00', queixa: 'Dor', risco: 'VERDE', classificadoPor: null,
  paciente: { id: 9, nome: 'Paciente Teste', cpf: null, cns: null, dataNascimento: '1959-01-01', alergias: null },
  avaliacao: 'Texto anterior', diagnostico: 'Gripe', cid: null, orientacoes: null, conduta: null,
};
const INTERNACAO = {
  id: 5, atendimentoId: 1, status: 'INTERNADO', pacienteNome: 'Paciente Teste', nascimento: '1959-01-01', diagnostico: 'Pneumonia', cid: null,
  cuidados: 'Dieta leve', sinaisCadaHoras: 6, altaPrevista: null,
};
const AIH = {
  id: 5, internadaEm: '2026-12-01T08:00:00', encerradaEm: null, sintomas: 'Tosse', justificativa: null, exames: null, cid: null, carater: null,
  procedimentoPedido: null, procedimentoRealizado: null, numero: null, autorizador: null, motivoSaida: null, situacao: 'PENDENTE', pendencias: [],
};

describe('Sair sem salvar', () => {
  let saida: SairSemSalvarService;

  beforeEach(() => {
    digitou = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'formulario', component: FormularioComponent, canDeactivate: [sairSemSalvarGuard] },
          { path: '**', component: OutraComponent },
        ]),
        provideHttpClient(), provideHttpClientTesting(),
      ],
    });
    TestBed.inject(AuthService).usuario = { id: 1, nome: 'Maria', login: 'maria', perfis: ['ADMIN'], trocarSenha: false };
    saida = TestBed.inject(SairSemSalvarService);
  });

  describe('ao trocar de tela', () => {
    let router: Router;

    beforeEach(async () => {
      await (await RouterTestingHarness.create()).navigateByUrl('/formulario');
      router = TestBed.inject(Router);
    });

    it('sai direto quando não há nada digitado', async () => {
      await router.navigateByUrl('/outra');
      expect(router.url).toBe('/outra');
      expect(saida.perguntando()).toBe(false);
    });

    it('com algo digitado, só sai se a pessoa confirmar', async () => {
      digitou = true;
      const troca = router.navigateByUrl('/outra');
      await vi.waitFor(() => expect(saida.perguntando()).toBe(true));
      const fixture = TestBed.createComponent(SairSemSalvarComponent);
      fixture.detectChanges();
      const botoes = fixture.nativeElement.querySelectorAll('.modal-footer button');
      botoes[1].click();
      expect(await troca).toBe(false);
      expect(router.url).toBe('/formulario');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.modal')).toBeNull();

      const outra = router.navigateByUrl('/outra');
      await vi.waitFor(() => expect(saida.perguntando()).toBe(true));
      fixture.detectChanges();
      fixture.nativeElement.querySelector('.modal-footer button').click();
      expect(await outra).toBe(true);
      expect(router.url).toBe('/outra');
      // A tela que tinha o texto fechou: não pergunta mais
      expect(saida.temAlteracao()).toBe(false);
    });

    it('não segura a tela quando a sessão acaba, nem com a pergunta aberta', async () => {
      digitou = true;
      void router.navigateByUrl('/outra');
      await vi.waitFor(() => expect(saida.perguntando()).toBe(true));
      TestBed.inject(AuthService).encerrar('expirada');
      await vi.waitFor(() => expect(router.url).toBe('/login?motivo=expirada'));
      expect(saida.perguntando()).toBe(false);
    });

    it('o botão Sair do menu também pergunta', () => {
      const sair = vi.spyOn(TestBed.inject(AuthService), 'sair').mockImplementation(() => undefined);
      const menu = TestBed.createComponent(MenuComponent).componentInstance;
      digitou = true;
      menu.sair();
      expect(sair).not.toHaveBeenCalled();
      saida.responder(true);
      expect(sair).toHaveBeenCalledOnce();
    });

    it('ao recarregar a página, só pede ao navegador para perguntar se há algo digitado', () => {
      const recarregar = () => {
        const evento = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(evento);
        return evento.defaultPrevented;
      };
      expect(recarregar()).toBe(false);
      digitou = true;
      expect(recarregar()).toBe(true);
    });
  });

  describe('o que conta como digitado em cada tela', () => {
    function abrir<T>(tela: Type<T>, entradas: Record<string, unknown> = {}): ComponentFixture<T> {
      const fixture = TestBed.createComponent(tela);
      Object.entries(entradas).forEach(([nome, valor]) => fixture.componentRef.setInput(nome, valor));
      fixture.detectChanges();
      return fixture;
    }

    function confere<T>(fixture: ComponentFixture<T>, digitar: (tela: T) => void): void {
      expect(saida.temAlteracao()).toBe(false);
      digitar(fixture.componentInstance);
      expect(saida.temAlteracao()).toBe(true);
      fixture.destroy();
      expect(saida.temAlteracao()).toBe(false);
    }

    const responder = (url: string, corpo: object) => TestBed.inject(HttpTestingController).expectOne((r) => r.url === url).flush(corpo);

    it('atendimento médico: o que já estava gravado não conta', () => {
      confere(abrir(FichaConsultaComponent, { ficha: FICHA }), (t) => (t.consulta.avaliacao = 'Texto anterior e mais'));
    });

    it('classificação de risco', () => {
      const fixture = abrir(ClassificacaoComponent);
      fixture.componentInstance.abrir({ id: 1 } as never);
      responder('/api/pronto-atendimento/1/ficha', FICHA);
      confere(fixture, (t) => (t.dados!.temperatura = 38));
    });

    it('dia do internado', () => {
      const dia = { evolucao: '', cuidados: 'Dieta leve', sinaisCadaHoras: 6, altaPrevista: null, prescricoes: [] };
      confere(abrir(DiaInternacaoComponent, { ficha: INTERNACAO, dia }), (t) => (t.dia().evolucao = 'Melhorou'));
    });

    it('saída do internado', () => {
      confere(abrir(SaidaInternacaoComponent, { ficha: INTERNACAO }), (t) => (t.saida.conduta = 'ALTA'));
    });

    it('recado do plantão', () => {
      confere(abrir(PlantaoComponent), (t) => (t.recado = 'Leito 2 em jejum'));
    });

    it('internação para faturar: carregar não conta', () => {
      const fixture = abrir(InternacaoFaturarComponent);
      expect(saida.temAlteracao()).toBe(false);
      TestBed.inject(HttpTestingController).match(() => true)[0].flush(AIH);
      confere(fixture, (t) => (t.laudo.justificativa = 'Precisa de oxigênio'));
    });

    it('nota fiscal: a unidade, que fica da nota anterior, não conta', () => {
      const fixture = abrir(LancarNotaComponent);
      fixture.componentInstance.nota.unidadeSaudeId = 1;
      confere(fixture, (t) => (t.nota.numero = '123'));
    });

    it('pedido de compra', () => {
      confere(abrir(NovoPedidoComponent), (t) => (t.produtoId = 3));
    });

    it('requisição', () => {
      confere(abrir(NovaRequisicaoComponent), (t) => (t.observacao = 'Urgente'));
    });

    it('dispensação: a unidade, que fica para o próximo paciente, não conta', () => {
      const fixture = abrir(DispensacaoComponent);
      fixture.componentInstance.unidadeSaudeId = 1;
      confere(fixture, (t) => (t.receita.prescritor = 'Dra. Teste'));
    });
  });
});
