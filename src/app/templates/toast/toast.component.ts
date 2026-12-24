import { Component, inject } from '@angular/core';
import { NgFor } from '@angular/common';

import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast',
  imports: [NgFor],
  templateUrl: './toast.component.html',
  styleUrl: './toast.component.css',
})
export class ToastComponent {
  toast = inject(ToastService);
}
