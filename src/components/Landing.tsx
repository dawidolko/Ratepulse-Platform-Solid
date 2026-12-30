/**
 * The home page above and below the rate board: the hero with live tiles,
 * the biggest movers with every rate as a second tab, the gold band, how
 * Ratepulse works, the data source status, the questions people ask beside who
 * it is for, the support card and the closing call to action. Every number comes from the saved snapshot or the
 * live NBP and ECB answer; nothing here is typed in by hand.
 */

import { Tabs } from '@kobalte/core/tabs';
import { For, Show, createMemo } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { BUYCOFFEE_URL, FAQ_KEYS, PATRONITE_URL, SPONSORS_URL } from '../config.ts';
import type { Loaded, Meta } from '../lib/data.ts';
import type { HistoryFile, WideSnapshot } from '../lib/board.ts';
import { fileToSeries } from '../lib/board.ts';
import { currencyName } from '../lib/currencies.ts';
import {
  formatDate,
  formatMoney,
  formatNumber,
  formatRate,
  formatTime,
  unitFor,
} from '../lib/format.ts';
import type { Observation } from '../lib/stats.ts';
import { latestChange, observations, shiftDate, sliceSince, windowContext } from '../lib/stats.ts';
import { PATHS, currencyPath } from '../routes.ts';
import { Change, direction } from './Change.tsx';
import { CountUp } from './CountUp.tsx';
import { Carousel } from './Carousel.tsx';
import { ArrowIcon, CupIcon, HeartIcon } from './Icons.tsx';
import { Photo } from './Photo.tsx';
import { RangeBar } from './RangeBar.tsx';
import { Sparkline } from './Sparkline.tsx';
import { Questions } from './ui/Questions.tsx';

export const STALE_AFTER_DAYS = 4;

const TILE_CODES = ['EUR', 'USD', 'CHF'];

interface TileProps {
  pair: string;
  name: string;
  value: number;
  format: (value: number) => string;
  series: Observation[];
  date: string;
  href: string;
  percent: number;
}

function Tile(props: TileProps) {
  return (
    <li class="tile">
      <a class="tile__link" href={props.href}>
        <span class="tile__pair">
          <span class="tile__code">{props.pair}</span>
          <span class="tile__name">{props.name}</span>
        </span>
        <span class="tile__value">
          <CountUp value={props.value} format={props.format} />
        </span>
        <span class="tile__foot">
          <Change percent={props.percent} />
          <Sparkline series={props.series} trend={direction(props.percent)} />
        </span>
        <span class="tile__date">
          {t('home.tileDate', { date: formatDate(lang, props.date, 'short') })}
        </span>
      </a>
    </li>
  );
}

function TilePlaceholder() {
  return <li class="tile tile--empty" aria-hidden="true" />;
}

export function Hero(props: { nbp: WideSnapshot | undefined; gold: HistoryFile | undefined }) {
  const tiles = createMemo(() => {
    const data = props.nbp;
    if (!data) {
      return [];
    }
    return TILE_CODES.flatMap((code) => {
      const values = data.rates[code];
      const change = values ? latestChange(observations(data.dates, values)) : null;
      const list = values ? observations(data.dates, values) : [];
      const last = list.at(-1);
      if (!change || !last) {
        return [];
      }
      return [
        {
          pair: `${code}/PLN`,
          name: currencyName(lang, code, data.names?.[code]),
          value: change.latest.value,
          format: (value: number) => formatRate(lang, value),
          series: sliceSince(list, shiftDate(last.date, -30)),
          date: last.date,
          href: currencyPath(lang, code),
          percent: change.percent,
        } satisfies TileProps,
      ];
    });
  });
  const goldTile = createMemo((): TileProps | null => {
    const file = props.gold;
    if (!file) {
      return null;
    }
    const list = fileToSeries(file);
    const change = latestChange(list);
    const last = list.at(-1);
    if (!change || !last) {
      return null;
    }
    return {
      pair: 'XAU/PLN',
      name: t('home.goldGram'),
      value: change.latest.value,
      format: (value: number) => formatMoney(lang, value, 'PLN'),
      series: sliceSince(list, shiftDate(last.date, -30)),
      date: last.date,
      href: PATHS.gold[lang],
      percent: change.percent,
    };
  });
  return (
    <section class="landing" aria-labelledby="page-title">
      <Photo
        class="landing__photo"
        name="hero"
        widths={[480, 960, 1280]}
        width={1280}
        height={720}
        sizes="100vw"
        alt=""
        fallback="jpg"
        priority
      />
      <div class="landing__inner">
        <div class="landing__text">
          <h1 id="page-title">{t('home.title')}</h1>
          <p class="landing__lede">{t('today.lede')}</p>
          <div class="landing__actions">
            <a class="button button--primary" href="#board">
              {t('home.ctaBoard')}
            </a>
            <a class="button button--light" href={PATHS.history[lang]}>
              {t('home.ctaHistory')}
            </a>
          </div>
        </div>
        <ul class="tiles" aria-label={t('home.tilesLabel')}>
          <Show
            when={tiles().length > 0 && goldTile()}
            fallback={
              <>
                <TilePlaceholder />
                <TilePlaceholder />
                <TilePlaceholder />
                <TilePlaceholder />
              </>
            }
          >
            <For each={tiles()}>{(tile) => <Tile {...tile} />}</For>
            <Show when={goldTile()}>{(tile) => <Tile {...tile()} />}</Show>
          </Show>
        </ul>
      </div>
      <p class="landing__credit">
        <a href={`${PATHS.data[lang]}#image-credits`}>{t('home.photoCredit')}</a>
      </p>
    </section>
  );
}

