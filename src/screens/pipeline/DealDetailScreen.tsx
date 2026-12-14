import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import { Icon } from '@/components-next';
import { CloseIcon } from '@/svg-icons';
import { useAppDispatch } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import { useTailwind } from '@/theme/useTailwind';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';

import { Chip, SectionLabel } from './components/Chip';
import { fetchDeal, fetchPipelines, serverMessage, updateDeal } from './pipelineService';
import type { Deal, Stage } from './pipelineTypes';
import {
  BRAND_GREEN,
  DEFAULT_STAGE_COLOR,
  LOSS_REASONS,
  WIN_REASONS,
  formatCurrency,
  formatDate,
  formatSeconds,
  isClosingStage,
} from './pipelineUtils';

// ChatClean (CCV2-120): a deal's details, with the stage move the web does by drag and drop.
// Closing stages ask for the reason the web asks for (required when the deal is lost).

export type DealDetailParams = { dealId: number };

const Row = ({ label, value }: { label: string; value: string }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('flex-row justify-between gap-4 py-2.5 border-b border-gray-100')}>
      <Text style={tailwind.style('text-[14px] text-gray-700')}>{label}</Text>
      <Text style={tailwind.style('flex-1 text-right text-[14px] text-gray-950')}>{value}</Text>
    </View>
  );
};

