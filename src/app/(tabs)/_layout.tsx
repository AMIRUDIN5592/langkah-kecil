import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Icon } from '../../components/ui';
import { colors, font } from '../../theme';

const items: { path: string; title: string; icon: Icon }[] = [
  { path: 'index', title: 'Hari Ini', icon: 'sun' },
  { path: 'targets', title: 'Target', icon: 'target' },
  { path: 'library', title: 'Pustaka', icon: 'book-open' },
  { path: 'review', title: 'Tinjauan', icon: 'calendar' },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12) + 8;

  return (
    <Tabs
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.paper },
        tabBarStyle: {
          position: 'absolute',
          start: 16,
          end: 16,
          left: 16,
          right: 16,
          bottom: bottomOffset,
          height: 68,
          paddingTop: 6,
          paddingBottom: 6,
          paddingHorizontal: 8,
          borderRadius: 24,
          borderWidth: 1,
          borderTopWidth: 1,
          borderColor: colors.line,
          borderTopColor: colors.line,
          backgroundColor: colors.surface,
          elevation: 10,
          shadowColor: colors.forest,
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarIconStyle: { width: 52, height: 30 },
        tabBarItemStyle: { borderRadius: 18 },
        tabBarLabelStyle: { fontFamily: font.bold, fontSize: 11, marginTop: 1 },
      }}>
      {items.map(({ path, title, icon }) => (
        <Tabs.Screen key={path} name={path} options={{
          title,
          tabBarIcon: ({ focused }) => (
            <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
              <Feather name={icon} color={focused ? colors.green : colors.muted} size={19} />
            </View>
          ),
        }} />
      ))}
    </Tabs>
  );
}

const tabStyles = StyleSheet.create({
  iconWrap: { width: 52, height: 28, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: colors.sage },
});
