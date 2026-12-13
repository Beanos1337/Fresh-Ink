import assert from 'node:assert/strict';
import test from 'node:test';
import { light, dark } from './src/theme.ts';

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const n = parseInt(pair, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const [mode, colors] of Object.entries({ light, dark })) {
  test(mode + ' theme contrast', () => {
    function check(fg, bg, minimum = 4.5) {
      const a = luminance(colors[fg]);
      const b = luminance(colors[bg]);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(ratio >= minimum, fg + ' on ' + bg + ' has contrast ' + ratio.toFixed(2));
    }
    for (const bg of ['background', 'surface']) {
      for (const fg of ['text', 'muted', 'summary', 'body', 'accent', 'subtle']) check(fg, bg);
      check('control', bg, 3);
    }
    for (const bg of ['field', 'inset']) {
      check('subtle', bg);
      check('text', bg);
    }
    check('control', 'field', 3);
    check('onAccent', 'accent');
    check('inverse', 'text');
    check('accent', 'soft');
    check('text', 'soft');
  });
}
