/**
 * The page frame: skip link, header with navigation, the support pill and one
 * toolbar of equal cells (base currency, language, theme), the main landmark
 * opened by the ticker, and the footer with sources, the support block, the
 * time of the last data update and the back-to-top and install buttons. The
 * install button stays hidden until public/pwa.js marks the page installable
 * in <html data-pwa>.
 */

import type { JSX } from 'solid-js';
import { For, Show, createResource, createSignal, onCleanup, onMount } from 'solid-js';
import { base, chooseBase, lang, route, t } from '../app-state.ts';
import { AUTHOR_NAME, AUTHOR_URL, PATRONITE_URL, REPO_URL } from '../config.ts';
import { baseOptions } from '../lib/board.ts';
import { currencyName } from '../lib/currencies.ts';
import { loadEcbRecent, loadMeta, loadNbpRecent } from '../lib/data.ts';
import { formatDate } from '../lib/format.ts';
import { setTheme, theme } from '../lib/theme.ts';
import { NAV_PAGES, PATHS, pathFor } from '../routes.ts';
import type { StaticPage } from '../routes.ts';
import type { Lang } from '../routes.ts';
import {
  ChevronIcon,
  CloseIcon,
  DownloadIcon,
  HeartIcon,
  LogoMark,
  MenuIcon,
  MoonIcon,
  SunIcon,
  UpIcon,
} from './Icons.tsx';
import { Breadcrumbs } from './Breadcrumbs.tsx';
import { CurrencySidebar } from './CurrencySidebar.tsx';
import { isStale } from './Landing.tsx';
import { NextSteps } from './NextSteps.tsx';
import { OnThisPage } from './OnThisPage.tsx';
import { MenuSupport, NavSupport, SupportBlock } from './Support.tsx';
import { Ticker } from './Ticker.tsx';

const EXTRA_PAGES: StaticPage[] = ['data', 'accessibility', 'support'];

function otherLang(): Lang {
  return lang === 'pl' ? 'en' : 'pl';
}

function BaseSelect() {
  const [ecb] = createResource(loadEcbRecent);
  const codes = () => {
    const list = baseOptions(ecb()?.data ?? null);
    return list.includes(base()) ? list : [base(), ...list];
  };
  return (
    <div class="tool tool--select" title={t('header.baseHint')}>
      <span class="tool__value" aria-hidden="true">
        {base()}
      </span>
      <ChevronIcon direction="down" size={14} class="tool__chevron" />
      <select
        id="header-base"
        aria-label={t('header.base')}
        value={base()}
        onChange={(event) => chooseBase(event.currentTarget.value)}
      >
        <For each={codes()}>
          {(code) => (
            <option value={code} selected={code === base()}>
              {code} {currencyName(lang, code)}
            </option>
          )}
        </For>
      </select>
    </div>
  );
}

function LanguageLink() {
  const target = otherLang();
  const href = `${pathFor(route, target)}${window.location.search}`;
  return (
    <a class="tool header__tool" href={href} hreflang={target} lang={target}>
      <span aria-hidden="true">{target.toUpperCase()}</span>
      <span class="visually-hidden">{t('header.language')}</span>
    </a>
  );
}

function ThemeToggle() {
  const next = () => (theme() === 'dark' ? 'light' : 'dark');
  return (
    <button
      type="button"
      class="tool header__tool"
      aria-label={t(`header.theme.${next()}`)}
      onClick={() => setTheme(next())}
    >
      <Show when={theme() === 'dark'} fallback={<MoonIcon size={18} />}>
        <SunIcon size={18} />
      </Show>
    </button>
  );
}

function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter(
    (element) => element.offsetParent !== null || element === document.activeElement,
  );
}

function setPageInert(inert: boolean): void {
  for (const selector of ['#main', '.footer', '.skip-link', '.header__bar']) {
    document.querySelector(selector)?.toggleAttribute('inert', inert);
  }
}

