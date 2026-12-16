import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import { useAppDispatch } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import { brandType, useBrandColors } from '@/theme/brand';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';

import { Chip, SectionLabel } from './components/Chip';
import { PillButton, SheetFooter, SheetHeader } from './components/SheetParts';
import { fetchDeal, fetchPipelines, serverMessage, updateDeal } from './pipelineService';
import type { Deal, Stage } from './pipelineTypes';
import {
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
// ChatClean (CCV2-117): drawn as the Figma "Detalhes da oportunidade" modal.

export type DealDetailParams = { dealId: number };

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => {
  const colors = useBrandColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: colors.outline,
      }}>
      <Text style={[brandType.body14, { color: colors.onSurfaceVariant }]}>{label}</Text>
      {children}
    </View>
  );
};

const RowValue = ({ text }: { text: string }) => {
  const colors = useBrandColors();
  return (
    <Text style={[brandType.body14, { flex: 1, textAlign: 'right', color: colors.onSurface }]}>
      {text}
    </Text>
  );
};

export const DealDetailScreen = () => {
  const colors = useBrandColors();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { dealId } = useRoute<RouteProp<{ DealDetail: DealDetailParams }, 'DealDetail'>>().params;

  const [deal, setDeal] = useState<Deal | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [targetStageId, setTargetStageId] = useState(0);
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const stagesRef = useRef<ScrollView>(null);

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

  const close = () => navigation.dispatch(StackActions.pop());
  const lost = deal?.status === 'lost';
  const statusLabel = deal ? i18n.t(`CHATCLEAN.PIPELINE.STATUS_${deal.status.toUpperCase()}`) : '';

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
        <SheetHeader
          icon="icon35"
          title={deal?.display_name ?? ''}
          titleExtra={deal ? `#${deal.number}` : undefined}
          subtitle={
            deal ? i18n.t(`CHATCLEAN.PIPELINE.DEAL_STATE.${deal.status.toUpperCase()}`) : undefined
          }
          subtitleColor={lost ? colors.lost : colors.primary}
          onClose={close}
        />
      </View>

      {!deal ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
            <View
              style={{
                borderRadius: 16,
                paddingHorizontal: 16,
                backgroundColor: colors.surfaceLow,
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                }}>
                <Text style={[brandType.body14, { color: colors.onSurfaceVariant }]}>
                  {i18n.t('CHATCLEAN.PIPELINE.VALUE')}
                </Text>
                <Text style={[brandType.label16, { color: colors.primary }]}>
                  {formatCurrency(deal.value)}
                </Text>
              </View>
              <Row label={i18n.t('CHATCLEAN.PIPELINE.STATUS')}>
                <View
                  style={{
                    height: 20,
                    paddingHorizontal: 10,
                    borderRadius: 999,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: lost ? colors.errorContainer : colors.primaryContainer,
                  }}>
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: lost ? colors.onErrorContainer : colors.primary,
                    }}
                  />
                  <Text
                    style={[
                      brandType.label12,
                      { color: lost ? colors.onErrorContainer : colors.primary },
                    ]}>
                    {statusLabel}
                  </Text>
                </View>
              </Row>
              {deal.contact?.name ? (
                <Row label={i18n.t('CHATCLEAN.PIPELINE.CONTACT')}>
                  <RowValue text={deal.contact.name} />
                </Row>
              ) : null}
              {deal.company ? (
                <Row label={i18n.t('CHATCLEAN.PIPELINE.COMPANY')}>
                  <RowValue text={deal.company.name} />
                </Row>
              ) : null}
              <Row label={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')}>
                <RowValue text={deal.assignee.name} />
              </Row>
              {deal.expected_close_date ? (
                <Row label={i18n.t('CHATCLEAN.PIPELINE.EXPECTED_CLOSE')}>
                  <RowValue text={formatDate(deal.expected_close_date)} />
                </Row>
              ) : null}
              <Row label={i18n.t('CHATCLEAN.PIPELINE.CREATED_AT')}>
                <RowValue text={formatSeconds(deal.created_at)} />
              </Row>
              {deal.next_activity ? (
                <Row label={i18n.t('CHATCLEAN.PIPELINE.NEXT_ACTIVITY')}>
                  <RowValue text={deal.next_activity.title} />
                </Row>
              ) : null}
            </View>

            {deal.notes ? (
              <View style={{ gap: 8 }}>
                <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.NOTES')} />
                <Text style={[brandType.body14, { color: colors.onSurface }]}>{deal.notes}</Text>
              </View>
            ) : null}

            {deal.products.length > 0 ? (
              <View style={{ gap: 8 }}>
                <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.PRODUCTS')} />
                <View
                  style={{
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 4,
                    backgroundColor: colors.surfaceLow,
                  }}>
                  {deal.products.map((item, index) => (
                    <View
                      key={item.id}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        gap: 16,
                        paddingVertical: 10,
                        borderTopWidth: index > 0 ? 1 : 0,
                        borderTopColor: colors.outline,
                      }}>
                      <Text style={[brandType.body14, { flex: 1, color: colors.onSurfaceVariant }]}>
                        {`${item.quantity}× ${item.name}`}
                      </Text>
                      <Text style={[brandType.label14, { color: colors.onSurface }]}>
                        {formatCurrency(item.total)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={{ gap: 8 }}>
              <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.MOVE_STAGE')} />
              <ScrollView
                ref={stagesRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -20 }}
                contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
                {stages.map(stage => (
                  <View
                    key={stage.id}
                    onLayout={event => {
                      // Bring the deal's current stage into view when the row first draws.
                      if (stage.id === deal.stage_id) {
                        stagesRef.current?.scrollTo({
                          x: Math.max(0, event.nativeEvent.layout.x - 20),
                          animated: false,
                        });
                      }
                    }}>
                    <Chip
                      label={stage.name}
                      dotColor={stage.color || DEFAULT_STAGE_COLOR}
                      selected={targetStageId === stage.id}
                      onPress={() => {
                        setTargetStageId(stage.id);
                        setReason('');
                      }}
                    />
                  </View>
                ))}
              </ScrollView>
            </View>

            {changed && isClosingStage(target) ? (
              <View style={{ gap: 8 }}>
                <SectionLabel
                  text={i18n.t(
                    target?.stage_type === 'lost'
                      ? 'CHATCLEAN.PIPELINE.LOSS_REASON'
                      : 'CHATCLEAN.PIPELINE.WIN_REASON',
                  )}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {reasons.map(item => (
                    <Chip
                      key={item}
                      tone="tonal"
                      label={i18n.t(`CHATCLEAN.PIPELINE.REASONS.${item.toUpperCase()}`)}
                      selected={reason === item}
                      onPress={() => setReason(item)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {deal.conversation ? (
              <View style={{ flexDirection: 'row' }}>
                <PillButton
                  tone="tonal"
                  icon="chat"
                  label={i18n.t('CHATCLEAN.PIPELINE.OPEN_CONVERSATION', {
                    id: deal.conversation.display_id,
                    inbox: deal.conversation.inbox_name,
                  })}
                  onPress={() => openConversation(deal.conversation!.display_id)}
                />
              </View>
            ) : null}
          </ScrollView>

          {changed ? (
            <SheetFooter bottom={insets.bottom}>
              <PillButton
                label={i18n.t('CHATCLEAN.PIPELINE.MOVE_TO', { stage: target?.name ?? '' })}
                onPress={save}
                disabled={!canSave}
                loading={isSaving}
              />
            </SheetFooter>
          ) : null}
        </>
      )}
    </SafeAreaView>
  );
};

export default DealDetailScreen;
