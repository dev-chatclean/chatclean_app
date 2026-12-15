import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

import { formatDate, parseDateValue, toDateValue } from '../pipelineUtils';

// A date button: Android opens the system dialog, iOS shows the inline calendar below it.
export const DateField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
}) => {
  const tailwind = useTailwind();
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
    <View style={tailwind.style('flex-1 gap-2')}>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={tailwind.style(
          'h-12 px-3.5 rounded-xl border border-gray-300 bg-white flex-row items-center justify-between',
        )}>
        <Text
          numberOfLines={1}
          style={tailwind.style(
            'text-[15px] font-inter-420-20',
            value ? 'text-gray-950' : 'text-gray-700',
          )}>
          {value ? formatDate(value) : label}
        </Text>
        {value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={8}>
            <Text style={tailwind.style('text-[13px] text-gray-700')}>
              {i18n.t('CHATCLEAN.PIPELINE.CLEAR_DATE')}
            </Text>
          </Pressable>
        ) : null}
      </Pressable>
      {isOpen && Platform.OS === 'ios' && (
        <DateTimePicker
          value={date || new Date()}
          mode="date"
          display="inline"
          locale="pt-BR"
          themeVariant={tailwind.isDark ? 'dark' : 'light'}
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
