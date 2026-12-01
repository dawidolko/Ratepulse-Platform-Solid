/**
 * The page frame: skip link, header with navigation, language switch and
 * theme toggle, the main landmark and the footer with sources, support links
 * and the time of the last data update.
 */

import type { JSX } from 'solid-js';
import { For, Show, createResource, createSignal, onCleanup, onMount } from 'solid-js';
import { lang, route, t } from '../app-state.ts';
import { AUTHOR_NAME, AUTHOR_URL, PATRONITE_URL, REPO_URL, SPONSORS_URL } from '../config.ts';
import { loadMeta } from '../lib/data.ts';
import { formatDate } from '../lib/format.ts';
import { setTheme, theme } from '../lib/theme.ts';
import { NAV_PAGES, PATHS, pathFor } from '../routes.ts';
import type { Lang } from '../routes.ts';
import { HeartIcon, LogoMark, MenuIcon, MoonIcon, SunIcon } from './Icons.tsx';

function otherLang(): Lang {
  return lang === 'pl' ? 'en' : 'pl';
}

function LanguageLink() {
  const target = otherLang();
  const href = `${pathFor(route, target)}${window.location.search}`;
  return (
    <a class="header__tool" href={href} hreflang={target} lang={target}>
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
      class="header__tool"
      aria-label={t(`header.theme.${next()}`)}
      onClick={() => setTheme(next())}
    >
      <Show when={theme() === 'dark'} fallback={<MoonIcon size={18} />}>
        <SunIcon size={18} />
      </Show>
    </button>
  );
}

function Header() {
  const [open, setOpen] = createSignal(false);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open()) {
      setOpen(false);
      document.getElementById('menu-button')?.focus();
    }
  };
  onMount(() => document.addEventListener('keydown', onKey));
  onCleanup(() => document.removeEventListener('keydown', onKey));
  return (
    <header class="header">
      <div class="header__inner">
        <a class="brand" href={PATHS.today[lang]}>
          <LogoMark />
          <span class="brand__name">Ratepulse</span>
          <span class="visually-hidden">, {t('header.home')}</span>
        </a>
        <button
          id="menu-button"
          type="button"
          class="header__tool header__menu"
          aria-expanded={open()}
          aria-controls="site-nav"
          onClick={() => setOpen(!open())}
        >
          <MenuIcon size={18} />
          <span>{t('header.menu')}</span>
        </button>
        <nav
          id="site-nav"
          class="nav"
          classList={{ 'is-open': open() }}
          aria-label={t('header.nav')}
        >
          <ul>
            <For each={NAV_PAGES}>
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
        </nav>
        <div class="header__tools">
          <LanguageLink />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const [meta] = createResource(loadMeta);
  const year = new Date().getFullYear();
  return (
    <footer class="footer">
      <div class="footer__inner">
        <section class="footer__block" aria-labelledby="footer-sources">
          <h2 id="footer-sources">{t('footer.sources')}</h2>
          <p>{t('footer.sourcesText')}</p>
          <Show when={meta()}>
            {(loaded) => (
              <p class="muted">
                {t('footer.updated', {
                  date: formatDate(lang, loaded().updatedAt.slice(0, 10)),
                })}
              </p>
            )}
          </Show>
          <p class="muted">{t('footer.disclaimer')}</p>
        </section>
        <section class="footer__block" aria-labelledby="footer-site">
          <h2 id="footer-site">{t('footer.site')}</h2>
          <ul class="footer__links">
            <li>
              <a href={PATHS.data[lang]}>{t('nav.data')}</a>
            </li>
            <li>
              <a href={PATHS.accessibility[lang]}>{t('nav.accessibility')}</a>
            </li>
            <li>
              <a href={PATHS.support[lang]}>{t('nav.support')}</a>
            </li>
            <li>
              <a href={REPO_URL}>{t('footer.code')}</a>
            </li>
          </ul>
        </section>
        <section class="footer__block" aria-labelledby="footer-support">
          <h2 id="footer-support">{t('footer.support')}</h2>
          <p>{t('footer.supportText')}</p>
          <ul class="footer__links">
            <li>
              <a class="support-link" href={SPONSORS_URL}>
                <HeartIcon size={14} />
                <span>GitHub Sponsors</span>
              </a>
            </li>
            <Show when={PATRONITE_URL}>
              <li>
                <a class="support-link" href={PATRONITE_URL}>
                  <HeartIcon size={14} />
                  <span>Patronite</span>
                </a>
              </li>
            </Show>
          </ul>
        </section>
      </div>
      <p class="footer__legal">
        © {year} <a href={AUTHOR_URL}>{AUTHOR_NAME}</a>. {t('footer.license')}
      </p>
    </footer>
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
        {props.children}
      </main>
      <Footer />
    </>
  );
}
