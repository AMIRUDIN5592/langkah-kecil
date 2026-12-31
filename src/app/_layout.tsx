import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StoreGate, styles } from '../components/ui';
import { AppStore } from '../store';
import { colors } from '../theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function RootLayout() {
  const [fonts, error] = useFonts({
    InstrumentSerif: InstrumentSerif_400Regular,
    DMSans: DMSans_400Regular,
    DMSansBold: DMSans_700Bold,
  });
  if (!fonts && !error) return <View style={[styles.page, styles.center]}><ActivityIndicator color={colors.green} /></View>;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppStore>
        <StoreGate>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }} />
        </StoreGate>
      </AppStore>
    </SafeAreaProvider>
  );
}
