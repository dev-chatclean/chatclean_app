import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { BrandIcon, type BrandIconName } from '@/components-next/brand';
import { BRAND_ICON_XML, ICON_BG } from '@/components-next/brand/brandIcons';
import { brandType, useBrandColors } from '@/theme/brand';

import { BrandSwitch } from './BrandSwitch';

const ICON_CIRCLE = 36;
const GLYPH_SIZE = 20;

type IconCircleProps = { icon: BrandIconName | React.ReactElement };

// ChatClean (CCV2-117): two-tone 36pt icon of the settings rows. Figma icons that already
// draw their own circle use it; any other glyph is placed on the same green circle.
export const SettingsIconCircle = ({ icon }: IconCircleProps) => {
  const colors = useBrandColors();
  if (typeof icon === 'string' && BRAND_ICON_XML[icon].includes(ICON_BG)) {
    return (
      <BrandIcon
        name={icon}
        size={ICON_CIRCLE}
        color={colors.primary}
        background={colors.primaryContainer}
      />
    );
  }
  return (
    <View
      style={{
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primaryContainer,
      }}>
      {typeof icon === 'string' ? (
        <BrandIcon name={icon} size={GLYPH_SIZE} color={colors.primary} />
      ) : (
        <View style={{ width: GLYPH_SIZE, height: GLYPH_SIZE }}>{icon}</View>
      )}
    </View>
  );
};

type SettingsSectionProps = {
  title: string;
  children: React.ReactNode;
};

// Green section title over a rounded card that groups the rows, split by hairlines.
export const SettingsSection = ({ title, children }: SettingsSectionProps) => {
  const colors = useBrandColors();
  const rows = React.Children.toArray(children).filter(React.isValidElement);
  if (!rows.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text
        accessibilityRole="header"
        style={[brandType.label12, { color: colors.primary, paddingHorizontal: 4 }]}>
        {title}
      </Text>
      <View style={{ backgroundColor: colors.surfaceLow, borderRadius: 16, overflow: 'hidden' }}>
        {rows.map((row, index) => (
          <View
            key={row.key ?? index}
            style={index ? { borderTopWidth: 1, borderTopColor: colors.outline } : undefined}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
};

type SettingsRowProps = {
  icon: BrandIconName | React.ReactElement;
  title: string;
  subtitle?: string;
  accentSubtitle?: boolean;
  onPress?: () => void;
  selected?: boolean;
  inactive?: boolean;
  toggle?: { value: boolean; locked?: boolean };
};

export const SettingsRow = ({
  icon,
  title,
  subtitle,
  accentSubtitle,
  onPress,
  selected,
  inactive,
  toggle,
}: SettingsRowProps) => {
  const colors = useBrandColors();
  const isDisabled = inactive || toggle?.locked;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole={toggle ? undefined : 'button'}
      accessibilityState={{ disabled: isDisabled, selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
        opacity: inactive ? 0.4 : 1,
        backgroundColor: pressed || selected ? colors.pressed : 'transparent',
      })}>
      <SettingsIconCircle icon={icon} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[brandType.body16, { color: colors.onSurface }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[
              brandType.body12,
              { color: accentSubtitle ? colors.primary : colors.onSurfaceVariant },
            ]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {toggle ? (
        <BrandSwitch
          value={toggle.value}
          disabled={isDisabled}
          onValueChange={() => onPress?.()}
          accessibilityLabel={title}
        />
      ) : onPress ? (
        <BrandIcon name="chevronRight" size={20} color={colors.onSurfaceVariant} />
      ) : null}
    </Pressable>
  );
};
