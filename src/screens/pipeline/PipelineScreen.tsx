import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  FlatList,
  ScrollView as GestureScrollView,
  type FlatList as FlatListType,
} from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';

import { BrandChip, BrandIcon, BrandIconButton, PressableScale } from '@/components-next/brand';
import { useAppDispatch } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import { brandType, useBrandColors } from '@/theme/brand';
import { useHaptic, useTabBarHeight } from '@/utils';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';

import { Chip, SectionLabel } from './components/Chip';
import { DateField } from './components/DateField';
import { DealCard } from './components/DealCard';
import { DraggableDeal, type DragPoint, type DragStart } from './components/DraggableDeal';
import { MoveReasonSheet } from './components/MoveReasonSheet';
import { PillButton, SearchPill, SheetFooter, SheetHeader } from './components/SheetParts';
import { fetchDeals, fetchPipelines, serverMessage, updateDeal } from './pipelineService';
import type {
  BoardFilters,
  DateField as DateFieldName,
  Deal,
  Pipeline,
  Stage,
} from './pipelineTypes';
import {
  DEFAULT_FILTERS,
  DEFAULT_STAGE_COLOR,
  applyBoardFilters,
  countActiveFilters,
  formatCurrency,
  isClosingStage,
} from './pipelineUtils';

// ChatClean (CCV2-120): the CRM board on the phone — one column per stage, swiped sideways,
// with the same search and filters as the web board.
// ChatClean (CCV2-117): Figma layout — the stage chips follow the board (swiping changes the
// chip, tapping a chip scrolls to its column) and the pipeline is picked from the title tag.

// Figma column: 293.5pt of a 390pt screen.
const COLUMN_RATIO = 0.753;
const MAX_COLUMN_WIDTH = 360;
const COLUMN_GAP = 12;
const SIDE_PADDING = 16;
const STATUSES = ['all', 'open', 'won', 'lost'] as const;
const DATE_FIELDS: DateFieldName[] = ['created_at', 'closed_at', 'expected_close_date'];
// ChatClean (CCV2-126): holding a dragged card this close to a side of the board turns the
// board to the next column, one column per EDGE_STEP_MS.
const EDGE_ZONE = 40;
const EDGE_STEP_MS = 650;
const EDGE_TICK_MS = 100;
const LIFTED_SCALE = 1.03;
const LIFTED_TILT = '-2deg';
const DRAGGED_OPACITY = 0.35;

