import { Component } from '@angular/core';

import { EMPRESA } from '../../constantes/empresa';

@Component({
  selector: 'app-rodape',
  templateUrl: './rodape.component.html',
  styleUrl: './rodape.component.css',
})
export class RodapeComponent {
  empresa = EMPRESA;
  ano = new Date().getFullYear();

  // Só números, para o link de telefone funcionar no celular
  telefoneLink = 'tel:+55' + EMPRESA.telefone.replace(/\D/g, '');
}
