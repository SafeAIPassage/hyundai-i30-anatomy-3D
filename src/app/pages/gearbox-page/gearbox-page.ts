import { ChangeDetectionStrategy, Component } from '@angular/core';

import { TeardownView } from '../../teardown/view/teardown-view';
import { gearbox } from '../../teardowns/gearbox';

@Component({
  selector: 'app-gearbox-page',
  imports: [TeardownView],
  templateUrl: './gearbox-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GearboxPage {
  protected readonly gearbox = gearbox;
}
