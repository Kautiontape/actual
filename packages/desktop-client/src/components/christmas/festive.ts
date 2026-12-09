// ktn: colors of the Christmas banner (docs/ktn/christmas.md).
//
// The banner is drawn the same in every theme, like an illustration, so its
// colors are fixed here rather than taken from theme tokens. Nothing else on
// the page may use these: rows, text and controls go through `theme.*`.
export const festive = {
  pine: '#0f4d3a',
  onPine: '#ffffff',
  onPineSubdued: 'rgba(255, 255, 255, 0.85)',
  wire: 'rgba(255, 255, 255, 0.35)',
  lights: ['#e5484d', '#f3c64f', '#ffffff', '#5aa9e6'],
  ornament: '#f3c64f',
  ornamentEmpty: 'rgba(255, 255, 255, 0.55)',
} as const;