export const DealDetailScreen = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { dealId } = useRoute<RouteProp<{ DealDetail: DealDetailParams }, 'DealDetail'>>().params;

  const [deal, setDeal] = useState<Deal | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [targetStageId, setTargetStageId] = useState(0);
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    const [loaded, pipelines] = await Promise.all([fetchDeal(dealId), fetchPipelines()]);
    setDeal(loaded);
    setTargetStageId(loaded.stage_id);
    const pipeline = pipelines.find(item => item.id === loaded.pipeline_id);
    setStages([...(pipeline?.stages ?? [])].sort((a, b) => a.position - b.position));
  }, [dealId]);

  useEffect(() => {
    load().catch(() => navigation.dispatch(StackActions.pop()));
  }, [load, navigation]);

  const target = stages.find(stage => stage.id === targetStageId);
  const reasons = target?.stage_type === 'lost' ? LOSS_REASONS : WIN_REASONS;
  const changed = !!deal && targetStageId !== deal.stage_id;
  const needsReason = target?.stage_type === 'lost' && !reason;
  const canSave = changed && !needsReason && !isSaving;

  const save = async () => {
    if (!deal || !canSave) return;
    setIsSaving(true);
    try {
      await updateDeal(deal.id, {
        stage_id: targetStageId,
        ...(isClosingStage(target) && reason ? { close_reason: reason } : {}),
      });
      showToast({ message: i18n.t('CHATCLEAN.PIPELINE.MOVED') });
      setReason('');
      await load();
    } catch (error) {
      showToast({ message: serverMessage(error) ?? i18n.t('ERRORS.COMMON_ERROR') });
    } finally {
      setIsSaving(false);
    }
  };

  const openConversation = (conversationId: number) => {
    dispatch(conversationActions.fetchConversation(conversationId));
    navigation.dispatch(
      StackActions.push('ChatScreen', { conversationId, isConversationOpenedExternally: false }),
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <View style={tailwind.style('h-14 flex-row items-center gap-1 px-1')}>
        <Pressable
          onPress={() => navigation.dispatch(StackActions.pop())}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={tailwind.style('h-12 w-12 items-center justify-center')}>
          <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={24} />
        </Pressable>
        <Text
          numberOfLines={1}
          style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {deal ? `${deal.display_name} · #${deal.number}` : ''}
        </Text>
      </View>

      {!deal ? (
        <ActivityIndicator style={tailwind.style('mt-10')} />
      ) : (
        <>
          <ScrollView contentContainerStyle={tailwind.style('px-4 pb-6 gap-6')}>
            <View style={tailwind.style('rounded-2xl bg-white px-4 py-1')}>
              <Row label={i18n.t('CHATCLEAN.PIPELINE.VALUE')} value={formatCurrency(deal.value)} />
              <Row
                label={i18n.t('CHATCLEAN.PIPELINE.STATUS')}
                value={i18n.t(`CHATCLEAN.PIPELINE.STATUS_${deal.status.toUpperCase()}`)}
              />
              {deal.contact?.name ? (
                <Row label={i18n.t('CHATCLEAN.PIPELINE.CONTACT')} value={deal.contact.name} />
              ) : null}
              {deal.company ? (
                <Row label={i18n.t('CHATCLEAN.PIPELINE.COMPANY')} value={deal.company.name} />
              ) : null}
              <Row label={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')} value={deal.assignee.name} />
              {deal.expected_close_date ? (
                <Row
                  label={i18n.t('CHATCLEAN.PIPELINE.EXPECTED_CLOSE')}
                  value={formatDate(deal.expected_close_date)}
                />
              ) : null}
              <Row
                label={i18n.t('CHATCLEAN.PIPELINE.CREATED_AT')}
                value={formatSeconds(deal.created_at)}
              />
              {deal.next_activity ? (
                <Row
                  label={i18n.t('CHATCLEAN.PIPELINE.NEXT_ACTIVITY')}
                  value={deal.next_activity.title}
                />
              ) : null}
            </View>

            {deal.notes ? (
              <View style={tailwind.style('gap-2.5')}>
                <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.NOTES')} />
                <Text style={tailwind.style('text-[15px] text-gray-950')}>{deal.notes}</Text>
              </View>
            ) : null}

            {deal.products.length > 0 && (
              <View style={tailwind.style('gap-2.5')}>
                <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.PRODUCTS')} />
                <View style={tailwind.style('rounded-2xl bg-white px-4 py-1')}>
                  {deal.products.map(item => (
                    <Row
                      key={item.id}
                      label={`${item.quantity}× ${item.name}`}
                      value={formatCurrency(item.total)}
                    />
                  ))}
                </View>
              </View>
            )}

            {deal.conversation ? (
              <Pressable
                onPress={() => openConversation(deal.conversation!.display_id)}
                style={tailwind.style('rounded-2xl bg-white p-4 flex-row items-center gap-2')}>
                <Text style={tailwind.style('flex-1 text-[15px] text-gray-950')}>
                  {i18n.t('CHATCLEAN.PIPELINE.OPEN_CONVERSATION', {
                    id: deal.conversation.display_id,
                    inbox: deal.conversation.inbox_name,
                  })}
                </Text>
                <Text
                  style={[tailwind.style('text-[15px] font-inter-580-24'), { color: BRAND_GREEN }]}>
                  ›
                </Text>
              </Pressable>
            ) : null}

            <View style={tailwind.style('gap-2.5')}>
              <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.MOVE_STAGE')} />
              <View style={tailwind.style('flex-row flex-wrap gap-2')}>
                {stages.map(stage => (
                  <Chip
                    key={stage.id}
                    label={stage.name}
                    dotColor={stage.color || DEFAULT_STAGE_COLOR}
                    selected={targetStageId === stage.id}
                    onPress={() => {
                      setTargetStageId(stage.id);
                      setReason('');
                    }}
                  />
                ))}
              </View>
            </View>

            {changed && isClosingStage(target) && (
              <View style={tailwind.style('gap-2.5')}>
                <SectionLabel
                  text={i18n.t(
                    target?.stage_type === 'lost'
                      ? 'CHATCLEAN.PIPELINE.LOSS_REASON'
                      : 'CHATCLEAN.PIPELINE.WIN_REASON',
                  )}
                />
                <View style={tailwind.style('flex-row flex-wrap gap-2')}>
                  {reasons.map(item => (
                    <Chip
                      key={item}
                      label={i18n.t(`CHATCLEAN.PIPELINE.REASONS.${item.toUpperCase()}`)}
                      selected={reason === item}
                      onPress={() => setReason(item)}
                    />
                  ))}
                </View>
              </View>
            )}
          </ScrollView>

          {changed && (
            <View
              style={tailwind.style(
                'px-4 pt-3 border-t border-t-blackA-A3 bg-white',
                `pb-[${Math.max(insets.bottom, 12)}px]`,
              )}>
              <Pressable
                onPress={save}
                disabled={!canSave}
                accessibilityRole="button"
                style={[
                  tailwind.style('h-12 rounded-2xl items-center justify-center'),
                  { backgroundColor: BRAND_GREEN, opacity: canSave ? 1 : 0.5 },
                ]}>
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={tailwind.style('text-[15px] font-inter-580-24 text-white')}>
                    {i18n.t('CHATCLEAN.PIPELINE.MOVE_TO', { stage: target?.name ?? '' })}
                  </Text>
                )}
              </Pressable>
            </View>
          )}
        </>
      )}
    </SafeAreaView>
  );
};

export default DealDetailScreen;