interface MoverRow {
  code: string;
  name: string;
  percent: number;
  value: number;
  unit: number;
  series: Observation[];
}

function moversOf(data: WideSnapshot): MoverRow[] {
  const rows: MoverRow[] = [];
  for (const [code, values] of Object.entries(data.rates)) {
    const list = observations(data.dates, values);
    const change = latestChange(list);
    const last = list.at(-1);
    if (change?.previous && last && last.date === data.last) {
      rows.push({
        code,
        name: currencyName(lang, code, data.names?.[code]),
        percent: change.percent,
        value: change.latest.value,
        unit: unitFor(change.latest.value),
        series: sliceSince(list, shiftDate(last.date, -30)),
      });
    }
  }
  return rows;
}

function AllRates(props: { rows: MoverRow[]; date: string }) {
  const rows = createMemo(() =>
    [...props.rows].sort((a, b) => Math.abs(b.percent) - Math.abs(a.percent)),
  );
  return (
    <Carousel
      label={t('home.sliderLabel')}
      prevLabel={t('carousel.prev')}
      nextLabel={t('carousel.next')}
      header={<p class="muted">{t('home.sliderText')}</p>}
    >
      <ul class="tiles tiles--slider">
        <For each={rows()}>
          {(row) => (
            <Tile
              pair={`${row.unit > 1 ? `${formatNumber(lang, row.unit, 0)} ` : ''}${row.code}/PLN`}
              name={row.name}
              value={row.value * row.unit}
              format={(value) => formatRate(lang, value)}
              series={row.series}
              date={props.date}
              href={currencyPath(lang, row.code)}
              percent={row.percent}
            />
          )}
        </For>
      </ul>
    </Carousel>
  );
}

function MoverList(props: { title: string; empty: string; rows: MoverRow[]; kind: 'up' | 'down' }) {
  return (
    <div class="movers__col">
      <h3 class="movers__title">
        <ArrowIcon direction={props.kind} size={16} />
        {props.title}
      </h3>
      <ol class="movers__list">
        <For each={props.rows} fallback={<li class="movers__empty">{props.empty}</li>}>
          {(row) => (
            <li>
              <a href={currencyPath(lang, row.code)}>
                <span class="movers__code">{row.code}</span>
                <span class="movers__name">{row.name}</span>
                <Change percent={row.percent} />
                <Sparkline series={row.series} trend={direction(row.percent)} />
              </a>
            </li>
          )}
        </For>
      </ol>
    </div>
  );
}

