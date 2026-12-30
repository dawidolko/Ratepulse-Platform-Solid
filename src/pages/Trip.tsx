/**
 * Trip calculator: a budget in the reader's currency converted at today's
 * rate and at the rate of an earlier day, or the reverse (a price abroad in
 * the reader's currency). With the złoty as home currency, the NBP selling
 * rate from table C is shown as well, as a closer hint of what a bank asks.
 * The form comes first and is short, so on a phone the result is in view while
 * the amount is typed; the day to compare with sits with the result.
 */

import { Show, createMemo, createResource, createSignal } from 'solid-js';
import { base as home, chooseBase, lang, t } from '../app-state.ts';
import { CurrencySelect } from '../components/CurrencySelect.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { SourceNote } from '../components/SourceNote.tsx';
import { Picker } from '../components/ui/Picker.tsx';
import { NBP_BASE, baseOptions } from '../lib/board.ts';
import { DESTINATIONS, countryName, currencyName, currencyOption } from '../lib/currencies.ts';
import { loadEcbRecent, loadNbpBidAsk, loadNbpRecent } from '../lib/data.ts';
import { formatDate, formatMoney, formatNumber, formatPercent } from '../lib/format.ts';
import { shiftDate, valueOn } from '../lib/stats.ts';
import { compareTrip, convert, parseAmount } from '../lib/trip.ts';
import type { TripMode } from '../lib/trip.ts';
import { loadSeries } from './History.tsx';

type Back = 30 | 182 | 365 | 730;

