import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { AuthShell } from '../components/AuthShell';
import { InlineMessage, PrimaryButton, TextField } from '../components/UI';
import { useTheme } from '../theme/ThemeContext';
import { authApi, friendlyAuthError } from '../services/api';

export function SignInScreen({ navigation }: any) {
  const { colors: theme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('ইমেইল ও পাসওয়ার্ড দিন। Please enter your email and password.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const result = await authApi.login(email.trim(), password);
      await authApi.persist(result);
      navigation.replace('Main');
    } catch (err) {
      setError(friendlyAuthError(err, 'login'));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="WELCOME BACK"
      title="Sign in"
      subtitle="আপনার ওয়ার্কস্পেসে প্রবেশ করুন। Sign in to access saved leads and your workspace."
      footer={
        <View>
          <View className="flex-row items-center justify-center gap-1">
            <Text className="text-slate-400 text-[13px]">New here? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignUp')} disabled={pending}>
              <Text className="text-brand-orange text-[13px] font-bold">Create an account</Text>
            </TouchableOpacity>
          </View>

          <View className="mt-6 rounded-2xl border p-4" style={{ backgroundColor: theme.cardAlt, borderColor: theme.border }}>
            <Text className="text-[11px] font-bold tracking-[1px] text-slate-400">DEMO WORKSPACE</Text>
            <Text className="text-slate-200 text-[12px] leading-[19px] mt-1">
              client@company.com / clientpass123
            </Text>
          </View>
        </View>
      }
    >
      <TextField
        label="ইমেইল / Email"
        value={email}
        onChangeText={setEmail}
        placeholder="client@company.com"
        keyboardType="email-address"
        autoComplete="email"
        returnKeyType="next"
      />
      <TextField
        label="পাসওয়ার্ড / Password"
        value={password}
        onChangeText={setPassword}
        placeholder="••••••••••"
        secureTextEntry
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <InlineMessage message={error} />

      <PrimaryButton
        label={pending ? 'Signing in…' : 'Sign In'}
        onPress={submit}
        loading={pending}
        disabled={pending}
      />
      <TouchableOpacity onPress={() => navigation.replace('Main')} disabled={pending} className="mt-4 items-center py-2">
        <Text className="text-slate-300 text-[13px] font-semibold">Skip for now — explore the app</Text>
      </TouchableOpacity>
    </AuthShell>
  );
}
