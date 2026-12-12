import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { AuthShell } from '../components/AuthShell';
import { InlineMessage, PrimaryButton, TextField } from '../components/UI';
import { useTheme } from '../theme/ThemeContext';
import { authApi, friendlyAuthError } from '../services/api';

export function SignUpScreen({ navigation }: any) {
  const { colors: theme } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('নাম, ইমেইল ও পাসওয়ার্ড দিন। Please fill in your name, email and password.');
      return;
    }
    if (password !== confirm) {
      setError('পাসওয়ার্ড দুটি মিলছে না। Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে। Password must be at least 6 characters.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const result = await authApi.register(name.trim(), email.trim(), password);
      await authApi.persist(result);
      navigation.replace('Main');
    } catch (err) {
      setError(friendlyAuthError(err, 'register'));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="GET STARTED"
      title="Create account"
      subtitle="ফ্রি অ্যাকাউন্ট তৈরি করুন এবং যোগ্য লিড খোঁজা শুরু করুন। Create your free workspace and start finding verified leads."
      footer={
        <View className="flex-row items-center justify-center gap-1">
          <Text className="text-slate-400 text-[13px]">Already registered? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('SignIn')} disabled={pending}>
            <Text className="text-brand-orange text-[13px] font-bold">Sign in</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <TextField
        label="নাম / Full name"
        value={name}
        onChangeText={setName}
        placeholder="Your name"
        autoCapitalize="words"
        autoComplete="name"
        returnKeyType="next"
      />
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
        placeholder="At least 6 characters"
        secureTextEntry
        autoComplete="password"
        returnKeyType="next"
      />
      <TextField
        label="পাসওয়ার্ড নিশ্চিত করুন / Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Repeat password"
        secureTextEntry
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <InlineMessage message={error} />

      <PrimaryButton
        label={pending ? 'Creating account…' : 'Sign Up'}
        onPress={submit}
        loading={pending}
        disabled={pending}
      />

      <View className="mt-5 rounded-2xl border p-4" style={{ backgroundColor: theme.card, borderColor: theme.border }}>
        <Text className="text-slate-300 text-[12px] leading-[18px]">
          By continuing you agree to use the workspace responsibly. Your session token is stored securely on this device.
        </Text>
      </View>
    </AuthShell>
  );
}
