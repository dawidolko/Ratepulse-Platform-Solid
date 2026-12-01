/**
 * A responsive photo: AVIF and WebP sources plus a JPEG or PNG fallback in
 * the widths made by .tools/scripts/make-images.mjs, with explicit width and
 * height so the layout does not move while it loads. The hero photo is
 * loaded eagerly with high priority; everything else is lazy.
 */

export interface PhotoProps {
  name: string;
  widths: number[];
  width: number;
  height: number;
  sizes: string;
  alt: string;
  fallback: 'jpg' | 'png';
  priority?: boolean;
  class?: string;
}

function srcset(name: string, widths: number[], ext: string): string {
  return widths.map((width) => `/img/${name}-${width}.${ext} ${width}w`).join(', ');
}

export function Photo(props: PhotoProps) {
  const largest = () => props.widths[props.widths.length - 1] ?? 0;
  return (
    <picture>
      <source
        type="image/avif"
        srcset={srcset(props.name, props.widths, 'avif')}
        sizes={props.sizes}
      />
      <source
        type="image/webp"
        srcset={srcset(props.name, props.widths, 'webp')}
        sizes={props.sizes}
      />
      <img
        class={props.class}
        src={`/img/${props.name}-${largest()}.${props.fallback}`}
        srcset={srcset(props.name, props.widths, props.fallback)}
        sizes={props.sizes}
        width={props.width}
        height={props.height}
        alt={props.alt}
        loading={props.priority ? 'eager' : 'lazy'}
        decoding={props.priority ? 'sync' : 'async'}
        fetchpriority={props.priority ? 'high' : 'auto'}
      />
    </picture>
  );
}
