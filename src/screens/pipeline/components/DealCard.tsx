import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

import type { Deal } from '../pipelineTypes';
import { BRAND_GREEN, formatCurrency, formatDate } from '../pipelineUtils';

const STATUS_STYLE = {
  won: 'bg-teal-100 text-teal-900',
  lost: 'bg-ruby-100 text-ruby-900',
} as const;

const Line = ({ label, value }: { label: string; value: string }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('flex-row gap-1')}>
      <Text style={tailwind.style('text-[13px] text-gray-700')}>{label}</Text>
      <Text numberOfLines={1} style={tailwind.style('flex-1 text-[13px] text-gray-950')}>
        {value}
      </Text>
    </View>
  );
};

export const DealCard = ({
  deal,
  showValue,
  onPress,
}: {
  deal: Deal;
  showValue: boolean;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  const closed = deal.status !== 'open';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={tailwind.style('rounded-2xl p-3.5 gap-2 bg-white border border-gray-200')}>
      <View style={tailwind.style('flex-row items-start gap-2')}>
        <Text
          numberOfLines={2}
          style={tailwind.style('flex-1 text-[15px] font-inter-580-24 text-gray-950')}>
          {deal.display_name}
        </Text>
        <Text style={tailwind.style('text-[12px] text-gray-700')}>#{deal.number}</Text>
      </View>

      {closed && (
        <Text
          style={tailwind.style(
            'self-start px-2 py-0.5 rounded-md text-[12px] font-inter-580-24 overflow-hidden',
            STATUS_STYLE[deal.status as 'won' | 'lost'],
          )}>
          {i18n.t(`CHATCLEAN.PIPELINE.STATUS_${deal.status.toUpperCase()}`)}
        </Text>
      )}

      {showValue && (
        <Text style={[tailwind.style('text-[16px] font-inter-580-24'), { color: BRAND_GREEN }]}>
          {formatCurrency(deal.value)}
        </Text>
      )}

      <View style={tailwind.style('gap-1')}>
        {deal.contact?.name ? (
          <Line label={i18n.t('CHATCLEAN.PIPELINE.CONTACT')} value={deal.contact.name} />
        ) : null}
        <Line label={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')} value={deal.assignee.name} />
        {deal.expected_close_date ? (
          <Line
            label={i18n.t('CHATCLEAN.PIPELINE.EXPECTED_CLOSE')}
            value={formatDate(deal.expected_close_date)}
          />
        ) : null}
        {deal.next_activity ? (
          <Line
            label={i18n.t('CHATCLEAN.PIPELINE.NEXT_ACTIVITY')}
            value={deal.next_activity.title}
          />
        ) : null}
      </View>

      <Text style={[tailwind.style('text-[13px] font-inter-580-24'), { color: BRAND_GREEN }]}>
        {i18n.t('CHATCLEAN.PIPELINE.SEE_DETAILS')}
      </Text>
    </Pressable>
  );
};
