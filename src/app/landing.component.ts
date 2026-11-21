import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { mountLanding } from './landing-interactions.js';

@Component({
  selector: 'rt-root',
  standalone: true,
  templateUrl: './landing.generated.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroy = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const dispose = mountLanding(this.host.nativeElement);
      this.destroy.onDestroy(dispose);
    });
  }
}
