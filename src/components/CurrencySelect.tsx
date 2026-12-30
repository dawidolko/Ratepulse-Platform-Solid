/**
 * A labelled, searchable currency field: the button shows the code and the
 * name in the page language, the popover lists the main currencies first and
 * the rest by code.
 */

import { createMemo } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { currencyName, currencyOption, mainFirst } from '../lib/currencies.ts';
import type { OptionGroup } from '../lib/currencies.ts';
import { Picker } from './ui/Picker.tsx';

export function currencyGroups(codes: string[]): OptionGroup[] {
  const { main, other } = mainFirst(codes);
  return [
    { label: t('picker.main'), options: main.map((code) => currencyOption(lang, code)) },
    { label: t('picker.other'), options: other.map((code) => currencyOption(lang, code)) },
  ];
}

export function CurrencySelect(props: {
  id: string;
  label: string;
  codes: string[];
  value: string;
  onChange: (code: string) => void;
}) {
  const groups = createMemo(() => currencyGroups(props.codes));
  return (
    <div class="field">
      <span class="field__label" id={`${props.id}-label`}>
        {props.label}
      </span>
      <Picker
        id={props.id}
        label={props.label}
        labelledBy={`${props.id}-label`}
        placeholder={t('picker.search')}
        groups={groups()}
        value={props.value}
        onPick={props.onChange}
      >
        <span class="picker__value">
          <span class="code">{props.value}</span> {currencyName(lang, props.value)}
        </span>
      </Picker>
    </div>
  );
}
