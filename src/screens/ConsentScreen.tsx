/**
 * ConsentScreen — Editable per-metric consent toggles
 * Source: docs/frontend.md §7.9, pages.md A7
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { ToggleRow } from '../components/ToggleRow';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { mockConsents } from '../data/mockData';

export function ConsentScreen() {
  const { colors } = useTheme();
  const [consents, setConsents] = useState(
    mockConsents.map(c => ({ ...c })),
  );

  const toggleConsent = (key: string) => {
    setConsents(prev =>
      prev.map(c => (c.key === key ? { ...c, enabled: !c.enabled } : c)),
    );
  };

  const enabledCount = consents.filter(c => c.enabled).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.title, { color: colors.inkPrimary }]}>
            Consent & Privacy
          </Text>
          <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
            Control which health metrics your linked doctor can access. {enabledCount} of {consents.length} metrics shared.
          </Text>

          <CleanCard static style={styles.toggleCard}>
            {consents.map(consent => (
              <ToggleRow
                key={consent.key}
                label={consent.label}
                value={consent.enabled}
                onValueChange={() => toggleConsent(consent.key)}
                accentColor={consent.color}
              />
            ))}
          </CleanCard>

          {/* Linked doctors section */}
          <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
            Linked Doctors
          </Text>
          <CleanCard static>
            <View style={styles.doctorRow}>
              <View style={[styles.avatar, { backgroundColor: colors.border }]}>
                <Text style={styles.avatarText}>DR</Text>
              </View>
              <View style={styles.doctorInfo}>
                <Text style={[styles.doctorName, { color: colors.inkPrimary }]}>
                  Dr. Sharma
                </Text>
                <Text style={[styles.doctorSpecialty, { color: colors.inkSecondary }]}>
                  General Physician · Linked 2 months ago
                </Text>
              </View>
            </View>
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
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
  },
  subtitle: { ...typography.body },
  toggleCard: { paddingVertical: 4 },
  sectionTitle: {
    ...typography.displaySmall,
    marginTop: 8,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: '#5B5E6B' },
  doctorInfo: { flex: 1 },
  doctorName: { ...typography.bodyBold },
  doctorSpecialty: { ...typography.caption, marginTop: 2 },
});
