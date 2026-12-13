import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { Card, SectionTitle, StatCard, Pill } from '../components/UI';
import { metrics, leads as mockLeads } from '../data/mock';
import { fetchHealth, fetchLeads } from '../services/api';

const SAMPLE_PIPELINE = [
  { label: 'New', value: 42, color: colors.primary },
  { label: 'Contacted', value: 28, color: colors.cyan },
  { label: 'Qualified', value: 19, color: colors.warning },
  { label: 'Won', value: 11, color: colors.success },
];

export function DashboardScreen() {
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [leadCount, setLeadCount] = useState<number>(mockLeads.length);
  const [pipeline, setPipeline] = useState(SAMPLE_PIPELINE);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    const [ok, apiLeads] = await Promise.all([fetchHealth(), fetchLeads().catch(() => null)]);
    setApiOnline(ok);
    if (apiLeads) {
      setLeadCount(apiLeads.length);
      const countFor = (stage: string) =>
        apiLeads.filter((l) => (l.pipelineStage || 'discovered').toLowerCase() === stage).length;
      setPipeline([
        { label: 'New', value: countFor('discovered'), color: colors.primary },
        { label: 'Contacted', value: countFor('contacted'), color: colors.cyan },
        { label: 'Qualified', value: countFor('qualified'), color: colors.warning },
        { label: 'Won', value: countFor('won'), color: colors.success },
      ]);
    }
    setRefreshing(false);
  };

  useEffect(() => { load(); }, []);

  const toneMap: Record<string, string> = { primary: colors.primary, success: colors.success, warning: colors.warning, cyan: colors.cyan };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.kicker}>CLIENTHUNTER AI</Text>
            <Text style={styles.title}>Dashboard</Text>
            <Text style={styles.subtitle}>Monitor lead quality, pipeline activity, and API status.</Text>
          </View>
          <Pill label={apiOnline == null ? 'Checking API...' : apiOnline ? 'API Online' : 'API Offline (Mock Mode)'} tone={apiOnline ? 'success' : 'warning'} />
        </View>

        <View style={styles.statsGrid}>
          {metrics.map((m) => (
            <StatCard key={m.label} label={m.label} value={m.label === 'Total Leads' ? String(leadCount) : m.value} delta={m.delta} tone={toneMap[m.tone]} />
          ))}
        </View>

        <Card style={{ marginTop: 16 }}>
          <SectionTitle title="Recent Activity" subtitle="Latest lead actions and workspace updates" />
          {[
            { icon: 'person-add', color: colors.primary, title: 'New lead imported', text: 'Sarah Chen (CloudNova) added to pipeline', time: '2m ago' },
            { icon: 'checkmark-circle', color: colors.success, title: 'Email verified', text: 'Aisha Khan contact verified successfully', time: '15m ago' },
            { icon: 'paper-plane', color: colors.cyan, title: 'Outreach drafted', text: 'AI sequence prepared for FinEdge', time: '1h ago' },
            { icon: 'trending-up', color: colors.warning, title: 'Score updated', text: 'SecureStack moved to high-intent segment', time: '3h ago' },
          ].map((item, idx) => (
            <View key={item.title} style={[styles.activityRow, idx === 0 && { borderTopWidth: 0, paddingTop: 0 }]}>
              <View style={[styles.activityIcon, { backgroundColor: `${item.color}22` }]}>
                <Ionicons name={item.icon as any} size={16} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.activityTitle}>{item.title}</Text>
                <Text style={styles.activityText}>{item.text}</Text>
              </View>
              <Text style={styles.activityTime}>{item.time}</Text>
            </View>
          ))}
        </Card>

        <Card style={{ marginTop: 16 }}>
          <SectionTitle title="Pipeline Snapshot" subtitle="Quick view by stage" />
          {pipeline.map((row) => (
            <View key={row.label} style={styles.pipelineRow}>
              <View style={styles.pipelineLabelWrap}>
                <Text style={styles.pipelineLabel}>{row.label}</Text>
                <Text style={styles.pipelineValue}>{row.value}</Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.max(0, Math.min(100, (row.value / Math.max(1, ...pipeline.map((r) => r.value))) * 100))}%`,
                      backgroundColor: row.color,
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, paddingBottom: 28 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', marginBottom: 16 },
  kicker: { color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.text, fontSize: 30, fontWeight: '900', marginTop: 4 },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 6, maxWidth: 260 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border },
  activityIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  activityTitle: { color: colors.text, fontWeight: '700', fontSize: 13 },
  activityText: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  activityTime: { color: colors.textMuted, fontSize: 12 },
  pipelineRow: { marginBottom: 12 },
  pipelineLabelWrap: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  pipelineLabel: { color: colors.textSoft, fontSize: 13, fontWeight: '600' },
  pipelineValue: { color: colors.textMuted, fontSize: 13 },
  barTrack: { height: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
});
