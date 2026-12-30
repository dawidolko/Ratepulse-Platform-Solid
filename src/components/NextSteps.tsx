/**
 * The strip before the footer on every inner page: three related pages, each
 * with a one-line reason to go there.
 */

import { For } from 'solid-js';
import { lang, route, t } from '../app-state.ts';
import { PATHS } from '../routes.ts';
import type { StaticPage } from '../routes.ts';
import { ChevronIcon } from './Icons.tsx';

const RELATED: Record<string, StaticPage[]> = {
  history: ['gold', 'trip', 'watch'],
  gold: ['history', 'trip', 'watch'],
  currency: ['history', 'trip', 'watch'],
  trip: ['watch', 'history', 'gold'],
  watch: ['today', 'history', 'trip'],
  data: ['today', 'history', 'gold'],
  support: ['today', 'trip', 'watch'],
  accessibility: ['today', 'history', 'trip'],
  notFound: ['today', 'history', 'gold'],
};

export function NextSteps() {
  const pages = RELATED[route.page] ?? RELATED.notFound ?? [];
  return (
    <section class="next" aria-labelledby="next-title">
      <h2 id="next-title">{t('next.title')}</h2>
      <ul class="next__list">
        <For each={pages}>
          {(page) => (
            <li>
              <a class="next__link" href={PATHS[page][lang]}>
                <span class="next__name">
                  {t(`nav.${page}`)}
                  <ChevronIcon direction="right" size={14} />
                </span>
                <span class="next__text">{t(`next.${page}`)}</span>
              </a>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}
