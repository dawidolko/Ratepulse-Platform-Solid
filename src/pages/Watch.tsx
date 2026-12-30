/**
 * Rate watch: the reader sets a level for a currency, and Ratepulse
 * highlights that currency on the rate board once the rate crosses it.
 * Watches stay in this browser only; nothing is sent anywhere.
 */

import { For, Show, createEffect, createMemo, createResource, createSignal } from 'solid-js';
import { lang, storedBase, t } from '../app-state.ts';
import { CurrencySelect } from '../components/CurrencySelect.tsx';
import { BellIcon } from '../components/Icons.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { SourceNote } from '../components/SourceNote.tsx';
import { baseOptions, buildBoard } from '../lib/board.ts';
import { currencyName } from '../lib/currencies.ts';
import { loadEcbRecent, loadNbpRecent } from '../lib/data.ts';
import { formatDate, formatNumber, formatRate } from '../lib/format.ts';
import { parseAmount } from '../lib/trip.ts';
import { isTriggered, loadWatches, newWatchId, saveWatches } from '../lib/watch.ts';
import type { Watch, WatchDirection } from '../lib/watch.ts';
import { PATHS } from '../routes.ts';

export function WatchPage() {
  const [nbp] = createResource(loadNbpRecent);
  const [ecb] = createResource(loadEcbRecent);
  const [watches, setWatches] = createSignal<Watch[]>(loadWatches());
  const [base, setBase] = createSignal(storedBase());
  const [code, setCode] = createSignal(storedBase() === 'EUR' ? 'USD' : 'EUR');
  const [direction, setDirection] = createSignal<WatchDirection>('below');
  const [rawLevel, setRawLevel] = createSignal('');
  const [message, setMessage] = createSignal('');
  const [touched, setTouched] = createSignal(false);

  const priceOf = (
    watchBase: string,
    watchCode: string,
  ): { value: number; date: string } | null => {
    const board = buildBoard(watchBase, nbp()?.data ?? null, ecb()?.data ?? null);
    const last = board?.rows.find((row) => row.code === watchCode)?.series.at(-1);
    return last ? { value: last.value, date: last.date } : null;
  };
  const codes = createMemo(() => {
    const board = buildBoard(base(), nbp()?.data ?? null, ecb()?.data ?? null);
    return (board?.rows.map((row) => row.code) ?? []).sort();
  });
  const current = createMemo(() => priceOf(base(), code()));

  createEffect(() => {
    const list = codes();
    if (list.length > 0 && !list.includes(code())) {
      setCode(list.includes('EUR') ? 'EUR' : (list[0] ?? 'USD'));
    }
  });
  createEffect(() => {
    const price = current();
    if (price && !touched()) {
      setRawLevel(formatNumber(lang, price.value, 4).replace(/[\s\u00a0\u202f]/g, ''));
    }
  });

  const level = () => parseAmount(rawLevel());
  const invalid = () => !(level() > 0);

  const persist = (next: Watch[]) => {
    setWatches(next);
    if (!saveWatches(next)) {
      setMessage(t('watch.storageError'));
    }
  };

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (invalid()) {
      setTouched(true);
      document.getElementById('watch-level')?.focus();
      return;
    }
    const watch: Watch = {
      id: newWatchId(),
      base: base(),
      code: code(),
      direction: direction(),
      level: level(),
    };
    persist([...watches(), watch]);
    setMessage(
      t('watch.added', {
        code: watch.code,
        base: watch.base,
        condition: t(`watch.condition.${watch.direction}`),
        level: formatRate(lang, watch.level),
      }),
    );
  };

  const remove = (watch: Watch) => {
    persist(watches().filter((item) => item.id !== watch.id));
    setMessage(t('watch.removed', { code: watch.code, base: watch.base }));
    document.getElementById('watch-list-title')?.focus();
  };

  return (
    <>
      <section class="page-head" aria-labelledby="page-title">
        <h1 id="page-title">{t('watch.title')}</h1>
        <p class="lede">{t('watch.lede')}</p>
      </section>

      <div class="trip">
        <form class="panel trip__form" onSubmit={add} novalidate>
          <h2 class="trip__wide">{t('watch.formTitle')}</h2>
          <CurrencySelect
            id="watch-code"
            label={t('watch.code')}
            codes={codes()}
            value={code()}
            onChange={(next) => {
              setCode(next);
              setTouched(false);
            }}
          />
          <CurrencySelect
            id="watch-base"
            label={t('watch.base')}
            codes={baseOptions(ecb()?.data ?? null)}
            value={base()}
            onChange={setBase}
          />
          <Segmented
            legend={t('watch.direction')}
            options={[
              { value: 'below', label: t('watch.condition.below') },
              { value: 'above', label: t('watch.condition.above') },
            ]}
            value={direction()}
            onChange={setDirection}
          />
          <div class="field trip__wide">
            <label class="field__label" for="watch-level">
              {t('watch.level', { code: code(), base: base() })}
            </label>
            <input
              id="watch-level"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              value={rawLevel()}
              aria-invalid={touched() && invalid()}
              aria-describedby="watch-level-hint"
              onInput={(event) => {
                setTouched(true);
                setRawLevel(event.currentTarget.value);
              }}
            />
            <p class="field__hint" id="watch-level-hint">
              <Show
                when={touched() && invalid()}
                fallback={
                  <Show when={current()} fallback={t('state.loading')}>
                    {(price) =>
                      t('watch.currentHint', {
                        price: formatRate(lang, price().value),
                        date: formatDate(lang, price().date),
                      })
                    }
                  </Show>
                }
              >
                <span class="error">{t('watch.levelError')}</span>
              </Show>
            </p>
          </div>
          <button type="submit" class="button button--primary">
            <BellIcon size={16} />
            <span>{t('watch.add')}</span>
          </button>
          <p class="status trip__wide" role="status">
            {message()}
          </p>
        </form>

        <section class="panel" aria-labelledby="watch-list-title">
          <h2 id="watch-list-title" tabindex="-1">
            {t('watch.listTitle')}
          </h2>
          <Show when={watches().length > 0} fallback={<p class="state">{t('watch.empty')}</p>}>
            <div class="table-scroll" tabindex="0" role="region" aria-labelledby="watch-list-title">
              <table class="data-table data-table--stack">
                <caption class="visually-hidden">{t('watch.listCaption')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('watch.col.pair')}</th>
                    <th scope="col">{t('watch.col.condition')}</th>
                    <th scope="col" class="num">
                      {t('watch.col.current')}
                    </th>
                    <th scope="col">{t('watch.col.state')}</th>
                    <th scope="col">
                      <span class="visually-hidden">{t('watch.col.actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <For each={watches()}>
                    {(watch) => {
                      const price = () => priceOf(watch.base, watch.code);
                      const crossed = () => {
                        const value = price()?.value;
                        return typeof value === 'number' && isTriggered(watch, value);
                      };
                      return (
                        <tr classList={{ 'is-watched': crossed() }}>
                          <th scope="row">
                            {watch.code}/{watch.base}
                            <span class="code-name"> {currencyName(lang, watch.code)}</span>
                          </th>
                          <td data-label={t('watch.col.condition')}>
                            {t(`watch.condition.${watch.direction}`)}{' '}
                            {formatRate(lang, watch.level)}
                          </td>
                          <td class="num" data-label={t('watch.col.current')}>
                            {price() ? formatRate(lang, price()?.value ?? 0) : '–'}
                          </td>
                          <td data-label={t('watch.col.state')}>
                            <Show
                              when={crossed()}
                              fallback={<span class="tag">{t('watch.waiting')}</span>}
                            >
                              <span class="tag tag--signal">
                                <BellIcon size={12} />
                                {t('watch.crossedTag')}
                              </span>
                            </Show>
                          </td>
                          <td>
                            <button
                              type="button"
                              class="button button--quiet"
                              aria-label={t('watch.removeLabel', {
                                code: watch.code,
                                base: watch.base,
                              })}
                              onClick={() => remove(watch)}
                            >
                              {t('watch.remove')}
                            </button>
                          </td>
                        </tr>
                      );
                    }}
                  </For>
                </tbody>
              </table>
            </div>
          </Show>
          <p class="muted">
            {t('watch.where')} <a href={PATHS.today[lang]}>{t('nav.today')}</a>
          </p>
          <Show when={nbp()}>
            {(loaded) => (
              <SourceNote
                source={t('source.nbpEcb')}
                date={loaded().data.last}
                live={loaded().live}
                checkedAt={loaded().checkedAt}
              />
            )}
          </Show>
        </section>
      </div>
    </>
  );
}
