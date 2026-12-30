import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { APP_TEXTS } from '../app-texts';
import { LanguageChoice } from './language-choice';

/** Both languages side by side, so the visitor sees the present one and the other without a menu. */
@Component({
  selector: 'app-language-switch',
  templateUrl: './language-switch.html',
  styleUrl: './language-switch.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSwitch {
  protected readonly language = inject(LanguageChoice);
  protected readonly texts = this.language.select(APP_TEXTS);
  /** Each named in its own language, whatever the present one is. */
  protected readonly options = [
    { id: 'pl', short: 'PL', name: 'Polski' },
    { id: 'en', short: 'EN', name: 'English' },
  ] as const;
}
