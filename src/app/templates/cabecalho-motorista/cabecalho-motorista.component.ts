import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../seguranca/auth.service';

// No lugar do menu, para quem só usa a tela do motorista
@Component({
  selector: 'app-cabecalho-motorista',
  imports: [RouterLink],
  templateUrl: './cabecalho-motorista.component.html',
  styleUrl: './cabecalho-motorista.component.css',
})
export class CabecalhoMotoristaComponent {
  auth = inject(AuthService);
}
