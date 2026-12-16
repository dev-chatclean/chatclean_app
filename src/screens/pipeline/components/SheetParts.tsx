import React, { type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

import { BrandIcon, BrandIconButton, type BrandIconName } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import i18n from '@/i18n';

// ChatClean (CCV2-117): pieces shared by the Figma modals (opportunity details, new
// opportunity, filters and new conversation): header, form fields, search pill and buttons.

const ICON_SIZE = 40;
const GLYPH_SIZE = 24;

export const SheetHeader = ({
  icon,
  twoTone = true,
  title,
  titleExtra,
  subtitle,
  subtitleColor,
  onClose,
  closeDisabled,
}: {
  icon: BrandIconName;
  // Two-tone icons draw their own circle; the others get a light green one.
  twoTone?: boolean;
  title: string;
  titleExtra?: string;
  subtitle?: string;
  subtitleColor?: string;
  onClose: () => void;
  closeDisabled?: boolean;
}) => {
  const colors = useBrandColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingBottom: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.outline,
      }}>
      <View
        style={{
          width: ICON_SIZE,
          height: ICON_SIZE,
          borderRadius: ICON_SIZE / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: twoTone ? 'transparent' : colors.primaryContainer,
        }}>
        <BrandIcon
          name={icon}
          size={twoTone ? ICON_SIZE : GLYPH_SIZE}
          color={colors.primary}
          background={colors.primaryContainer}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text
            numberOfLines={1}
            accessibilityRole="header"
            style={[brandType.title18, { color: colors.onSurface, flexShrink: 1 }]}>
            {title}
          </Text>
          {titleExtra ? (
            <Text style={[brandType.mono12, { color: colors.onSurfaceVariant }]}>{titleExtra}</Text>
          ) : null}
        </View>
        {subtitle ? (
          <Text style={[brandType.body12, { color: subtitleColor ?? colors.onSurfaceVariant }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {closeDisabled ? null : (
        <BrandIconButton
          icon="close"
          size={GLYPH_SIZE}
          label={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          onPress={onClose}
        />
      )}
    </View>
  );
};

// Inputs of the Figma forms: light surface, solid outline, 12pt corners.
export const useFieldStyles = () => {
  const colors = useBrandColors();
  const box = {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
  };
  const text = {
    fontFamily: brandType.body14.fontFamily,
    fontSize: brandType.body14.fontSize,
    color: colors.onSurface,
  };
  return {
    box,
    input: { ...box, ...text, height: 42 },
    multiline: { ...box, ...text, minHeight: 84, paddingTop: 10, paddingBottom: 10 },
    placeholder: colors.onSurfaceVariant,
  };
};

export const SearchPill = ({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel?: string;
}) => {
  const colors = useBrandColors();
  return (
    <View
      style={{
        height: 40,
        borderRadius: 999,
        paddingHorizontal: 16,
        gap: 8,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surfaceContainer,
      }}>
      <BrandIcon name="search" size={18} color={colors.onSurfaceVariant} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        style={{
          flex: 1,
          height: 40,
          padding: 0,
          fontFamily: brandType.body14.fontFamily,
          fontSize: brandType.body14.fontSize,
          color: colors.onSurface,
        }}
      />
    </View>
  );
};

export const PillButton = ({
  label,
  onPress,
  icon,
  tone = 'primary',
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  icon?: BrandIconName;
  tone?: 'primary' | 'tonal' | 'outline';
  disabled?: boolean;
  loading?: boolean;
}) => {
  const colors = useBrandColors();
  const background =
    tone === 'primary'
      ? colors.primary
      : tone === 'tonal'
        ? colors.primaryContainer
        : 'transparent';
  const ink =
    tone === 'primary' ? colors.onPrimary : tone === 'tonal' ? colors.primary : colors.onSurface;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={({ pressed }) => ({
        flex: 1,
        height: tone === 'tonal' ? 38 : 42,
        borderRadius: 999,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: background,
        borderWidth: tone === 'outline' ? 1 : 0,
        borderColor: colors.outlineVariant,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
      })}>
      {loading ? (
        <ActivityIndicator color={ink} />
      ) : (
        <>
          {icon ? <BrandIcon name={icon} size={18} color={ink} /> : null}
          <Text numberOfLines={1} style={[brandType.label14, { color: ink }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
};

export const SheetFooter = ({ children, bottom }: { children: ReactNode; bottom: number }) => {
  const colors = useBrandColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: Math.max(bottom, 12),
        backgroundColor: colors.background,
        borderTopWidth: 1,
        borderTopColor: colors.outline,
      }}>
      {children}
    </View>
  );
};
