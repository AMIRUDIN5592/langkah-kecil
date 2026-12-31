import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { AppButton, Body, Hero, IconButton, Label, MaterialRow, PageView, Progress, SectionTitle, Title, styles } from '../../components/ui';
import { dateLabel, formatCue, toggleCheckIn, weekKeys } from '../../habits';
import { activeGoal, useStore } from '../../store';
import { colors, font } from '../../theme';

export default function Today() {
  const { data, today, commit } = useStore();
  if (!data) return null;
  const goal = activeGoal(data);
  const done = goal?.checkIns.includes(today);
  const days = weekKeys(today);
  const count = days.filter((day) => goal?.checkIns.includes(day)).length;
  const linked = data.materials.filter((item) => goal && item.goalId === goal.id);

  function check() {
    if (!goal) return;
    void commit((current) => ({ ...current, habits: { ...current.habits,
      goals: current.habits.goals.map((item) => item.id === goal.id ? toggleCheckIn(item, today) : item),
    } }));
  }

  return (
    <PageView right={<IconButton label="Target baru" icon="plus" onPress={() => router.push('/plan/new')} />}>
      <View><Label>{dateLabel(today)}</Label><Title>Hari Ini</Title>{goal && <Body>{goal.title}</Body>}</View>
      {goal ? (
        <>
          <Hero eyebrow="Kebiasaan hari ini" title={goal.plan.action} body={formatCue(goal.plan.cue)}>
            <AppButton label={done ? 'Selesai · Batalkan' : 'Sudah dilakukan'} tone="lime" icon="check" onPress={check} />
          </Hero>
          <View style={styles.between}>
            <View style={{ flex: 1 }}>{goal.plan.preparation ? <><Label>Siapkan dari sekarang</Label><Body>{goal.plan.preparation}</Body></> : <Label>Rencana harian</Label>}</View>
            <AppButton label="Ubah" tone="plain" icon="edit-2" onPress={() => router.push({ pathname: '/plan/[id]', params: { id: goal.id, mode: 'habit' } })} />
          </View>
          {linked.length > 0 && <View><SectionTitle>Lanjut belajar</SectionTitle>{linked.map((item) => (
            <MaterialRow key={item.id} material={item} onPress={() => router.push({ pathname: '/reader/[id]', params: { id: item.id } })} />
          ))}</View>}
          <View style={styles.panel}>
            <View style={styles.between}><SectionTitle>Konsistensi minggu ini</SectionTitle><Text style={{ fontFamily: font.bold, color: colors.green }}>{count}/7</Text></View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {days.map((day, index) => {
                const checked = goal.checkIns.includes(day);
                return (
                  <View key={day} accessible accessibilityLabel={`${dateLabel(day)}, ${checked ? 'selesai' : 'belum tercatat'}`}
                    style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View style={{ width: '100%', minHeight: 31, borderRadius: 6, justifyContent: 'center', alignItems: 'center',
                      backgroundColor: checked ? colors.sage : colors.sageSoft, borderWidth: day === today ? 1 : 0, borderColor: colors.green }}>
                      {checked ? <Feather name="check" size={15} color={colors.green} /> : <Text style={{ color: colors.muted }}>·</Text>}
                    </View>
                    <Text style={styles.small}>{['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'][index]}</Text>
                  </View>
                );
              })}
            </View>
          </View>
          <View style={{ gap: 5 }}>
            <SectionTitle>Hasil target</SectionTitle>
            <Body>{goal.completed} dari {goal.target} {goal.unit}</Body>
            <Progress label="Progres target" percent={Math.floor(100 * goal.completed / goal.target)} />
            <AppButton label="Catat hasil" icon="plus" tone="secondary" onPress={() => router.push({ pathname: '/plan/[id]', params: { id: goal.id, mode: 'progress' } })} />
          </View>
        </>
      ) : (
        <>
          <Hero eyebrow="Mulai dari satu tindakan" title="Buat target pertamamu" body="Pilih satu kebiasaan yang mudah dilakukan hari ini.">
            <AppButton label="Buat target" tone="lime" icon="plus" onPress={() => router.push('/plan/new')} />
          </Hero>
          <View style={styles.panel}><SectionTitle>Punya bahan belajar?</SectionTitle><Body>Impor PDF atau Word dan lanjutkan di halaman terakhir.</Body>
            <AppButton label="Buka Pustaka" tone="plain" icon="book-open" onPress={() => router.navigate('/library')} />
          </View>
        </>
      )}
    </PageView>
  );
}
