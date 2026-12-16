import React, { forwardRef } from 'react';
import { Platform, Pressable, PressableProps, View } from 'react-native';
import Animated, { ZoomIn, ZoomOut, useReducedMotion } from 'react-native-reanimated';

import { BrandIcon, type BrandIconName } from '@/components-next/brand';
import { useBrandColors } from '@/theme/brand';
import i18n from '@/i18n';

const ICON_BUTTON = 36;
const ROUND_BUTTON = 48;
const PILL_MIN_HEIGHT = 50;
// Amber frame and tint of the pill while writing an internal note.
const NOTE_BORDER = 'rgba(217, 119, 6, 0.6)';
// ChatClean (CCV2-125): soft shadow on iOS only. On Android the composer sends and attaches with
// plain views, as the earlier composer did, so nothing native sits over the touch targets.
const SOFT_SHADOW = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  default: {},
});

type ComposerIconButtonProps = PressableProps & {
  icon: BrandIconName;
  color: string;
  label: string;
};

// ChatClean (CCV2-117): 36pt round icon button inside the pill composer.
export const ComposerIconButton = forwardRef<View, ComposerIconButtonProps>(
  ({ icon, color, label, ...props }, ref) => (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      {...props}
      style={({ pressed }) => ({
        width: ICON_BUTTON,
        height: ICON_BUTTON,
        borderRadius: ICON_BUTTON / 2,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: props.disabled ? 0.5 : pressed ? 0.6 : 1,
      })}>
      <BrandIcon name={icon} size={24} color={color} />
    </Pressable>
  ),
);
ComposerIconButton.displayName = 'ComposerIconButton';

type BrandComposerProps = {
  isPrivate: boolean;
  leading: React.ReactNode;
  input: React.ReactNode;
  showLock: boolean;
  onToggleLock: () => void;
  canSend: boolean;
  showMic: boolean;
  onSend: () => void;
  onMic: () => void;
};

// ChatClean (CCV2-117): Figma composer: a pill with attach, AI, the field and the note lock,
// next to a round green button that is the microphone until there is something to send.
export const BrandComposer = ({
  isPrivate,
  leading,
  input,
  showLock,
  onToggleLock,
  canSend,
  showMic,
  onSend,
  onMic,
}: BrandComposerProps) => {
  const colors = useBrandColors();
  const reduceMotion = useReducedMotion();
  const showSend = canSend || !showMic;
  const swap = reduceMotion ? undefined : ZoomIn.duration(160);
  const swapOut = reduceMotion ? undefined : ZoomOut.duration(120);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10 }}>
      <View
        style={{
          flex: 1,
          minHeight: PILL_MIN_HEIGHT,
          paddingVertical: 6,
          paddingHorizontal: 8,
          borderRadius: PILL_MIN_HEIGHT / 2,
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 4,
          borderWidth: 1,
          borderColor: isPrivate ? NOTE_BORDER : colors.outlineStrong,
          backgroundColor: isPrivate ? colors.noteBubble : colors.incomingBubble,
          ...SOFT_SHADOW,
        }}>
        {leading}
        {input}
        {showLock ? (
          <ComposerIconButton
            icon="lock"
            color={isPrivate ? colors.busy : colors.onSurfaceVariant}
            label={i18n.t('CHATCLEAN.CHAT.NOTE')}
            accessibilityState={{ selected: isPrivate }}
            accessibilityHint={i18n.t('CONVERSATION.PRIVATE_MSG_INPUT')}
            onPress={onToggleLock}
          />
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={i18n.t(showSend ? 'CHATCLEAN.CHAT.SEND' : 'CHATCLEAN.CHAT.RECORD')}
        disabled={showSend && !canSend}
        hitSlop={4}
        onPress={showSend ? onSend : onMic}
        style={({ pressed }) => ({
          width: ROUND_BUTTON,
          height: ROUND_BUTTON,
          marginBottom: 1,
          borderRadius: ROUND_BUTTON / 2,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: showSend && !canSend ? 0.5 : pressed ? 0.8 : 1,
          backgroundColor: isPrivate ? colors.busy : colors.primary,
          ...SOFT_SHADOW,
        })}>
        <Animated.View key={showSend ? 'send' : 'mic'} entering={swap} exiting={swapOut}>
          <BrandIcon name={showSend ? 'send' : 'micFilled'} size={22} color={colors.onPrimary} />
        </Animated.View>
      </Pressable>
    </View>
  );
};