export function Movers(props: { nbp: WideSnapshot | undefined }) {
  const rows = createMemo(() => (props.nbp ? moversOf(props.nbp) : []));
  const risers = createMemo(() =>
    [...rows()]
      .filter((row) => row.percent > 0)
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 5),
  );
  const fallers = createMemo(() =>
    [...rows()]
      .filter((row) => row.percent < 0)
      .sort((a, b) => a.percent - b.percent)
      .slice(0, 5),
  );
  return (
    <section class="band" aria-labelledby="movers-title">
      <div class="band__inner">
        <h2 id="movers-title">{t('home.moversTitle')}</h2>
        <p class="muted">{t('home.moversText', { count: rows().length })}</p>
        <Tabs class="tabs" defaultValue="movers">
          <Tabs.List class="tabs__list" aria-labelledby="movers-title">
            <Tabs.Trigger class="tabs__trigger" value="movers">
              {t('home.tab.movers')}
            </Tabs.Trigger>
            <Tabs.Trigger class="tabs__trigger" value="all">
              {t('home.tab.all')}
            </Tabs.Trigger>
            <Tabs.Indicator class="tabs__indicator" />
          </Tabs.List>
          <Tabs.Content class="tabs__panel" value="movers">
            <div class="movers">
              <MoverList
                title={t('home.risers')}
                empty={t('home.risersEmpty')}
                rows={risers()}
                kind="up"
              />
              <MoverList
                title={t('home.fallers')}
                empty={t('home.fallersEmpty')}
                rows={fallers()}
                kind="down"
              />
            </div>
          </Tabs.Content>
          <Tabs.Content class="tabs__panel" value="all">
            <AllRates rows={rows()} date={props.nbp?.last ?? ''} />
          </Tabs.Content>
        </Tabs>
      </div>
    </section>
  );
}

export function GoldBand(props: { gold: Loaded<HistoryFile> | undefined }) {
  const list = createMemo(() => (props.gold ? fileToSeries(props.gold.data) : []));
  const change = createMemo(() => latestChange(list()));
  const context = createMemo(() => windowContext(list(), 90));
  return (
    <section class="band band--gold" aria-labelledby="gold-band-title">
      <div class="band__inner gold-band">
        <div class="gold-band__text">
          <h2 id="gold-band-title">{t('home.goldTitle')}</h2>
          <p>{t('home.goldText')}</p>
          <Show when={change()} fallback={<p class="state">{t('state.loading')}</p>}>
            {(value) => (
              <>
                <p class="gold-band__price">
                  <span class="gold-band__value">
                    {formatMoney(lang, value().latest.value, 'PLN')}
                  </span>
                  <span class="muted">{t('home.goldPerGram')}</span>
                </p>
                <p class="gold-band__meta">
                  <Change percent={value().percent} />
                  <span>{t('today.sinceLast')}</span>
                </p>
                <p class="muted">
                  {t('home.goldFixing', { date: formatDate(lang, value().latest.date) })}
                </p>
                <div class="gold-band__range">
                  <h3>{t('context.window', { days: 90 })}</h3>
                  <RangeBar context={context()} digits={2} />
                </div>
              </>
            )}
          </Show>
          <a class="button button--primary" href={PATHS.gold[lang]}>
            {t('home.goldLink')}
          </a>
        </div>
        <div class="gold-band__art">
          <Photo
            name="bars"
            widths={[400, 800]}
            width={800}
            height={480}
            sizes="(max-width: 860px) 80vw, 420px"
            alt={t('home.goldImageAlt')}
            fallback="png"
          />
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section class="band" aria-labelledby="how-title">
      <div class="band__inner">
        <h2 id="how-title">{t('home.howTitle')}</h2>
        <ol class="steps">
          <For each={['pick', 'context', 'watch']}>
            {(key, index) => (
              <li class="step">
                <span class="step__number" aria-hidden="true">
                  {index() + 1}
                </span>
                <h3>{t(`home.step.${key}.title`)}</h3>
                <p>{t(`home.step.${key}.text`)}</p>
              </li>
            )}
          </For>
        </ol>
      </div>
    </section>
  );
}

function ageInDays(iso: string): number {
  return Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
}

export function isStale(updatedAt: string): boolean {
  return ageInDays(updatedAt) > STALE_AFTER_DAYS;
}

