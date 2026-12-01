/**
 * A labelled native select of currencies, each shown as its code and its
 * name in the page language.
 */

import { For } from 'solid-js';
import { lang } from '../app-state.ts';
import { currencyName } from '../lib/currencies.ts';

export function CurrencySelect(props: {
  id: string;
  label: string;
  codes: string[];
  value: string;
  onChange: (code: string) => void;
  hint?: string;
}) {
  return (
    <div class="field">
      <label for={props.id}>{props.label}</label>
      <select
        id={props.id}
        value={props.value}
        aria-describedby={props.hint ? `${props.id}-hint` : undefined}
        onChange={(event) => props.onChange(event.currentTarget.value)}
      >
        <For each={props.codes}>
          {(code) => (
            <option value={code} selected={code === props.value}>
              {code} {currencyName(lang, code)}
            </option>
          )}
        </For>
      </select>
      {props.hint ? (
        <p class="field__hint" id={`${props.id}-hint`}>
          {props.hint}
        </p>
      ) : null}
    </div>
  );
}
