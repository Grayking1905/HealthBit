/**
 * ProfileScreen — Settings & account management
 * Source: docs/frontend.md §7.9, pages.md A9
 */

import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { ToggleRow } from '../components/ToggleRow';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface ProfileScreenProps {
  navigation: NativeStackNavigationProp<any>;
}

export function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { colors } = useTheme();
  const { user, signOut } = useAuth();
  
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [useMetricUnits, setUseMetricUnits] = useState(true);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => await signOut() },
    ]);
  };

  const displayName = user?.full_name || user?.name || 'User';
  const displayEmail = user?.email || 'email@example.com';

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.title, { color: colors.inkPrimary }]}>
            Profile
          </Text>

          {/* User info */}
          <CleanCard static>
            <View style={styles.userRow}>
              <View style={[styles.avatar, { backgroundColor: palette.accentActivity + '20' }]}>
                <Text style={[styles.avatarText, { color: palette.accentActivity }]}>
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={[styles.userName, { color: colors.inkPrimary }]}>
                  {displayName}
                </Text>
                <Text style={[styles.userEmail, { color: colors.inkSecondary }]}>
                  {displayEmail}
                </Text>
              </View>
            </View>
          </CleanCard>

          {/* Settings */}
          <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
            Settings
          </Text>
          <CleanCard static style={styles.settingsCard}>
            <ToggleRow
              label="Push notifications"
              subtitle="AI alerts and sync updates"
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
            />
            <ToggleRow
              label="Metric units (kg, km)"
              subtitle="Switch to imperial (lb, mi)"
              value={useMetricUnits}
              onValueChange={setUseMetricUnits}
            />
          </CleanCard>

          {/* Navigation links */}
          <CleanCard static style={styles.settingsCard}>
            <Pressable
              style={styles.navRow}
              onPress={() => navigation.navigate('Notifications')}>
              <Text style={[styles.navLabel, { color: colors.inkPrimary }]}>
                Notifications
              </Text>
              <Text style={[styles.chevron, { color: colors.inkSecondary }]}>›</Text>
            </Pressable>
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
            <Pressable
              style={styles.navRow}
              onPress={() => navigation.navigate('ConnectSources')}>
              <Text style={[styles.navLabel, { color: colors.inkPrimary }]}>
                Connected Sources
              </Text>
              <Text style={[styles.chevron, { color: colors.inkSecondary }]}>›</Text>
            </Pressable>
          </CleanCard>

          {/* Danger zone */}
          <CleanCard static style={styles.settingsCard}>
            <Pressable style={styles.navRow} onPress={handleLogout}>
              <Text style={[styles.navLabel, { color: palette.error }]}>
                Sign out
              </Text>
            </Pressable>
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
            <Pressable style={styles.navRow} onPress={() => {}}>
              <Text style={[styles.navLabel, { color: palette.error }]}>
                Delete account
              </Text>
            </Pressable>
          </CleanCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: {
    padding: 20,
    paddingBottom: 100,
    gap: 16,
  },
  title: { ...typography.displayMedium, fontWeight: '700' },
  sectionTitle: { ...typography.displaySmall, marginTop: 4 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '700' },
  userName: { ...typography.bodyBold },
  userEmail: { ...typography.caption, marginTop: 2 },
  settingsCard: { paddingVertical: 4 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  navLabel: { ...typography.body },
  chevron: { fontSize: 22, fontWeight: '300' },
  separator: { height: StyleSheet.hairlineWidth },
});
