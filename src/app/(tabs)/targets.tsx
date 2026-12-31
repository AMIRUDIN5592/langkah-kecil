import { router } from 'expo-router';
import { View } from 'react-native';

import { AppButton, Body, IconButton, PageView, Progress, SectionTitle, Title, styles } from '../../components/ui';
import { useStore } from '../../store';

export default function Targets() {
  const { data, commit } = useStore();
  if (!data) return null;
  return (
    <PageView right={<IconButton label="Target baru" icon="plus" onPress={() => router.push('/plan/new')} />}>
      <View><Title>Target</Title><Body>Kelola hasil dan kebiasaan yang mendukungnya.</Body></View>
      {data.habits.goals.length === 0 && <AppButton label="Buat target pertama" icon="plus" onPress={() => router.push('/plan/new')} />}
      {data.habits.goals.map((goal) => {
        const count = data.materials.filter((material) => material.goalId === goal.id).length;
        return (
          <View key={goal.id} style={styles.panel}>
            <SectionTitle>{goal.title}</SectionTitle>
            <Body>{goal.completed}/{goal.target} {goal.unit} · {count} materi tertaut</Body>
            <Progress percent={Math.floor(100 * goal.completed / goal.target)} label="Progres target" />
            <View style={styles.row}>
              <AppButton label="Kerjakan hari ini" tone="plain" icon="arrow-right" onPress={() => {
                void commit((current) => ({ ...current, habits: { ...current.habits, activeId: goal.id } }));
                router.navigate('/');
              }} />
              <AppButton label="Ubah target" tone="secondary" onPress={() => router.push({ pathname: '/plan/[id]', params: { id: goal.id, mode: 'goal' } })} />
            </View>
          </View>
        );
      })}
    </PageView>
  );
}
