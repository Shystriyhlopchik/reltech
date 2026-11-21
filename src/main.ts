import { bootstrapApplication } from '@angular/platform-browser';
import { provideZonelessChangeDetection } from '@angular/core';
import { LandingComponent } from './app/landing.component';

bootstrapApplication(LandingComponent, {
  providers: [provideZonelessChangeDetection()]
}).catch(error => console.error('Не удалось открыть сайт', error));
