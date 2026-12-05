/**
 * The visible breadcrumb above every inner page: a link to the home page and
 * the current page, marked with aria-current. It reads the same trail as the
 * BreadcrumbList JSON-LD that the prerender step writes into the page.
 */

import { For, Show } from 'solid-js';
import { lang, route, t } from '../app-state.ts';
import { breadcrumbTrail } from '../lib/breadcrumbs.ts';

export function Breadcrumbs() {
  const trail = breadcrumbTrail(lang, route.page, route.code);
  return (
    <Show when={trail.length > 1}>
      <nav class="crumbs" aria-label={t('breadcrumb.label')}>
        <ol>
          <For each={trail}>
            {(crumb, index) => (
              <li>
                <Show
                  when={index() < trail.length - 1}
                  fallback={<span aria-current="page">{crumb.name}</span>}
                >
                  <a href={crumb.path}>{crumb.name}</a>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </nav>
    </Show>
  );
}