function Header() {
  const [open, setOpen] = createSignal(false);
  let drawer: HTMLElement | undefined;
  const close = (restoreFocus: boolean) => {
    setOpen(false);
    setPageInert(false);
    if (restoreFocus) {
      document.getElementById('menu-button')?.focus();
    }
  };
  const openDrawer = () => {
    setOpen(true);
    setPageInert(true);
    queueMicrotask(() => (drawer ? focusableIn(drawer)[0]?.focus() : undefined));
  };
  const onKey = (event: KeyboardEvent) => {
    if (!open() || !drawer) {
      return;
    }
    if (event.key === 'Escape') {
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      const items = focusableIn(drawer);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };
  const onResize = () => {
    if (open() && window.matchMedia('(min-width: 1000px)').matches) {
      close(false);
    }
  };
  onMount(() => {
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
  });
  onCleanup(() => {
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
  });
  return (
    <header class="header">
      <div class="header__inner header__bar">
        <a class="brand" href={PATHS.today[lang]}>
          <LogoMark />
          <span class="brand__name">Ratepulse</span>
          <span class="visually-hidden">, {t('header.home')}</span>
        </a>
        <nav class="nav nav--desktop" aria-label={t('header.nav')}>
          <NavLinks />
        </nav>
        <div class="header__tools">
          <NavSupport />
          <div class="toolbar">
            <BaseSelect />
            <LanguageLink />
            <ThemeToggle />
          </div>
          <button
            id="menu-button"
            type="button"
            class="tool header__menu"
            aria-expanded={open()}
            aria-controls="site-drawer"
            onClick={openDrawer}
          >
            <MenuIcon size={18} />
            <span class="header__menu-label">{t('header.menu')}</span>
          </button>
        </div>
      </div>
      <Show when={open()}>
        <div class="drawer">
          <button
            type="button"
            class="drawer__backdrop"
            tabindex="-1"
            aria-hidden="true"
            onClick={() => close(true)}
          />
          <nav
            id="site-drawer"
            class="drawer__panel"
            aria-label={t('header.nav')}
            ref={(element) => {
              drawer = element;
            }}
          >
            <button type="button" class="tool drawer__close" onClick={() => close(true)}>
              <CloseIcon size={18} />
              <span>{t('header.close')}</span>
            </button>
            <NavLinks />
            <ul class="drawer__extra">
              <For each={EXTRA_PAGES}>
                {(page) => (
                  <li>
                    <a
                      href={PATHS[page][lang]}
                      aria-current={route.page === page ? 'page' : undefined}
                    >
                      {t(`nav.${page}`)}
                    </a>
                  </li>
                )}
              </For>
            </ul>
            <MenuSupport />
          </nav>
        </div>
      </Show>
    </header>
  );
}

function NavLinks() {
  return (
    <ul>
      <For each={NAV_PAGES}>
        {(page) => (
          <li>
            <a href={PATHS[page][lang]} aria-current={route.page === page ? 'page' : undefined}>
              {t(`nav.${page}`)}
            </a>
          </li>
        )}
      </For>
    </ul>
  );
}

function Footer() {
  const [meta] = createResource(loadMeta);
  const year = new Date().getFullYear();
  const target = otherLang();
  return (
    <footer class="footer">
      <div class="footer__inner">
        <section class="footer__block" aria-labelledby="footer-sources">
          <h2 id="footer-sources">{t('footer.sources')}</h2>
          <p>{t('footer.sourcesText')}</p>
          <Show when={meta()}>
            {(loaded) => (
              <p class="muted">
                {t(isStale(loaded().updatedAt) ? 'footer.stale' : 'footer.updated', {
                  date: formatDate(lang, loaded().updatedAt.slice(0, 10)),
                })}
              </p>
            )}
          </Show>
          <p class="muted">{t('footer.disclaimer')}</p>
        </section>
        <nav class="footer__block" aria-labelledby="footer-site">
          <h2 id="footer-site">{t('footer.site')}</h2>
          <ul class="footer__links">
            <For each={[...NAV_PAGES, ...EXTRA_PAGES]}>
              {(page) => (
                <li>
                  <a href={PATHS[page][lang]}>{t(`nav.${page}`)}</a>
                </li>
              )}
            </For>
          </ul>
        </nav>
        <section class="footer__block" aria-labelledby="footer-project">
          <h2 id="footer-project">{t('footer.project')}</h2>
          <p>{t('footer.supportText')}</p>
          <ul class="footer__links">
            <Show when={PATRONITE_URL}>
              <li>
                <a class="support-link" href={PATRONITE_URL} rel="noopener noreferrer">
                  <HeartIcon size={14} />
                  <span>Patronite</span>
                </a>
              </li>
            </Show>
            <li>
              <a href={REPO_URL} rel="noopener noreferrer">
                {t('footer.code')}
              </a>
            </li>
            <li>
              <a
                href={`${pathFor(route, target)}${window.location.search}`}
                hreflang={target}
                lang={target}
              >
                {t('footer.language')}
              </a>
            </li>
          </ul>
        </section>
        <SupportBlock />
      </div>
      <div class="footer__legal">
        <p>
          © {year}{' '}
          <a href={AUTHOR_URL} rel="noopener noreferrer">
            {AUTHOR_NAME}
          </a>
          . {t('footer.license')}
        </p>
        <div class="footer__actions">
          <button type="button" class="footer-button footer-install" data-pwa-install>
            <DownloadIcon size={16} />
            <span>{t('footer.install')}</span>
          </button>
          <button type="button" class="to-top" onClick={scrollToTop}>
            <UpIcon size={16} />
            <span>{t('footer.top')}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}

function scrollToTop(): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  const main = document.getElementById('main');
  main?.focus({ preventScroll: true });
}

function CurrencyAside() {
  const [nbp] = createResource(loadNbpRecent);
  return (
    <Show when={nbp()} fallback={<div class="sidebar sidebar--empty" aria-hidden="true" />}>
      {(loaded) => (
        <CurrencySidebar
          codes={Object.keys(loaded().data.rates).sort()}
          current={route.code ?? ''}
          names={loaded().data.names}
        />
      )}
    </Show>
  );
}

export function Layout(props: { children: JSX.Element }) {
  return (
    <>
      <a class="skip-link" href="#main">
        {t('header.skip')}
      </a>
      <Header />
      <main id="main" class="main" tabindex="-1">
        <Ticker />
        <Show
          when={route.page === 'today'}
          fallback={
            <div class="container with-sidebar">
              <aside class="side">
                <OnThisPage />
                <Show when={route.page === 'currency'}>
                  <CurrencyAside />
                </Show>
              </aside>
              <div class={`with-sidebar__main page-${route.page}`}>
                <Breadcrumbs />
                {props.children}
                <NextSteps />
              </div>
            </div>
          }
        >
          {props.children}
        </Show>
      </main>
      <Footer />
    </>
  );
}
