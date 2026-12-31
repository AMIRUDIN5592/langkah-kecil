import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_ZOOM, MAX_ZOOM, MIN_ZOOM,
  clampZoom, pinchZoom, readingTypography, stepZoom, touchDistance,
} from '../src/reader-zoom.ts';

test('clampZoom membatasi skala pada rentang aman dan menangani nilai tidak valid', () => {
  assert.equal(clampZoom(0.2), MIN_ZOOM);
  assert.equal(clampZoom(3.5), MAX_ZOOM);
  assert.equal(clampZoom(1.234), 1.23);
  assert.equal(clampZoom(Number.NaN), DEFAULT_ZOOM);
  assert.equal(clampZoom(Number.POSITIVE_INFINITY), DEFAULT_ZOOM);
  assert.equal(clampZoom(Number.NEGATIVE_INFINITY), DEFAULT_ZOOM);
});

test('stepZoom menaikkan dan menurunkan skala per 10 persen tanpa melewati batas', () => {
  assert.equal(stepZoom(1.0, 1), 1.1);
  assert.equal(stepZoom(1.1, 1), 1.2);
  assert.equal(stepZoom(1.0, -1), 0.9);
  assert.equal(stepZoom(MIN_ZOOM, -1), MIN_ZOOM);
  assert.equal(stepZoom(MAX_ZOOM, 1), MAX_ZOOM);
});

test('touchDistance menghitung jarak Euclidean antar dua sentuhan', () => {
  assert.equal(touchDistance({ pageX: 0, pageY: 0 }, { pageX: 3, pageY: 4 }), 5);
  assert.equal(touchDistance({ pageX: 10, pageY: 20 }, { pageX: 10, pageY: 20 }), 0);
});

test('pinchZoom menskalakan proporsional, mengkuantisasi per 2 persen, dan mengabaikan jarak terlalu kecil', () => {
  assert.equal(pinchZoom(1.0, 100, 150), 1.5);
  assert.equal(pinchZoom(1.0, 100, 121), 1.22);
  assert.equal(pinchZoom(1.5, 100, 200), MAX_ZOOM);
  assert.equal(pinchZoom(1.0, 100, 50), MIN_ZOOM);
  assert.equal(pinchZoom(1.2, 5, 100), 1.2);
  assert.equal(pinchZoom(1.2, 100, 0), 1.2);
  assert.equal(pinchZoom(1.2, Number.NaN, 120), 1.2);
});

test('readingTypography menghitung ukuran font, lineHeight, dan persentase', () => {
  assert.deepEqual(readingTypography(0.8), { fontSize: 14.4, lineHeight: 24.8, percent: 80 });
  assert.deepEqual(readingTypography(1.0), { fontSize: 18, lineHeight: 31, percent: 100 });
  assert.deepEqual(readingTypography(1.5), { fontSize: 27, lineHeight: 46.5, percent: 150 });
  assert.deepEqual(readingTypography(2.0), { fontSize: 36, lineHeight: 62, percent: 200 });
});
