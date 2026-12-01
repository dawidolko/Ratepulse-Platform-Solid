/**
 * The "On this page" list beside every inner page. It reads the h2 headings
 * of the page (giving any without an id one), follows them as the reader
 * scrolls (IntersectionObserver) and marks the current one with
 * aria-current="location". The address hash follows the current section.
 * On a phone it is a collapsed disclosure above the content.
 */

import { For, Show, createSignal, onCleanup, onMount } from 'solid-js';
import { route, t } from '../app-state.ts';

const RESERVE = new Set(['currency', 'gold', 'history']);

interface Section {
  id: string;
  text: string;
}

function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/ł/g, 'l')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

function headings(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('.with-sidebar__main h2')].filter(
    (heading) => !heading.classList.contains('visually-hidden') && heading.textContent?.trim(),
  );
}

function ensureIds(list: HTMLElement[]): Section[] {
  const used = new Set<string>();
  return list.map((heading) => {
    let id = heading.id;
    if (!id) {
      const base = slug(heading.textContent ?? '');
      id = base;
      for (let n = 2; used.has(id) || document.getElementById(id); n += 1) {
        id = `${base}-${n}`;
      }
      heading.id = id;
    }
    used.add(id);
    return { id, text: heading.textContent?.trim() ?? id };
  });
}

export function OnThisPage() {
  const [sections, setSections] = createSignal<Section[]>([]);
  const [active, setActive] = createSignal('');
  let panel: HTMLDetailsElement | undefined;
  let observer: IntersectionObserver | null = null;
  let mutations: MutationObserver | null = null;
  let frame = 0;
  const visible = new Set<string>();
  const query = window.matchMedia('(min-width: 861px)');
  const sync = () => {
    if (panel) {
      panel.open = query.matches;
    }
  };

  const follow = () => {
    const list = headings();
    const found = ensureIds(list);
    const same =
      found.length === sections().length &&
      found.every(
        (item, index) => item.id === sections()[index]?.id && item.text === sections()[index]?.text,
      );
    if (same) {
      return;
    }
    setSections(found);
    observer?.disconnect();
    visible.clear();
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visible.add(entry.target.id);
          } else {
            visible.delete(entry.target.id);
          }
        }
        const first = found.find((item) => visible.has(item.id));
        if (first && first.id !== active()) {
          setActive(first.id);
          if (window.scrollY > 120) {
            window.history.replaceState(
              null,
              '',
              `${window.location.pathname}${window.location.search}#${first.id}`,
            );
          }
        }
      },
      { rootMargin: '-72px 0px -60% 0px' },
    );
    for (const heading of list) {
      observer.observe(heading);
    }
  };

  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(follow);
  };

  onMount(() => {
    sync();
    query.addEventListener('change', sync);
    follow();
    const main = document.querySelector('.with-sidebar__main');
    if (main) {
      mutations = new MutationObserver(schedule);
      mutations.observe(main, { childList: true, subtree: true });
    }
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash) {
      let tries = 0;
      const jump = () => {
        const target = document.getElementById(hash);
        if (target) {
          target.scrollIntoView();
        } else if (tries < 20) {
          tries += 1;
          window.setTimeout(jump, 150);
        }
      };
      jump();
    }
  });
  onCleanup(() => {
    cancelAnimationFrame(frame);
    query.removeEventListener('change', sync);
    observer?.disconnect();
    mutations?.disconnect();
  });

  return (
    <Show
      when={sections().length > 1}
      fallback={
        RESERVE.has(route.page) ? <div class="sidebar sidebar--empty" aria-hidden="true" /> : null
      }
    >
      <nav aria-label={t('toc.label')}>
        <details
          class="sidebar toc"
          ref={(element) => {
            panel = element;
            sync();
          }}
        >
          <summary>{t('toc.title')}</summary>
          <ul>
            <For each={sections()}>
              {(section) => (
                <li>
                  <a
                    href={`#${section.id}`}
                    aria-current={section.id === active() ? 'location' : undefined}
                    onClick={() => setActive(section.id)}
                  >
                    {section.text}
                  </a>
                </li>
              )}
            </For>
          </ul>
        </details>
      </nav>
    </Show>
  );
}
