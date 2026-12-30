/**
 * Questions and answers as an accordion (Kobalte): one open at a time, arrow
 * keys move between the questions. Closed answers stay in the page as
 * hidden="until-found", so the browser's own search still finds a word in them
 * and opens the right one.
 */

import { Accordion } from '@kobalte/core/accordion';
import { For, createSignal } from 'solid-js';
import { ChevronIcon } from '../Icons.tsx';

export interface Question {
  key: string;
  question: string;
  answer: string;
}

export function Questions(props: { items: Question[] }) {
  const [open, setOpen] = createSignal<string[]>([]);
  const watchSearch = (element: HTMLElement, key: string) => {
    element.addEventListener('beforematch', () => setOpen([key]));
  };
  return (
    <Accordion class="questions" collapsible value={open()} onChange={setOpen}>
      <For each={props.items}>
        {(item) => (
          <Accordion.Item value={item.key} forceMount class="questions__item">
            <Accordion.Header class="questions__header">
              <Accordion.Trigger class="questions__trigger">
                <span>{item.question}</span>
                <ChevronIcon direction="down" size={14} class="questions__chevron" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content
              ref={(element: HTMLElement) => watchSearch(element, item.key)}
              class="questions__content"
              hidden={
                (open().includes(item.key) ? undefined : 'until-found') as boolean | undefined
              }
            >
              <p>{item.answer}</p>
            </Accordion.Content>
          </Accordion.Item>
        )}
      </For>
    </Accordion>
  );
}
