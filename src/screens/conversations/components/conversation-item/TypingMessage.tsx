import React from 'react';
import { Text } from 'react-native';

import { brandType, useBrandColors } from '@/theme/brand';

type TypingMessageProps = {
  typingText: string;
};

// ChatClean (CCV2-117): "digitando..." in the brand green, in place of the preview.
export const TypingMessage = ({ typingText }: TypingMessageProps) => {
  const colors = useBrandColors();
  return (
    <Text numberOfLines={1} style={[brandType.body14, { flex: 1, color: colors.primary }]}>
      {typingText}
    </Text>
  );
};
