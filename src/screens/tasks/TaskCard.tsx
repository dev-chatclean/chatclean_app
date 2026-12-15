import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

import type { Task } from './taskTypes';
import { PRIORITY_COLORS, STATUS_COLORS, formatTaskTime, isOverdue, taskDate } from './taskUtils';

export const TaskCard = ({
  task,
  showDate,
  onPress,
  onToggleDone,
}: {
  task: Task;
  showDate?: boolean;
  onPress: () => void;
  onToggleDone: () => void;
}) => {
  const tailwind = useTailwind();
  const done = task.status === 'done';
  const overdue = isOverdue(task);
  const when = [
    showDate
      ? taskDate(task).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
      : null,
    formatTaskTime(task) ?? i18n.t('CHATCLEAN.TASKS.ALL_DAY'),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={tailwind.style('flex-row gap-3 p-3.5 rounded-2xl bg-white border border-gray-200')}>
      <Pressable
        onPress={onToggleDone}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={i18n.t('CHATCLEAN.TASKS.MARK_DONE')}
        style={[
          tailwind.style('h-6 w-6 mt-0.5 rounded-full border-2 items-center justify-center'),
          done
            ? { backgroundColor: STATUS_COLORS.done, borderColor: STATUS_COLORS.done }
            : { borderColor: PRIORITY_COLORS[task.priority] },
        ]}>
        {done && <Text style={tailwind.style('text-[12px] font-inter-580-24 text-white')}>✓</Text>}
      </Pressable>
      <View style={tailwind.style('flex-1 gap-1')}>
        <Text
          numberOfLines={2}
          style={tailwind.style(
            'text-[15px] font-inter-580-24',
            done ? 'text-gray-700 line-through' : 'text-gray-950',
          )}>
          {task.title}
        </Text>
        <View style={tailwind.style('flex-row flex-wrap items-center gap-x-2 gap-y-1')}>
          <Text style={tailwind.style('text-[13px]', overdue ? 'text-ruby-900' : 'text-gray-700')}>
            {overdue ? `${i18n.t('CHATCLEAN.TASKS.OVERDUE')} · ${when}` : when}
          </Text>
          <Text style={tailwind.style('text-[13px] text-gray-700')}>
            · {i18n.t(`CHATCLEAN.TASKS.TYPES.${task.task_type.toUpperCase()}`)}
          </Text>
          <View
            style={[
              tailwind.style('px-1.5 py-0.5 rounded-md'),
              { backgroundColor: `${PRIORITY_COLORS[task.priority]}26` },
            ]}>
            <Text
              style={[
                tailwind.style('text-[11px] font-inter-580-24'),
                { color: PRIORITY_COLORS[task.priority] },
              ]}>
              {i18n.t(`CHATCLEAN.TASKS.PRIORITIES.${task.priority.toUpperCase()}`)}
            </Text>
          </View>
        </View>
        {task.contact?.name || task.user ? (
          <Text numberOfLines={1} style={tailwind.style('text-[12px] text-gray-700')}>
            {[task.contact?.name, task.user.name].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
};
