import React from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

/** Shared dark/cream shell for authentication screens. */
export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View className="mb-9">
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 rounded-2xl items-center justify-center bg-brand-orange">
                <Ionicons name="flash" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text className="text-white text-[19px] font-extrabold">
                  ClientHunter <Text className="text-brand-orange">AI</Text>
                </Text>
                <Text className="text-slate-400 text-[12px]">B2B lead intelligence</Text>
              </View>
            </View>
          </View>

          <Text className="text-brand-orange text-[11px] font-bold tracking-[2px]">{eyebrow}</Text>
          <Text className="text-white text-[29px] font-extrabold mt-2">{title}</Text>
          <Text className="text-slate-300 text-[13px] leading-[20px] mt-2">{subtitle}</Text>

          <View className="mt-7">{children}</View>
          {footer ? <View className="mt-7">{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  container: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 40 },
});
