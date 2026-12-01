/**
 * A number that counts up to its value over 350 ms when it first appears.
 * With reduced motion, or when the value is not a plain number, it is shown
 * at once. The final text is always the formatted value, and the element
 * keeps its size because the figures are tabular.
 */

import { createEffect, createSignal, onCleanup, untrack } from 'solid-js';

export function CountUp(props: { value: number; format: (value: number) => string }) {
  const [shown, setShown] = createSignal(untrack(() => props.value));
  let frame = 0;
  let played = false;
  createEffect(() => {
    const target = props.value;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (played || reduce || !Number.isFinite(target)) {
      setShown(target);
      return;
    }
    played = true;
    const start = performance.now();
    const from = target * 0.96;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / 350);
      const eased = 1 - (1 - progress) ** 3;
      setShown(from + (target - from) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
  });
  onCleanup(() => cancelAnimationFrame(frame));
  return <>{props.format(shown())}</>;
}
