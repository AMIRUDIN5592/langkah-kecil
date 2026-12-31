import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ComponentProps, PropsWithChildren } from 'react';
import {
  ActivityIndicator, ImageBackground, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View, type TextInputProps, type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { readingPercent, type Material } from '../documents';
import { useStore } from '../store';
import { colors, font } from '../theme';

export type Icon = ComponentProps<typeof Feather>['name'];
export const heroImage = require('../../assets/seedling.jpg');

export function Label({ children }: PropsWithChildren) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Body({ children, small = false }: PropsWithChildren<{ small?: boolean }>) {
  return <Text style={[styles.body, small && styles.small]}>{children}</Text>;
}

export function Title({ children, compact = false }: PropsWithChildren<{ compact?: boolean }>) {
  return <Text accessibilityRole="header" style={[styles.title, compact && styles.compactTitle]}>{children}</Text>;
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text accessibilityRole="header" style={styles.sectionTitle}>{children}</Text>;
}

export function AppButton({ label, icon, onPress, tone = 'primary', disabled = false, style }: {
  label: string; icon?: Icon; onPress: () => void; tone?: 'primary' | 'secondary' | 'lime' | 'plain';
  disabled?: boolean; style?: ViewStyle;
}) {
  const ink = tone === 'primary' ? colors.white : tone === 'lime' ? colors.ink : colors.green;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
      style={({ pressed }) => [
        styles.button, tone === 'primary' && styles.primary, tone === 'secondary' && styles.secondary,
        tone === 'lime' && styles.lime, tone === 'plain' && styles.plain,
        pressed && styles.pressed, disabled && styles.disabled, style
      ]}>
      {icon && <Feather name={icon} size={16} color={ink} />}
      <Text style={[styles.buttonText, { color: ink }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, disabled = false }: {
  icon: Icon; label: string; onPress: () => void; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [
        styles.iconButton, pressed && styles.pressed, disabled && styles.disabled,
      ]}>
      <Feather name={icon} size={21} color={colors.green} />
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted}
        {...props} style={[styles.input, props.multiline && styles.multiline, props.style]} />
    </View>
  );
}

export function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.mark} accessibilityElementsHidden importantForAccessibility="no">
        {[7, 12, 17].map((height) => <View key={height} style={[styles.bar, { height }]} />)}
      </View>
      <Text style={styles.brandText}>Langkah Kecil</Text>
    </View>
  );
}

export function Header({ detail, right }: { detail?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      {detail ? (
        <AppButton label={detail} icon="arrow-left" tone="plain" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
      ) : <Brand />}
      {right}
    </View>
  );
}

export function PageView({ children, detail, right }: PropsWithChildren<{ detail?: string; right?: React.ReactNode }>) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={styles.page} edges={detail ? ['top', 'bottom', 'left', 'right'] : ['top', 'left', 'right']}>
      <Header detail={detail} right={right} />
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, !detail && { paddingBottom: Math.max(insets.bottom, 12) + 96 }]}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Hero({ eyebrow, title, body, children }: PropsWithChildren<{ eyebrow: string; title: string; body?: string }>) {
  return (
    <ImageBackground source={heroImage} resizeMode="cover" style={styles.feature}>
      <LinearGradient colors={['#102A21', '#102A21B0', '#102A2120']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.featureContent}>
        <Text style={[styles.label, styles.heroLabel]}>{eyebrow}</Text>
        <Text style={styles.featureTitle}>{title}</Text>
        {body && <Text style={styles.featureBody}>{body}</Text>}
        {children && <View style={styles.featureActions}>{children}</View>}
      </LinearGradient>
    </ImageBackground>
  );
}

export function Progress({ percent, label, compact = false }: { percent: number; label?: string; compact?: boolean }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label ?? 'Progres baca'}
      accessibilityValue={{ min: 0, max: 100, now: percent }} style={styles.progress}>
      {label && <Text style={styles.progressTitle}>{label}</Text>}
      <View style={[styles.track, compact && styles.smallTrack]}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <Text style={styles.percent}>{percent}%</Text>
    </View>
  );
}

