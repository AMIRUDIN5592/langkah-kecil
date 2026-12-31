import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Text, View } from 'react-native';

import { deepSeekChat, makePrompt, runDeepSeek, sourcePages, type AiTask } from '../../ai';
import { AppButton, Body, Field, IconButton, Label, PageView, SectionTitle, Title, styles } from '../../components/ui';
import { loadPages } from '../../device-files';
import type { Page } from '../../documents';
import { activeGoal, getApiKey, useStore } from '../../store';
import { colors, font } from '../../theme';

const tasks: { task: AiTask; label: string }[] = [
  { task: 'page', label: 'Ringkas halaman' },
  { task: 'book', label: 'Ringkas buku' },
  { task: 'recommend', label: 'Rekomendasi' },
  { task: 'translate', label: 'Terjemahkan' },
];

export default function Assistant() {
  const { id, page: pageParam, task: taskParam } = useLocalSearchParams<{ id: string; page?: string; task?: AiTask }>();
  const { data, hasKey, consent, authorize, commit } = useStore();
  const [task, setTask] = useState<AiTask>(() => tasks.some((item) => item.task === taskParam) ? taskParam! : 'page');
  const [pages, setPages] = useState<Page[]>([]);
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [pasted, setPasted] = useState('');
  const running = useRef<AbortController | null>(null);
  const [working, setWorking] = useState(false);
  const material = data?.materials.find((item) => item.id === id);
  const target = data && (data.habits.goals.find((item) => item.id === material?.goalId) ?? activeGoal(data));
  const page = Math.max(0, Math.min(Number(pageParam) || 0, (material?.pageCount ?? 1) - 1));
  const source = sourcePages(pages, page, task === 'book');
  const paid = data?.mode === 'api' && hasKey;
  const taskLabel = tasks.find((item) => item.task === task)?.label ?? 'Asisten belajar';

  useEffect(() => {
    let active = true;
    loadPages(id).then((value) => { if (active) setPages(value); })
      .catch(() => { if (active) setError('Teks materi belum tersedia.'); });
    return () => { active = false; running.current?.abort(); };
  }, [id]);

  async function run() {
    if (running.current || !material || !source.length) return;
    const controller = new AbortController();
    running.current = controller;
    setWorking(true);
    setResult(''); setError(''); setStatus('Membuka DeepSeek…');
    try {
      const key = await getApiKey();
      if (!key) throw new Error('Masukkan API key di Pengaturan DeepSeek.');
      const response = await runDeepSeek(key, task, material.title, source, controller.signal, setStatus, target?.title);
      if (controller.signal.aborted) return;
      setResult(response);
      if (task === 'translate') {
        const cacheKey = id + ':' + page;
        void commit((current) => ({ ...current, translations: { ...current.translations, [cacheKey]: response } }));
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'DeepSeek belum dapat merespons.');
    } finally {
      if (running.current === controller) {
        running.current = null;
        setWorking(false);
        if (!controller.signal.aborted) setStatus('');
      }
    }
  }

  function requestRun() {
    if (task !== 'book' && consent) { void run(); return; }
    Alert.alert(task === 'book' ? 'Ringkas seluruh buku?' : 'Kirim materi ke DeepSeek?',
      task === 'book'
        ? `Teks dari ${source.length} halaman akan dianalisis melalui DeepSeek API. Biaya mengikuti pemakaian akunmu.`
        : 'Teks halaman serta nama target yang relevan akan dikirim ke DeepSeek. Izin otomatis berlaku selama sesi ini.',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Lanjutkan', onPress: () => { authorize(); void run(); } },
      ]);
  }

  async function copy() {
    if (!material || !source.length) return;
    try {
      const contents = makePrompt(task, material.title, source, target?.title);
      const manualFile = contents.length > 50_000;
      const prompt = manualFile
        ? `Tugas: ${taskLabel} untuk dokumen “${material.title}” yang saya lampirkan. Jawab dalam Bahasa Indonesia dan cantumkan nomor halaman sumber.`
        : contents;
      const saved = await Clipboard.setStringAsync(prompt);
      if (!saved) throw new Error('Clipboard belum dapat diakses.');
      setError('');
      setStatus(manualFile ? 'Instruksi disalin. Lampirkan berkas asli di DeepSeek Chat.' : 'Teks disalin. Tempel di DeepSeek Chat.');
    } catch {
      setError('Teks belum dapat disalin.');
    }
  }

  function openSource(number: number) {
    router.replace({ pathname: '/reader/[id]', params: { id, page: number - 1 } });
  }

  if (!material) return <PageView detail="Pembaca"><Title compact>Materi tidak tersedia</Title></PageView>;
  const recommendation = (paid ? result : pasted).split('\n').find((line) => line.trim())?.replace(/^[-#*\d.\s]+/, '').replaceAll('**', '').trim();

  const references = [...new Set(Array.from(result.matchAll(/(?:halaman|hlm\.?)\s+(\d+)/gi), (match) => Number(match[1])))]
    .filter((number) => source.some((entry) => entry.number === number)).slice(0, 12);
  return (
    <PageView detail="Pembaca" right={<IconButton icon="settings" label="Pengaturan DeepSeek" onPress={() => router.push('/ai-settings')} />}>
      <View><Label>DeepSeek</Label><Title compact>Asisten Belajar</Title><Body>{material.title} · Halaman {page + 1}</Body></View>
      <View style={styles.panel}>
        <SectionTitle>{paid ? 'DeepSeek API · Berbayar' : 'DeepSeek Chat · Gratis'}</SectionTitle>
        <Body small>{paid ? 'Gunakan saldo akun DeepSeek sendiri.' : 'Siapkan teks, lalu tempel di DeepSeek Chat.'}</Body>
      </View>
      <View style={styles.row}>
        {tasks.map((item) => <AppButton key={item.task} label={item.label} disabled={working}
          tone={item.task === task ? 'primary' : 'secondary'} onPress={() => {
            setTask(item.task); setResult(''); setPasted(''); setStatus(''); setError('');
          }} />)}
      </View>
      {paid ? (
        working ? <AppButton label="Batalkan permintaan" tone="secondary" onPress={() => {
          running.current?.abort(); running.current = null; setWorking(false); setStatus('Permintaan dibatalkan.');
        }} /> : <AppButton label={taskLabel} icon="zap" disabled={!source.length} onPress={requestRun} />
      ) : (
        <>
          <AppButton label="Salin permintaan" icon="copy" disabled={!source.length} onPress={() => void copy()} />
          <AppButton label="Buka DeepSeek Chat" icon="external-link" tone="secondary" onPress={() => {
            void Linking.openURL(deepSeekChat).catch(() => setError('DeepSeek Chat belum dapat dibuka.'));
          }} />
        </>
      )}
      {status ? <View style={styles.row} accessibilityLiveRegion="polite">{working && <ActivityIndicator color={colors.green} />}<Body>{status}</Body></View> : null}
      {error ? <Text style={styles.alert} accessibilityRole="alert">{error}</Text> : null}
      {result ? <View style={styles.panel}>
        <Label>{taskLabel} · {source.length} halaman</Label>
        <Text selectable style={{ fontFamily: font.body, color: colors.ink, fontSize: 15, lineHeight: 23 }}>{result}</Text>
        {task === 'book' ? (
          references.length > 0 && <View style={styles.row}>{references.map((number) => (
            <AppButton key={number} label={'Hlm. ' + number} tone="secondary" onPress={() => openSource(number)} />
          ))}</View>
        ) : <AppButton label={'Buka halaman ' + (page + 1)} tone="plain" onPress={() => openSource(page + 1)} />}
      </View> : null}
      {!paid && task === 'recommend' && <Field label="Tempel rekomendasi dari DeepSeek" value={pasted} onChangeText={setPasted} multiline maxLength={2500} />}
      {task === 'recommend' && recommendation && <AppButton label="Jadikan rencana belajar" icon="link" onPress={() =>
        router.push({ pathname: '/plan/[id]', params: { id: target?.id ?? 'new', mode: 'link', document: id, habit: recommendation.slice(0, 72) } })} />}
    </PageView>
  );
}
