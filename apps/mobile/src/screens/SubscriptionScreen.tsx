import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import { Card, InlineMessage, Pill, PrimaryButton, SectionTitle, TextField } from '../components/UI';
import {
  subscriptionApi,
  type PaymentMethod,
  type SubscriptionPlan,
  type SubscriptionStatus,
} from '../services/api';

const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  pending: 'Pending approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

function planLabel(plan: string): string {
  return plan === 'pro' ? 'PRO Subscription' : 'Free Plan';
}

function statusLabel(status: string): string {
  return STATUS_LABELS[status] || status;
}

function statusTone(status: string): 'success' | 'warning' | 'danger' | 'default' {
  if (status === 'active' || status === 'approved') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'rejected') return 'danger';
  return 'default';
}

export function SubscriptionScreen() {
  const { colors: theme } = useTheme();
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [plan, setPlan] = useState<SubscriptionPlan>('pro');
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await subscriptionApi.status());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load subscription status.');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStatus();
    setRefreshing(false);
  };

  const submit = async () => {
    if (!transactionId.trim()) {
      setError('Please enter the transaction ID.');
      setNotice('');
      return;
    }
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const result = await subscriptionApi.request({
        plan,
        method,
        transactionId: transactionId.trim(),
      });
      setStatus(result);
      setNotice('Request submitted successfully.');
      setTransactionId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit the request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.orange} />}
      >
        <View className="mb-5">
          <Text className="text-brand-orange text-[11px] font-bold tracking-[2px]">MEMBERSHIP</Text>
          <Text className="text-white text-[29px] font-extrabold mt-2">Subscription</Text>
          <Text className="text-slate-300 text-[13px] leading-[20px] mt-1">
            View your plan and unlock Pro features.
          </Text>
        </View>

        {/* Current plan / status */}
        <Card style={{ marginBottom: 18 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-slate-400 text-[11px] font-bold tracking-[1px]">CURRENT PLAN</Text>
              {loadingStatus ? (
                <View className="flex-row items-center gap-2 mt-2">
                  <ActivityIndicator size="small" color={colors.orange} />
                  <Text className="text-slate-300 text-[13px]">Loading…</Text>
                </View>
              ) : (
                <>
                  <Text className="text-white text-[18px] font-extrabold mt-1">
                    {status ? planLabel(status.plan) : 'Free Plan'}
                  </Text>
                  <Text className="text-slate-300 text-[12px] mt-1">
                    {status ? statusLabel(status.status) : 'Active'}
                  </Text>
                </>
              )}
            </View>
            <Pill label={status ? statusLabel(status.status) : 'Active'} tone={statusTone(status?.status || 'active')} />
          </View>
          {status?.transactionId ? (
            <View className="mt-3 pt-3 border-t" style={{ borderColor: theme.border }}>
              <Text className="text-slate-400 text-[11px]">Last transaction</Text>
              <Text className="text-slate-100 text-[12px] font-semibold mt-1">{status.transactionId}</Text>
            </View>
          ) : null}
        </Card>

        {/* Pricing comparison */}
        <SectionTitle title="Compare plans" subtitle="Choose the plan that fits your outreach workload." />
        <View className="flex-row gap-3 mb-5">
          <View className="flex-1 rounded-2xl p-4 border" style={{ backgroundColor: theme.card, borderColor: theme.border }}>
            <Text className="text-[11px] font-bold text-slate-400 tracking-[1px]">FREE</Text>
            <Text className="text-brand-navy dark:text-white text-[18px] font-extrabold mt-1">Free Plan</Text>
            <Text className="text-slate-300 text-[12px] mt-1">$0 / forever</Text>
            <View className="mt-3">
              {['Limited lead searches', 'Basic verification', 'Community support'].map((item) => (
                <View key={item} className="flex-row items-start gap-2 mb-2">
                  <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                  <Text className="text-slate-300 text-[12px] flex-1">{item}</Text>
                </View>
              ))}
            </View>
          </View>

          <View
            className="flex-1 rounded-2xl p-4 border-2"
            style={{ backgroundColor: colors.navy, borderColor: colors.orange }}
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-brand-orange text-[11px] font-bold tracking-[1px]">PRO</Text>
              <Ionicons name="star" size={14} color={colors.orange} />
            </View>
            <Text className="text-brand-cream text-[18px] font-extrabold mt-1">PRO Subscription</Text>
            <Text className="text-brand-cream text-[12px] mt-1">$9 / month</Text>
            <View className="mt-3">
              {['Unlimited lead searches', 'Priority verification', 'AI outreach drafts', 'Priority support'].map((item) => (
                <View key={item} className="flex-row items-start gap-2 mb-2">
                  <Ionicons name="checkmark-circle" size={15} color={colors.orange} />
                  <Text className="text-brand-cream text-[12px] flex-1">{item}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Payment request */}
        <Card>
          <SectionTitle
            title="Submit payment"
            subtitle="Complete a payment with bKash or Nagad, then enter the Transaction ID."
          />

          <View className="flex-row gap-3 mb-4">
            {(['bKash', 'Nagad'] as PaymentMethod[]).map((item) => {
              const active = method === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => setMethod(item)}
                  className="flex-1 rounded-xl border py-3 items-center"
                  style={{
                    backgroundColor: active ? colors.navy : theme.bgElevated,
                    borderColor: active ? colors.orange : theme.border,
                  }}
                >
                  <Text className={active ? 'text-brand-cream font-bold text-[13px]' : 'text-slate-300 font-semibold text-[13px]'}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextField
            label="Transaction ID"
            value={transactionId}
            onChangeText={setTransactionId}
            placeholder="e.g. TXN8F3K2P9"
            autoCapitalize="characters"
            returnKeyType="done"
            onSubmitEditing={submit}
          />

          <InlineMessage message={error} />
          <InlineMessage message={notice} tone="success" />

          <PrimaryButton
            label={submitting ? 'Submitting…' : 'Submit Request'}
            onPress={submit}
            loading={submitting}
            disabled={submitting}
          />
          <Text className="text-slate-400 text-[11px] leading-[17px] mt-3">
            The plan activates after manual verification by our team.
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
