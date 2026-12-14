import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { Icon } from '@/components-next';
import { CloseIcon } from '@/svg-icons';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccount, selectUserId } from '@/store/auth/authSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';
import { Chip, SectionLabel } from '@/screens/pipeline/components/Chip';
import { fetchAccountUsers, type ChatUser } from '@/screens/internal-chat/internalChatService';

import { createTask, deleteTask, updateTask } from './taskService';
import type { Task, TaskInput } from './taskTypes';
import {
  DURATIONS,
  PRIORITIES,
  PRIORITY_COLORS,
  RECURRENCES,
  REMINDERS,
  STATUSES,
  TASK_TYPES,
} from './taskUtils';

// ChatClean (CCV2-121): create or edit a task — type, title, date and time or all day, duration,
// priority, repetition, reminder and, when editing, its status.

export type TaskFormParams = { task: Task | null };

const BRAND_GREEN = '#237A3E';
const DEFAULT_REMINDER = 15;

const nextFullHour = () => {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return date;
};

const reminderLabel = (minutes: number | null) =>
  minutes === null
    ? i18n.t('CHATCLEAN.TASKS.REMINDER_NONE')
    : minutes >= 1440
      ? i18n.t('CHATCLEAN.TASKS.REMINDER_DAYS', { count: minutes / 1440 })
      : minutes >= 60
        ? i18n.t('CHATCLEAN.TASKS.REMINDER_HOURS', { count: minutes / 60 })
        : i18n.t('CHATCLEAN.TASKS.REMINDER_MINUTES', { count: minutes });