type Box = { x: number; y: number; width: number; height: number };
type Drag = { deal: Deal; width: number; grabX: number; grabY: number };
type PendingMove = { deal: Deal; stage: Stage };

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
  const colors = useBrandColors();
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
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
          <SheetHeader
            icon="filter"
            twoTone={false}
            title={i18n.t('CHATCLEAN.PIPELINE.FILTERS')}
            onClose={onClose}
          />
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
          <View style={{ gap: 8 }}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.STATUS')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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

          <View style={{ gap: 8 }}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip
                tone="tonal"
                label={i18n.t('CHATCLEAN.PIPELINE.ANYONE')}
                selected={!draft.assigneeId}
                onPress={() => set({ assigneeId: 0 })}
              />
              {assignees.map(assignee => (
                <Chip
                  key={assignee.id}
                  tone="tonal"
                  label={assignee.name}
                  selected={draft.assigneeId === assignee.id}
                  onPress={() => set({ assigneeId: assignee.id })}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.STAGE')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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

          <View style={{ gap: 8 }}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.PERIOD')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {DATE_FIELDS.map(field => (
                <Chip
                  key={field}
                  label={i18n.t(`CHATCLEAN.PIPELINE.DATE_${field.toUpperCase()}`)}
                  selected={draft.dateField === field}
                  onPress={() => set({ dateField: field })}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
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
        <SheetFooter bottom={insets.bottom}>
          <PillButton
            tone="outline"
            label={i18n.t('CHATCLEAN.FILTERS.CLEAR')}
            onPress={() => setDraft({ ...DEFAULT_FILTERS, search: draft.search })}
          />
          <PillButton label={i18n.t('CHATCLEAN.FILTERS.APPLY')} onPress={() => onApply(draft)} />
        </SheetFooter>
      </View>
    </Modal>
  );
};

// The pipeline tag next to the title opens this list when the account has more than one.
const PipelinePicker = ({
  visible,
  pipelines,
  selectedId,
  onClose,
  onSelect,
}: {
  visible: boolean;
  pipelines: Pipeline[];
  selectedId: number;
  onClose: () => void;
  onSelect: (id: number) => void;
}) => {
  const colors = useBrandColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: colors.scrim,
          }}
        />
        <View
          style={{
            marginHorizontal: 16,
            marginBottom: Math.max(insets.bottom, 16),
            padding: 20,
            gap: 8,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: colors.outlineStrong,
            backgroundColor: colors.background,
          }}>
          <SheetHeader
            icon="pipeline"
            twoTone={false}
            title={i18n.t('CHATCLEAN.PIPELINE.PICK_PIPELINE')}
            onClose={onClose}
          />
          {pipelines.map(item => {
            const selected = item.id === selectedId;
            return (
              <Pressable
                key={item.id}
                onPress={() => onSelect(item.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => ({
                  minHeight: 48,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: pressed ? colors.pressed : 'transparent',
                })}>
                <Text style={[brandType.body16, { flex: 1, color: colors.onSurface }]}>
                  {item.name}
                </Text>
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderColor: selected ? colors.primary : colors.onSurfaceVariant,
                  }}>
                  {selected ? (
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: colors.primary,
                      }}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
};

export const PipelineScreen = () => {
  const colors = useBrandColors();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const reduceMotion = useReducedMotion();
  const tabBarHeight = useTabBarHeight();
  const { width } = useWindowDimensions();
  const columnWidth = Math.min(Math.round(width * COLUMN_RATIO), MAX_COLUMN_WIDTH);
  const columnStep = columnWidth + COLUMN_GAP;

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [pipelineId, setPipelineId] = useState(0);
  // The focus reload must keep the pipeline the agent picked, not the one from the first render.
  const selectedRef = useRef(0);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filters, setFilters] = useState<BoardFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const boardRef = useRef<FlatListType<Stage>>(null);
  const boardBoxRef = useRef<View>(null);
  const layerRef = useRef<View>(null);
  const boardBox = useRef<Box>({ x: 0, y: 0, width: 0, height: 0 });
  const layerOrigin = useRef({ x: 0, y: 0 });
  const scrollX = useRef(0);
  const pointer = useRef<DragPoint | null>(null);
  const lastEdgeStep = useRef(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const hoverRef = useRef<number | null>(null);
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);
  const liftedX = useSharedValue(0);
  const liftedY = useSharedValue(0);
  const liftHaptic = useHaptic('medium');
  const hoverHaptic = useHaptic('selection');
  const chipsRef = useRef<ScrollView>(null);
  const chipOffsets = useRef<number[]>([]);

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
    setShowPicker(false);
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
  const columns = useMemo(
    () => (filters.stageId ? stages.filter(stage => stage.id === filters.stageId) : stages),
    [stages, filters.stageId],
  );
  const dealsByStage = useMemo(() => {
    const byStage = new Map<number, Deal[]>();
    visibleDeals.forEach(deal => {
      byStage.set(deal.stage_id, [...(byStage.get(deal.stage_id) ?? []), deal]);
    });
    return byStage;
  }, [visibleDeals]);
  const assignees = useMemo(() => {
    const byId = new Map(deals.map(deal => [deal.assignee.id, deal.assignee.name]));
    return [...byId].map(([id, name]) => ({ id, name }));
  }, [deals]);

  // Another pipeline or a stage filter starts the board at its first column again; the reload
  // on focus keeps the same columns and therefore the column the agent was looking at.
  const columnsKey = columns.map(stage => stage.id).join(',');
  useEffect(() => {
    setActiveIndex(0);
    chipOffsets.current = [];
    boardRef.current?.scrollToOffset({ offset: 0, animated: false });
    chipsRef.current?.scrollTo({ x: 0, animated: false });
  }, [columnsKey]);

  const openDeals = visibleDeals.filter(deal => deal.status === 'open');
  const openTotal = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const activeFilters = countActiveFilters(filters);

  const openDeal = (deal: Deal) =>
    navigation.dispatch(StackActions.push('DealDetail', { dealId: deal.id }));
  const newDeal = () =>
    navigation.dispatch(StackActions.push('DealForm', { pipelineId: pipeline?.id ?? null }));
  const openChat = (conversationId: number) => {
    dispatch(conversationActions.fetchConversation(conversationId));
    navigation.dispatch(
      StackActions.push('ChatScreen', { conversationId, isConversationOpenedExternally: false }),
    );
  };

  const focusChip = (index: number) => {
    const x = chipOffsets.current[index];
    if (x !== undefined) {
      chipsRef.current?.scrollTo({ x: Math.max(0, x - SIDE_PADDING), animated: !reduceMotion });
    }
  };

  const onBoardScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollX.current = event.nativeEvent.contentOffset.x;
    const index = Math.min(
      Math.max(Math.round(event.nativeEvent.contentOffset.x / columnStep), 0),
      columns.length - 1,
    );
    if (index !== activeIndex) {
      setActiveIndex(index);
      focusChip(index);
    }
  };

  const goToColumn = (index: number) => {
    setActiveIndex(index);
    focusChip(index);
    boardRef.current?.scrollToOffset({ offset: index * columnStep, animated: !reduceMotion });
  };

  const moveDeal = async (deal: Deal, stage: Stage, reason: string | null) => {
    setDeals(current =>
      current.map(item => (item.id === deal.id ? { ...item, stage_id: stage.id } : item)),
    );
    try {
      await updateDeal(deal.id, {
        stage_id: stage.id,
        ...(reason ? { close_reason: reason } : {}),
      });
      showToast({ message: i18n.t('CHATCLEAN.PIPELINE.MOVED') });
    } catch (error) {
      showToast({ message: serverMessage(error) ?? i18n.t('ERRORS.COMMON_ERROR') });
    }
    // The server also changes the status of a deal moved to or from a closing stage.
    load(selectedRef.current);
  };

  const columnAt = (absoluteX: number) => {
    const x = scrollX.current + absoluteX - boardBox.current.x - SIDE_PADDING + COLUMN_GAP / 2;
    return Math.min(Math.max(Math.floor(x / columnStep), 0), columns.length - 1);
  };

  const updateHover = (absoluteX: number) => {
    const index = columnAt(absoluteX);
    if (index === hoverRef.current) return;
    hoverRef.current = index;
    setHoverIndex(index);
    if (columns[index]?.id !== dragRef.current?.deal.stage_id) hoverHaptic?.();
  };

  const placeLifted = (point: DragPoint) => {
    const current = dragRef.current;
    if (!current) return;
    liftedX.value = point.absoluteX - current.grabX - layerOrigin.current.x;
    liftedY.value = point.absoluteY - current.grabY - layerOrigin.current.y;
  };

  // The gesture of each card keeps the same callbacks for the whole drag (a new gesture would
  // cancel it), so they read the latest board through this ref.
  const dragHandlers = useRef({
    start: (_start: DragStart) => {},
    move: (_point: DragPoint) => {},
    drop: () => {},
  });
  dragHandlers.current = {
    start: start => {
      const next = { deal: start.deal, width: start.width, grabX: start.grabX, grabY: start.grabY };
      dragRef.current = next;
      pointer.current = start;
      lastEdgeStep.current = Date.now();
      layerRef.current?.measureInWindow((x, y) => {
        layerOrigin.current = { x, y };
        placeLifted(start);
      });
      boardBoxRef.current?.measureInWindow((x, y, width, height) => {
        boardBox.current = { x, y, width, height };
        updateHover(start.absoluteX);
      });
      setDrag(next);
      liftHaptic?.();
    },
    move: point => {
      pointer.current = point;
      placeLifted(point);
      updateHover(point.absoluteX);
    },
    drop: () => {
      const current = dragRef.current;
      const stage = hoverRef.current === null ? undefined : columns[hoverRef.current];
      if (!current || !stage || stage.id === current.deal.stage_id) return;
      if (isClosingStage(stage)) setPendingMove({ deal: current.deal, stage });
      else moveDeal(current.deal, stage, null);
    },
  };
  const onDragStart = useCallback((start: DragStart) => dragHandlers.current.start(start), []);
  const onDragMove = useCallback((point: DragPoint) => dragHandlers.current.move(point), []);
  const onDrop = useCallback(() => dragHandlers.current.drop(), []);

  const onDragEnd = useCallback(() => {
    if (!dragRef.current) return;
    dragRef.current = null;
    hoverRef.current = null;
    pointer.current = null;
    setDrag(null);
    setHoverIndex(null);
  }, []);

  // While a card is held near a side of the board, the board turns to the next column.
  useEffect(() => {
    if (!drag) return undefined;
    const timer = setInterval(() => {
      const point = pointer.current;
      if (!point || Date.now() - lastEdgeStep.current < EDGE_STEP_MS) return;
      const { x, width: boxWidth } = boardBox.current;
      const step =
        point.absoluteX < x + EDGE_ZONE ? -1 : point.absoluteX > x + boxWidth - EDGE_ZONE ? 1 : 0;
      const current = Math.round(scrollX.current / columnStep);
      const next = current + step;
      if (step === 0 || next < 0 || next >= columns.length) return;
      lastEdgeStep.current = Date.now();
      scrollX.current = next * columnStep;
      goToColumn(next);
      updateHover(point.absoluteX);
    }, EDGE_TICK_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag, columns, columnStep]);

  const liftedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: liftedX.value },
      { translateY: liftedY.value },
      { rotate: LIFTED_TILT },
      { scale: LIFTED_SCALE },
    ],
  }));

  const renderColumn = ({ item: stage, index }: { item: Stage; index: number }) => {
    const stageDeals = dealsByStage.get(stage.id) ?? [];
    const isDropTarget = !!drag && hoverIndex === index && stage.id !== drag.deal.stage_id;
    const total = stageDeals.reduce((sum, deal) => sum + deal.value, 0);
    return (
      <View
        style={{
          width: columnWidth,
          flex: 1,
          borderRadius: 16,
          borderWidth: isDropTarget ? 2 : 1,
          borderColor: isDropTarget ? colors.primary : colors.outline,
          backgroundColor: isDropTarget ? colors.primaryContainer : colors.surfaceLow,
          overflow: 'hidden',
        }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.outline,
          }}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: stage.color || DEFAULT_STAGE_COLOR,
            }}
          />
          <Text
            numberOfLines={1}
            accessibilityRole="header"
            style={[brandType.label16, { flex: 1, color: colors.onSurface }]}>
            {stage.name}
          </Text>
          {showValue ? (
            <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
              {formatCurrency(total)}
            </Text>
          ) : null}
          <View
            style={{
              minWidth: 20,
              height: 20,
              paddingHorizontal: 6,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surfaceHigh,
            }}>
            <Text style={[brandType.label11, { color: colors.onSurface }]}>
              {stageDeals.length}
            </Text>
          </View>
        </View>
        <GestureScrollView
          scrollEnabled={!drag}
          contentContainerStyle={{ padding: 12, gap: 12 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }>
          {stageDeals.length === 0 ? (
            <Text
              style={[
                brandType.body12,
                {
                  color: colors.onSurfaceVariant,
                  textAlign: 'center',
                  paddingVertical: 24,
                  paddingHorizontal: 8,
                },
              ]}>
              {i18n.t('CHATCLEAN.PIPELINE.EMPTY_STAGE')}
            </Text>
          ) : (
            stageDeals.map(deal => (
              <Animated.View
                key={deal.id}
                entering={FadeIn.duration(200)}
                style={{ opacity: drag?.deal.id === deal.id ? DRAGGED_OPACITY : 1 }}>
                <DraggableDeal
                  deal={deal}
                  onDragStart={onDragStart}
                  onDragMove={onDragMove}
                  onDrop={onDrop}
                  onDragEnd={onDragEnd}>
                  <DealCard
                    deal={deal}
                    showValue={showValue}
                    onPress={() => openDeal(deal)}
                    onOpenChat={openChat}
                  />
                </DraggableDeal>
              </Animated.View>
            ))
          )}
        </GestureScrollView>
      </View>
    );
  };

  const ready = loadState === 'ready';
  const canPickPipeline = pipelines.length > 1;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: SIDE_PADDING,
          paddingVertical: 8,
        }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text
              accessibilityRole="header"
              style={[brandType.title24, { color: colors.onSurface }]}>
              {i18n.t('CHATCLEAN.PIPELINE.TITLE')}
            </Text>
            {ready && pipeline ? (
              <Pressable
                onPress={() => setShowPicker(true)}
                disabled={!canPickPipeline}
                accessibilityRole={canPickPipeline ? 'button' : 'text'}
                accessibilityLabel={
                  canPickPipeline
                    ? i18n.t('CHATCLEAN.PIPELINE.PICK_PIPELINE_LABEL', { name: pipeline.name })
                    : pipeline.name
                }
                hitSlop={8}
                style={{
                  flexShrink: 1,
                  height: 18,
                  paddingLeft: 10,
                  paddingRight: canPickPipeline ? 4 : 10,
                  borderRadius: 999,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceContainer,
                }}>
                <Text
                  numberOfLines={1}
                  style={[brandType.label11, { flexShrink: 1, color: colors.onSurfaceVariant }]}>
                  {pipeline.name}
                </Text>
                {canPickPipeline ? (
                  <BrandIcon name="chevronDown" size={16} color={colors.onSurfaceVariant} />
                ) : null}
              </Pressable>
            ) : null}
          </View>
          {ready ? (
            <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
              {i18n.t('CHATCLEAN.PIPELINE.SUMMARY', { count: openDeals.length })}
              {showValue ? ` · ${formatCurrency(openTotal)}` : ''}
            </Text>
          ) : null}
        </View>
        {ready ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <PressableScale
              onPress={newDeal}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.NEW_DEAL_TITLE')}
              style={{
                height: 34,
                paddingHorizontal: 16,
                borderRadius: 999,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: colors.primary,
              }}>
              <BrandIcon name="add" size={18} color={colors.onPrimary} />
              <Text style={[brandType.label14, { color: colors.onPrimary }]}>
                {i18n.t('CHATCLEAN.PIPELINE.NEW_DEAL')}
              </Text>
            </PressableScale>
            <View>
              <BrandIconButton
                icon="filter"
                size={24}
                label={i18n.t('CHATCLEAN.PIPELINE.FILTERS')}
                filled={activeFilters > 0}
                color={activeFilters > 0 ? colors.primary : colors.onSurfaceVariant}
                onPress={() => setShowFilters(true)}
              />
              {activeFilters > 0 ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    minWidth: 16,
                    height: 16,
                    paddingHorizontal: 4,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primary,
                  }}>
                  <Text style={[brandType.label11, { color: colors.onPrimary }]}>
                    {activeFilters}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>

      {ready ? (
        <View style={{ paddingHorizontal: SIDE_PADDING }}>
          <SearchPill
            value={filters.search}
            onChangeText={search => setFilters(current => ({ ...current, search }))}
            placeholder={i18n.t('CHATCLEAN.PIPELINE.SEARCH_PLACEHOLDER')}
          />
        </View>
      ) : null}

      {ready && columns.length > 0 ? (
        <ScrollView
          ref={chipsRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 8, paddingHorizontal: SIDE_PADDING, paddingVertical: 8 }}>
          {columns.map((stage, index) => (
            <View
              key={stage.id}
              onLayout={event => {
                chipOffsets.current[index] = event.nativeEvent.layout.x;
              }}>
              <BrandChip
                label={`${stage.name} ${dealsByStage.get(stage.id)?.length ?? 0}`}
                dotColor={stage.color || DEFAULT_STAGE_COLOR}
                selected={index === activeIndex}
                onPress={() => goToColumn(index)}
              />
            </View>
          ))}
        </ScrollView>
      ) : null}

      {loadState === 'loading' ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : null}

      {loadState === 'unavailable' ? (
        <Text
          style={[
            brandType.body14,
            {
              color: colors.onSurfaceVariant,
              textAlign: 'center',
              paddingHorizontal: 32,
              marginTop: 40,
            },
          ]}>
          {i18n.t('CHATCLEAN.PIPELINE.UNAVAILABLE')}
        </Text>
      ) : null}

      {ready ? (
        <View ref={boardBoxRef} collapsable={false} style={{ flex: 1 }}>
          <FlatList
            ref={boardRef}
            horizontal
            scrollEnabled={!drag}
            extraData={[drag, hoverIndex, dealsByStage, isRefreshing]}
            data={columns}
            keyExtractor={stage => String(stage.id)}
            renderItem={renderColumn}
            showsHorizontalScrollIndicator={false}
            snapToInterval={columnStep}
            decelerationRate="fast"
            onScroll={onBoardScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{
              gap: COLUMN_GAP,
              paddingHorizontal: SIDE_PADDING,
              paddingBottom: tabBarHeight + 12,
            }}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}

      <View ref={layerRef} collapsable={false} pointerEvents="none" style={StyleSheet.absoluteFill}>
        {drag ? (
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                width: drag.width,
                borderRadius: 16,
                shadowColor: '#000000',
                shadowOpacity: 0.2,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 8 },
                elevation: 8,
              },
              liftedStyle,
            ]}>
            <DealCard
              deal={drag.deal}
              showValue={showValue}
              onPress={() => {}}
              onOpenChat={() => {}}
            />
          </Animated.View>
        ) : null}
      </View>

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
      <MoveReasonSheet
        stage={pendingMove?.stage ?? null}
        onClose={() => setPendingMove(null)}
        onConfirm={reason => {
          if (pendingMove) moveDeal(pendingMove.deal, pendingMove.stage, reason);
          setPendingMove(null);
        }}
      />
      <PipelinePicker
        visible={showPicker}
        pipelines={pipelines}
        selectedId={pipelineId}
        onClose={() => setShowPicker(false)}
        onSelect={selectPipeline}
      />
    </SafeAreaView>
  );
};

export default PipelineScreen;
