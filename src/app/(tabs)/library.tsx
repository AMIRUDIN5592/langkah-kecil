import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { PdfExtractor } from '../../components/pdf-extractor';
import { AppButton, Body, Hero, IconButton, MaterialRow, PageView, SectionTitle, Title, styles } from '../../components/ui';
import { writePages } from '../../device-files';
import { maxBytes, samplePages, type Material, type Page } from '../../documents';
import { extractWord } from '../../docx';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function Library() {
  const { data, commit } = useStore();
  const [message, setMessage] = useState('');
  const [issue, setIssue] = useState('');
  const [pdf, setPdf] = useState<{ encoded: string; title: string } | null>(null);
  const busy = useRef(false);
  const recent = data?.materials.filter((item) => item.openedAt > 0).sort((a, b) => b.openedAt - a.openedAt)[0];

  const finish = useCallback(() => {
    busy.current = false;
    setPdf(null);
    setMessage('');
  }, []);

  const fail = useCallback((error: string) => {
    finish();
    setIssue(error);
  }, [finish]);

  const add = useCallback(async (title: string, format: Material['format'], pages: Page[]) => {
    const id = 'material-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    try {
      await writePages(id, pages);
      await commit((current) => ({ ...current, materials: [{
        id, title, format, pageCount: pages.length, position: 0, furthest: -1, openedAt: 0, goalId: null, notes: '',
      }, ...current.materials] }));
      finish();
    } catch (error) {
      fail(error instanceof Error ? error.message : 'Materi belum bisa disimpan.');
    }
  }, [commit, fail, finish]);

  const addPdf = useCallback((pages: Page[]) => {
    if (pdf) void add(pdf.title, 'PDF', pages);
  }, [add, pdf]);

  async function pick() {
    if (busy.current) return;
    busy.current = true;
    setIssue('');
    setMessage('Memilih berkas…');
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled) { finish(); return; }
      const entry = picked.assets[0];
      const file = new File(entry.uri);
      const size = entry.size ?? file.size;
      if (size > maxBytes) throw new Error('Pilih PDF atau DOCX hingga 15 MiB.');
      const mime = (entry.mimeType ?? '').toLowerCase();
      let extension = entry.name.match(/\.(pdf|docx)$/i)?.[1].toLowerCase();
      if (!extension) {
        if (mime.includes('pdf')) extension = 'pdf';
        else if (mime.includes('wordprocessingml')) extension = 'docx';
      }
      const title = entry.name.replace(/\.(pdf|docx)$/i, '').trim().slice(0, 120) || 'Materi belajar';
      let cachedBytes: Uint8Array | null = null;
      if (!extension) {
        cachedBytes = await file.bytes();
        const headerLimit = Math.min(cachedBytes.length - 5, 1024);
        for (let index = 0; index <= headerLimit; index += 1) {
          if (cachedBytes[index] === 0x25 && cachedBytes[index + 1] === 0x50 &&
              cachedBytes[index + 2] === 0x44 && cachedBytes[index + 3] === 0x46 &&
              cachedBytes[index + 4] === 0x2d) {
            extension = 'pdf';
            break;
          }
        }
        if (!extension && cachedBytes.length >= 4 &&
            cachedBytes[0] === 0x50 && cachedBytes[1] === 0x4b &&
            cachedBytes[2] === 0x03 && cachedBytes[3] === 0x04) {
          extension = 'docx';
        }
      }
      if (extension === 'pdf') {
        setMessage('Mengekstrak teks PDF…');
        setPdf({ title, encoded: await file.base64() });
      } else if (extension === 'docx') {
        setMessage('Mengekstrak teks DOCX…');
        const pages = extractWord(cachedBytes ?? await file.bytes());
        await add(title, 'DOCX', pages);
      } else {
        throw new Error('Pilih berkas PDF atau DOCX.');
      }
    } catch (error) {
      fail(error instanceof Error ? error.message : 'Berkas belum bisa diimpor.');
    }
  }

  return (
    <PageView right={<IconButton icon="settings" label="Pengaturan DeepSeek" onPress={() => router.push('/ai-settings')} />}>
      <View><Title>Pustaka</Title><Body>Materi untuk target belajar.</Body></View>
      {recent && (
        <View style={styles.panel}>
          <SectionTitle>Lanjut baca</SectionTitle>
          <MaterialRow material={recent} onPress={() => router.push({ pathname: '/reader/[id]', params: { id: recent.id } })} />
        </View>
      )}
      <Hero eyebrow="Tambah materi" title="Impor bahan belajar" body="PDF atau Word (.docx) · hingga 15 MiB">
        <AppButton label="Impor berkas" icon="upload" tone="lime" disabled={Boolean(message)} onPress={() => void pick()} />
      </Hero>
      {message ? <View style={styles.row} accessibilityLiveRegion="polite"><ActivityIndicator color={colors.green} /><Body>{message}</Body></View> : null}
      {issue ? <Text style={styles.alert} accessibilityRole="alert">{issue}</Text> : null}
      <View>
        <View style={styles.between}><SectionTitle>Materi saya</SectionTitle><Body small>{data?.materials.length ?? 0} materi</Body></View>
        {data?.materials.map((item) => <MaterialRow key={item.id} material={item}
          onPress={() => router.push({ pathname: '/reader/[id]', params: { id: item.id } })} />)}
        {!data?.materials.length && <AppButton label="Tambahkan contoh fotografi" icon="book-open" tone="secondary" disabled={Boolean(message)} onPress={() => {
          if (busy.current) return;
          busy.current = true;
          setIssue(''); setMessage('Menambahkan materi contoh…');
          void add('Photography Basics', 'PDF', samplePages);
        }} />}
      </View>
      {pdf && <PdfExtractor encoded={pdf.encoded} onSuccess={addPdf} onFailure={fail}
        onProgress={(index, total) => setMessage(`Mengekstrak halaman ${index} dari ${total}…`)} />}
    </PageView>
  );
}
