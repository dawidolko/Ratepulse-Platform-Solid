/**
 * The text pages: about the data (sources, schedule, terms, downloads),
 * support, the accessibility statement and the not-found page.
 */

import { For, Show, createResource } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { CupIcon, HeartIcon } from '../components/Icons.tsx';
import { BUYCOFFEE_URL, PATRONITE_URL, REPO_URL, SPONSORS_URL } from '../config.ts';
import { loadMeta } from '../lib/data.ts';
import { formatDate } from '../lib/format.ts';
import { PATHS } from '../routes.ts';

const SOURCE_ROWS = [
  { key: 'nbpA', url: 'https://api.nbp.pl/' },
  { key: 'nbpB', url: 'https://api.nbp.pl/' },
  { key: 'nbpC', url: 'https://api.nbp.pl/' },
  { key: 'nbpGold', url: 'https://api.nbp.pl/' },
  { key: 'ecb', url: 'https://frankfurter.dev/' },
];

const DOWNLOADS = [
  'data/meta.json',
  'data/nbp/a-recent.json',
  'data/nbp/b-recent.json',
  'data/nbp/c-recent.json',
  'data/nbp/gold.json',
  'data/nbp/a/EUR.json',
  'data/ecb/recent.json',
  'data/ecb/USD.json',
];

function Paragraphs(props: { prefix: string; count: number }) {
  return (
    <For each={Array.from({ length: props.count }, (_, index) => index + 1)}>
      {(index) => <p>{t(`${props.prefix}.p${index}`)}</p>}
    </For>
  );
}

interface Credit {
  title: string;
  author: string;
  source: string;
  license: string;
  country: string;
  note: string;
  pl?: { title: string; license: string; country: string; note: string };
}

async function loadCredits(): Promise<Credit[]> {
  const response = await fetch('/credits.json');
  const file = (await response.json()) as { images: Credit[] };
  return file.images;
}

function ImageCredits() {
  const [credits] = createResource(loadCredits);
  return (
    <>
      <h2 id="image-credits">{t('data.creditsTitle')}</h2>
      <p>{t('data.creditsText')}</p>
      <ul class="plain-list">
        <For each={credits()}>
          {(credit) => {
            const local = lang === 'pl' && credit.pl ? credit.pl : credit;
            return (
              <li>
                <a href={credit.source} rel="noopener noreferrer">
                  {local.title}
                </a>
                {'. '}
                {t('data.creditsLine', {
                  author: credit.author,
                  license: local.license,
                  country: local.country,
                })}{' '}
                {local.note}
                <Show when={lang === 'pl' && credit.pl}>
                  {' '}
                  <span class="credit-original">
                    {t('data.creditsOriginal')}: <span lang="en">{credit.title}</span>{' '}
                    <span class="lang-badge" lang="en">
                      EN
                    </span>
                  </span>
                </Show>
              </li>
            );
          }}
        </For>
      </ul>
    </>
  );
}

