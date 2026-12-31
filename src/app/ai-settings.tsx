import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { AppButton, Body, Field, PageView, SectionTitle, Title, styles } from '../components/ui';
import { useStore } from '../store';

export default function AiSettings() {
  const { configureKey, commit, data, hasKey, consent, authorize } = useStore();
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const value = key.trim();
    if (!value || value.length < 16 || /\s/.test(value)) { setError('Periksa format API key DeepSeek.'); return; }
    setBusy(true); setError('');
    try {
      await configureKey(value);
      setKey('');
    } catch {
      setError('Kunci belum dapat disimpan di penyimpanan aman perangkat.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageView detail="Kembali">
      <View><Title compact>DeepSeek</Title><Body>Kelola cara aplikasi menggunakan bantuan AI.</Body></View>
      <View style={styles.panel}>
        <SectionTitle>DeepSeek Chat · Gratis</SectionTitle>
        <Body>Salin permintaan dan tempel di DeepSeek Chat resmi.</Body>
        <AppButton label={data?.mode === 'chat' ? 'Mode gratis aktif' : 'Gunakan mode gratis'}
          disabled={data?.mode === 'chat'} tone="secondary" onPress={() => void commit((current) => ({ ...current, mode: 'chat' }))} />
      </View>
      <View style={styles.panel}>
        <SectionTitle>DeepSeek API · Berbayar</SectionTitle>
        <Body>Permintaan langsung menggunakan saldo akunmu. API key disimpan aman di perangkat.</Body>
        <Field label={hasKey ? 'Ganti API key' : 'API key DeepSeek'} value={key} onChangeText={setKey}
          secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" maxLength={190} />
        <AppButton label={busy ? 'Menyimpan…' : 'Simpan kunci dan aktifkan API'} disabled={busy} onPress={() => void save()} />
        {hasKey && data?.mode === 'chat' && <AppButton label="Gunakan API key tersimpan" tone="secondary" onPress={() =>
          void commit((current) => ({ ...current, mode: 'api' }))} />}
        {hasKey && data?.mode === 'api' && <AppButton label={consent ? 'Terjemahan otomatis diizinkan' : 'Izinkan terjemahan otomatis'}
          disabled={consent} tone="secondary" onPress={() => Alert.alert('Izinkan terjemahan otomatis?',
            'Selama sesi ini, teks halaman berbahasa asing dapat dikirim ke DeepSeek saat halaman dibuka. Penggunaan mengikuti tarif akunmu.',
            [{ text: 'Batal', style: 'cancel' }, { text: 'Izinkan', onPress: authorize }])} />}
        {hasKey && <AppButton label="Hapus kunci tersimpan" tone="plain" onPress={() => {
          void configureKey(null).then(() => { setKey(''); setError(''); }).catch(() => setError('Kunci belum dapat dihapus.'));
        }} />}
        {error ? <Text style={styles.alert} accessibilityRole="alert">{error}</Text> : null}
      </View>
    </PageView>
  );
}
