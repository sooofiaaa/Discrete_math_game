import type { KeyboardEvent } from 'react';

/** Keyboard support for SVG buttons: focusable, and pressed with Enter or Space. */
export const pressable = (label: string, fn: () => void) => ({
  role: 'button',
  tabIndex: 0,
  'aria-label': label,
  onClick: fn,
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  },
  style: { cursor: 'pointer' },
});
