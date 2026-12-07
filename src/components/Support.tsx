/**
 * Support placements: the heart pill of the header with its small panel, the
 * support section at the end of the menu drawer, and the footer support block.
 * All three offer GitHub Sponsors and Buy Coffee, open them in a new tab and
 * say so to screen readers.
 *
 * The pill opens its panel after a short mouse hover and closes it a moment
 * after the pointer leaves; keyboard focus and a click or tap open it too.
 * Escape, a click elsewhere or focus leaving the widget close it, and Escape
 * returns focus to the pill. At mid widths the pill shows only the heart, with
 * the label kept for screen readers and in the title; where the navigation
 * folds into the drawer, the drawer ends with the same two options instead.
 * The footer block marks its two links with data-support for the checks.
 */

import { For, createSignal, onCleanup, onMount } from 'solid-js';
import { t } from '../app-state.ts';
import { BUYCOFFEE_URL, SPONSORS_URL } from '../config.ts';
import { CupIcon, GitHubIcon, HeartFillIcon } from './Icons.tsx';

const OPTIONS = [
  {
    href: SPONSORS_URL,
    name: 'GitHub Sponsors',
    note: 'support.sponsorsNote',
    Icon: GitHubIcon,
  },
  {
    href: BUYCOFFEE_URL,
    name: 'Buy Coffee',
    note: 'support.coffeeNote',
    Icon: CupIcon,
  },
];

function newTab(): string {
  return ` ${t('support.newTab')}`;
}

function SupportOptions() {
  return (
    <>
      <p class="support-panel__pitch">{t('support.navPitch')}</p>
      <For each={OPTIONS}>
        {(option) => (
          <a class="support-option" href={option.href} target="_blank" rel="noopener noreferrer">
            <option.Icon size={22} class="support-option__icon" />
            <span class="support-option__text">
              <strong>{option.name}</strong>
              <small>{t(option.note)}</small>
            </span>
            <span class="visually-hidden">{newTab()}</span>
          </a>
        )}
      </For>
    </>
  );
}

export function NavSupport() {
  const [open, setOpen] = createSignal(false);
  let root: HTMLDivElement | undefined;
  let button: HTMLButtonElement | undefined;
  let timer: number | undefined;
  let returning = false;

  const set = (next: boolean) => {
    window.clearTimeout(timer);
    setOpen(next);
  };
  const later = (next: boolean) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => setOpen(next), next ? 150 : 250);
  };
  const onKey = (event: KeyboardEvent) => {
    if (!open() || event.key !== 'Escape') {
      return;
    }
    set(false);
    returning = true;
    button?.focus();
    returning = false;
  };
  const onClick = (event: MouseEvent) => {
    if (open() && event.target instanceof Node && !root?.contains(event.target)) {
      set(false);
    }
  };
  const onFocusIn = (event: FocusEvent) => {
    const from = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (
      button &&
      !returning &&
      event.target === button &&
      !root?.contains(from) &&
      button.matches(':focus-visible')
    ) {
      set(true);
    }
  };
  const onFocusOut = (event: FocusEvent) => {
    const to = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (!root?.contains(to)) {
      set(false);
    }
  };

  onMount(() => {
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
  });
  onCleanup(() => {
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('click', onClick);
    window.clearTimeout(timer);
  });

  return (
    <div
      ref={root}
      class="nav-support"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') {
          later(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') {
          later(false);
        }
      }}
      onFocusIn={onFocusIn}
      onFocusOut={onFocusOut}
    >
      <button
        ref={button}
        type="button"
        class="tool support-pill"
        aria-expanded={open()}
        aria-controls="nav-support-panel"
        title={t('support.navTitle')}
        onClick={() => set(!open())}
      >
        <HeartFillIcon size={16} class="support-heart" />
        <span class="support-pill__label">{t('support.navLabel')}</span>
      </button>
      <div id="nav-support-panel" class="support-panel" hidden={!open()}>
        <SupportOptions />
      </div>
    </div>
  );
}

export function MenuSupport() {
  return (
    <div class="menu-support" role="group" aria-labelledby="menu-support-title">
      <p class="menu-support__title" id="menu-support-title">
        <HeartFillIcon size={16} class="support-heart" />
        <span>{t('support.navLabel')}</span>
      </p>
      <SupportOptions />
    </div>
  );
}

export function SupportBlock() {
  return (
    <section class="footer__support" aria-labelledby="footer-support">
      <div>
        <h2 id="footer-support">{t('support.blockTitle')}</h2>
        <p>{t('support.pitch')}</p>
      </div>
      <ul class="support-links">
        <li>
          <a
            class="footer-button support-choice"
            href={SPONSORS_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-support="sponsors"
          >
            <GitHubIcon size={18} />
            <span>GitHub Sponsors</span>
            <HeartFillIcon size={14} class="support-heart" />
            <span class="visually-hidden">{newTab()}</span>
          </a>
        </li>
        <li>
          <a
            class="footer-button support-choice"
            href={BUYCOFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-support="coffee"
          >
            <CupIcon size={20} />
            <span>Buy Coffee</span>
            <span class="visually-hidden">{newTab()}</span>
          </a>
        </li>
      </ul>
    </section>
  );
}
