import { Component, inject } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';

import { ADMIN, DO_HOSPITAL, FARMACIA, FATURAMENTO, POSTO, TRANSPORTE } from '../../constantes/perfis';
import { PainelFarmaciaComponent } from '../../farmacia/paginas/painel-farmacia/painel-farmacia.component';
import { FaturamentoComponent } from '../../hospital/paginas/faturamento/faturamento.component';
import { PainelHospitalComponent } from '../../hospital/paginas/painel-hospital/painel-hospital.component';
import { RetornoComponent } from '../../hospital/paginas/retorno/retorno.component';
import { AuthService } from '../../seguranca/auth.service';
import { AvisoBackupComponent } from './components/aviso-backup/aviso-backup.component';
import { PainelTransporteComponent } from '../../transporte/paginas/painel-transporte/painel-transporte.component';

// Tela inicial: cada perfil vê os indicadores dos módulos a que tem acesso; o admin vê todos
@Component({
  selector: 'app-inicio',
  imports: [AvisoBackupComponent, DatePipe, FaturamentoComponent, NgIf, PainelFarmaciaComponent, PainelHospitalComponent, PainelTransporteComponent, RetornoComponent],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent {
  auth = inject(AuthService);

  hoje = new Date();
  saudacao = this.hoje.getHours() < 12 ? 'Bom dia' : this.hoje.getHours() < 18 ? 'Boa tarde' : 'Boa noite';

  get veBackup(): boolean {
    return this.auth.temPerfil([ADMIN]);
  }

  get veFarmacia(): boolean {
    return this.auth.temPerfil([ADMIN, FARMACIA]);
  }

  get veTransporte(): boolean {
    return this.auth.temPerfil([ADMIN, TRANSPORTE]);
  }

  // Para o posto, a tela inicial já é a lista de quem acompanhar
  get vePosto(): boolean {
    return this.auth.temPerfil([POSTO]);
  }

  // Para o faturamento também: a tela do mês
  get veFaturamento(): boolean {
    return this.auth.temPerfil([FATURAMENTO]);
  }

  get veHospital(): boolean {
    return this.auth.temPerfil([...DO_HOSPITAL, FATURAMENTO]);
  }
}
