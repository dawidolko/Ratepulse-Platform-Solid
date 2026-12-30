/**
 * A searchable choice on Kobalte: a 44 px button that shows the current
 * option, and a popover with a search field over the grouped list (a combobox
 * with its listbox). Typing "eur", "Euro" or "zloty" without accents puts the
 * best match first and highlights it, so Enter takes it. Escape and a click
 * outside close the popover and focus returns to the button; Tab closes it and
 * moves on to the next control. On a touch screen the list opens without the
 * on-screen keyboard, which comes up only when the search field is tapped.
 */

import { Combobox, useComboboxContext } from '@kobalte/core/combobox';
import { Popover } from '@kobalte/core/popover';
import { Show, createEffect, createMemo, createSignal } from 'solid-js';
import type { JSX } from 'solid-js';
import { t } from '../../app-state.ts';
import type { OptionGroup } from '../../lib/currencies.ts';
import { searchOptions } from '../../lib/search.ts';
import type { PickerOption } from '../../lib/search.ts';
import { CheckIcon, ChevronIcon, SearchIcon } from '../Icons.tsx';

interface PickerListProps {
  label: string;
  placeholder: string;
  groups: OptionGroup[];
  value: string;
  onPick: (value: string) => void;
}

function HighlightBest(props: { query: string; value: string }) {
  const context = useComboboxContext();
  createEffect(() => {
    const collection = context.listState().collection();
    const key =
      props.query.trim() || !collection.getItem(props.value)
        ? firstOption([...collection])
        : props.value;
    context.listState().selectionManager().setFocused(true);
    context.listState().selectionManager().setFocusedKey(key);
  });
  return null;
}

const announceCount = ((count: number) => t('picker.found', { count })) as unknown as (
  count: number,
) => 'one option available';

function firstOption(nodes: { type: string; key: string }[]): string | undefined {
  return nodes.find((node) => node.type === 'item')?.key;
}

function PickerList(props: PickerListProps) {
  const [query, setQuery] = createSignal('');
  const all = createMemo(() => props.groups.flatMap((group) => group.options));
  const found = createMemo(() => searchOptions(all(), query()));
  const groups = createMemo(() => {
    if (!query().trim()) {
      return props.groups.filter((group) => group.options.length > 0);
    }
    return found().length > 0
      ? [{ label: t('picker.found', { count: found().length }), options: found() }]
      : [];
  });
  const selected = createMemo(() => all().find((option) => option.value === props.value));
  return (
    <Combobox<PickerOption, OptionGroup>
      class="picker__combobox"
      open
      options={groups()}
      optionValue="value"
      optionTextValue="label"
      optionLabel={() => ''}
      optionGroupChildren="options"
      defaultFilter={() => true}
      allowsEmptyCollection
      disallowEmptySelection
      value={selected() ?? null}
      onInputChange={(text) => queueMicrotask(() => setQuery(text))}
      onChange={(option) => {
        if (option) {
          props.onPick(option.value);
        }
      }}
      translations={{
        focusAnnouncement: (text) => text,
        countAnnouncement: announceCount,
        selectedAnnouncement: (text) => text,
        triggerLabel: props.label,
        listboxLabel: props.label,
      }}
      itemComponent={(item) => (
        <Combobox.Item item={item.item} class="picker__item">
          <Combobox.ItemLabel class="picker__text">
            <span class="picker__label">{item.item.rawValue.label}</span>{' '}
            <span class="picker__note">{item.item.rawValue.note}</span>
          </Combobox.ItemLabel>
          <Combobox.ItemIndicator class="picker__check">
            <CheckIcon size={16} />
          </Combobox.ItemIndicator>
        </Combobox.Item>
      )}
      sectionComponent={(section) => (
        <Combobox.Section class="picker__section">
          {section.section.rawValue.label}
        </Combobox.Section>
      )}
    >
      <Combobox.Control class="picker__search">
        <SearchIcon size={16} />
        <Combobox.Input
          class="picker__input"
          aria-label={props.placeholder}
          placeholder={props.placeholder}
          inputmode="search"
          enterkeyhint="done"
          autocapitalize="off"
        />
      </Combobox.Control>
      <HighlightBest query={query()} value={props.value} />
      <Combobox.Listbox class="picker__list" />
      <Show when={groups().length === 0}>
        <p class="picker__empty">{t('picker.none', { query: query().trim() })}</p>
      </Show>
    </Combobox>
  );
}

export interface PickerProps {
  id: string;
  label: string;
  placeholder: string;
  groups: OptionGroup[];
  value: string;
  onPick: (value: string) => void;
  labelledBy?: string;
  describedBy?: string;
  disabled?: boolean;
  title?: string;
  class?: string;
  children: JSX.Element;
}

export function Picker(props: PickerProps) {
  const [open, setOpen] = createSignal(false);
  let trigger: HTMLButtonElement | undefined;
  let content: HTMLDivElement | undefined;
  return (
    <Popover
      open={open()}
      onOpenChange={setOpen}
      gutter={6}
      overflowPadding={12}
      placement="bottom-start"
    >
      <Popover.Trigger
        ref={(element: HTMLButtonElement) => {
          trigger = element;
        }}
        id={props.id}
        class={props.class ?? 'picker'}
        disabled={props.disabled}
        title={props.title}
        aria-label={props.labelledBy ? undefined : props.label}
        aria-labelledby={props.labelledBy ? `${props.labelledBy} ${props.id}` : undefined}
        aria-describedby={props.describedBy}
      >
        {props.children}
        <ChevronIcon direction="down" size={14} class="picker__chevron" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          ref={(element: HTMLDivElement) => {
            content = element;
          }}
          class="popup picker-popup"
          aria-label={props.label}
          onOpenAutoFocus={(event) => {
            if (window.matchMedia('(pointer: coarse)').matches) {
              event.preventDefault();
              content?.focus({ preventScroll: true });
            }
          }}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === 'Tab') {
              trigger?.focus({ preventScroll: true });
              setOpen(false);
            }
          }}
        >
          <PickerList
            label={props.label}
            placeholder={props.placeholder}
            groups={props.groups}
            value={props.value}
            onPick={(value) => {
              props.onPick(value);
              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );
}