export function DataPage() {
  const [meta] = createResource(loadMeta);
  return (
    <article class="prose">
      <header class="page-head">
        <h1 id="page-title">{t('data.title')}</h1>
        <p class="lede">{t('data.lede')}</p>
      </header>

      <h2>{t('data.sourcesTitle')}</h2>
      <div class="table-scroll" tabindex="0" role="region" aria-label={t('data.sourcesTitle')}>
        <table class="data-table data-table--sources">
          <caption class="visually-hidden">{t('data.sourcesCaption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('data.col.dataset')}</th>
              <th scope="col">{t('data.col.range')}</th>
              <th scope="col">{t('data.col.latest')}</th>
            </tr>
          </thead>
          <tbody>
            <For each={SOURCE_ROWS}>
              {(row) => {
                const entry = () => meta()?.sources[row.key];
                return (
                  <tr>
                    <th scope="row">
                      <a href={row.url} rel="noopener noreferrer">
                        {t(`data.dataset.${row.key}`)}
                      </a>
                    </th>
                    <td data-label={t('data.col.range')}>
                      <Show when={entry()} fallback={'–'}>
                        {(value) =>
                          `${formatDate(lang, value().first, 'short')} – ${formatDate(lang, value().last, 'short')}`
                        }
                      </Show>
                    </td>
                    <td data-label={t('data.col.latest')}>
                      <Show when={entry()} fallback={'–'}>
                        {(value) => (
                          <>
                            {value().reference ?? formatDate(lang, value().last)}
                            <Show when={value().currencies}>
                              {(count) => <>, {t('data.currencies', { count: count() })}</>}
                            </Show>
                          </>
                        )}
                      </Show>
                    </td>
                  </tr>
                );
              }}
            </For>
          </tbody>
        </table>
      </div>

      <h2>{t('data.scheduleTitle')}</h2>
      <Paragraphs prefix="data.schedule" count={2} />
      <h2>{t('data.computedTitle')}</h2>
      <Paragraphs prefix="data.computed" count={3} />
      <h2>{t('data.termsTitle')}</h2>
      <Paragraphs prefix="data.terms" count={3} />
      <h2>{t('data.downloadsTitle')}</h2>
      <p>{t('data.downloadsText')}</p>
      <ul class="plain-list">
        <For each={DOWNLOADS}>
          {(path) => (
            <li>
              <a href={`/${path}`}>
                <code>/{path}</code>
              </a>
            </li>
          )}
        </For>
      </ul>
      <p>
        {t('data.codeText')}{' '}
        <a href={REPO_URL} rel="noopener noreferrer">
          {t('footer.code')}
        </a>
      </p>
      <ImageCredits />
    </article>
  );
}

export function SupportPage() {
  return (
    <article class="prose">
      <header class="page-head">
        <h1 id="page-title">{t('support.title')}</h1>
        <p class="lede">{t('support.lede')}</p>
      </header>
      <Paragraphs prefix="support" count={2} />
      <div class="support-actions">
        <a class="button button--primary" href={SPONSORS_URL} rel="noopener noreferrer">
          <HeartIcon size={16} />
          <span>{t('support.sponsors')}</span>
        </a>
        <a class="button" href={BUYCOFFEE_URL} rel="noopener noreferrer">
          <CupIcon size={18} />
          <span>{t('support.coffee')}</span>
        </a>
        <Show when={PATRONITE_URL}>
          <a class="button" href={PATRONITE_URL} rel="noopener noreferrer">
            <HeartIcon size={16} />
            <span>{t('support.patronite')}</span>
          </a>
        </Show>
      </div>
      <h2>{t('support.otherTitle')}</h2>
      <p>
        {t('support.otherText')}{' '}
        <a href={`${REPO_URL}/issues`} rel="noopener noreferrer">
          {t('support.issues')}
        </a>
      </p>
    </article>
  );
}

export function AccessibilityPage() {
  return (
    <article class="prose">
      <header class="page-head">
        <h1 id="page-title">{t('a11y.title')}</h1>
        <p class="lede">{t('a11y.lede')}</p>
      </header>
      <h2>{t('a11y.doneTitle')}</h2>
      <ul class="plain-list plain-list--bullets">
        <For each={[1, 2, 3, 4, 5, 6]}>{(index) => <li>{t(`a11y.done.${index}`)}</li>}</For>
      </ul>
      <h2>{t('a11y.panelTitle')}</h2>
      <p>{t('a11y.panelText')}</p>
      <h2>{t('a11y.limitsTitle')}</h2>
      <ul class="plain-list plain-list--bullets">
        <For each={[1, 2, 3]}>{(index) => <li>{t(`a11y.limits.${index}`)}</li>}</For>
      </ul>
      <h2>{t('a11y.contactTitle')}</h2>
      <p>
        {t('a11y.contactText')}{' '}
        <a href={`${REPO_URL}/issues`} rel="noopener noreferrer">
          {t('support.issues')}
        </a>
      </p>
      <p class="muted">{t('a11y.date')}</p>
    </article>
  );
}

export function NotFoundPage() {
  return (
    <article class="prose">
      <header class="page-head">
        <h1 id="page-title">{t('notFound.title')}</h1>
        <p class="lede">{t('notFound.text')}</p>
      </header>
      <p>
        <a class="button button--primary" href={PATHS.today[lang]}>
          {t('notFound.home')}
        </a>
      </p>
    </article>
  );
}
