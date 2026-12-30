/**
 * A small "what does it mean" button beside a term. It opens a short plain
 * explanation (Kobalte popover: click, tap or keyboard; Escape or a click
 * outside closes it and the focus returns). The texts live in the language
 * files as help.<term>.title and help.<term>.text.
 */

import { Popover } from '@kobalte/core/popover';
import { t } from '../../app-state.ts';
import { InfoIcon } from '../Icons.tsx';

export type HelpTerm = 'range' | 'mid' | 'spread' | 'ounce';

export function HelpTip(props: { term: HelpTerm }) {
  const title = () => t(`help.${props.term}.title`);
  return (
    <Popover gutter={6} overflowPadding={12} placement="bottom">
      <Popover.Trigger class="help" aria-label={t('help.open', { term: title() })}>
        <InfoIcon size={16} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content class="popup help-popup">
          <Popover.Title class="help-popup__title">{title()}</Popover.Title>
          <Popover.Description class="help-popup__text">
            {t(`help.${props.term}.text`)}
          </Popover.Description>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );
}