export function TripPage() {
  const [choice, setChoice] = createSignal('country:HR');
  const [mode, setMode] = createSignal<TripMode>('budget');
  const [rawAmount, setRawAmount] = createSignal('5000');
  const [back, setBack] = createSignal<Back>(365);
  const [nbp] = createResource(loadNbpRecent);
  const [ecb] = createResource(loadEcbRecent);
  const [bidAsk] = createResource(loadNbpBidAsk);

  const destination = () => {
    const value = choice();
    if (value.startsWith('country:')) {
      const key = value.slice(8);
      return DESTINATIONS.find((item) => item.key === key)?.currency ?? 'EUR';
    }
    return value.slice(9);
  };
  const currencies = createMemo(() => {
    const list =
      home() === NBP_BASE
        ? Object.keys(nbp()?.data.rates ?? {})
        : ['EUR', ...Object.keys(ecb()?.data.rates ?? {})];
    return [...new Set(list)].filter((code) => code !== home()).sort();
  });
  const destinations = createMemo(() =>
    DESTINATIONS.filter((item) => item.currency !== home() && currencies().includes(item.currency)),
  );

  const [series] = createResource(
    () => (currencies().includes(destination()) ? { base: home(), code: destination() } : null),
    async (key) => (await loadSeries(key.base, [key.code]))[key.code] ?? [],
  );

  const groups = createMemo(() => [
    {
      label: t('trip.countries'),
      options: destinations().map((item) => ({
        value: `country:${item.key}`,
        label: countryName(lang, item.key),
        note: item.currency,
        terms: [currencyName(lang, item.currency)],
      })),
    },
    {
      label: t('trip.currencies'),
      options: currencies().map((code) => ({
        ...currencyOption(lang, code),
        value: `currency:${code}`,
        terms: [],
      })),
    },
  ]);
  const chosen = () => {
    const key = choice().startsWith('country:') ? choice().slice(8) : null;
    return key
      ? `${countryName(lang, key)} (${destination()})`
      : `${destination()} ${currencyName(lang, destination())}`;
  };

  const amount = () => parseAmount(rawAmount());
  const invalid = () => !(amount() > 0);
  const fromCode = () => (mode() === 'budget' ? home() : destination());
  const toCode = () => (mode() === 'budget' ? destination() : home());
  const prices = createMemo(() => {
    const list = series();
    const now = list?.at(-1);
    if (!list || !now) {
      return null;
    }
    const then = valueOn(list, shiftDate(now.date, -back()));
    return then ? { now, then } : null;
  });
  const result = createMemo(() => {
    const current = prices();
    return current
      ? compareTrip({
          mode: mode(),
          amount: amount(),
          priceNow: current.now.value,
          priceThen: current.then.value,
        })
      : null;
  });
  const view = createMemo(() => {
    const current = result();
    const rates = prices();
    return current && rates ? { result: current, prices: rates } : null;
  });
  const askNow = createMemo(() => {
    const table = bidAsk()?.data;
    if (home() !== NBP_BASE || !table) {
      return null;
    }
    const ask = table.ask[destination()];
    const value = ask?.at(-1);
    return typeof value === 'number' ? { value, date: table.last, no: table.no } : null;
  });

  const verdict = () => {
    const current = result();
    if (!current) {
      return '';
    }
    const key =
      Math.abs(current.percent) < 0.05
        ? 'same'
        : mode() === 'budget'
          ? current.percent > 0
            ? 'budgetMore'
            : 'budgetLess'
          : current.percent > 0
            ? 'costMore'
            : 'costLess';
    return t(`trip.verdict.${key}`, {
      percent: formatPercent(lang, Math.abs(current.percent)).replace('+', ''),
    });
  };

  return (
    <>
      <section class="page-head" aria-labelledby="page-title">
        <h1 id="page-title">{t('trip.title')}</h1>
        <p class="lede">{t('trip.lede')}</p>
      </section>

      <div class="trip">
        <form class="panel trip__form" onSubmit={(event) => event.preventDefault()}>
          <h2 class="visually-hidden">{t('trip.formTitle')}</h2>
          <Segmented
            legend={t('trip.mode')}
            options={[
              { value: 'budget', label: t('trip.mode.budget') },
              { value: 'cost', label: t('trip.mode.cost') },
            ]}
            value={mode()}
            onChange={setMode}
          />
          <div class="field trip__wide">
            <span class="field__label" id="trip-destination-label">
              {t('trip.destination')}
            </span>
            <Picker
              id="trip-destination"
              label={t('trip.destination')}
              labelledBy="trip-destination-label"
              placeholder={t('trip.search')}
              groups={groups()}
              value={choice()}
              onPick={setChoice}
            >
              <span class="picker__value">{chosen()}</span>
            </Picker>
          </div>
          <div class="field">
            <label class="field__label" for="trip-amount">
              {t(mode() === 'budget' ? 'trip.amount.budget' : 'trip.amount.cost', {
                code: fromCode(),
              })}
            </label>
            <input
              id="trip-amount"
              type="text"
              inputmode="decimal"
              enterkeyhint="done"
              autocomplete="off"
              value={rawAmount()}
              aria-invalid={invalid()}
              aria-describedby={invalid() ? 'trip-amount-hint' : undefined}
              onInput={(event) => setRawAmount(event.currentTarget.value)}
            />
          </div>
          <CurrencySelect
            id="trip-home"
            label={t('trip.home')}
            codes={baseOptions(ecb()?.data ?? null)}
            value={home()}
            onChange={chooseBase}
          />
          <p class="field__hint trip__wide" id="trip-amount-hint" role="status">
            <Show when={invalid()}>
              <span class="error">{t('trip.amountError')}</span>
            </Show>
          </p>
        </form>

        <section class="panel trip__result" aria-labelledby="trip-result-title">
          <h2 id="trip-result-title">{t('trip.resultTitle')}</h2>
          <output
            class="trip__output"
            for="trip-amount trip-home trip-destination"
            aria-live="polite"
          >
            <Show
              when={view()}
              fallback={
                <p class="state">{series.loading ? t('state.loading') : t('trip.empty')}</p>
              }
            >
              {(current) => (
                <>
                  <dl class="trip__figures">
                    <div class="trip__wide">
                      <dt>
                        {t('trip.now', { date: formatDate(lang, current().prices.now.date) })}
                      </dt>
                      <dd class="trip__big">{formatMoney(lang, current().result.now, toCode())}</dd>
                    </div>
                    <div>
                      <dt>
                        {t('trip.then', { date: formatDate(lang, current().prices.then.date) })}
                      </dt>
                      <dd>{formatMoney(lang, current().result.then, toCode())}</dd>
                    </div>
                    <div>
                      <dt>{t('trip.difference')}</dt>
                      <dd>
                        {current().result.difference > 0 ? '+' : ''}
                        {formatMoney(lang, current().result.difference, toCode())}
                      </dd>
                    </div>
                  </dl>
                  <p class="trip__verdict">{verdict()}</p>
                  <p class="muted">
                    {t('trip.rateUsed', {
                      code: destination(),
                      home: home(),
                      now: formatNumber(lang, current().prices.now.value, 4),
                      then: formatNumber(lang, current().prices.then.value, 4),
                    })}
                  </p>
                  <Show when={askNow()}>
                    {(ask) => (
                      <p class="trip__ask">
                        {t(mode() === 'budget' ? 'trip.ask.budget' : 'trip.ask.cost', {
                          value: formatMoney(
                            lang,
                            convert(mode(), amount(), ask().value),
                            toCode(),
                          ),
                          rate: formatNumber(lang, ask().value, 4),
                          no: ask().no,
                        })}
                      </p>
                    )}
                  </Show>
                </>
              )}
            </Show>
          </output>
          <Segmented
            class="trip__compare"
            legend={t('trip.compare')}
            options={[
              { value: 30, label: t('trip.back.30') },
              { value: 182, label: t('trip.back.182') },
              { value: 365, label: t('trip.back.365') },
              { value: 730, label: t('trip.back.730') },
            ]}
            value={back()}
            onChange={setBack}
          />
          <SourceNote
            source={home() === NBP_BASE ? t('source.nbp') : t('source.ecb')}
            reference={home() === NBP_BASE ? t('source.tableAHistory') : undefined}
            date={prices()?.now.date ?? ''}
            live={false}
            checkedAt={null}
            archive
            derived={
              home() === NBP_BASE ? t('trip.midNote') : t('source.crossNote', { base: home() })
            }
          />
        </section>
      </div>
    </>
  );
}
