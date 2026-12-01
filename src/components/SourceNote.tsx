/**
 * The source line every screen carries: who published the numbers, which
 * table or date they come from, and whether they were confirmed live from
 * the source in this visit or come from the last saved snapshot. Pages that
 * read the long history files (always from the snapshot) say so plainly.
 */

import { Show } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { formatDate, formatTime } from '../lib/format.ts';

export interface SourceNoteProps {
  source: string;
  reference?: string;
  date: string;
  live: boolean;
  checkedAt: Date | null;
  derived?: string;
  archive?: boolean;
}

export function SourceNote(props: SourceNoteProps) {
  return (
    <p class="source-note">
      <span class="source-note__dot" classList={{ 'is-live': props.live }} aria-hidden="true" />
      <span>
        {t('source.label')} <strong>{props.source}</strong>
        <Show when={props.reference}>{(reference) => <>, {reference()}</>}</Show>
        {', '}
        {t('source.date', { date: formatDate(lang, props.date) })}
        {'. '}
        <Show
          when={props.live && props.checkedAt}
          fallback={<>{t(props.archive ? 'source.archive' : 'source.snapshot')}</>}
        >
          {(checked) => <>{t('source.live', { time: formatTime(lang, checked()) })}</>}
        </Show>
        <Show when={props.derived}>{(derived) => <> {derived()}</>}</Show>
      </span>
    </p>
  );
}
