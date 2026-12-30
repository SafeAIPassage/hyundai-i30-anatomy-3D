import { ChangeDetectionStrategy, Component } from '@angular/core';

import { TeardownView } from '../../teardown/view/teardown-view';
import { car } from '../../teardowns/car';

@Component({
  selector: 'app-car-page',
  imports: [TeardownView],
  templateUrl: './car-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarPage {
  protected readonly car = car;
}
