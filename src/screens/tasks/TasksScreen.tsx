import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';

import { Icon } from '@/components-next';
import { AddIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';
import { Chip } from '@/screens/pipeline/components/Chip';

import { TaskCard } from './TaskCard';
import { fetchTasks, updateTask } from './taskService';
import type { Task, TaskPriority, TaskStatus } from './taskTypes';
import {
  PRIORITIES,
  STATUSES,
  STATUS_COLORS,
  addDays,
  dayKey,
  isOverdue,
  sameDay,
  startOfDay,
  taskDate,
} from './taskUtils';

// ChatClean (CCV2-121): the agent's tasks as a list (overdue, today, next days), a kanban by
// status and a month calendar.

const BRAND_GREEN = '#237A3E';
const VIEWS = ['list', 'kanban', 'calendar'] as const;
type View_ = (typeof VIEWS)[number];
const LIST_PAST_DAYS = 30;
const LIST_NEXT_DAYS = 90;
const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const monthRange = (month: Date) => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = addDays(first, -first.getDay());
  return { first, gridStart, gridEnd: addDays(gridStart, 42) };
};

// "dezembro de 2026" → "Dezembro de 2026" (capitalize would also turn "de" into "De").
const monthTitle = (date: Date) => {
  const text = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const TasksScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const [view, setView] = useState<View_>('list');
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [status, setStatus] = useState<TaskStatus | 'open' | 'all'>('open');
  const [priority, setPriority] = useState<TaskPriority | 'all'>('all');
  const [month, setMonth] = useState(() => startOfDay(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => startOfDay(new Date()));
  const [isRefreshing, setIsRefreshing] = useState(false);

  const range = useMemo(() => {
    if (view !== 'calendar') {
      const today = startOfDay(new Date());
      return { from: addDays(today, -LIST_PAST_DAYS), to: addDays(today, LIST_NEXT_DAYS) };
    }
    const { gridStart, gridEnd } = monthRange(month);
    return { from: gridStart, to: gridEnd };
  }, [view, month]);

  const load = useCallback(async () => {
    try {
      setTasks(await fetchTasks(range.from, range.to));
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    }
  }, [range]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const filtered = useMemo(
    () =>
      (tasks ?? []).filter(
        task =>
          (priority === 'all' || task.priority === priority) &&
          (view === 'kanban' ||
            status === 'all' ||
            (status === 'open' ? task.status !== 'done' : task.status === status)),
      ),
    [tasks, priority, status, view],
  );

  const openTask = (task?: Task) =>
    navigation.dispatch(StackActions.push('TaskForm', { task: task ?? null }));

  const toggleDone = async (task: Task) => {
    const next = task.status === 'done' ? 'pending' : 'done';
    setTasks(
      current =>
        current?.map(item => (item.id === task.id ? { ...item, status: next } : item)) ?? null,
    );
    await updateTask(task.id, { status: next }).catch(() => undefined);
    load();
  };

  const card = (task: Task, showDate = false) => (
    <TaskCard
      key={task.id}
      task={task}
      showDate={showDate}
      onPress={() => openTask(task)}
      onToggleDone={() => toggleDone(task)}
    />
  );

  const listSections = useMemo(() => {
    const today = startOfDay(new Date());
    const groups = new Map<string, { title: string; items: Task[] }>();
    filtered.forEach(task => {
      const date = startOfDay(taskDate(task));
      const key = isOverdue(task) ? 'overdue' : dayKey(date);
      const title = isOverdue(task)
        ? i18n.t('CHATCLEAN.TASKS.OVERDUE')
        : sameDay(date, today)
          ? i18n.t('CHATCLEAN.TASKS.TODAY')
          : sameDay(date, addDays(today, 1))
            ? i18n.t('CHATCLEAN.TASKS.TOMORROW')
            : date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
      if (!groups.has(key)) groups.set(key, { title, items: [] });
      groups.get(key)!.items.push(task);
    });
    return [...groups.entries()]
      .sort(([a], [b]) => (a === 'overdue' ? -1 : b === 'overdue' ? 1 : a.localeCompare(b)))
      .map(([, group]) => group);
  }, [filtered]);

  const refreshControl = (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={async () => {
        setIsRefreshing(true);
        await load();
        setIsRefreshing(false);
      }}
    />
  );

  const renderList = () => (
    <ScrollView
      contentContainerStyle={tailwind.style('px-4 pb-32 gap-5')}
      refreshControl={refreshControl}>
      {listSections.length === 0 && (
        <Text style={tailwind.style('mt-10 text-center text-[15px] text-gray-700')}>
          {i18n.t('CHATCLEAN.TASKS.EMPTY')}
        </Text>
      )}
      {listSections.map(section => (
        <View key={section.title} style={tailwind.style('gap-2.5')}>
          <Text style={tailwind.style('text-[13px] font-inter-580-24 uppercase text-gray-700')}>
            {section.title} · {section.items.length}
          </Text>
          {section.items.map(task =>
            card(task, section.title === i18n.t('CHATCLEAN.TASKS.OVERDUE')),
          )}
        </View>
      ))}
    </ScrollView>
  );

  const renderKanban = () => {
    const columnWidth = Math.round(width * 0.84);
    return (
      <FlatList
        horizontal
        data={STATUSES as unknown as TaskStatus[]}
        keyExtractor={item => item}
        showsHorizontalScrollIndicator={false}
        snapToInterval={columnWidth + 12}
        decelerationRate="fast"
        contentContainerStyle={tailwind.style('px-4 gap-3')}
        renderItem={({ item: column }) => {
          const items = filtered.filter(task => task.status === column);
          return (
            <View style={[tailwind.style('rounded-3xl bg-gray-100'), { width: columnWidth }]}>
              <View style={tailwind.style('flex-row items-center gap-2 px-4 pt-3.5 pb-3')}>
                <View
                  style={[
                    tailwind.style('h-3 w-3 rounded-full'),
                    { backgroundColor: STATUS_COLORS[column] },
                  ]}
                />
                <Text style={tailwind.style('flex-1 text-[16px] font-inter-580-24 text-gray-950')}>
                  {i18n.t(`CHATCLEAN.TASKS.STATUSES.${column.toUpperCase()}`)}
                </Text>
                <Text style={tailwind.style('text-[13px] font-inter-580-24 text-gray-700')}>
                  {items.length}
                </Text>
              </View>
              <ScrollView
                contentContainerStyle={tailwind.style('px-2.5 pb-32 gap-2.5')}
                refreshControl={refreshControl}>
                {items.map(task => card(task, true))}
              </ScrollView>
            </View>
          );
        }}
      />
    );
  };

  const renderCalendar = () => {
    const { first, gridStart } = monthRange(month);
    const days = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
    const byDay = new Map<string, Task[]>();
    filtered.forEach(task => {
      const key = dayKey(taskDate(task));
      byDay.set(key, [...(byDay.get(key) ?? []), task]);
    });
    const dayTasks = byDay.get(dayKey(selectedDay)) ?? [];
    const cell = Math.floor((width - 32) / 7);

    return (
      <ScrollView
        contentContainerStyle={tailwind.style('px-4 pb-32 gap-4')}
        refreshControl={refreshControl}>
        <View style={tailwind.style('rounded-3xl bg-white p-3 gap-2')}>
          <View style={tailwind.style('flex-row items-center justify-between px-1')}>
            <Pressable
              hitSlop={10}
              onPress={() => setMonth(new Date(first.getFullYear(), first.getMonth() - 1, 1))}>
              <Text style={tailwind.style('text-[22px] text-gray-950')}>‹</Text>
            </Pressable>
            <Text style={tailwind.style('text-[16px] font-inter-580-24 text-gray-950')}>
              {monthTitle(first)}
            </Text>
            <Pressable
              hitSlop={10}
              onPress={() => setMonth(new Date(first.getFullYear(), first.getMonth() + 1, 1))}>
              <Text style={tailwind.style('text-[22px] text-gray-950')}>›</Text>
            </Pressable>
          </View>
          <View style={tailwind.style('flex-row')}>
            {WEEKDAYS.map((label, index) => (
              <Text
                key={index}
                style={[
                  tailwind.style('text-center text-[12px] text-gray-700'),
                  { width: cell - 3 },
                ]}>
                {label}
              </Text>
            ))}
          </View>
          <View style={tailwind.style('flex-row flex-wrap')}>
            {days.map(day => {
              const inMonth = day.getMonth() === first.getMonth();
              const selected = sameDay(day, selectedDay);
              const today = sameDay(day, new Date());
              const count = byDay.get(dayKey(day))?.length ?? 0;
              return (
                <Pressable
                  key={day.toISOString()}
                  onPress={() => setSelectedDay(day)}
                  style={[
                    tailwind.style('items-center justify-center rounded-xl gap-0.5'),
                    { width: cell - 3, height: cell - 6 },
                    selected ? { backgroundColor: BRAND_GREEN } : null,
                  ]}>
                  <Text
                    style={tailwind.style(
                      'text-[14px]',
                      selected
                        ? 'text-white font-inter-580-24'
                        : today
                          ? 'text-gray-950 font-inter-580-24'
                          : inMonth
                            ? 'text-gray-950'
                            : 'text-gray-500',
                    )}>
                    {day.getDate()}
                  </Text>
                  <View
                    style={[
                      tailwind.style('h-1.5 w-1.5 rounded-full'),
                      {
                        backgroundColor: count
                          ? selected
                            ? '#FFFFFF'
                            : BRAND_GREEN
                          : 'transparent',
                      },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
        <Text style={tailwind.style('text-[13px] font-inter-580-24 uppercase text-gray-700')}>
          {selectedDay.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
          })}{' '}
          · {dayTasks.length}
        </Text>
        {dayTasks.length === 0 ? (
          <Text style={tailwind.style('text-[14px] text-gray-700')}>
            {i18n.t('CHATCLEAN.TASKS.EMPTY_DAY')}
          </Text>
        ) : (
          dayTasks.map(task => card(task))
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={tailwind.style('flex-1', tailwind.isDark ? 'bg-gray-50' : 'bg-[#F2F6F2]')}>
      <View style={tailwind.style('px-4 pt-1 pb-3 gap-3')}>
        <View style={tailwind.style('flex-row items-center gap-2')}>
          <Pressable
            onPress={() => navigation.dispatch(StackActions.pop())}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CHATCLEAN.INTERNAL_CHAT.BACK')}
            style={tailwind.style('h-10 w-8 justify-center')}>
            <Text style={tailwind.style('text-[26px] leading-[28px] text-gray-950')}>‹</Text>
          </Pressable>
          <Text style={tailwind.style('flex-1 text-[24px] font-inter-580-24 text-gray-950')}>
            {i18n.t('CHATCLEAN.TASKS.TITLE')}
          </Text>
          {!unavailable && (
            <Pressable
              onPress={() => openTask()}
              accessibilityRole="button"
              style={[
                tailwind.style('h-10 px-4 rounded-full flex-row items-center gap-1.5'),
                { backgroundColor: BRAND_GREEN },
              ]}>
              <Icon icon={<AddIcon stroke="#FFFFFF" />} size={16} />
              <Text style={tailwind.style('text-[14px] font-inter-580-24 text-white')}>
                {i18n.t('CHATCLEAN.TASKS.NEW')}
              </Text>
            </Pressable>
          )}
        </View>

        {!unavailable && (
          <>
            <View style={tailwind.style('flex-row rounded-2xl p-1 gap-1 bg-gray-100')}>
              {VIEWS.map(item => (
                <Pressable
                  key={item}
                  onPress={() => setView(item)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: view === item }}
                  style={tailwind.style(
                    'flex-1 h-9 rounded-xl items-center justify-center',
                    view === item ? 'bg-white shadow-sm' : '',
                  )}>
                  <Text style={tailwind.style('text-cxs font-inter-580-24 text-gray-950')}>
                    {i18n.t(`CHATCLEAN.TASKS.VIEW_${item.toUpperCase()}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={tailwind.style('gap-2')}>
              {view !== 'kanban' &&
                (['open', 'done', 'all'] as const).map(item => (
                  <Chip
                    key={item}
                    label={i18n.t(`CHATCLEAN.TASKS.FILTER_${item.toUpperCase()}`)}
                    selected={status === item}
                    onPress={() => setStatus(item)}
                  />
                ))}
              {(['all', ...PRIORITIES] as const).map(item => (
                <Chip
                  key={`priority-${item}`}
                  label={
                    item === 'all'
                      ? i18n.t('CHATCLEAN.TASKS.ANY_PRIORITY')
                      : i18n.t(`CHATCLEAN.TASKS.PRIORITIES.${item.toUpperCase()}`)
                  }
                  selected={priority === item}
                  onPress={() => setPriority(item)}
                />
              ))}
            </ScrollView>
          </>
        )}
      </View>

      {unavailable ? (
        <Text style={tailwind.style('px-8 mt-10 text-center text-[15px] text-gray-700')}>
          {i18n.t('CHATCLEAN.TASKS.UNAVAILABLE')}
        </Text>
      ) : tasks === null ? (
        <ActivityIndicator style={tailwind.style('mt-10')} />
      ) : view === 'list' ? (
        renderList()
      ) : view === 'kanban' ? (
        renderKanban()
      ) : (
        renderCalendar()
      )}
    </SafeAreaView>
  );
};

export default TasksScreen;
