import React from 'react';
import { Text, View } from 'react-native';

import { unixTimestampToReadableTime } from '@/utils/dateTimeUtils';
import { expandTabs } from '@/utils/expandTabs';
import { brandType, useBrandColors } from '@/theme/brand';

type ActivityBubbleProps = {
  text: string;
  timeStamp: number;
};

// ChatClean (CCV2-117): system notices ("Atribuído a ... · 11:50") as a centred rounded pill.
export const ActivityBubble = (props: ActivityBubbleProps) => {
  const colors = useBrandColors();
  const { text, timeStamp } = props;
  return (
    <View style={{ alignItems: 'center', paddingVertical: 4, paddingHorizontal: 16 }}>
      <View
        style={{
          paddingVertical: 6,
          paddingHorizontal: 12,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.outline,
          backgroundColor: colors.surfaceContainer,
        }}>
        <Text style={[brandType.label11, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>
          {expandTabs(text || '')} · {unixTimestampToReadableTime(timeStamp)}
        </Text>
      </View>
    </View>
  );
};
