/**
 * A labelled select on Kobalte for short lists (rows per page, the order of
 * the board): a 44 px trigger and a popup in the colours of the theme with the
 * chosen option ticked, typing to jump to an option and full keyboard use.
 */

import { Select } from '@kobalte/core/select';
import { createMemo } from 'solid-js';
import { CheckIcon, ChevronIcon } from '../Icons.tsx';

export interface SelectOption {
  value: string;
  label: string;
}

export function SelectField(props: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  class?: string;
}) {
  const selected = createMemo(() => props.options.find((option) => option.value === props.value));
  return (
    <Select<SelectOption>
      class={`field ${props.class ?? ''}`}
      options={props.options}
      optionValue="value"
      optionTextValue="label"
      value={selected() ?? null}
      onChange={(option) => {
        if (option) {
          props.onChange(option.value);
        }
      }}
      disallowEmptySelection
      gutter={6}
      overflowPadding={12}
      itemComponent={(item) => (
        <Select.Item item={item.item} class="picker__item">
          <Select.ItemLabel class="picker__note">{item.item.rawValue.label}</Select.ItemLabel>
          <Select.ItemIndicator class="picker__check">
            <CheckIcon size={16} />
          </Select.ItemIndicator>
        </Select.Item>
      )}
    >
      <Select.Label class="field__label">{props.label}</Select.Label>
      <Select.Trigger class="picker">
        <Select.Value<SelectOption> class="picker__value">
          {(state) => state.selectedOption().label}
        </Select.Value>
        <ChevronIcon direction="down" size={14} class="picker__chevron" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content class="popup">
          <Select.Listbox class="picker__list" />
        </Select.Content>
      </Select.Portal>
    </Select>
  );
}
