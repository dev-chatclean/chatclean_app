import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';

import { Icon } from '@/components-next';
import { BRAND_TAB_BAR_GAP, BRAND_TAB_BAR_HEIGHT } from '@/constants';
import { AddIcon, FilterIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

import { Chip, SectionLabel } from './components/Chip';
import { DateField } from './components/DateField';
import { DealCard } from './components/DealCard';
import { fetchDeals, fetchPipelines } from './pipelineService';
import type {
  BoardFilters,
  DateField as DateFieldName,
  Deal,
  Pipeline,
  Stage,
} from './pipelineTypes';
import {
  BRAND_GREEN,
  DEFAULT_FILTERS,
  DEFAULT_STAGE_COLOR,
  applyBoardFilters,
  countActiveFilters,
  formatCurrency,
} from './pipelineUtils';

// ChatClean (CCV2-120): the CRM board on the phone — one column per stage, swiped sideways,
// with the same search and filters as the web board.

const COLUMN_RATIO = 0.84;
const COLUMN_GAP = 12;
const STATUSES = ['all', 'open', 'won', 'lost'] as const;
const DATE_FIELDS: DateFieldName[] = ['created_at', 'closed_at', 'expected_close_date'];

type LoadState = 'loading' | 'ready' | 'unavailable';

const FiltersSheet = ({
  visible,
  filters,
  stages,
  assignees,
  onClose,
  onApply,
}: {
  visible: boolean;
  filters: BoardFilters;
  stages: Stage[];
  assignees: { id: number; name: string }[];
  onClose: () => void;
  onApply: (filters: BoardFilters) => void;
}) => {
  const tailwind = useTailwind();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(filters);
  const set = (changes: Partial<BoardFilters>) => setDraft(current => ({ ...current, ...changes }));

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onShow={() => setDraft(filters)}
      onRequestClose={onClose}>
      <View style={tailwind.style('flex-1 bg-gray-50')}>
        <View style={tailwind.style('h-14 flex-row items-center px-4')}>
          <Text style={tailwind.style('flex-1 text-lg font-inter-medium-24 text-gray-950')}>
            {i18n.t('CHATCLEAN.PIPELINE.FILTERS')}
          </Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Text style={tailwind.style('text-[15px] text-gray-700')}>
              {i18n.t('CHATCLEAN.NEW_CONVERSATION.CANCEL')}
            </Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={tailwind.style('px-4 pb-6 gap-6')}>
          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.STATUS')} />
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              {STATUSES.map(status => (
                <Chip
                  key={status}
                  label={i18n.t(`CHATCLEAN.PIPELINE.STATUS_${status.toUpperCase()}`)}
                  selected={draft.status === status}
                  onPress={() => set({ status })}
                />
              ))}
            </View>
          </View>

          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')} />
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              <Chip
                label={i18n.t('CHATCLEAN.PIPELINE.ANYONE')}
                selected={!draft.assigneeId}
                onPress={() => set({ assigneeId: 0 })}
              />
              {assignees.map(assignee => (
                <Chip
                  key={assignee.id}
                  label={assignee.name}
                  selected={draft.assigneeId === assignee.id}
                  onPress={() => set({ assigneeId: assignee.id })}
                />
              ))}
            </View>
          </View>

          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.STAGE')} />
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              <Chip
                label={i18n.t('CHATCLEAN.PIPELINE.ALL_STAGES')}
                selected={!draft.stageId}
                onPress={() => set({ stageId: 0 })}
              />
              {stages.map(stage => (
                <Chip
                  key={stage.id}
                  label={stage.name}
                  dotColor={stage.color || DEFAULT_STAGE_COLOR}
                  selected={draft.stageId === stage.id}
                  onPress={() => set({ stageId: stage.id })}
                />
              ))}
            </View>
          </View>

          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.PERIOD')} />
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              {DATE_FIELDS.map(field => (
                <Chip
                  key={field}
                  label={i18n.t(`CHATCLEAN.PIPELINE.DATE_${field.toUpperCase()}`)}
                  selected={draft.dateField === field}
                  onPress={() => set({ dateField: field })}
                />
              ))}
            </View>
            <View style={tailwind.style('flex-row gap-2')}>
              <DateField
                label={i18n.t('CHATCLEAN.PIPELINE.FROM')}
                value={draft.from}
                onChange={from => set({ from })}
              />
              <DateField
                label={i18n.t('CHATCLEAN.PIPELINE.TO')}
                value={draft.to}
                onChange={to => set({ to })}
              />
            </View>
          </View>
        </ScrollView>
        <View
          style={tailwind.style(
            'flex-row gap-3 px-4 pt-3 border-t border-t-blackA-A3 bg-white',
            `pb-[${Math.max(insets.bottom, 12)}px]`,
          )}>
          <Pressable
            onPress={() => setDraft({ ...DEFAULT_FILTERS, search: draft.search })}
            style={tailwind.style(
              'flex-1 h-12 rounded-2xl items-center justify-center border border-gray-300 bg-white',
            )}>
            <Text style={tailwind.style('text-[15px] font-inter-580-24 text-gray-950')}>
              {i18n.t('CHATCLEAN.FILTERS.CLEAR')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onApply(draft)}
            style={[
              tailwind.style('flex-1 h-12 rounded-2xl items-center justify-center'),
              { backgroundColor: BRAND_GREEN },
            ]}>
            <Text style={tailwind.style('text-[15px] font-inter-580-24 text-white')}>
              {i18n.t('CHATCLEAN.FILTERS.APPLY')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

export const PipelineScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const columnWidth = Math.round(width * COLUMN_RATIO);

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [pipelineId, setPipelineId] = useState(0);
  // The focus reload must keep the pipeline the agent picked, not the one from the first render.
  const selectedRef = useRef(0);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filters, setFilters] = useState<BoardFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const pipeline = pipelines.find(item => item.id === pipelineId);
  const showValue = pipeline?.pipeline_type !== 'management';

  const load = useCallback(async (selectedId: number) => {
    try {
      const list = await fetchPipelines();
      setPipelines(list);
      const current =
        list.find(item => item.id === selectedId) ?? list.find(item => item.is_default) ?? list[0];
      if (!current) {
        setLoadState('unavailable');
        return;
      }
      selectedRef.current = current.id;
      setPipelineId(current.id);
      setDeals(await fetchDeals(current.id));
      setLoadState('ready');
    } catch {
      setLoadState(state => (state === 'ready' ? state : 'unavailable'));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Reload on every visit so moves made on the web or in the detail screen show up.
      load(selectedRef.current);
    }, [load]),
  );

  const refresh = async () => {
    setIsRefreshing(true);
    await load(selectedRef.current);
    setIsRefreshing(false);
  };

  const selectPipeline = (id: number) => {
    if (id === pipelineId) return;
    selectedRef.current = id;
    setPipelineId(id);
    setDeals([]);
    setFilters(current => ({ ...current, stageId: 0 }));
    load(id);
  };

  const visibleDeals = useMemo(() => applyBoardFilters(deals, filters), [deals, filters]);
  const stages = useMemo(
    () => [...(pipeline?.stages ?? [])].sort((a, b) => a.position - b.position),
    [pipeline],
  );
  const columns = filters.stageId ? stages.filter(stage => stage.id === filters.stageId) : stages;
  const assignees = useMemo(() => {
    const byId = new Map(deals.map(deal => [deal.assignee.id, deal.assignee.name]));
    return [...byId].map(([id, name]) => ({ id, name }));
  }, [deals]);

  const openDeals = visibleDeals.filter(deal => deal.status === 'open');
  const openTotal = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const activeFilters = countActiveFilters(filters);
  const bottomSpace = BRAND_TAB_BAR_HEIGHT + Math.max(insets.bottom - 14, BRAND_TAB_BAR_GAP) + 16;

  const openDeal = (deal: Deal) =>
    navigation.dispatch(StackActions.push('DealDetail', { dealId: deal.id }));
  const newDeal = () =>
    navigation.dispatch(StackActions.push('DealForm', { pipelineId: pipeline?.id ?? null }));

  const renderColumn = ({ item: stage }: { item: Stage }) => {
    const stageDeals = visibleDeals.filter(deal => deal.stage_id === stage.id);
    const total = stageDeals.reduce((sum, deal) => sum + deal.value, 0);
    return (
      <View style={[tailwind.style('rounded-3xl bg-gray-100'), { width: columnWidth }]}>
        <View style={tailwind.style('px-4 pt-3.5 pb-3 gap-1')}>
          <View style={tailwind.style('flex-row items-center gap-2')}>
            <View
              style={[
                tailwind.style('h-3 w-3 rounded-full'),
                { backgroundColor: stage.color || DEFAULT_STAGE_COLOR },
              ]}
            />
            <Text
              numberOfLines={1}
              style={tailwind.style('flex-1 text-[16px] font-inter-580-24 text-gray-950')}>
              {stage.name}
            </Text>
            <Text style={tailwind.style('text-[13px] font-inter-580-24 text-gray-700')}>
              {stageDeals.length}
            </Text>
          </View>
          {showValue && (
            <Text style={tailwind.style('text-[13px] text-gray-700')}>{formatCurrency(total)}</Text>
          )}
        </View>
        <ScrollView
          contentContainerStyle={[tailwind.style('px-2.5 gap-2.5'), { paddingBottom: bottomSpace }]}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}>
          {stageDeals.length === 0 ? (
            <Text style={tailwind.style('px-2 py-6 text-center text-[13px] text-gray-700')}>
              {i18n.t('CHATCLEAN.PIPELINE.EMPTY_STAGE')}
            </Text>
          ) : (
            stageDeals.map(deal => (
              <DealCard
                key={deal.id}
                deal={deal}
                showValue={showValue}
                onPress={() => openDeal(deal)}
              />
            ))
          )}
        </ScrollView>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-white')}>
      <View style={tailwind.style('px-4 pt-2 pb-3 gap-3')}>
        <View style={tailwind.style('flex-row items-center gap-3')}>
          <View style={tailwind.style('flex-1')}>
            <Text style={tailwind.style('text-[24px] font-inter-580-24 text-gray-950')}>
              {i18n.t('CHATCLEAN.PIPELINE.TITLE')}
            </Text>
            {loadState === 'ready' && (
              <Text style={tailwind.style('text-[13px] text-gray-700')}>
                {i18n.t('CHATCLEAN.PIPELINE.SUMMARY', { count: openDeals.length })}
                {showValue ? ` · ${formatCurrency(openTotal)}` : ''}
              </Text>
            )}
          </View>
          {loadState === 'ready' && (
            <Pressable
              onPress={newDeal}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.NEW_DEAL')}
              style={[
                tailwind.style('h-10 px-4 rounded-full flex-row items-center gap-1.5'),
                { backgroundColor: BRAND_GREEN },
              ]}>
              <Icon icon={<AddIcon stroke="#FFFFFF" />} size={16} />
              <Text style={tailwind.style('text-[14px] font-inter-580-24 text-white')}>
                {i18n.t('CHATCLEAN.PIPELINE.NEW_DEAL')}
              </Text>
            </Pressable>
          )}
        </View>

        {loadState === 'ready' && pipelines.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={tailwind.style('gap-2')}>
            {pipelines.map(item => (
              <Chip
                key={item.id}
                label={item.name}
                selected={item.id === pipelineId}
                onPress={() => selectPipeline(item.id)}
              />
            ))}
          </ScrollView>
        )}

        {loadState === 'ready' && (
          <View style={tailwind.style('flex-row items-center gap-2')}>
            <TextInput
              value={filters.search}
              onChangeText={search => setFilters(current => ({ ...current, search }))}
              autoCorrect={false}
              placeholder={i18n.t('CHATCLEAN.PIPELINE.SEARCH_PLACEHOLDER')}
              placeholderTextColor={tailwind.color('text-gray-700')}
              style={tailwind.style(
                'flex-1 h-10 px-3.5 rounded-xl bg-gray-100 text-[15px] font-inter-420-20 text-gray-950',
              )}
            />
            <Pressable
              onPress={() => setShowFilters(true)}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.FILTERS')}
              style={tailwind.style(
                'h-10 px-3 rounded-xl flex-row items-center gap-1 border',
                activeFilters ? 'bg-blue-100 border-blue-700' : 'bg-white border-gray-300',
              )}>
              <Icon icon={<FilterIcon stroke={tailwind.color('text-gray-950')} />} size={16} />
              {activeFilters > 0 && (
                <Text style={tailwind.style('text-cxs font-inter-580-24 text-gray-950')}>
                  {activeFilters}
                </Text>
              )}
            </Pressable>
          </View>
        )}
      </View>

      {loadState === 'loading' && <ActivityIndicator style={tailwind.style('mt-10')} />}

      {loadState === 'unavailable' && (
        <Text style={tailwind.style('px-8 mt-10 text-center text-[15px] text-gray-700')}>
          {i18n.t('CHATCLEAN.PIPELINE.UNAVAILABLE')}
        </Text>
      )}

      {loadState === 'ready' && (
        <FlatList
          horizontal
          data={columns}
          keyExtractor={stage => String(stage.id)}
          renderItem={renderColumn}
          showsHorizontalScrollIndicator={false}
          snapToInterval={columnWidth + COLUMN_GAP}
          decelerationRate="fast"
          contentContainerStyle={tailwind.style(`px-4 gap-[${COLUMN_GAP}px]`)}
          style={tailwind.style('flex-1')}
        />
      )}

      <FiltersSheet
        visible={showFilters}
        filters={filters}
        stages={stages}
        assignees={assignees}
        onClose={() => setShowFilters(false)}
        onApply={next => {
          setFilters(next);
          setShowFilters(false);
        }}
      />
    </SafeAreaView>
  );
};

export default PipelineScreen;
