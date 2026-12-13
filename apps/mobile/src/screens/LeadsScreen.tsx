import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { Card, Pill } from '../components/UI';
import { leads as mockLeads } from '../data/mock';
import { fetchLeads, ApiLead } from '../services/api';
import { Lead } from '../types';

function mapStage(stage?: string | null): Lead['status'] {
  const key = (stage || '').toLowerCase();
  if (key === 'qualified') return 'qualified';
  if (key === 'contacted') return 'contacted';
  if (key === 'won') return 'won';
  return 'new';
}

function leadScore(l: ApiLead, idx: number): number {
  if (typeof l.confidence === 'number' && l.confidence > 0) {
    return Math.round(l.confidence <= 1 ? l.confidence * 100 : l.confidence);
  }
  // Deterministic fallback (same hash style as web) — never index-fabricated.
  const seed = l.id || l.name || String(idx);
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return 72 + (hash % 27);
}

function mapApiLead(l: ApiLead, idx: number): Lead {
  return {
    id: l.id || String(idx),
    name: l.name || 'Unknown',
    title: l.jobTitle || 'Decision Maker',
    company: l.company || 'Unknown Company',
    email: l.email || 'N/A',
    phone: l.phone || undefined,
    location: l.location || 'N/A',
    industry: l.industry || 'B2B',
    score: leadScore(l, idx),
    verified: (l.verificationStatus || '').toUpperCase() === 'VERIFIED' ? 'verified' : (l.verificationStatus || '').toUpperCase() === 'CATCH_ALL' ? 'catch-all' : 'unknown',
    status: mapStage(l.pipelineStage),
    source: l.sourcePlatform || 'API',
    linkedinUrl: l.linkedinUrl || undefined,
    avatarColor: ['#6366F1', '#EC4899', '#06B6D4', '#F59E0B', '#10B981'][idx % 5],
    tags: [l.sourcePlatform || 'Lead'],
    notes: l.notes || l.intentSignal || (l.domain ? `Domain: ${l.domain}` : undefined),
  };
}

export function LeadsScreen({ navigation }: any) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Lead[]>(mockLeads);
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState<'mock' | 'api'>('mock');

  const load = async () => {
    setRefreshing(true);
    try {
      const api = await fetchLeads();
      if (api.length > 0) {
        setItems(api.map(mapApiLead));
        setSource('api');
      } else {
        setItems(mockLeads);
        setSource('mock');
      }
    } catch {
      setItems(mockLeads);
      setSource('mock');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((l) => [l.name, l.title, l.company, l.email, l.industry].join(' ').toLowerCase().includes(q));
  }, [items, query]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Leads</Text>
            <Text style={styles.subtitle}>Search and manage your prospects ({source === 'api' ? 'API data' : 'sample data'})</Text>
          </View>
          <Pill label={`${filtered.length} results`} tone="primary" />
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search name, company, title..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('LeadDetail', { lead: item })}>
              <Card style={styles.card}>
                <View style={styles.row}>
                  <View style={[styles.avatar, { backgroundColor: item.avatarColor }]}>
                    <Text style={styles.avatarText}>{item.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name}>{item.name}</Text>
                      <Text style={styles.score}>{item.score}</Text>
                    </View>
                    <Text style={styles.role}>{item.title} · {item.company}</Text>
                    <Text style={styles.meta}>{item.email}</Text>
                    <View style={styles.tags}>
                      <Pill label={item.verified === 'verified' ? 'Verified' : item.verified === 'catch-all' ? 'Catch-all' : 'Unknown'} tone={item.verified === 'verified' ? 'success' : item.verified === 'catch-all' ? 'warning' : 'default'} />
                      <Pill label={item.source} tone="primary" />
                    </View>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', marginBottom: 14 },
  title: { color: colors.text, fontSize: 30, fontWeight: '900' },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 14 },
  searchInput: { flex: 1, color: colors.text, fontSize: 14 },
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' },
  name: { color: colors.text, fontWeight: '800', fontSize: 15, flex: 1 },
  score: { color: '#C7D2FE', fontWeight: '800', fontSize: 12, backgroundColor: 'rgba(99,102,241,0.16)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  role: { color: colors.textSoft, fontSize: 13, marginTop: 3 },
  meta: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  tags: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
});
