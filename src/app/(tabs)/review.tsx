import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppButton, Body, Label, PageView, SectionTitle, Title, styles } from '../../components/ui';
import { dateLabel, obstacles, suggestPlan, weekKeys, weekRange, type Obstacle } from '../../habits';
import { activeGoal, useStore } from '../../store';

export default function Review() {
  const { data, today } = useStore();
  const [offset, setOffset] = useState(0);
  const [obstacle, setObstacle] = useState<Obstacle | null>(null);
  const goal = data ? activeGoal(data) : undefined;
  const days = weekKeys(today, offset);
  const suggestion = goal && obstacle ? suggestPlan(goal, obstacle) : null;
  const tracked = days.filter((day) => goal?.checkIns.includes(day)).length;
  return (
    <PageView>
      <View><Title>Tinjauan</Title><Body>{goal?.title ?? 'Mulai mencatat kebiasaan untuk meninjau minggu ini.'}</Body></View>
      {goal ? <>
        <View style={styles.panel}>
          <Label>{weekRange(days)}</Label><SectionTitle>{tracked} dari 7 hari tercatat</SectionTitle>
          {days.map((day) => <Body key={day} small>{dateLabel(day)} · {goal.checkIns.includes(day) ? 'Selesai' : day > today ? 'Akan datang' : day < goal.startedOn ? 'Belum dimulai' : 'Belum tercatat'}</Body>)}
          <View style={styles.row}>
            <AppButton label="Minggu lalu" icon="chevron-left" tone="plain" disabled={days[0] <= goal.startedOn} onPress={() => setOffset(offset - 1)} />
            {offset < 0 && <AppButton label="Minggu berikutnya" tone="plain" onPress={() => setOffset(offset + 1)} />}
          </View>
        </View>
        <SectionTitle>Apa yang menghambat?</SectionTitle>
        {obstacles.map((option) => (
          <AppButton key={option.id} label={option.label} icon={option.icon} tone={obstacle === option.id ? 'primary' : 'secondary'} onPress={() => setObstacle(option.id)} />
        ))}
        {suggestion && obstacle && <View style={styles.panel}><Body>{suggestion.advice}</Body><AppButton label="Tinjau penyesuaian"
          onPress={() => router.push({ pathname: '/plan/[id]', params: { id: goal.id, mode: 'habit', obstacle } })} /></View>}
      </> : <AppButton label="Buat target" icon="plus" onPress={() => router.push('/plan/new')} />}
    </PageView>
  );
}
