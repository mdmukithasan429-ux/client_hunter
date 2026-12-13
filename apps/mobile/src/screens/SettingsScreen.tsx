import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { Card, SectionTitle, Pill, PrimaryButton } from '../components/UI';
import { API_BASE_URL, fetchHealth } from '../services/api';

export function SettingsScreen() {
  const [apiUrl, setApiUrl] = useState(API_BASE_URL);
  const [status, setStatus] = useState<'unknown' | 'online' | 'offline'>('unknown');

  const check = async () => {
    setStatus('unknown');
    const ok = await fetchHealth(apiUrl);
    setStatus(ok ? 'online' : 'offline');
  };

  useEffect(() => { check(); }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Configure the mobile app connection and workspace preferences.</Text>

        <Card style={{ marginTop: 16 }}>
          <SectionTitle title="Backend API" subtitle="React Native frontend connects to the TypeScript API." />
          <Text style={styles.label}>API Base URL</Text>
          <TextInput value={apiUrl} onChangeText={setApiUrl} style={styles.input} autoCapitalize='none' />
          <Text style={styles.help}>Default is loaded from EXPO_PUBLIC_API_URL. For local Android emulator use 10.0.2.2. Checking uses the URL above; restart the app with EXPO_PUBLIC_API_URL set to change it permanently.</Text>
          <View style={styles.row}>
            <Pill label={status === 'unknown' ? 'Checking...' : status === 'online' ? 'API Online' : 'API Offline'} tone={status === 'online' ? 'success' : status === 'offline' ? 'warning' : 'default'} />
            <PrimaryButton label="Check Status" onPress={check} variant="secondary" style={{ paddingVertical: 10 }} />
          </View>
        </Card>

        <Card style={{ marginTop: 16 }}>
          <SectionTitle title="Project Stack" subtitle="Implemented with" />
          {[
            ['Frontend', 'React Native (Expo) + TypeScript'],
            ['Backend', 'Node.js + Express + TypeScript'],
            ['ORM / DB', 'Prisma + PostgreSQL (Supabase)'],
            ['API', 'REST (/api/v1)'],
          ].map(([k, v]) => (
            <View key={k} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{k}</Text>
              <Text style={styles.infoValue}>{v}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, paddingBottom: 32 },
  title: { color: colors.text, fontSize: 30, fontWeight: '900' },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 6, lineHeight: 18 },
  label: { color: colors.textSoft, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: { backgroundColor: colors.bgElevated, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12 },
  help: { color: colors.textMuted, fontSize: 12, marginTop: 8, lineHeight: 18 },
  row: { marginTop: 14, flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'center' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  infoLabel: { color: colors.textMuted, fontSize: 13 },
  infoValue: { color: colors.text, fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },
});
