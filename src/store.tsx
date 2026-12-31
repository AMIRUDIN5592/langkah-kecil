import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { dateKey, emptyData, parseData, type HabitData } from './habits';
import { visitPage, type Material } from './documents';

const storageKey = 'langkah-kecil/state/1';
const secureKey = 'langkah-kecil.deepseek-api-key';

export type AppData = {
  habits: HabitData;
  materials: Material[];
  mode: 'chat' | 'api';
  translations: Record<string, string>;
};

const initial: AppData = { habits: emptyData, materials: [], mode: 'chat', translations: {} };

type Store = {
  data: AppData | null;
  problem: string;
  today: string;
  retry: () => void;
  commit: (change: (data: AppData) => AppData) => Promise<boolean>;
  visit: (id: string, page: number) => void;
  consent: boolean;
  authorize: () => void;
  hasKey: boolean;
  configureKey: (key: string | null) => Promise<void>;
};

const Context = createContext<Store | null>(null);
export const getApiKey = () => SecureStore.getItemAsync(secureKey);

function decodeState(raw: string | null): AppData {
  if (raw === null) return initial;
  const state = JSON.parse(raw);
  if (state?.version !== 1 || !Array.isArray(state.materials)) {
    throw new Error('Format penyimpanan tidak dikenali.');
  }
  const habits = parseData(JSON.stringify(state.habits));
  for (const material of state.materials as Material[]) {
    if (!material || typeof material.id !== 'string' || typeof material.title !== 'string' ||
        (material.format !== 'PDF' && material.format !== 'DOCX') ||
        !Number.isInteger(material.pageCount) || material.pageCount < 1 ||
        !Number.isInteger(material.position) || material.position < 0 || material.position >= material.pageCount ||
        !Number.isInteger(material.furthest) || material.furthest < -1 || material.furthest >= material.pageCount ||
        material.furthest < material.position && material.furthest !== -1 ||
        typeof material.notes !== 'string') {
      throw new Error('Data materi tidak dapat dipulihkan.');
    }
  }
  return {
    habits, materials: state.materials, mode: state.mode === 'api' ? 'api' : 'chat',
    translations: state.translations && typeof state.translations === 'object' ? state.translations : {},
  };
}

function useLocalDay() {
  const [today, setToday] = useState(() => dateKey(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      const now = new Date();
      setToday(dateKey(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(update, midnight.getTime() - now.getTime() + 100);
    }
    update();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') update(); });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, []);
  return today;
}

export function activeGoal(data: AppData) {
  return data.habits.goals.find((goal) => goal.id === data.habits.activeId) ?? data.habits.goals[0];
}

export function AppStore({ children }: PropsWithChildren) {
  const [data, setData] = useState<AppData | null>(null);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [hasKey, setHasKey] = useState(false);
  const [consent, setConsent] = useState(false);
  const latest = useRef<AppData | null>(null);
  const queue = useRef(Promise.resolve(true));
  const version = useRef(0);
  const today = useLocalDay();

  useEffect(() => {
    if (latest.current) return;
    let active = true;
    AsyncStorage.getItem(storageKey).then(decodeState).then((loaded) => {
      if (!active) return;
      latest.current = loaded;
      setData(loaded);
      setProblem('');
    }).catch(() => { if (active) setProblem('Data lokal belum bisa dibuka.'); });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => { getApiKey().then((key) => setHasKey(Boolean(key))).catch(() => setHasKey(false)); }, []);

  const commit = useCallback((change: (data: AppData) => AppData) => {
    const previous = latest.current;
    if (!previous) return Promise.resolve(false);
    const next = change(previous);
    latest.current = next;
    setData(next);
    const index = ++version.current;
    queue.current = queue.current.then(async () => {
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify({ ...next, version: 1 }));
        if (version.current === index) setProblem('');
        return true;
      } catch {
        if (version.current === index) setProblem('Perubahan belum tersimpan. Coba simpan lagi.');
        return false;
      }
    });
    return queue.current;
  }, []);

  const retry = useCallback(() => {
    if (latest.current) void commit((current) => current);
    else setAttempt((current) => current + 1);
  }, [commit]);

  const visit = useCallback((id: string, page: number) => {
    void commit((current) => ({
      ...current,
      materials: current.materials.map((material) => material.id === id ? visitPage(material, page, Date.now()) : material),
    }));
  }, [commit]);

  const configureKey = useCallback(async (key: string | null) => {
    if (key) await SecureStore.setItemAsync(secureKey, key);
    else await SecureStore.deleteItemAsync(secureKey);
    setHasKey(Boolean(key));
    setConsent(false);
    await commit((current) => ({ ...current, mode: key ? 'api' : 'chat' }));
  }, [commit]);

  const authorize = useCallback(() => setConsent(true), []);
  return (
    <Context.Provider value={{ data, today, problem, retry, commit, visit, hasKey, configureKey, consent, authorize }}>
      {children}
    </Context.Provider>
  );
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('AppStore diperlukan.');
  return store;
}
