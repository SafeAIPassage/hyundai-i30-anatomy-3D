import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LanguageChoice } from '../../language/language-choice';
import type { TeardownLayout, TeardownTexts } from '../model/teardown';
import { UI_TEXTS } from './ui-texts';

/** After the last step: put it back together, or open the page of a part. */
@Component({
  selector: 'app-teardown-finale',
  imports: [RouterLink],
  templateUrl: './teardown-finale.html',
  styleUrl: './teardown-finale.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.short]': '!cards().length', '[class.crowded]': 'crowded()' },
})
export class TeardownFinale {
  readonly layout = input.required<TeardownLayout>();
  readonly texts = input.required<TeardownTexts>();
  /** The button takes the place of the last text beside the scene. */
  readonly crowded = input(false);
  readonly reassemble = output<void>();

  protected readonly ui = inject(LanguageChoice).select(UI_TEXTS);
  protected readonly cards = computed(() =>
    Object.entries(this.layout().parts).flatMap(([id, { opens, picture }]) => {
      const { name, sentence } = this.texts().parts[id];
      return opens ? [{ path: opens, picture, name, sentence }] : [];
    }),
  );
}
