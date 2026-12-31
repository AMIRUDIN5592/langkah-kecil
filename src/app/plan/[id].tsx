import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { AppButton, Body, Field, Label, PageView, SectionTitle, Title, styles } from '../../components/ui';
import { categories, dateKey, obstacles, parseCount, suggestPlan, templates, type Category, type Goal } from '../../habits';
import { activeGoal, useStore } from '../../store';

export default function PlanRoute() {
  const { id, mode, document, habit, obstacle } = useLocalSearchParams<{ id: string; mode?: string; document?: string; habit?: string; obstacle?: string }>();
  const { data } = useStore();
  if (!data) return null;
  const goal = data.habits.goals.find((item) => item.id === id);
  if (id !== 'new' && !goal && mode !== 'link') {
    return <PageView detail="Kembali"><Title compact>Target tidak tersedia</Title></PageView>;
  }
  return <Editor key={id + ':' + mode + ':' + document} goal={goal} mode={mode}
    document={document} proposed={habit} obstacle={obstacle} />;
}

function Editor({ goal, mode, document, proposed, obstacle }: {
  goal?: Goal; mode?: string; document?: string; proposed?: string; obstacle?: string;
}) {
  const { data, commit } = useStore();
  const [category, setCategory] = useState<Category>(goal?.category ?? (mode === 'link' ? 'reading' : 'custom'));
  const [phase, setPhase] = useState(mode === 'habit' || mode === 'link' ? 'habit' : 'goal');
  const [targetId, setTargetId] = useState(goal?.id ?? (data ? activeGoal(data)?.id : undefined));
  const base = templates[category];
  const reason = obstacles.find((item) => item.id === obstacle);
  const suggestion = reason && goal ? suggestPlan(goal, reason.id) : null;
  const initialPlan = { ...(goal?.plan ?? base.plan), ...suggestion?.changes };
  const [title, setTitle] = useState(goal?.title ?? base.title);
  const [target, setTarget] = useState(String(goal?.target ?? base.target));
  const [unit, setUnit] = useState(goal?.unit ?? base.unit);
  const [action, setAction] = useState(proposed ? proposed.slice(0, 72) : initialPlan.action);
  const [cue, setCue] = useState(initialPlan.cue);
  const [preparation, setPreparation] = useState(initialPlan.preparation);
  const [amount, setAmount] = useState(String(goal?.completed ?? 0));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function choose(value: Category) {
    const template = templates[value];
    setCategory(value);
    if (goal) return;
    setTitle(template.title); setTarget(template.target); setUnit(template.unit);
    setAction(proposed ? proposed.slice(0, 72) : template.plan.action); setCue(template.plan.cue); setPreparation(template.plan.preparation);
  }

  function pickTarget(item: Goal) {
    setTargetId(item.id);
    setCue(item.plan.cue);
    setPreparation(item.plan.preparation);
    if (!proposed) setAction('Baca satu bagian');
  }

  async function save() {
    setError('');
    if (busy) return;
    const total = parseCount(target, Math.max(1, goal?.completed ?? 0), 999999);
    if (mode === 'progress' && goal) {
      const value = parseCount(amount, 0, goal.target);
      if (value === null) { setError('Isi hasil antara 0 dan ' + goal.target + '.'); return; }
      setBusy(true);
      const saved = await commit((current) => ({ ...current, habits: { ...current.habits,
        goals: current.habits.goals.map((item) => item.id === goal.id ? { ...item, completed: value } : item),
      } }));
      setBusy(false);
      if (saved) router.back();
      return;
    }
    if (phase === 'goal') {
      if (!title.trim() || !unit.trim() || total === null) { setError('Isi nama, jumlah target yang valid, dan satuan.'); return; }
      if (!goal && mode !== 'goal') { setPhase('habit'); return; }
    } else if (!action.trim() || !cue.trim()) {
      setError('Isi tindakan kecil dan rutinitas pemicu.');
      return;
    }
    const plan = { action: action.trim(), cue: cue.trim(), preparation: preparation.trim() };
    const linked = mode === 'link' && targetId;
    const id = (linked || goal?.id) ?? ('goal-' + Date.now());
    if (mode === 'link' && !linked) { setError('Pilih target yang akan ditautkan.'); return; }
    setBusy(true);
    const saved = await commit((current) => ({
      ...current,
      habits: { ...current.habits, activeId: id,
        goals: goal || linked
          ? current.habits.goals.map((item) => {
            if (item.id !== id) return item;
            return phase === 'habit' ? { ...item, plan } : { ...item, title: title.trim(), target: total!, unit: unit.trim(), category };
          })
          : [...current.habits.goals, { id, category, title: title.trim(), target: total!, unit: unit.trim(),
            plan, startedOn: dateKey(new Date()), completed: 0, checkIns: [] }],
      },
      materials: document ? current.materials.map((material) => material.id === document ? { ...material, goalId: id } : material) : current.materials,
    }));
    setBusy(false);
    if (saved) router.dismissTo('/');
  }

  const heading = mode === 'progress' ? 'Catat hasil' : mode === 'link' ? 'Tautkan materi'
    : goal ? (mode === 'habit' ? 'Ubah kebiasaan' : 'Ubah target') : 'Target baru';
  const noGoals = mode === 'link' && !data?.habits.goals.length;

  return (
    <PageView detail="Kembali">
      <View>{!goal && !mode && <Label>Langkah {phase === 'goal' ? '1' : '2'} dari 2</Label>}<Title compact>{heading}</Title></View>
      {mode === 'progress' ? <><Body>{goal?.title}</Body><Field label={'Jumlah tercapai (' + goal?.unit + ')'}
        keyboardType="number-pad" value={amount} onChangeText={setAmount} maxLength={6} /></>
      : noGoals ? <><Body>Buat target terlebih dahulu agar materi bisa muncul di Hari Ini.</Body><AppButton label="Buat target baru" onPress={() => router.replace({ pathname: '/plan/[id]', params: { id: 'new', document, habit: proposed } })} /></>
      : phase === 'goal' ? <>
        <SectionTitle>Jenis target</SectionTitle>
        <View style={styles.row}>{categories.map((item) => <AppButton key={item.id} label={item.name} icon={item.icon}
          tone={category === item.id ? 'primary' : 'secondary'} onPress={() => choose(item.id)} />)}</View>
        <Field label="Nama target" value={title} onChangeText={setTitle} maxLength={85} />
        <Field label="Jumlah target" keyboardType="number-pad" value={target} onChangeText={setTarget} maxLength={6} />
        <Field label="Satuan" placeholder="buku, kata, atau km" value={unit} onChangeText={setUnit} maxLength={24} />
      </> : <>
        {mode === 'link' && <>
          <SectionTitle>Pilih target</SectionTitle>
          <View style={styles.row}>{data?.habits.goals.map((item) => <AppButton key={item.id} label={item.title}
            tone={targetId === item.id ? 'primary' : 'secondary'} onPress={() => pickTarget(item)} />)}</View>
        </>}
        {suggestion && <Body>{suggestion.advice}</Body>}
        <Field label="Tindakan kecil" placeholder="Baca dua halaman" value={action} onChangeText={setAction} maxLength={72} />
        <Field label="Setelah rutinitas apa?" placeholder="sarapan" value={cue} onChangeText={setCue} maxLength={64} />
        <Field label="Persiapan (opsional)" placeholder="Taruh buku di samping bantal" value={preparation} onChangeText={setPreparation} maxLength={100} />
        {!goal && !mode && <AppButton label="Kembali ke detail target" tone="plain" onPress={() => setPhase('goal')} />}
      </>}
      {error ? <Text accessibilityRole="alert" style={styles.alert}>{error}</Text> : null}
      {!noGoals && <AppButton label={busy ? 'Menyimpan…' : (!goal && !mode && phase === 'goal') ? 'Lanjut ke kebiasaan' : 'Simpan'} icon="check" disabled={busy} onPress={() => void save()} />}
    </PageView>
  );
}
