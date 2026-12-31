import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions,
  type NativeScrollEvent, type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { detectLanguage, runDeepSeek } from '../../ai';
import { AppButton, Body, Field, Header, IconButton, Label, PageView, Progress, SectionTitle, Title, styles } from '../../components/ui';
import { deletePages, loadPages } from '../../device-files';
import { readingPercent, type Material, type Page } from '../../documents';
import { getApiKey, useStore } from '../../store';
import { colors, font } from '../../theme';

export default function ReaderRoute() {
  const { id, page } = useLocalSearchParams<{ id: string; page?: string }>();
  const { data } = useStore();
  const material = data?.materials.find((item) => item.id === id);
  if (!material) return <PageView detail="Pustaka"><Title compact>Materi tidak tersedia</Title></PageView>;
  return <Reader key={id} material={material} requestedPage={page ? Number(page) : undefined} />;
}

function Reader({ material, requestedPage }: { material: Material; requestedPage?: number }) {
  const { data, visit, commit, consent, hasKey } = useStore();
  const viewport = useWindowDimensions();
  const [width, setWidth] = useState(viewport.width);
  const [pages, setPages] = useState<Page[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [translationState, setTranslationState] = useState<{ key: string; pending: boolean; error?: string }>();
  const [original, setOriginal] = useState(false);
  const [note, setNote] = useState(material.notes);
  const [showNotes, setShowNotes] = useState(false);
  const [tryTranslation, setTryTranslation] = useState(0);
  const [page, setPage] = useState(() => Number.isInteger(requestedPage)
    ? Math.max(0, Math.min(requestedPage!, material.pageCount - 1)) : material.position);
  const currentPage = useRef(page);
  const scroll = useRef<FlatList<Page>>(null);
  const id = material.id;
  const pageText = pages?.[page]?.text ?? '';
  const language = useMemo(() => detectLanguage(pageText), [pageText]);
  const hasForeignText = language.code !== 'ind' && language.code !== 'und';
  const cacheKey = id + ':' + page;
  const translation = data?.translations[cacheKey];
  const attemptKey = cacheKey + ':' + tryTranslation;
  const apiEnabled = data?.mode === 'api' && hasKey;
  const activeTranslation = apiEnabled && translationState?.key === attemptKey ? translationState : undefined;
  const loadingTranslation = activeTranslation?.pending && !translation;
  const translateIssue = activeTranslation?.error;

  useEffect(() => {
    let active = true;
    loadPages(id).then((loaded) => {
      if (!active) return;
      if (loaded.length !== material.pageCount) throw new Error('Jumlah halaman yang tersimpan tidak cocok.');
      setPages(loaded);
      visit(id, currentPage.current);
    }).catch(() => { if (active) setLoadError('Materi lokal belum dapat dibuka.'); });
    return () => { active = false; };
  }, [id, material.pageCount, visit]);

  useFocusEffect(useCallback(() => {
    if (!apiEnabled || !consent || !hasForeignText || !pageText || translation || original) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setTranslationState({ key: attemptKey, pending: true });
      void getApiKey().then((key) => {
        if (!key) throw new Error('Masukkan API key di Pengaturan DeepSeek.');
        return runDeepSeek(key, 'translate', material.title, [{ number: page + 1, text: pageText }], controller.signal, () => {});
      }).then((text) => {
        if (controller.signal.aborted) return;
        void commit((state) => {
          const entries = [...Object.entries(state.translations).filter(([key]) => key !== cacheKey), [cacheKey, text] as const];
          const translations: Record<string, string> = {};
          let size = 0;
          for (const [key, item] of entries.reverse()) {
            size += item.length;
            if (size > 350_000) break;
            translations[key] = item;
          }
          return { ...state, translations };
        });
      }).catch((error) => {
        if (controller.signal.aborted) return;
        setTranslationState({ key: attemptKey, pending: false, error: error instanceof Error ? error.message : 'Terjemahan gagal.' });
      }).finally(() => {
        if (!controller.signal.aborted) setTranslationState((value) =>
          value?.key === attemptKey && value.pending ? undefined : value);
      });
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [apiEnabled, attemptKey, cacheKey, commit, consent, hasForeignText, material.title, original, page, pageText, translation]));

  function openPage(next: number, animate = false) {
    const index = Math.max(0, Math.min(next, material.pageCount - 1));
    if (animate) scroll.current?.scrollToIndex({ index, animated: true });
    if (index === currentPage.current) return;
    currentPage.current = index;
    setPage(index);
    setOriginal(false);
    visit(id, index);
  }

  function settled(event: NativeSyntheticEvent<NativeScrollEvent>) {
    openPage(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  function endDrag(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const x = event.nativeEvent.contentOffset.x;
    if (Math.abs(x - Math.round(x / width) * width) < 1) settled(event);
  }

  function link() {
    router.push({ pathname: '/plan/[id]', params: { id: material.goalId ?? 'new', mode: 'link', document: id } });
  }

  function remove() {
    Alert.alert('Hapus materi?', 'Teks, catatan, dan posisi baca materi ini akan dihapus dari perangkat.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => {
        void commit((state) => ({ ...state, materials: state.materials.filter((item) => item.id !== id),
          translations: Object.fromEntries(Object.entries(state.translations).filter(([key]) => !key.startsWith(id + ':'))),
        })).then((saved) => {
          if (!saved) return;
          try { deletePages(id); } catch { Alert.alert('Berkas materi belum dapat dibersihkan.'); }
          router.dismissTo('/library');
        });
      } },
    ]);
  }

  if (loadError) return <PageView detail="Pustaka"><Title compact>{material.title}</Title><Body>{loadError}</Body><AppButton label="Hapus materi" tone="secondary" onPress={remove} /></PageView>;
  if (!pages) return <PageView detail="Pustaka"><ActivityIndicator color={colors.green} accessibilityLabel="Membuka materi" /></PageView>;
  const translated = Boolean(translation) && !original;
  let languageLabel = 'Bahasa terdeteksi: ' + language.name;
  if (translated) languageLabel = 'Terjemahan Indonesia · ' + language.name;
  else if (loadingTranslation) languageLabel = 'Menerjemahkan halaman…';

  return (
    <SafeAreaView style={styles.page}>
      <Header detail="Pustaka" right={
        <View style={styles.row}>
          <IconButton icon="edit-3" label="Catatan materi" onPress={() => { setNote(material.notes); setShowNotes(true); }} />
          <IconButton icon="link" label="Tautkan ke target" onPress={link} />
        </View>
      } />
      <View style={readerStyles.heading}>
        <Label>{material.format} · Pustaka</Label>
        <Text accessibilityRole="header" numberOfLines={2} style={readerStyles.title}>{material.title}</Text>
        <Progress percent={readingPercent(material)} label={readingPercent(material) === 100 ? 'Progres baca · Selesai' : 'Progres baca'} />
      </View>
      <View style={readerStyles.language}>
        <Text style={[styles.small, { flex: 1 }]} accessibilityLiveRegion="polite">{translateIssue || languageLabel}</Text>
        {translation ? <AppButton label={translated ? 'Teks asli' : 'Terjemahan'} tone="plain" onPress={() => setOriginal(!original)} />
          : hasForeignText && (!apiEnabled || !consent) ? <AppButton label="Terjemahkan" tone="plain"
            onPress={() => router.push({ pathname: '/assistant/[id]', params: { id, page, task: 'translate' } })} />
          : translateIssue ? <AppButton label="Coba lagi" tone="plain" onPress={() => setTryTranslation((value) => value + 1)} /> : null}
      </View>
      <View style={readerStyles.pages} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
        <FlatList key={width} ref={scroll} data={pages} horizontal pagingEnabled decelerationRate="fast"
          initialScrollIndex={page} initialNumToRender={3} windowSize={5} maxToRenderPerBatch={4}
          getItemLayout={(_, index) => ({ length: width, offset: index * width, index })}
          onMomentumScrollEnd={settled} onScrollEndDrag={endDrag} showsHorizontalScrollIndicator={false}
          extraData={translated ? cacheKey + ':translation' : cacheKey}
          keyExtractor={(_, index) => String(index)}
          renderItem={({ item, index }) => (
            <View style={{ width, paddingHorizontal: 17, paddingVertical: 7 }}>
              <ScrollView nestedScrollEnabled style={readerStyles.sheet} contentContainerStyle={readerStyles.sheetContent}>
                <Label>Halaman {index + 1}</Label>
                <Text selectable style={readerStyles.readText}>{(index === page && translated ? translation : item.text) || 'Halaman ini tidak memiliki teks.'}</Text>
              </ScrollView>
            </View>
          )}
        />
      </View>
      <View style={readerStyles.footer}>
        <View style={styles.between}>
          <IconButton icon="chevron-left" label="Halaman sebelumnya" disabled={page === 0} onPress={() => openPage(page - 1, true)} />
          <View style={{ alignItems: 'center' }} accessibilityLiveRegion="polite">
            <Body small>Halaman {page + 1} dari {material.pageCount}</Body><Body small>Geser untuk pindah halaman</Body>
          </View>
          <IconButton icon="chevron-right" label="Halaman berikutnya" disabled={page + 1 === material.pageCount} onPress={() => openPage(page + 1, true)} />
        </View>
        <AppButton label="Belajar dengan DeepSeek" icon="zap" onPress={() => router.push({ pathname: '/assistant/[id]', params: { id, page } })} />
      </View>
      <Modal visible={showNotes} onRequestClose={() => setShowNotes(false)} animationType="slide" presentationStyle="formSheet">
        <SafeAreaView style={[styles.page, { padding: 20, gap: 12 }]}>
          <SectionTitle>Catatan belajar</SectionTitle>
          <Body>{material.title}</Body>
          <Field label="Catatan" multiline maxLength={1500} value={note} onChangeText={setNote} />
          <AppButton label="Simpan catatan" icon="check" onPress={() => {
            void commit((state) => ({ ...state, materials: state.materials.map((item) => item.id === id ? { ...item, notes: note.trim() } : item) }))
              .then((saved) => { if (saved) setShowNotes(false); });
          }} />
          <AppButton label="Tutup" tone="plain" onPress={() => setShowNotes(false)} />
          <AppButton label="Hapus materi" tone="secondary" onPress={() => { setShowNotes(false); remove(); }} />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const readerStyles = StyleSheet.create({
  heading: { paddingHorizontal: 20, paddingTop: 8, gap: 4 },
  title: { fontFamily: font.display, color: colors.ink, fontSize: 37, lineHeight: 41 },
  language: { marginHorizontal: 17, marginTop: 8, paddingHorizontal: 10, minHeight: 43, borderRadius: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.sage },
  pages: { flex: 1 },
  sheet: { flex: 1, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.line },
  sheetContent: { padding: 15, gap: 10 },
  readText: { fontFamily: font.body, color: colors.ink, fontSize: 17, lineHeight: 28 },
  footer: { paddingHorizontal: 17, paddingTop: 5, paddingBottom: 5, gap: 8 },
});
