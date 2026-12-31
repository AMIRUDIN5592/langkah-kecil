import assert from 'node:assert/strict';
import test from 'node:test';

import { readingPercent, visitPage, type Material } from '../src/documents.ts';
import { dateKey, weekKeys, toggleCheckIn, templates, type Goal } from '../src/habits.ts';

const material: Material = {
  id: 'test', title: 'Materi contoh', format: 'PDF', pageCount: 4, position: 0, furthest: -1,
  goalId: null, notes: '', openedAt: 0,
};

test('progres otomatis mencapai 0, 25, 50, 75, dan 100 persen', () => {
  assert.equal(readingPercent(material), 0);
  let state = material;
  for (let page = 0; page < 4; page += 1) {
    state = visitPage(state, page, 1);
    assert.equal(readingPercent(state), (page + 1) * 25);
  }
});

test('posisi mundur tersimpan tanpa menurunkan progres', () => {
  const end = visitPage(material, 3, 1);
  const restored: Material = JSON.parse(JSON.stringify(visitPage(end, 1, 2)));
  assert.equal(restored.position, 1);
  assert.equal(restored.openedAt, 2);
  assert.equal(readingPercent(restored), 100);
});

test('100 persen hanya pada halaman terakhir', () => {
  const long = { ...material, pageCount: 500 };
  assert.equal(readingPercent(visitPage(long, 498, 1)), 99);
  assert.equal(readingPercent(visitPage(long, 999, 1)), 100);
});

test('check-in tanggal lokal terpisah dari hasil target', () => {
  const today = dateKey(new Date(2026, 11, 31));
  const goal: Goal = { id: 'g', category: 'reading', title: 'Baca', target: 12, unit: 'buku',
    completed: 2, startedOn: today, checkIns: [], plan: templates.reading.plan };
  const checked = toggleCheckIn(goal, today);
  assert.equal(checked.completed, 2);
  assert.deepEqual(checked.checkIns, [today]);
  assert.deepEqual(toggleCheckIn(checked, today).checkIns, []);
  assert.deepEqual(weekKeys(today), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
  ]);
});
