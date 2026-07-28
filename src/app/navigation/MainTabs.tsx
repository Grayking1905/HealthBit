/**
 * MainTabs — Custom Bottom Tab Navigator
 * Updated for Modern Clean UI
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, Animated } from 'react-native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../../screens/HomeScreen';
import { MetricDetailScreen } from '../../screens/MetricDetailScreen';
import { HealthDetailScreen } from '../../screens/HealthDetailScreen';
import { TrendsScreen } from '../../screens/TrendsScreen';
import { ConsentScreen } from '../../screens/ConsentScreen';
import { ProfileScreen } from '../../screens/ProfileScreen';
import { AssistantScreen } from '../../screens/AssistantScreen';
import { useTheme } from '../../theme';
import type { MainTabParamList } from './types';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator();
const BiomarkersStack = createNativeStackNavigator();

function HomeStackNavigator() {
  const { colors } = useTheme();
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
      <HomeStack.Screen name="HomeOverview" component={HomeScreen} />
      <HomeStack.Screen name="MetricDetail" component={MetricDetailScreen} />
      <HomeStack.Screen name="HealthDetail" component={HealthDetailScreen} />
    </HomeStack.Navigator>
  );
}

function BiomarkersStackNavigator() {
  const { colors } = useTheme();
  return (
    <BiomarkersStack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
      <BiomarkersStack.Screen name="TrendsOverview" component={TrendsScreen} />
      <BiomarkersStack.Screen name="MetricDetail" component={MetricDetailScreen} />
    </BiomarkersStack.Navigator>
  );
}

// Custom Tab Bar Component
function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors, typography, shadows } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.tabBarContainer, { paddingBottom: insets.bottom || 16, backgroundColor: colors.cardBg }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel !== undefined ? options.tabBarLabel : route.name;
        const isFocused = state.index === index;
        const isCenterButton = route.name === 'AssistantTab';

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        if (isCenterButton) {
          return (
            <View key={route.key} style={styles.centerButtonWrapper}>
              <Pressable onPress={onPress} style={[styles.fab, shadows.fab]}>
                <LinearGradient
                  colors={['#1F5448', '#297262']}
                  style={styles.fabGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.fabIcon}>✨</Text>
                </LinearGradient>
              </Pressable>
            </View>
          );
        }

        const iconMap: Record<string, string> = { HomeTab: '🏠', BiomarkersTab: '🎛️', TestsTab: '🧪', ProfileTab: '👤' };
        const iconName = iconMap[route.name] || '•';
        const color = isFocused ? colors.primary : colors.inkSecondary;

        return (
          <Pressable key={route.key} onPress={onPress} style={styles.tabItem}>
            <Text style={[styles.tabIcon, { opacity: isFocused ? 1 : 0.6, color }]}>{iconName}</Text>
            <Text style={[styles.tabLabel, { color, fontWeight: isFocused ? '700' : '500' }]}>{label as string}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MainTabs() {
  return (
    <Tab.Navigator tabBar={props => <CustomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="HomeTab" component={HomeStackNavigator} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="BiomarkersTab" component={BiomarkersStackNavigator} options={{ tabBarLabel: 'Biomarkers' }} />
      <Tab.Screen name="AssistantTab" component={AssistantScreen} options={{ tabBarLabel: 'Assistant' }} />
      <Tab.Screen name="TestsTab" component={ConsentScreen} options={{ tabBarLabel: 'Tests' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: 85,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  tabLabel: {
    fontSize: 10,
  },
  centerButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    top: -40, // Float above the tab bar
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: {
    fontSize: 28,
  },
});