export const TaskFormScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const editing =
    useRoute<RouteProp<{ TaskForm: TaskFormParams }, 'TaskForm'>>().params?.task ?? null;
  const userId = useAppSelector(selectUserId);
  const isAdmin = useAppSelector(selectCurrentUserAccount)?.role === 'administrator';

  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [taskType, setTaskType] = useState<TaskInput['task_type']>(editing?.task_type ?? 'call');
  const [priority, setPriority] = useState<TaskInput['priority']>(editing?.priority ?? 'medium');
  const [status, setStatus] = useState<TaskInput['status']>(editing?.status ?? 'pending');
  const [recurrence, setRecurrence] = useState<TaskInput['recurrence']>(
    editing?.recurrence ?? 'never',
  );
  const [dueAt, setDueAt] = useState(() =>
    editing ? new Date(editing.due_at * 1000) : nextFullHour(),
  );
  const [allDay, setAllDay] = useState(editing?.all_day ?? false);
  const [duration, setDuration] = useState<number | null>(editing ? editing.duration_minutes : 30);
  const [reminder, setReminder] = useState<number | null>(
    editing ? editing.remind_before_minutes : DEFAULT_REMINDER,
  );
  const [assigneeId, setAssigneeId] = useState(editing?.user.id ?? userId ?? 0);
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    fetchAccountUsers()
      .then(setUsers)
      .catch(() => setUsers([]));
  }, [isAdmin]);

  const pickAndroid = (mode: 'date' | 'time') =>
    DateTimePickerAndroid.open({
      value: dueAt,
      mode,
      is24Hour: true,
      onChange: (event, picked) => {
        if (event.type === 'set' && picked) setDueAt(picked);
      },
    });

  const canSave = !!title.trim() && !isSaving;
  const close = () => navigation.dispatch(StackActions.pop());

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    const due = new Date(dueAt);
    if (allDay) due.setHours(0, 0, 0, 0);
    const input: TaskInput = {
      title: title.trim(),
      description: description.trim(),
      task_type: taskType,
      priority,
      status,
      recurrence,
      due_at: due.toISOString(),
      all_day: allDay,
      duration_minutes: allDay ? null : duration,
      remind_before_minutes: reminder,
      user_id: assigneeId,
    };
    try {
      if (editing) {
        await updateTask(editing.id, input);
      } else {
        await createTask(input);
      }
      showToast({ message: i18n.t(editing ? 'CHATCLEAN.TASKS.SAVED' : 'CHATCLEAN.TASKS.CREATED') });
      close();
    } catch {
      setIsSaving(false);
    }
  };

  const remove = () =>
    editing &&
    Alert.alert(i18n.t('CHATCLEAN.TASKS.DELETE_TITLE'), editing.title, [
      { text: i18n.t('CHATCLEAN.NEW_CONVERSATION.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('CHATCLEAN.TASKS.DELETE'),
        style: 'destructive',
        onPress: async () => {
          await deleteTask(editing.id).catch(() => undefined);
          close();
        },
      },
    ]);

  const inputStyle = tailwind.style(
    'h-12 px-3.5 rounded-xl border border-gray-300 bg-white',
    'text-[16px] font-inter-420-20 text-gray-950',
  );

  const chipRow = <T extends string | number | null>(
    values: readonly T[],
    selected: T,
    onSelect: (value: T) => void,
    label: (value: T) => string,
    dotColor?: (value: T) => string,
  ) => (
    <View style={tailwind.style('flex-row flex-wrap gap-2')}>
      {values.map(value => (
        <Chip
          key={String(value)}
          label={label(value)}
          selected={selected === value}
          dotColor={dotColor?.(value)}
          onPress={() => onSelect(value)}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <View style={tailwind.style('h-14 flex-row items-center gap-1 px-1')}>
        <Pressable
          onPress={close}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={tailwind.style('h-12 w-12 items-center justify-center')}>
          <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={24} />
        </Pressable>
        <Text style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {i18n.t(editing ? 'CHATCLEAN.TASKS.EDIT' : 'CHATCLEAN.TASKS.NEW_TITLE')}
        </Text>
        {editing && (
          <Pressable onPress={remove} hitSlop={8} style={tailwind.style('px-3')}>
            <Text style={tailwind.style('text-[15px] text-ruby-900')}>
              {i18n.t('CHATCLEAN.TASKS.DELETE')}
            </Text>
          </Pressable>
        )}
      </View>

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={tailwind.style('px-4 pt-1 pb-6 gap-6')}>
        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.TASKS.TYPE')} />
          {chipRow(TASK_TYPES, taskType, setTaskType, value =>
            i18n.t(`CHATCLEAN.TASKS.TYPES.${value.toUpperCase()}`),
          )}
        </View>

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.TASKS.TASK_TITLE')} />
          <TextInput
            value={title}
            onChangeText={setTitle}
            maxLength={120}
            placeholder={i18n.t('CHATCLEAN.TASKS.TITLE_PLACEHOLDER')}
            placeholderTextColor={tailwind.color('text-gray-700')}
            style={inputStyle}
          />
        </View>

        <View style={tailwind.style('gap-2.5')}>
          <View style={tailwind.style('flex-row items-center justify-between')}>
            <SectionLabel text={i18n.t('CHATCLEAN.TASKS.WHEN')} />
            <View style={tailwind.style('flex-row items-center gap-2')}>
              <Text style={tailwind.style('text-[14px] text-gray-900')}>
                {i18n.t('CHATCLEAN.TASKS.ALL_DAY')}
              </Text>
              <Switch
                value={allDay}
                onValueChange={setAllDay}
                trackColor={{
                  true: BRAND_GREEN,
                  false: tailwind.color('bg-gray-400') ?? undefined,
                }}
              />
            </View>
          </View>
          {Platform.OS === 'ios' ? (
            <View style={tailwind.style('flex-row')}>
              <DateTimePicker
                value={dueAt}
                mode={allDay ? 'date' : 'datetime'}
                display="compact"
                locale="pt-BR"
                themeVariant={tailwind.isDark ? 'dark' : 'light'}
                onChange={(event, picked) => picked && setDueAt(picked)}
              />
            </View>
          ) : (
            <View style={tailwind.style('flex-row gap-2')}>
              <Pressable
                onPress={() => pickAndroid('date')}
                style={[inputStyle, tailwind.style('flex-1 justify-center')]}>
                <Text style={tailwind.style('text-[16px] text-gray-950')}>
                  {dueAt.toLocaleDateString('pt-BR')}
                </Text>
              </Pressable>
              {!allDay && (
                <Pressable
                  onPress={() => pickAndroid('time')}
                  style={[inputStyle, tailwind.style('w-28 justify-center')]}>
                  <Text style={tailwind.style('text-[16px] text-gray-950')}>
                    {dueAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {!allDay && (
          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.TASKS.DURATION')} />
            {chipRow(
              DURATIONS as readonly number[],
              duration ?? 0,
              value => setDuration(value),
              value =>
                value >= 60
                  ? i18n.t('CHATCLEAN.TASKS.HOURS', { count: value / 60 })
                  : i18n.t('CHATCLEAN.TASKS.MINUTES', { count: value }),
            )}
          </View>
        )}

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.TASKS.PRIORITY')} />
          {chipRow(
            PRIORITIES,
            priority,
            setPriority,
            value => i18n.t(`CHATCLEAN.TASKS.PRIORITIES.${value.toUpperCase()}`),
            value => PRIORITY_COLORS[value],
          )}
        </View>

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.TASKS.REMINDER')} />
          {chipRow(REMINDERS as readonly (number | null)[], reminder, setReminder, reminderLabel)}
        </View>

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.TASKS.RECURRENCE')} />
          {chipRow(RECURRENCES, recurrence, setRecurrence, value =>
            i18n.t(`CHATCLEAN.TASKS.RECURRENCES.${value.toUpperCase()}`),
          )}
        </View>

        {editing && (
          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.TASKS.STATUS')} />
            {chipRow(STATUSES, status, setStatus, value =>
              i18n.t(`CHATCLEAN.TASKS.STATUSES.${value.toUpperCase()}`),
            )}
          </View>
        )}

        {isAdmin && users.length > 1 && (
          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')} />
            {chipRow(
              users.map(user => user.id),
              assigneeId,
              setAssigneeId,
              value => users.find(user => user.id === value)?.name ?? '',
            )}
          </View>
        )}

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.NOTES')} />
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
            placeholder={i18n.t('CHATCLEAN.TASKS.DESCRIPTION_PLACEHOLDER')}
            placeholderTextColor={tailwind.color('text-gray-700')}
            style={tailwind.style(
              'min-h-[96px] px-3.5 py-3 rounded-xl border border-gray-300 bg-white',
              'text-[16px] font-inter-420-20 text-gray-950',
            )}
          />
        </View>
      </KeyboardAwareScrollView>

      <View
        style={tailwind.style(
          'px-4 pt-3 border-t border-t-blackA-A3 bg-white',
          `pb-[${Math.max(insets.bottom, 12)}px]`,
        )}>
        <Pressable
          onPress={save}
          disabled={!canSave}
          accessibilityRole="button"
          style={[
            tailwind.style('h-12 rounded-2xl items-center justify-center'),
            { backgroundColor: BRAND_GREEN, opacity: canSave ? 1 : 0.5 },
          ]}>
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={tailwind.style('text-[15px] font-inter-580-24 text-white')}>
              {i18n.t(editing ? 'CHATCLEAN.TASKS.SAVE' : 'CHATCLEAN.TASKS.CREATE')}
            </Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default TaskFormScreen;
