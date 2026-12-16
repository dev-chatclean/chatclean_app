import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { BrandIcon } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import { useAppAppearance } from '@/theme/appearance';
import i18n from '@/i18n';

import { formatDate, parseDateValue, toDateValue } from '../pipelineUtils';
import { useFieldStyles } from './SheetParts';

// A date button: Android opens the system dialog, iOS shows the inline calendar below it.
// ChatClean (CCV2-117): drawn as the Figma "Fechamento" field, with the calendar icon.
export const DateField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
}) => {
  const colors = useBrandColors();
  const fields = useFieldStyles();
  const appearance = useAppAppearance();
  const [isOpen, setIsOpen] = useState(false);
  const date = parseDateValue(value);

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date || new Date(),
        mode: 'date',
        onChange: (event, picked) => {
          if (event.type === 'set' && picked) onChange(toDateValue(picked));
        },
      });
      return;
    }
    setIsOpen(current => !current);
  };

  return (
    <View style={{ flex: 1, gap: 8 }}>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          fields.box,
          {
            height: 42,
            paddingHorizontal: 12,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          },
        ]}>
        <Text
          numberOfLines={1}
          style={[
            brandType.body14,
            { flexShrink: 1, color: value ? colors.onSurface : colors.onSurfaceVariant },
          ]}>
          {value ? formatDate(value) : label}
        </Text>
        {value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={8} accessibilityRole="button">
            <Text style={[brandType.label12, { color: colors.primary }]}>
              {i18n.t('CHATCLEAN.PIPELINE.CLEAR_DATE')}
            </Text>
          </Pressable>
        ) : (
          <BrandIcon name="calendar" size={18} color={colors.onSurfaceVariant} />
        )}
      </Pressable>
      {isOpen && Platform.OS === 'ios' && (
        <DateTimePicker
          value={date || new Date()}
          mode="date"
          display="inline"
          locale="pt-BR"
          accentColor={colors.primary}
          themeVariant={appearance === 'dark' ? 'dark' : 'light'}
          onChange={(event, picked) => {
            if (event.type === 'set' && picked) {
              onChange(toDateValue(picked));
              setIsOpen(false);
            }
          }}
        />
      )}
    </View>
  );
};
