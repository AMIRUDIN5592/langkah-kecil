export const categories = [
  { id: 'reading', name: 'Membaca', icon: 'book-open' },
  { id: 'study', name: 'Belajar', icon: 'type' },
  { id: 'walking', name: 'Jalan kaki', icon: 'activity' },
  { id: 'custom', name: 'Lainnya', icon: 'grid' },
] as const;

export type Category = typeof categories[number]['id'];

export type Plan = {
  action: string;
  cue: string;
  preparation: string;
};

export type Goal = {
  id: string;
  category: Category;
  title: string;
  target: number;
  unit: string;
  completed: number;
  startedOn: string;
  checkIns: string[];
  plan: Plan;
};

export type HabitData = {
  version: 1;
  activeId: string | null;
  goals: Goal[];
};

export const emptyData: HabitData = { version: 1, activeId: null, goals: [] };

export const templates: Record<Category, { title: string; target: string; unit: string; plan: Plan }> = {
  reading: {
    title: 'Baca 12 buku dalam setahun', target: '12', unit: 'buku',
    plan: { action: 'Baca dua halaman', cue: 'menyikat gigi malam', preparation: 'Taruh buku di samping bantal.' },
  },
  study: {
    title: 'Pelajari 100 kosakata baru', target: '100', unit: 'kata',
    plan: { action: 'Ulang satu kosakata', cue: 'selesai sarapan', preparation: 'Simpan kartu kosakata di meja makan.' },
  },
  walking: {
    title: 'Jalan kaki 30 kilometer', target: '30', unit: 'km',
    plan: { action: 'Jalan kaki dua menit', cue: 'selesai makan siang', preparation: 'Siapkan sepatu di dekat pintu.' },
  },
  custom: {
    title: '', target: '', unit: '',
    plan: { action: '', cue: '', preparation: '' },
  },
};

export const obstacles = [
  { id: 'forget', label: 'Sering lupa', detail: 'Butuh pemicu yang lebih terlihat', icon: 'bell' },
  { id: 'time', label: 'Waktu terbatas', detail: 'Butuh tindakan yang lebih ringan', icon: 'clock' },
  { id: 'energy', label: 'Kurang energi', detail: 'Butuh waktu yang lebih cocok', icon: 'battery-charging' },
] as const;

export type Obstacle = typeof obstacles[number]['id'];

const smallerActions: Partial<Record<Category, string>> = {
  reading: 'Baca satu paragraf',
  study: 'Baca satu kosakata',
  walking: 'Jalan kaki satu menit',
};

export function suggestPlan(goal: Goal, obstacle: Obstacle): { advice: string; changes: Partial<Plan> } {
  if (obstacle === 'forget') {
    return {
      advice: 'Letakkan pengingat di tempat kamu biasa memulai rutinitas. Kamu bisa menyesuaikannya dengan perlengkapan yang dipakai.',
      changes: { preparation: 'Letakkan perlengkapan atau catatan pengingat di tempat kamu memulai.' },
    };
  }
  if (obstacle === 'time') {
    const smaller = smallerActions[goal.category];
    const action = smaller && goal.plan.action.toLowerCase() !== smaller.toLowerCase() ? smaller : '';
    return {
      advice: 'Pilih versi paling ringan yang bisa dilakukan saat jadwal sedang padat.',
      changes: { action },
    };
  }
  return {
    advice: 'Kaitkan kebiasaan dengan rutinitas saat kamu biasanya lebih bertenaga.',
    changes: { cue: goal.plan.cue.toLowerCase() === 'selesai sarapan' ? 'selesai makan siang' : 'selesai sarapan' },
  };
}

export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function localDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

function shiftDate(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

const dayFormat = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
const shortMonth = new Intl.DateTimeFormat('id-ID', { month: 'short' });
const fullMonth = new Intl.DateTimeFormat('id-ID', { month: 'long' });

export const dateLabel = (key: string) => dayFormat.format(localDate(key));

export function weekRange(keys: string[]): string {
  const first = localDate(keys[0]);
  const last = localDate(keys[6]);
  if (first.getFullYear() !== last.getFullYear()) {
    return `${first.getDate()} ${shortMonth.format(first)} ${first.getFullYear()} – ${last.getDate()} ${shortMonth.format(last)} ${last.getFullYear()}`;
  }
  if (first.getMonth() !== last.getMonth()) {
    return `${first.getDate()} ${shortMonth.format(first)} – ${last.getDate()} ${shortMonth.format(last)}`;
  }
  return `${first.getDate()}–${last.getDate()} ${fullMonth.format(last)}`;
}

export function weekKeys(key: string, offset = 0): string[] {
  const date = localDate(key);
  const dayIndex = (date.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => dateKey(shiftDate(date, offset * 7 - dayIndex + index)));
}

export function toggleCheckIn(goal: Goal, day: string): Goal {
  if (day < goal.startedOn) return goal;
  const checkIns = goal.checkIns.includes(day)
    ? goal.checkIns.filter((logged) => logged !== day)
    : [...goal.checkIns, day];
  return { ...goal, checkIns };
}

export function parseCount(text: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text.trim());
  return Number.isSafeInteger(value) && min <= value && value <= max ? value : null;
}

export function isFinished(goal: Goal): boolean {
  return goal.completed === goal.target;
}

export function formatCue(cue: string): string {
  return 'Setelah ' + cue.trim().replace(/^setelah\s+/i, '').replace(/[.!?]+$/, '') + '.';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(localDate(value)) === value;
}

function isPlan(value: unknown): value is Plan {
  return isRecord(value) && typeof value.action === 'string' && !!value.action.trim() &&
    typeof value.cue === 'string' && !!value.cue.trim() && typeof value.preparation === 'string';
}

function isGoal(value: unknown): value is Goal {
  return isRecord(value) && typeof value.id === 'string' &&
    categories.some((category) => category.id === value.category) &&
    typeof value.title === 'string' && !!value.title.trim() &&
    typeof value.unit === 'string' && !!value.unit.trim() &&
    typeof value.target === 'number' && Number.isSafeInteger(value.target) && value.target > 0 &&
    typeof value.completed === 'number' && Number.isSafeInteger(value.completed) &&
    value.completed >= 0 && value.completed <= value.target &&
    isDay(value.startedOn) && Array.isArray(value.checkIns) && value.checkIns.every(isDay) &&
    isPlan(value.plan);
}

export function parseData(raw: string | null): HabitData {
  if (raw === null) return emptyData;
  const data: unknown = JSON.parse(raw);
  if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.goals) || !data.goals.every(isGoal)) {
    throw new Error('Format data kebiasaan tidak dikenali.');
  }
  const goals = data.goals;
  const activeId = goals.some((goal) => goal.id === data.activeId)
    ? data.activeId as string
    : goals[0]?.id ?? null;
  return { version: 1, activeId, goals };
}
