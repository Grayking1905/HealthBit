/**
 * NotificationsScreen — AI-flagged alerts and sync notifications
 * Source: pages.md A8
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';
import { mockNotifications } from '../data/mockData';

export function NotificationsScreen() {
  const { colors } = useTheme();

  const typeColorMap = {
    warning: palette.warning,
    info: palette.info,
    success: palette.success,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {mockNotifications.map(notification => (
            <CleanCard
              key={notification.id}
              static
              accentColor={typeColorMap[notification.type]}
              style={notification.read ? styles.readCard : undefined}>
              <View style={styles.notifHeader}>
                <View style={[styles.dot, { backgroundColor: typeColorMap[notification.type] }]} />
                <Text style={[styles.title, { color: colors.inkPrimary }]}>
                  {notification.title}
                </Text>
              </View>
              <Text style={[styles.body, { color: colors.inkSecondary }]}>
                {notification.body}
              </Text>
              <Text style={[styles.time, { color: colors.inkSecondary }]}>
                {notification.time}
              </Text>
            </CleanCard>
          ))}

          {mockNotifications.length === 0 && (
            <Text style={[styles.emptyText, { color: colors.inkSecondary }]}>
              No notifications yet
            </Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: { padding: 20, gap: 12 },
  readCard: { opacity: 0.7 },
  notifHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { ...typography.bodyBold, flex: 1 },
  body: { ...typography.bodySmall, marginBottom: 6 },
  time: { ...typography.caption },
  emptyText: { ...typography.body, textAlign: 'center', paddingVertical: 40 },
});
