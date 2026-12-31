import Feather from '@expo/vector-icons/Feather';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, BackHandler, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
  type NativeScrollEvent, type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { detectLanguage, runDeepSeek } from '../../ai';
import { AppButton, Body, Field, Header, IconButton, Label, PageView, Progress, SectionTitle, Title, styles } from '../../components/ui';
import { deletePages, loadPages } from '../../device-files';
import { readingPercent, type Material, type Page } from '../../documents';
import {
  DEFAULT_ZOOM, MAX_ZOOM, MIN_ZOOM,
  clampZoom, pinchZoom, readingTypography, stepZoom, touchDistance, type TouchPoint,
} from '../../reader-zoom';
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
  const [readingMode, setReadingMode] = useState(false);
  const [focused, setFocused] = useState(true);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [pinching, setPinching] = useState(false);
  const [tryTranslation, setTryTranslation] = useState(0);
  const [page, setPage] = useState(() => Number.isInteger(requestedPage)
    ? Math.max(0, Math.min(requestedPage!, material.pageCount - 1)) : material.position);
  const currentPage = useRef(page);
  const zoomRef = useRef(DEFAULT_ZOOM);
  const pinchRef = useRef<{ startDistance: number; startScale: number } | null>(null);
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
    setFocused(true);
    return () => setFocused(false);
  }, []));

  useEffect(() => {
    if (!readingMode || showNotes) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      pinchRef.current = null;
      setPinching(false);
      setReadingMode(false);
      return true;
    });
    return () => subscription.remove();
  }, [readingMode, showNotes]);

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

  function exitReadingMode() {
    pinchRef.current = null;
    setPinching(false);
    setReadingMode(false);
  }

  function applyZoom(next: number) {
    const value = clampZoom(next);
    zoomRef.current = value;
    setZoom(value);
  }

  function beginPinch(touches: readonly TouchPoint[]) {
    if (touches.length < 2) return;
    const distance = touchDistance(touches[0], touches[1]);
    if (distance < 10) return;
    pinchRef.current = { startDistance: distance, startScale: zoomRef.current };
    setPinching(true);
  }

  function movePinch(touches: readonly TouchPoint[]) {
    if (touches.length < 2) return;
    if (!pinchRef.current) {
      beginPinch(touches);
      return;
    }
    const distance = touchDistance(touches[0], touches[1]);
    const next = pinchZoom(pinchRef.current.startScale, pinchRef.current.startDistance, distance);
    if (next !== zoomRef.current) applyZoom(next);
  }

  function endPinch() {
    pinchRef.current = null;
    setPinching(false);
  }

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
  const typography = readingTypography(zoom);
  let languageLabel = 'Bahasa terdeteksi: ' + language.name;
  if (translated) languageLabel = 'Terjemahan Indonesia · ' + language.name;
  else if (loadingTranslation) languageLabel = 'Menerjemahkan halaman…';

  return (
    <SafeAreaView style={[styles.page, readingMode && readerStyles.fullPage]}>
      <StatusBar style="dark" hidden={readingMode && focused && !showNotes} animated />
      {readingMode ? (
        <View style={readerStyles.fullTopBar}>
          <View style={readerStyles.fullNav}>
            <Pressable accessibilityRole="button" accessibilityLabel="Halaman sebelumnya" accessibilityState={{ disabled: page === 0 }}
              disabled={page === 0} hitSlop={8} onPress={() => openPage(page - 1, true)}
              style={({ pressed }) => [readerStyles.fullNavButton, pressed && styles.pressed, page === 0 && styles.disabled]}>
              <Feather name="chevron-left" size={18} color={colors.green} />
            </Pressable>
            <Text style={readerStyles.fullMeta} accessibilityLiveRegion="polite">
              Hal. {page + 1}/{material.pageCount} · {readingPercent(material)}%
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Halaman berikutnya"
              accessibilityState={{ disabled: page + 1 === material.pageCount }}
              disabled={page + 1 === material.pageCount} hitSlop={8} onPress={() => openPage(page + 1, true)}
              style={({ pressed }) => [readerStyles.fullNavButton, pressed && styles.pressed, page + 1 === material.pageCount && styles.disabled]}>
              <Feather name="chevron-right" size={18} color={colors.green} />
            </Pressable>
          </View>
          <View style={readerStyles.fullActions}>
            {translation ? (
              <Pressable accessibilityRole="button" accessibilityLabel={translated ? 'Tampilkan teks asli' : 'Tampilkan terjemahan'}
                hitSlop={8} onPress={() => setOriginal(!original)}
                style={({ pressed }) => [readerStyles.fullTextAction, pressed && styles.pressed]}>
                <Text style={readerStyles.modeChipText}>{translated ? 'Asli' : 'Terjemahan'}</Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" accessibilityLabel="Keluar dari mode baca layar penuh" hitSlop={8}
              onPress={exitReadingMode}
              style={({ pressed }) => [readerStyles.modeChip, pressed && styles.pressed]}>
              <Feather name="minimize-2" size={14} color={colors.green} />
              <Text style={readerStyles.modeChipText}>Keluar</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          <Header detail="Pustaka" right={
            <View style={styles.row}>
              <IconButton icon="edit-3" label="Catatan materi" onPress={() => { setNote(material.notes); setShowNotes(true); }} />
              <IconButton icon="link" label="Tautkan ke target" onPress={link} />
            </View>
          } />
          <View style={readerStyles.heading}>
            <View style={styles.between}>
              <Label>{material.format} · Pustaka</Label>
              <Pressable accessibilityRole="button" accessibilityLabel="Aktifkan mode baca layar penuh" hitSlop={8}
                onPress={() => setReadingMode(true)}
                style={({ pressed }) => [readerStyles.modeChip, pressed && styles.pressed]}>
                <Feather name="maximize-2" size={14} color={colors.green} />
                <Text style={readerStyles.modeChipText}>Mode baca</Text>
              </Pressable>
            </View>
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
        </>
      )}
      <View
        style={readerStyles.pages}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onStartShouldSetResponderCapture={(event) => readingMode && event.nativeEvent.touches.length >= 2}
        onMoveShouldSetResponderCapture={(event) => readingMode && event.nativeEvent.touches.length >= 2}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => { if (!pinchRef.current) beginPinch(event.nativeEvent.touches); }}
        onResponderMove={(event) => movePinch(event.nativeEvent.touches)}
        onResponderRelease={endPinch}
        onResponderTerminate={endPinch}
        onTouchStart={(event) => { if (readingMode && event.nativeEvent.touches.length >= 2) beginPinch(event.nativeEvent.touches); }}
        onTouchMove={(event) => { if (readingMode && event.nativeEvent.touches.length >= 2) movePinch(event.nativeEvent.touches); }}
        onTouchEnd={(event) => {
          if (pinching && event.nativeEvent.touches.length === 0) endPinch();
          else if (pinchRef.current && event.nativeEvent.touches.length < 2) pinchRef.current = null;
        }}
        onTouchCancel={endPinch}
      >
        <FlatList key={width} ref={scroll} data={pages} horizontal pagingEnabled decelerationRate="fast"
          scrollEnabled={!pinching}
          initialScrollIndex={page} initialNumToRender={3} windowSize={5} maxToRenderPerBatch={4}
          getItemLayout={(_, index) => ({ length: width, offset: index * width, index })}
          onMomentumScrollEnd={settled} onScrollEndDrag={endDrag} showsHorizontalScrollIndicator={false}
          extraData={`${translated ? cacheKey + ':translation' : cacheKey}:${readingMode ? 'full' : 'normal'}:${zoom}:${pinching ? 'p' : 'i'}`}
          keyExtractor={(_, index) => String(index)}
          renderItem={({ item, index }) => (
            <View style={[{ width }, readingMode ? readerStyles.fullSlide : readerStyles.slide]}>
              <ScrollView nestedScrollEnabled scrollEnabled={!pinching}
                style={readingMode ? readerStyles.fullSheet : readerStyles.sheet}
                contentContainerStyle={readingMode ? readerStyles.fullSheetContent : readerStyles.sheetContent}>
                {!readingMode ? <Label>Halaman {index + 1}</Label> : null}
                <Text selectable style={readingMode
                  ? [readerStyles.fullReadText, { fontSize: typography.fontSize, lineHeight: typography.lineHeight }]
                  : readerStyles.readText}>
                  {(index === page && translated ? translation : item.text) || 'Halaman ini tidak memiliki teks.'}
                </Text>
              </ScrollView>
            </View>
          )}
        />
      </View>
      {readingMode ? (
        <View>
          <View style={readerStyles.fullTrack} accessible accessibilityRole="progressbar"
            accessibilityLabel="Progres baca" accessibilityValue={{ min: 0, max: 100, now: readingPercent(material) }}>
            <View style={[readerStyles.fullFill, { width: `${readingPercent(material)}%` }]} />
          </View>
          <View style={readerStyles.zoomBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="Perkecil teks"
              accessibilityState={{ disabled: zoom <= MIN_ZOOM }} disabled={zoom <= MIN_ZOOM} hitSlop={8}
              onPress={() => applyZoom(stepZoom(zoomRef.current, -1))}
              style={({ pressed }) => [readerStyles.zoomButton, pressed && styles.pressed, zoom <= MIN_ZOOM && styles.disabled]}>
              <Feather name="zoom-out" size={18} color={colors.green} />
            </Pressable>
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Ukuran teks ${typography.percent} persen, ketuk untuk reset`}
              accessibilityLiveRegion="polite" hitSlop={8}
              onPress={() => applyZoom(DEFAULT_ZOOM)}
              style={({ pressed }) => [
                readerStyles.zoomReset,
                zoom !== DEFAULT_ZOOM && readerStyles.zoomResetActive,
                pressed && styles.pressed,
              ]}>
              <Text style={readerStyles.zoomText}>{typography.percent}%</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Perbesar teks"
              accessibilityState={{ disabled: zoom >= MAX_ZOOM }} disabled={zoom >= MAX_ZOOM} hitSlop={8}
              onPress={() => applyZoom(stepZoom(zoomRef.current, 1))}
              style={({ pressed }) => [readerStyles.zoomButton, pressed && styles.pressed, zoom >= MAX_ZOOM && styles.disabled]}>
              <Feather name="zoom-in" size={18} color={colors.green} />
            </Pressable>
          </View>
        </View>
      ) : (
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
      )}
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
  fullPage: { backgroundColor: colors.surface },
  heading: { paddingHorizontal: 20, paddingTop: 8, gap: 4 },
  title: { fontFamily: font.display, color: colors.ink, fontSize: 37, lineHeight: 41 },
  modeChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 999, backgroundColor: colors.sage, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  modeChipText: { fontFamily: font.bold, color: colors.green, fontSize: 12 },
  fullTopBar: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 4, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    backgroundColor: colors.surface },
  fullNav: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
  fullNavButton: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  fullMeta: { fontFamily: font.bold, color: colors.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  fullActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fullTextAction: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 999 },
  language: { marginHorizontal: 17, marginTop: 8, paddingHorizontal: 10, minHeight: 43, borderRadius: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.sage },
  pages: { flex: 1 },
  slide: { paddingHorizontal: 17, paddingVertical: 7 },
  fullSlide: { paddingHorizontal: 0, paddingVertical: 0 },
  sheet: { flex: 1, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.line },
  sheetContent: { padding: 15, gap: 10 },
  fullSheet: { flex: 1, backgroundColor: colors.surface },
  fullSheetContent: { paddingHorizontal: 24, paddingTop: 22, paddingBottom: 32 },
  readText: { fontFamily: font.body, color: colors.ink, fontSize: 17, lineHeight: 28 },
  fullReadText: { fontFamily: font.body, color: colors.ink, fontSize: 18, lineHeight: 31 },
  fullTrack: { height: 3, backgroundColor: colors.line, width: '100%' },
  fullFill: { height: '100%', backgroundColor: colors.green },
  zoomBar: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 5, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 14, backgroundColor: colors.surface },
  zoomButton: { width: 38, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.sageSoft, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  zoomReset: { minWidth: 58, height: 34, paddingHorizontal: 10, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  zoomResetActive: { backgroundColor: colors.sage, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  zoomText: { fontFamily: font.bold, color: colors.green, fontSize: 12, fontVariant: ['tabular-nums'] },
  footer: { paddingHorizontal: 17, paddingTop: 5, paddingBottom: 5, gap: 8 },
});
