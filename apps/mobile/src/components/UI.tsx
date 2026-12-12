import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  KeyboardTypeOptions,
} from 'react-native';
import { colors } from '../theme/colors';

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Pill({ label, tone = 'default' }: { label: string; tone?: 'default' | 'success' | 'warning' | 'danger' | 'primary' }) {
  const map = {
    default: { bg: 'rgba(148,163,184,0.12)', fg: '#CBD5E1', bd: 'rgba(148,163,184,0.25)' },
    success: { bg: 'rgba(16,185,129,0.12)', fg: '#6EE7B7', bd: 'rgba(16,185,129,0.28)' },
    warning: { bg: 'rgba(245,158,11,0.12)', fg: '#FCD34D', bd: 'rgba(245,158,11,0.28)' },
    danger: { bg: 'rgba(244,63,94,0.12)', fg: '#FDA4AF', bd: 'rgba(244,63,94,0.28)' },
    primary: { bg: 'rgba(99,102,241,0.14)', fg: '#C7D2FE', bd: 'rgba(99,102,241,0.3)' },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: map.bg, borderColor: map.bd }]}>
      <Text style={[styles.pillText, { color: map.fg }]}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  variant = 'primary',
  style,
  textStyle,
  disabled = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  style?: ViewStyle;
  textStyle?: TextStyle;
  disabled?: boolean;
  loading?: boolean;
}) {
  const inactive = disabled || loading;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={[
        styles.btn,
        variant === 'primary' ? styles.btnPrimary : variant === 'secondary' ? styles.btnSecondary : styles.btnGhost,
        inactive && styles.btnDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'primary' ? '#FFFFFF' : colors.text} />
      ) : (
        <Text style={[styles.btnText, variant !== 'primary' && { color: colors.text }, textStyle]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: 'email' | 'password' | 'name' | 'off';
  returnKeyType?: 'done' | 'next' | 'go';
  onSubmitEditing?: () => void;
  style?: ViewStyle;
};

/** Consistent labelled input used by the auth and subscription forms. */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  autoComplete,
  returnKeyType,
  onSubmitEditing,
  style,
}: TextFieldProps) {
  return (
    <View style={[styles.fieldWrap, style]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        style={styles.fieldInput}
      />
    </View>
  );
}

/** Inline, high-contrast error/success message used instead of blocking alerts. */
export function InlineMessage({ message, tone = 'error' }: { message: string; tone?: 'error' | 'success' }) {
  if (!message) return null;
  const isError = tone === 'error';
  return (
    <View
      style={[
        styles.messageBox,
        {
          backgroundColor: isError ? 'rgba(244,63,94,0.12)' : 'rgba(16,185,129,0.12)',
          borderColor: isError ? 'rgba(244,63,94,0.35)' : 'rgba(16,185,129,0.35)',
        },
      ]}
    >
      <Text style={[styles.messageText, { color: isError ? '#FDA4AF' : '#6EE7B7' }]}>{message}</Text>
    </View>
  );
}

export function StatCard({ label, value, delta, tone = colors.primary }: { label: string; value: string; delta: string; tone?: string }) {
  return (
    <Card style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={[styles.statDelta, { color: tone }]}>{delta}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  sectionSubtitle: { color: colors.textMuted, fontSize: 13, marginTop: 4, lineHeight: 18 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, fontWeight: '700' },
  btn: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', minHeight: 46 },
  btnPrimary: { backgroundColor: colors.primary },
  btnSecondary: { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: colors.border },
  btnGhost: { backgroundColor: 'transparent' },
  btnDisabled: { opacity: 0.55 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { color: colors.textSoft, fontSize: 12, fontWeight: '600', marginBottom: 7, letterSpacing: 0.2 },
  fieldInput: {
    backgroundColor: colors.bgElevated,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 46,
  },
  messageBox: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 14 },
  messageText: { fontSize: 13, lineHeight: 19 },
  statCard: { flex: 1, minWidth: 140 },
  statLabel: { color: colors.textMuted, fontSize: 12, marginBottom: 6 },
  statValue: { color: colors.text, fontSize: 26, fontWeight: '800' },
  statDelta: { marginTop: 6, fontSize: 12, fontWeight: '700' },
});
