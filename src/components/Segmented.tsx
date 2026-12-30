/**
 * A segmented control on Kobalte: one choice from a few, with an indicator
 * that slides to the chosen key. Underneath it is a group of real radio
 * buttons, so arrow keys, the group name and the checked state work as
 * everywhere else; each radio covers its whole key, 44 px high.
 */

import { SegmentedControl } from '@kobalte/core/segmented-control';
import { For } from 'solid-js';
import type { JSX } from 'solid-js';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
}

const COVER: JSX.CSSProperties = {
  width: '100%',
  height: '100%',
  margin: '0',
  clip: 'auto',
  'clip-path': 'none',
  opacity: '0',
};

export function Segmented<T extends string | number>(props: {
  legend: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  class?: string;
}) {
  const pick = (raw: string) => {
    const option = props.options.find((item) => String(item.value) === raw);
    if (option) {
      props.onChange(option.value);
    }
  };
  return (
    <SegmentedControl
      class={`segmented ${props.class ?? ''}`}
      value={String(props.value)}
      onChange={pick}
    >
      <SegmentedControl.Label class="field__label">{props.legend}</SegmentedControl.Label>
      <div class="segmented__options" role="presentation">
        <SegmentedControl.Indicator class="segmented__indicator" />
        <For each={props.options}>
          {(option) => (
            <SegmentedControl.Item value={String(option.value)} class="segmented__option">
              <SegmentedControl.ItemInput class="segmented__input" style={COVER} />
              <SegmentedControl.ItemLabel class="segmented__label">
                {option.label}
              </SegmentedControl.ItemLabel>
            </SegmentedControl.Item>
          )}
        </For>
      </div>
    </SegmentedControl>
  );
}
