import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';

import type { Icon } from '../../components/ui';
import { colors, font } from '../../theme';

const items: { path: string; title: string; icon: Icon }[] = [
  { path: 'index', title: 'Hari Ini', icon: 'sun' },
  { path: 'targets', title: 'Target', icon: 'target' },
  { path: 'library', title: 'Pustaka', icon: 'book-open' },
  { path: 'review', title: 'Tinjauan', icon: 'calendar' },
];

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.green,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
      tabBarLabelStyle: { fontFamily: font.bold, fontSize: 11 },
    }}>
      {items.map(({ path, title, icon }) => (
        <Tabs.Screen key={path} name={path} options={{
          title, tabBarIcon: ({ focused }) => <Feather name={icon} color={focused ? colors.green : colors.muted} size={20} />,
        }} />
      ))}
    </Tabs>
  );
}
