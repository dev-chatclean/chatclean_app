import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { PageHeader } from '@/navigation/split/PageHeader';
import { selectCurrentUserAccount } from '@/store/auth/authSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { openURL } from '@/utils/urlUtils';
import { fetchReports, reviewReport, type MessageReport } from './messageReports';

const ReportCard = ({ report, onReviewed }: { report: MessageReport; onReviewed: () => void }) => {
  const tw = useTailwind();
  const navigation = useNavigation();
  const [busy, setBusy] = useState(false);
  const markReviewed = async () => {
    setBusy(true);
    try {
      await reviewReport(report.id);
      onReviewed();
    } catch {
      setBusy(false);
    }
  };
  const confirm = () =>
    Alert.alert(i18n.t('CHATCLEAN.MODERATION.REVIEW'), i18n.t('CHATCLEAN.MODERATION.REVIEW_HINT'), [
      { text: i18n.t('CHATCLEAN.PROFILE.CANCEL'), style: 'cancel' },
      { text: i18n.t('CHATCLEAN.MODERATION.REVIEW'), onPress: markReviewed },
    ]);

  return (
    <View style={tw.style('bg-white rounded-2xl p-4 gap-3 mb-3')}>
      <View style={tw.style('flex-row items-center justify-between gap-2')}>
        <Text style={tw.style('text-red-700 font-inter-580-24 flex-shrink')}>
          {i18n.t(`CHATCLEAN.MODERATION.${report.reason.toUpperCase()}`)}
        </Text>
        <Text style={tw.style('text-gray-700 text-xs')}>
          {new Date(report.created_at * 1000).toLocaleString()}
        </Text>
      </View>
      <Text style={tw.style('text-gray-950 font-inter-580-24')}>
        {!report.sent_at
          ? i18n.t('CHATCLEAN.MODERATION.REMOVED')
          : report.internal
            ? i18n.t('CHATCLEAN.MODERATION.INTERNAL')
            : i18n.t('CHATCLEAN.MODERATION.CONVERSATION', { id: report.conversation_id })}
      </Text>
      {report.sent_at ? (
        <View style={tw.style('bg-gray-100 p-3 rounded-xl gap-1')}>
          <Text style={tw.style('text-xs text-gray-700')}>
            {report.sender_name} · {new Date(report.sent_at * 1000).toLocaleString()}
          </Text>
          {report.content ? (
            <Text selectable style={tw.style('text-gray-950 text-base')}>
              {report.content}
            </Text>
          ) : null}
          {report.attachments?.map((url, index) => (
            <Pressable key={url} accessibilityRole="link" onPress={() => openURL({ URL: url })}>
              <Text style={tw.style('py-3 text-blue-900 underline')}>
                {i18n.t('CHATCLEAN.MODERATION.ATTACHMENT', { number: index + 1 })}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {report.contact_id ? (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            navigation.dispatch(
              StackActions.push('ContactDetails', { contactId: report.contact_id }),
            )
          }>
          <Text style={tw.style('text-center text-blue-900 py-3 font-inter-580-24')}>
            {i18n.t('CHATCLEAN.MODERATION.CONTACT')}
          </Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={confirm}
        style={tw.style('rounded-xl py-3 bg-green-100 items-center')}>
        {busy ? (
          <ActivityIndicator />
        ) : (
          <Text style={tw.style('text-green-900 font-inter-580-24')}>
            {i18n.t('CHATCLEAN.MODERATION.REVIEW')}
          </Text>
        )}
      </Pressable>
    </View>
  );
};

const ReviewQueue = () => {
  const tw = useTailwind();
  const [reports, setReports] = useState<MessageReport[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [next, setNext] = useState<number | null>(null);
  const [page, setPage] = useState<{ after?: number }>({});
  const reload = useCallback(() => setPage({}), []);
  useEffect(() => {
    let active = true;
    setStatus('loading');
    fetchReports(page.after)
      .then(({ payload, next_cursor }) => {
        if (!active) return;
        setReports(current => (page.after ? [...current, ...payload] : payload));
        setNext(next_cursor);
        setStatus('ready');
      })
      .catch(() => {
        if (active) {
          setReports([]);
          setNext(null);
          setStatus('error');
        }
      });
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <FlatList
      data={reports}
      refreshing={status === 'loading'}
      onRefresh={reload}
      contentContainerStyle={tw.style('px-4 py-3')}
      keyExtractor={item => String(item.id)}
      renderItem={({ item }) => <ReportCard report={item} onReviewed={reload} />}
      ListFooterComponent={
        next ? (
          <Pressable
            onPress={() => setPage({ after: next })}
            disabled={status === 'loading'}
            accessibilityRole="button">
            <Text style={tw.style('p-4 text-center text-blue-900')}>
              {i18n.t('CHATCLEAN.MODERATION.MORE')}
            </Text>
          </Pressable>
        ) : null
      }
      ListEmptyComponent={
        status === 'loading' ? null : status === 'error' ? (
          <Pressable onPress={reload} accessibilityRole="button">
            <Text style={tw.style('p-5 text-center text-blue-900')}>
              {i18n.t('CHATCLEAN.MODERATION.RETRY')}
            </Text>
          </Pressable>
        ) : (
          <Text style={tw.style('p-5 text-center text-gray-700')}>
            {i18n.t('CHATCLEAN.MODERATION.EMPTY')}
          </Text>
        )
      }
    />
  );
};

export const MessageReportsScreen = () => {
  const tw = useTailwind();
  const navigation = useNavigation();
  const account = useAppSelector(selectCurrentUserAccount);
  return (
    <SafeAreaView style={tw.style('flex-1 bg-gray-50')}>
      <PageHeader
        title={i18n.t('CHATCLEAN.MODERATION.QUEUE')}
        onBack={() =>
          navigation.canGoBack()
            ? navigation.goBack()
            : navigation.dispatch(StackActions.replace('Tab'))
        }
      />
      {account?.role === 'administrator' ? (
        <ReviewQueue key={account.id} />
      ) : (
        <Text style={tw.style('text-gray-700 p-5')}>
          {i18n.t('CHATCLEAN.MODERATION.RESTRICTED')}
        </Text>
      )}
    </SafeAreaView>
  );
};
