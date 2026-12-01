/**
 * The currency list beside a currency page: every NBP table A currency as a
 * link, the current one marked. On wide screens it sticks beside the page and
 * is open; on a phone it is a collapsed disclosure above the content.
 */

import { For, onCleanup, onMount } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { currencyName } from '../lib/currencies.ts';
import { currencyPath } from '../routes.ts';

export function CurrencySidebar(props: {
  codes: string[];
  current: string;
  names: Record<string, string> | undefined;
}) {
  let panel: HTMLDetailsElement | undefined;
  const query = window.matchMedia('(min-width: 861px)');
  const sync = () => {
    if (panel) {
      panel.open = query.matches;
    }
  };
  onMount(() => {
    sync();
    query.addEventListener('change', sync);
  });
  onCleanup(() => query.removeEventListener('change', sync));
  return (
    <nav aria-label={t('sidebar.label')}>
      <details
        class="sidebar"
        ref={(element) => {
          panel = element;
          sync();
        }}
      >
        <summary>{t('sidebar.title')}</summary>
        <ul>
          <For each={props.codes}>
            {(code) => (
              <li>
                <a
                  href={currencyPath(lang, code)}
                  aria-current={code === props.current ? 'page' : undefined}
                >
                  <span class="sidebar__code">{code}</span>
                  <span>{currencyName(lang, code, props.names?.[code])}</span>
                </a>
              </li>
            )}
          </For>
        </ul>
      </details>
    </nav>
  );
}
