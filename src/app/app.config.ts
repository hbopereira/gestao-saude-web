import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withNavigationErrorHandler, withRouterConfig } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './seguranca/auth.interceptor';
import { AuthService } from './seguranca/auth.service';
import { NovaVersaoService } from './util/nova-versao.service';

// Datas e números no formato brasileiro (ex.: segunda-feira, 1.234)
registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      // Quem usa o Voltar do navegador e decide ficar na tela não perde o histórico
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
      withNavigationErrorHandler((erro) => void inject(NovaVersaoService).tratar(erro)),
    ),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideHttpClient(withInterceptors([authInterceptor])),
    // Recupera a sessão pelo cookie antes de abrir a primeira tela
    provideAppInitializer(() => inject(AuthService).restaurarSessao()),
  ],
};
