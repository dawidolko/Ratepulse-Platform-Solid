/**
 * A segmented control built from native radio buttons inside a fieldset, so
 * arrow keys, the legend and the checked state all work without scripting.
 */

import { For } from 'solid-js';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
}

let counter = 0;

export function Segmented<T extends string | number>(props: {
  legend: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  hideLegend?: boolean;
}) {
  counter += 1;
  const name = `seg-${counter}`;
  return (
    <fieldset class="segmented">
      <legend classList={{ 'visually-hidden': props.hideLegend }}>{props.legend}</legend>
      <div class="segmented__options">
        <For each={props.options}>
          {(option) => (
            <label class="segmented__option">
              <input
                type="radio"
                name={name}
                value={String(option.value)}
                checked={props.value === option.value}
                onChange={() => props.onChange(option.value)}
              />
              <span>{option.label}</span>
            </label>
          )}
        </For>
      </div>
    </fieldset>
  );
}