export function SourceStatus(props: { meta: Meta | undefined }) {
  const rows = createMemo(() => {
    const sources = props.meta?.sources;
    if (!sources) {
      return [];
    }
    const list = [
      { key: 'nbpA', name: t('source.nbp') + ', ' + t('home.status.tableA'), item: sources.nbpA },
      { key: 'nbpGold', name: t('home.status.gold'), item: sources.nbpGold },
      { key: 'nbpC', name: t('source.nbp') + ', ' + t('home.status.tableC'), item: sources.nbpC },
      { key: 'ecb', name: t('home.status.ecb'), item: sources.ecb },
    ];
    return list.flatMap((entry) => (entry.item ? [{ ...entry, item: entry.item }] : []));
  });
  return (
    <section class="band" aria-labelledby="status-title">
      <div class="band__inner">
        <h2 id="status-title">{t('home.statusTitle')}</h2>
        <p class="muted">{t('home.statusText', { days: STALE_AFTER_DAYS })}</p>
        <div class="table-scroll" tabindex="0" role="region" aria-labelledby="status-title">
          <table class="data-table data-table--stack">
            <caption class="visually-hidden">{t('home.statusCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('home.status.source')}</th>
                <th scope="col">{t('home.status.last')}</th>
                <th scope="col">{t('home.status.saved')}</th>
                <th scope="col">{t('home.status.state')}</th>
              </tr>
            </thead>
            <tbody>
              <For each={rows()}>
                {(row) => (
                  <tr>
                    <th scope="row">{row.name}</th>
                    <td data-label={t('home.status.last')}>{formatDate(lang, row.item.last)}</td>
                    <td data-label={t('home.status.saved')}>
                      {formatDate(lang, row.item.fetchedAt.slice(0, 10))},{' '}
                      {formatTime(lang, new Date(row.item.fetchedAt))}
                    </td>
                    <td data-label={t('home.status.state')}>
                      <span
                        class="badge"
                        classList={{ 'badge--stale': isStale(row.item.fetchedAt) }}
                      >
                        {isStale(row.item.fetchedAt)
                          ? t('home.status.stale')
                          : t('home.status.fresh')}
                      </span>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function AudienceAndFaq() {
  return (
    <section class="band">
      <div class="band__inner band__inner--split">
        <section aria-labelledby="faq-title">
          <h2 id="faq-title">{t('home.faqTitle')}</h2>
          <Questions
            items={FAQ_KEYS.map((key) => ({
              key,
              question: t(`home.faq.${key}.q`),
              answer: t(`home.faq.${key}.a`),
            }))}
          />
        </section>
        <section aria-labelledby="for-title">
          <h2 id="for-title">{t('home.forTitle')}</h2>
          <dl class="audience">
            <For each={['travellers', 'business', 'savers']}>
              {(key) => (
                <div>
                  <dt>{t(`home.for.${key}.title`)}</dt>
                  <dd>{t(`home.for.${key}.text`)}</dd>
                </div>
              )}
            </For>
          </dl>
        </section>
      </div>
    </section>
  );
}

export function SupportCard() {
  return (
    <section class="band" aria-labelledby="support-title">
      <div class="band__inner support-card">
        <div class="support-card__coin">
          <Photo
            name="coin"
            widths={[320, 640]}
            width={640}
            height={640}
            sizes="160px"
            alt={t('home.coinAlt')}
            fallback="jpg"
          />
        </div>
        <div>
          <h2 id="support-title">{t('home.supportTitle')}</h2>
          <p>{t('home.supportText')}</p>
          <p class="support-card__links">
            <a class="button button--quiet" href={SPONSORS_URL} rel="noopener noreferrer">
              <HeartIcon size={14} />
              GitHub Sponsors
            </a>
            <a class="button button--quiet" href={BUYCOFFEE_URL} rel="noopener noreferrer">
              <CupIcon size={16} />
              Buy Coffee
            </a>
            <Show when={PATRONITE_URL}>
              <a class="button button--quiet" href={PATRONITE_URL} rel="noopener noreferrer">
                <HeartIcon size={14} />
                Patronite
              </a>
            </Show>
          </p>
        </div>
      </div>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section class="closing" aria-labelledby="closing-title">
      <div class="closing__inner">
        <h2 id="closing-title">{t('home.closingTitle')}</h2>
        <p>{t('home.closingText')}</p>
        <div class="landing__actions">
          <a class="button button--primary" href={PATHS.trip[lang]}>
            {t('nav.trip')}
          </a>
          <a class="button button--light" href={PATHS.watch[lang]}>
            {t('nav.watch')}
          </a>
        </div>
      </div>
    </section>
  );
}