export function MaterialRow({ material, onPress }: { material: Material; onPress: () => void }) {
  const label = material.furthest < 0 ? `${material.pageCount} halaman` : `Halaman ${material.position + 1} dari ${material.pageCount}`;
  const percent = readingPercent(material);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${material.title}, ${label}, progres baca ${percent} persen`}
      onPress={onPress} style={({ pressed }) => [styles.documentRow, pressed && styles.pressed]}>
      <View style={[styles.fileIcon, material.format === 'DOCX' && styles.wordIcon]}>
        <Feather name="file-text" size={20} color={material.format === 'PDF' ? colors.alert : '#31546F'} />
      </View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{material.title}</Text>
        <Text style={styles.small}>{material.format} · {label}</Text>
        <Progress percent={percent} compact />
      </View>
      <Feather name="chevron-right" size={17} color={colors.muted} />
    </Pressable>
  );
}

export function StoreGate({ children }: PropsWithChildren) {
  const { data, problem, retry } = useStore();
  if (data) return (
    <>
      {children}
      {problem ? <View style={styles.saveBanner} accessibilityLiveRegion="polite"><Body small>{problem}</Body><AppButton label="Coba lagi" tone="plain" onPress={retry} /></View> : null}
    </>
  );
  return (
    <SafeAreaView style={[styles.page, styles.center]}>
      <Brand />
      {problem ? <><Body>{problem}</Body><AppButton label="Coba lagi" onPress={retry} /></>
        : <ActivityIndicator color={colors.green} accessibilityLabel="Membuka Langkah Kecil" />}
    </SafeAreaView>
  );
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  center: { justifyContent: 'center', alignItems: 'center', gap: 16 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 21, paddingTop: 18, paddingBottom: 32, gap: 15 },
  header: { minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    paddingHorizontal: 21, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 },
  mark: { width: 31, height: 31, backgroundColor: colors.forest, borderRadius: 9, paddingBottom: 7,
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  bar: { width: 3, borderRadius: 2, backgroundColor: colors.lime },
  brandText: { fontFamily: font.bold, color: colors.ink, fontSize: 15 },
  label: { fontFamily: font.bold, color: colors.muted, fontSize: 11, lineHeight: 17, letterSpacing: 1.35, textTransform: 'uppercase' },
  title: { fontFamily: font.display, fontSize: 59, lineHeight: 65, color: colors.ink },
  compactTitle: { fontSize: 44, lineHeight: 49 },
  body: { fontFamily: font.body, color: colors.muted, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.body, color: colors.muted, fontSize: 12, lineHeight: 17 },
  sectionTitle: { fontFamily: font.bold, color: colors.ink, fontSize: 19, lineHeight: 26 },
  button: { minHeight: 47, borderRadius: 9, flexDirection: 'row', paddingHorizontal: 13, paddingVertical: 9,
    alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: 'transparent' },
  primary: { backgroundColor: colors.green },
  secondary: { backgroundColor: colors.surface, borderColor: colors.line },
  lime: { backgroundColor: colors.lime },
  plain: { paddingHorizontal: 3 },
  buttonText: { textAlign: 'center', fontFamily: font.bold, fontSize: 13, flexShrink: 1 },
  iconButton: { width: 46, height: 46, justifyContent: 'center', alignItems: 'center', borderRadius: 10, backgroundColor: colors.sage },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.36 },
  field: { gap: 5 },
  fieldLabel: { fontFamily: font.bold, color: colors.ink, fontSize: 13 },
  input: { minHeight: 48, paddingHorizontal: 11, paddingVertical: 9, fontFamily: font.body,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 9, color: colors.ink, fontSize: 16 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  feature: { borderRadius: 17, overflow: 'hidden', backgroundColor: colors.forest },
  featureContent: { minHeight: 200, padding: 18, justifyContent: 'center', gap: 5 },
  heroLabel: { color: colors.pale },
  featureTitle: { maxWidth: '80%', fontFamily: font.display, fontSize: 39, lineHeight: 43, color: colors.white },
  featureBody: { maxWidth: '79%', color: colors.pale, fontFamily: font.body, fontSize: 14, lineHeight: 20 },
  featureActions: { marginTop: 7, alignItems: 'flex-start' },
  documentRow: { minHeight: 75, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 11 },
  fileIcon: { width: 40, height: 43, borderRadius: 9, backgroundColor: colors.alertSurface, alignItems: 'center', justifyContent: 'center' },
  wordIcon: { backgroundColor: '#E2ECF6' },
  rowCopy: { flex: 1, gap: 2, minWidth: 0 },
  rowTitle: { color: colors.ink, fontFamily: font.bold, fontSize: 15 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressTitle: { fontFamily: font.bold, color: colors.ink, fontSize: 12 },
  track: { flex: 1, height: 7, borderRadius: 7, backgroundColor: colors.line, overflow: 'hidden' },
  smallTrack: { height: 4 },
  fill: { height: '100%', borderRadius: 7, backgroundColor: colors.green },
  percent: { fontFamily: font.bold, fontSize: 12, color: colors.green, minWidth: 32, textAlign: 'right', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  panel: { borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, padding: 13, gap: 7 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  alert: { color: colors.alert, fontFamily: font.body, fontSize: 14, lineHeight: 20 },
  saveBanner: { backgroundColor: colors.alertSurface, alignItems: 'center', paddingHorizontal: 14, paddingTop: 7 },
});
