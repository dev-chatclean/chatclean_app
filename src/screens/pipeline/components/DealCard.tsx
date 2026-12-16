import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { BrandIcon, PressableScale, type BrandIconName } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import { formatRelativeTime, formatTimeToShortForm } from '@/utils/dateTimeUtils';
import i18n from '@/i18n';

import type { Deal } from '../pipelineTypes';
import { formatCurrency, formatDate } from '../pipelineUtils';

// ChatClean (CCV2-117): opportunity card of the Figma kanban — title and number, value,
// people, and a footer with "Abrir chat" and how long the deal has been in its stage.

const Line = ({ icon, text }: { icon: BrandIconName; text: string }) => {
  const colors = useBrandColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <BrandIcon name={icon} size={15} color={colors.onSurfaceVariant} />
      <Text
        numberOfLines={1}
        style={[brandType.body12, { flex: 1, color: colors.onSurfaceVariant }]}>
        {text}
      </Text>
    </View>
  );
};

export const DealCard = ({
  deal,
  showValue,
  onPress,
  onOpenChat,
}: {
  deal: Deal;
  showValue: boolean;
  onPress: () => void;
  onOpenChat: (conversationId: number) => void;
}) => {
  const colors = useBrandColors();
  const closed = deal.status !== 'open';
  const lost = deal.status === 'lost';
  const contactName = deal.contact?.name;
  const statusLabel = i18n.t(`CHATCLEAN.PIPELINE.STATUS_${deal.status.toUpperCase()}`);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={i18n.t('CHATCLEAN.PIPELINE.SEE_DETAILS')}
      style={{
        borderRadius: 16,
        padding: 14,
        gap: 4,
        backgroundColor: colors.surfaceContainer,
        borderWidth: 1,
        borderColor: colors.outline,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text numberOfLines={1} style={[brandType.label14, { flex: 1, color: colors.onSurface }]}>
          {deal.display_name}
        </Text>
        <Text style={[brandType.mono12, { color: colors.onSurfaceVariant }]}>#{deal.number}</Text>
      </View>

      {showValue || closed ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {showValue ? (
            <Text style={[brandType.label16, { flex: 1, color: colors.primary }]}>
              {formatCurrency(deal.value)}
            </Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {closed ? (
            <View
              style={{
                height: 18,
                paddingHorizontal: 8,
                borderRadius: 999,
                justifyContent: 'center',
                backgroundColor: lost ? colors.errorContainer : colors.primaryContainer,
              }}>
              <Text
                style={[
                  brandType.label11,
                  { color: lost ? colors.onErrorContainer : colors.primary },
                ]}>
                {statusLabel}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: 4, paddingTop: 4, paddingBottom: 6 }}>
        {contactName && contactName !== deal.display_name ? (
          <Line icon="contacts" text={contactName} />
        ) : null}
        <Line icon="clock" text={deal.assignee.name} />
        {deal.expected_close_date ? (
          <Line icon="calendar" text={formatDate(deal.expected_close_date)} />
        ) : null}
        {deal.next_activity ? <Line icon="icon4" text={deal.next_activity.title} /> : null}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: colors.outline,
        }}>
        {deal.conversation ? (
          <Pressable
            onPress={() => onOpenChat(deal.conversation!.display_id)}
            hitSlop={8}
            accessibilityRole="link"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={[brandType.label12, { color: colors.primary }]}>
              {i18n.t('CHATCLEAN.PIPELINE.OPEN_CHAT')}
            </Text>
            <BrandIcon name="arrowForward" size={15} color={colors.primary} />
          </Pressable>
        ) : (
          <View />
        )}
        <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
          {formatTimeToShortForm(formatRelativeTime(deal.stage_entered_at))}
        </Text>
      </View>
    </PressableScale>
  );
};
