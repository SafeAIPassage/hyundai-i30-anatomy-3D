import { ChangeDetectionStrategy, Component } from '@angular/core';

import { TeardownView } from '../../teardown/view/teardown-view';
import { engine } from '../../teardowns/engine';

@Component({
  selector: 'app-engine-page',
  imports: [TeardownView],
  templateUrl: './engine-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnginePage {
  protected readonly engine = engine;
}
