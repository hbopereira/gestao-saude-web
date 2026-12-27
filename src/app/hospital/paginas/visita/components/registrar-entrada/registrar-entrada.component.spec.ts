import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { InternadoVisita } from '../../model/visita';
import { avisosEntrada } from '../../util/visita';

const INTERNADO: InternadoVisita = {
  id: 5, pacienteNome: 'Maria', nascimento: '1950-01-01', setor: 'Enfermaria', leito: 'Leito 2', aviso: 'Só com máscara', acompanhantes: 1, visitantes: 2,
};

describe('RegistrarEntradaComponent', () => {
  let http: HttpTestingController;
  let perfis: string[];

  beforeEach(() => {
    perfis = ['ENFERMAGEM'];
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: (p: string[]) => p.some((x) => perfis.includes(x)) } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('avisa fora do horário, no limite e com outro acompanhante', () => {
    const regras = { inicio: '14:00:00', fim: '16:00:00', visitantes: 2 };
    const livre = { ...INTERNADO, acompanhantes: 0, visitantes: 1 };
    const as15 = new Date(2026, 11, 24, 15, 0);
    expect(avisosEntrada('VISITA', livre, regras, as15)).toEqual([]);
    expect(avisosEntrada('VISITA', livre, regras, new Date(2026, 11, 24, 16, 1))).toHaveLength(1);
    expect(avisosEntrada('VISITA', INTERNADO, regras, new Date(2026, 11, 24, 9, 0))).toHaveLength(2);
    expect(avisosEntrada('VISITA', livre, { inicio: null, fim: null, visitantes: 2 }, new Date(2026, 11, 24, 3, 0))).toEqual([]);
    expect(avisosEntrada('ACOMPANHANTE', livre, regras, new Date(2026, 11, 24, 3, 0))).toEqual([]);
    expect(avisosEntrada('ACOMPANHANTE', INTERNADO, regras, as15)).toHaveLength(1);
  });
});
