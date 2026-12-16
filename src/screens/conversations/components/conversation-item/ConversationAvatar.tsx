import React, { memo } from 'react';
import { ImageURISource, Text, View } from 'react-native';
import { isEqual } from 'lodash';

import { Avatar, getInitials } from '@/components-next/common';
import { AvailabilityStatus } from '@/types';
import { brandType, useBrandColors } from '@/theme/brand';

type ConversationAvatarProps = {
  src: ImageURISource;
  name: string;
  status?: AvailabilityStatus;
  // Unread rows tint the initials green, as in the Figma list.
  highlighted?: boolean;
};

const SIZE = 48;
const DOT = 12;

const checkIfPropsAreSame = (prev: ConversationAvatarProps, next: ConversationAvatarProps) =>
  isEqual(prev, next);

// ChatClean (CCV2-117): 48pt round avatar with initials on a soft tone and a green online dot.
export const ConversationAvatar = memo((props: ConversationAvatarProps) => {
  const { src, name, status, highlighted = false } = props;
  const colors = useBrandColors();
  const dotColor =
    status === 'online' || status === 'typing'
      ? colors.primary
      : status === 'busy'
        ? colors.busy
        : null;

  return (
    <View style={{ width: SIZE, height: SIZE }}>
      <Avatar
        size="3xl"
        name={name}
        src={src?.uri ? src : undefined}
        style={{ backgroundColor: highlighted ? colors.primaryContainer : colors.surfaceHigh }}
        fallback={
          <Text
            numberOfLines={1}
            allowFontScaling={false}
            style={[
              brandType.label16,
              { color: highlighted ? colors.primary : colors.onSurface, textAlign: 'center' },
            ]}>
            {getInitials(name) ?? ''}
          </Text>
        }
      />
      {dotColor ? (
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: DOT,
            height: DOT,
            borderRadius: DOT / 2,
            borderWidth: 2,
            borderColor: colors.background,
            backgroundColor: dotColor,
          }}
        />
      ) : null}
    </View>
  );
}, checkIfPropsAreSame);

ConversationAvatar.displayName = 'ConversationAvatar';
