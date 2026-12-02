/**
 * A horizontal slider on native scrolling: the track snaps to each item and
 * scrolls with touch, trackpad, the keyboard (the track is focusable, so the
 * arrow keys work) and the two buttons in the header, which move by most of
 * a screenful and switch off at either end. Smooth scrolling is dropped under
 * prefers-reduced-motion. Nothing sits outside the track, so the page never
 * scrolls sideways.
 */

import { createSignal, onCleanup, onMount } from 'solid-js';
import type { JSX } from 'solid-js';
import { ChevronIcon } from './Icons.tsx';

export interface CarouselProps {
  label: string;
  prevLabel: string;
  nextLabel: string;
  header: JSX.Element;
  children: JSX.Element;
}

export function Carousel(props: CarouselProps) {
  let track: HTMLDivElement | undefined;
  const [atStart, setAtStart] = createSignal(true);
  const [atEnd, setAtEnd] = createSignal(false);

  const update = () => {
    if (!track) {
      return;
    }
    setAtStart(track.scrollLeft <= 4);
    setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 4);
  };

  onMount(() => {
    update();
    track?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = new MutationObserver(update);
    if (track) {
      observer.observe(track, { childList: true, subtree: true });
    }
    onCleanup(() => {
      track?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer.disconnect();
    });
  });

  const move = (direction: number) => {
    if (!track) {
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * track.clientWidth * 0.85,
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  return (
    <div class="carousel">
      <div class="carousel__head">
        <div class="carousel__title">{props.header}</div>
        <div class="carousel__buttons">
          <button
            type="button"
            class="button carousel__button"
            onClick={() => move(-1)}
            disabled={atStart()}
            aria-label={props.prevLabel}
            title={props.prevLabel}
          >
            <ChevronIcon direction="left" size={18} />
          </button>
          <button
            type="button"
            class="button carousel__button"
            onClick={() => move(1)}
            disabled={atEnd()}
            aria-label={props.nextLabel}
            title={props.nextLabel}
          >
            <ChevronIcon direction="right" size={18} />
          </button>
        </div>
      </div>
      <div ref={track} class="carousel__track" role="region" aria-label={props.label} tabindex="0">
        {props.children}
      </div>
    </div>
  );
}
