import React from 'react';
import { ScrollView, View, Text, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { Card, Pill, PrimaryButton, SectionTitle } from '../components/UI';

export function LeadDetailScreen({ route }: any) {
  const { lead } = route.params;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <View style={styles.header}>
            <View style={[styles.avatar, { backgroundColor: lead.avatarColor }]}>
              <Text style={styles.avatarText}>{lead.name.split(' ').map((p: string) => p[0]).slice(0, 2).join('')}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{lead.name}</Text>
              <Text style={styles.role}>{lead.title} · {lead.company}</Text>
              <View style={styles.badges}>
                <Pill label={`Score ${lead.score}`} tone="primary" />
                <Pill label={lead.verified === 'verified' ? 'Verified' : lead.verified === 'catch-all' ? 'Catch-all' : 'Unknown'} tone={lead.verified === 'verified' ? 'success' : lead.verified === 'catch-all' ? 'warning' : 'default'} />
              </View>
            </View>
          </View>
        </Card>

        <Card style={{ marginTop: 14 }}>
          <SectionTitle title="Contact Information" />
          {[
            ['Email', lead.email],
            ['Title', lead.title],
            ['Phone', lead.phone || 'N/A'],
            ['Company', lead.company],
            ['Location', lead.location || 'N/A'],
            ['Industry', lead.industry || 'B2B'],
            ['Source', lead.source || 'N/A'],
            ['Status', lead.status],
          ].map(([label, value]) => (
            <View key={label} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{label}</Text>
              <Text style={styles.infoValue}>{String(value)}</Text>
            </View>
          ))}
        </Card>

        <Card style={{ marginTop: 14 }}>
          <SectionTitle title="Notes" subtitle="Context for outreach and qualification" />
          <Text style={styles.notes}>{lead.notes || 'No notes yet. Add this lead to your outreach workflow and track next steps here.'}</Text>
        </Card>

        <View style={styles.actions}>
          {String(lead.email).includes('@') && (
            <PrimaryButton label="Compose Email" onPress={() => Linking.openURL(`mailto:${lead.email}`)} style={{ flex: 1 }} />
          )}
          <PrimaryButton label="Open LinkedIn" variant="secondary" onPress={() => Linking.openURL(lead.linkedinUrl || 'https://www.linkedin.com/search/results/people/')} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, paddingBottom: 30 },
  header: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  avatar: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  name: { color: colors.text, fontSize: 22, fontWeight: '900' },
  role: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  badges: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  infoLabel: { color: colors.textMuted, fontSize: 13 },
  infoValue: { color: colors.text, fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },
  notes: { color: colors.textSoft, fontSize: 14, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
