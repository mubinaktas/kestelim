/**
 * KESTELİM product mark: a simple hill-and-leaf sign. Deliberately NOT the municipality's
 * emblem or logo — those need written permission and must not make the panel look official (CLAUDE.md §7, §12).
 */
export function BrandMark({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" fill="currentColor" fillOpacity="0.16" />
      <path d="M6 29 15 17l5 6 4-4 10 10Z" fill="currentColor" />
      <path d="M26 9c-4.5.3-7 3-7 6.8 3.9.1 6.6-2.4 7-6.8Z" fill="currentColor" />
    </svg>
  );
}

/** Decorative rolling hills for the brand panel background. */
export function HillsBackdrop({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 260"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 150 C120 90 220 120 330 80 S560 40 800 110 V260 H0Z" fill="currentColor" fillOpacity="0.07" />
      <path d="M0 200 C150 140 260 190 400 150 S640 120 800 170 V260 H0Z" fill="currentColor" fillOpacity="0.09" />
      <path d="M0 240 C180 200 330 235 480 210 S700 200 800 225 V260 H0Z" fill="currentColor" fillOpacity="0.12" />
    </svg>
  );
}
