import React from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { Card, PrimaryButton, Pill } from '../components/UI';

export function LandingScreen({ navigation }: any) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logo}><Ionicons name="flash" size={18} color="#fff" /></View>
            <View>
              <Text style={styles.brand}>ClientHunter <Text style={{ color: colors.primary }}>AI</Text></Text>
              <Text style={styles.brandSub}>B2B lead intelligence</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('SignIn')} style={styles.loginBtn}>
            <Text style={styles.loginBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <Pill label="React Native + TypeScript + Prisma/PostgreSQL" tone="primary" />
          <Text style={styles.title}>Find verified B2B leads.{"\n"}<Text style={styles.titleAccent}>Move faster with AI.</Text></Text>
          <Text style={styles.subtitle}>
            ClientHunter AI helps teams discover prospects, verify contact data, and manage outreach from one clean workspace.
          </Text>
          <View style={styles.heroActions}>
            <PrimaryButton label="Launch Dashboard" onPress={() => navigation.replace('Main')} style={{ flex: 1 }} />
            <PrimaryButton label="View Leads" onPress={() => navigation.replace('Main')} variant="secondary" style={{ flex: 1 }} />
          </View>
          <View style={styles.trustRow}>
            {['24.8M+ contacts', '99.4% deliverability', 'Multi-platform signals'].map((t) => (
              <View key={t} style={styles.trustItem}><View style={styles.dot} /><Text style={styles.trustText}>{t}</Text></View>
            ))}
          </View>
        </View>

        <Card style={styles.previewCard}>
          <View style={styles.previewTop}>
            <Text style={styles.previewTitle}>Pipeline Preview</Text>
            <Pill label="Live" tone="success" />
          </View>
          {[
            { initials: 'SC', name: 'Sarah Chen', role: 'VP Marketing · CloudNova', score: '98', color: '#6366F1' },
            { initials: 'JR', name: 'James Rodriguez', role: 'Head of Sales · FinEdge', score: '91', color: '#EC4899' },
            { initials: 'AK', name: 'Aisha Khan', role: 'Founder · DataSprint AI', score: '96', color: '#06B6D4' },
          ].map((item) => (
            <View key={item.name} style={styles.previewRow}>
              <View style={[styles.avatar, { backgroundColor: item.color }]}><Text style={styles.avatarText}>{item.initials}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowName}>{item.name}</Text>
                <Text style={styles.rowRole}>{item.role}</Text>
              </View>
              <View style={styles.scoreBox}><Text style={styles.scoreText}>{item.score}</Text></View>
            </View>
          ))}
        </Card>

        <View style={styles.featuresGrid}>
          {[
            { icon: 'search', title: 'Smart Discovery', text: 'Find prospects by role, industry, and intent signals.' },
            { icon: 'shield-checkmark', title: 'Verified Contacts', text: 'Prioritize verified emails and clean lead records.' },
            { icon: 'chatbubbles', title: 'AI Outreach', text: 'Draft personalized messages with context.' },
            { icon: 'stats-chart', title: 'Pipeline Visibility', text: 'Track lead quality and progress in one place.' },
          ].map((f) => (
            <Card key={f.title} style={styles.featureCard}>
              <View style={styles.featureIcon}><Ionicons name={f.icon as any} size={18} color={colors.primary} /></View>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureText}>{f.text}</Text>
            </Card>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  brand: { color: colors.text, fontSize: 20, fontWeight: '900' },
  brandSub: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  loginBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.03)' },
  loginBtnText: { color: colors.text, fontWeight: '700', fontSize: 13 },
  hero: { marginTop: 10, marginBottom: 22 },
  title: { color: colors.text, fontSize: 40, lineHeight: 46, fontWeight: '900', marginTop: 16 },
  titleAccent: { color: '#A5B4FC' },
  subtitle: { color: colors.textMuted, fontSize: 15, lineHeight: 24, marginTop: 14, maxWidth: 700 },
  heroActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  trustRow: { marginTop: 18, gap: 10 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 99, backgroundColor: colors.success },
  trustText: { color: colors.textSoft, fontSize: 13 },
  previewCard: { marginTop: 8, marginBottom: 20 },
  previewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  previewTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  avatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  rowName: { color: colors.text, fontWeight: '700', fontSize: 14 },
  rowRole: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  scoreBox: { minWidth: 42, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 10, backgroundColor: 'rgba(99,102,241,0.18)', borderWidth: 1, borderColor: 'rgba(99,102,241,0.35)', alignItems: 'center' },
  scoreText: { color: '#C7D2FE', fontWeight: '800', fontSize: 12 },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  featureCard: { width: '48%', minWidth: 140 },
  featureIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(99,102,241,0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  featureTitle: { color: colors.text, fontWeight: '800', fontSize: 14, marginBottom: 6 },
  featureText: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
});
