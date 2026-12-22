import { Component, inject } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';

import { ADMIN, FARMACIA, TRANSPORTE } from '../../constantes/perfis';
import { PainelFarmaciaComponent } from '../../farmacia/paginas/painel-farmacia/painel-farmacia.component';
import { PainelHospitalComponent } from '../../hospital/paginas/painel-hospital/painel-hospital.component';
import { AuthService } from '../../seguranca/auth.service';
import { PainelTransporteComponent } from '../../transporte/paginas/painel-transporte/painel-transporte.component';

// Tela inicial: cada perfil vê os indicadores dos módulos a que tem acesso; o admin vê todos
@Component({
  selector: 'app-inicio',
  imports: [DatePipe, NgIf, PainelFarmaciaComponent, PainelHospitalComponent, PainelTransporteComponent],
  templateUrl: './inicio.component.html',
})
export class InicioComponent {
  auth = inject(AuthService);

  hoje = new Date();

  get veFarmacia(): boolean {
    return this.auth.temPerfil([ADMIN, FARMACIA]);
  }

  get veTransporte(): boolean {
    return this.auth.temPerfil([ADMIN, TRANSPORTE]);
  }

  // Ainda não tem perfil próprio: só o admin vê
  get veHospital(): boolean {
    return this.auth.ehAdmin;
  }
}
