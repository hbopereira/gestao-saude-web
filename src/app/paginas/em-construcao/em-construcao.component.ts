import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-em-construcao',
  templateUrl: './em-construcao.component.html',
})
export class EmConstrucaoComponent {
  titulo = inject(ActivatedRoute).snapshot.title;
}
