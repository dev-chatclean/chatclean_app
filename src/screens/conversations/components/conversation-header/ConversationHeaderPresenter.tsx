import { useTailwind } from '@/theme/useTailwind';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import {
  GlassCircleButton,
  GlassPillButton,
  LargeHeaderTitle,
  SideToolbarButton,
} from '@/components-next/side-toolbar';
import { BrandIconButton } from '@/components-next/brand';
import { useSideToolbar } from '@/context';
import { CloseIcon, FilterIcon, SearchIcon } from '@/svg-icons';
import i18n from '@/i18n';
import { useIsSplitLayout } from '@/utils';
import { brandType, useBrandColors } from '@/theme/brand';
import { ConversationFilterMenu } from '../conversation-filters/ConversationFilterMenu';
import { SideLayoutListAction } from './SideLayoutListAction';

type HeaderState = 'Search' | 'Filter' | 'Select' | 'none';

export type ConversationHeaderPresenterProps = {
  currentState: HeaderState;
  isSelectedAll: boolean;
  filtersAppliedCount: number;
  onLeftIconPress: () => void;
  onRightIconPress: () => void;
  onClearFilter: () => void;
  selectedCount?: number;
  // ChatClean (CCV2-117): actions of the phone header of the Figma.
  advancedFiltersCount?: number;
  onFilterPress?: () => void;
  onSelectConversations?: () => void;
  showListActions?: boolean;
};

const HeaderTitle = () => {
  const tailwind = useTailwind();
  return (
    <Animated.View style={tailwind.style('flex-2')}>
      <Text
        numberOfLines={1}
        style={tailwind.style(
          'text-[17px] font-inter-medium-24 tracking-[0.32px] leading-[17px] text-center text-gray-950',
        )}>
        {i18n.t('CONVERSATION.HEADER.TITLE')}
      </Text>
    </Animated.View>
  );
};

type BrandHeaderProps = Pick<
  ConversationHeaderPresenterProps,
  | 'currentState'
  | 'isSelectedAll'
  | 'selectedCount'
  | 'onLeftIconPress'
  | 'onRightIconPress'
  | 'advancedFiltersCount'
  | 'onFilterPress'
  | 'onSelectConversations'
  | 'showListActions'
>;

// ChatClean (CCV2-117): Figma header: "Conversas" in Alata with filter and more buttons; while
// picking conversations it turns into close, counter and select all.
const BrandHeader = ({
  currentState,
  isSelectedAll,
  selectedCount = 0,
  onLeftIconPress,
  onRightIconPress,
  advancedFiltersCount = 0,
  onFilterPress,
  onSelectConversations,
  showListActions = true,
}: BrandHeaderProps) => {
  const colors = useBrandColors();

  if (currentState === 'Select') {
    return (
      <Animated.View
        entering={FadeIn.duration(180)}
        style={{
          height: 56,
          paddingHorizontal: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        }}>
        <BrandIconButton
          icon="close"
          label={i18n.t('CONVERSATION.HEADER.CLOSE')}
          color={colors.onSurface}
          onPress={onRightIconPress}
        />
        <Text
          numberOfLines={1}
          accessibilityRole="header"
          style={[brandType.title22, { flex: 1, color: colors.onSurface }]}>
          {selectedCount > 0
            ? i18n.t('CONVERSATION.HEADER.SELECTED_COUNT', { count: selectedCount })
            : i18n.t('CONVERSATION.HEADER.SELECT_ITEMS')}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onLeftIconPress}
          hitSlop={8}
          style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
          <Text style={[brandType.label14, { color: colors.primary }]}>
            {i18n.t(
              isSelectedAll
                ? 'CONVERSATION.HEADER.DESELECT_ALL'
                : 'CONVERSATION.HEADER.SELECT_ALL_TITLE',
            )}
          </Text>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      style={{
        height: 56,
        paddingLeft: 16,
        paddingRight: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <Text accessibilityRole="header" style={[brandType.title24, { color: colors.onSurface }]}>
        {i18n.t('CONVERSATION.HEADER.TITLE')}
      </Text>
      {showListActions ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(120)}
          style={{ flexDirection: 'row', gap: 4 }}>
          <View>
            <BrandIconButton
              icon="tune"
              label={i18n.t('CHATCLEAN.FILTERS.TITLE')}
              onPress={onFilterPress}
            />
            {advancedFiltersCount > 0 ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  minWidth: 16,
                  height: 16,
                  paddingHorizontal: 4,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primary,
                }}>
                <Text style={[brandType.label11, { color: colors.onPrimary }]}>
                  {advancedFiltersCount}
                </Text>
              </View>
            ) : null}
          </View>
          <ConversationFilterMenu onSelectConversations={onSelectConversations}>
            <BrandIconButton icon="moreVert" label={i18n.t('CONVERSATION.HEADER.MORE')} />
          </ConversationFilterMenu>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
};

export const ConversationHeaderPresenter = ({
  currentState,
  isSelectedAll,
  filtersAppliedCount,
  onLeftIconPress,
  onRightIconPress,
  onClearFilter,
  selectedCount = 0,
  advancedFiltersCount,
  onFilterPress,
  onSelectConversations,
  showListActions,
}: ConversationHeaderPresenterProps) => {
  const tailwind = useTailwind();
  const isModal = currentState === 'Filter' || currentState === 'Select';

  const isSplit = useIsSplitLayout();
  const actionItems = useMemo(
    () =>
      isModal ? (
        <SideToolbarButton
          icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />}
          onPress={onRightIconPress}
          accessibilityLabel={i18n.t('CONVERSATION.HEADER.CLOSE')}
        />
      ) : (
        <>
          <SideToolbarButton
            icon={<SearchIcon stroke={tailwind.color('text-gray-950')} />}
            onPress={onLeftIconPress}
            accessibilityLabel={i18n.t('CONVERSATION.HEADER.SEARCH')}
          />
          <ConversationFilterMenu>
            <SideToolbarButton
              icon={<FilterIcon stroke={tailwind.color('text-gray-950')} />}
              showBadge={filtersAppliedCount > 0}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.FILTER')}
            />
          </ConversationFilterMenu>
        </>
      ),
    [isModal, filtersAppliedCount, onLeftIconPress, onRightIconPress, tailwind],
  );
  const isSideLayout = useSideToolbar(actionItems, !isSplit);

  if (isSplit && currentState === 'Select') {
    return (
      <Animated.View style={tailwind.style('flex flex-row items-center px-4 pt-1 pb-3')}>
        <Animated.View style={tailwind.style('w-[124px] flex-row items-center')}>
          <GlassPillButton
            label={i18n.t(
              isSelectedAll
                ? 'CONVERSATION.HEADER.DESELECT_ALL'
                : 'CONVERSATION.HEADER.SELECT_ALL_TITLE',
            )}
            onPress={onLeftIconPress}
          />
        </Animated.View>
        <Text
          numberOfLines={1}
          accessibilityRole="header"
          style={tailwind.style(
            'flex-1 text-[17px] leading-[22px] font-inter-semibold-20 text-center text-gray-950',
          )}>
          {selectedCount > 0
            ? i18n.t('CONVERSATION.HEADER.SELECTED_COUNT', { count: selectedCount })
            : i18n.t('CONVERSATION.HEADER.SELECT_ITEMS')}
        </Text>
        <Animated.View style={tailwind.style('w-[124px] flex-row items-center justify-end')}>
          <GlassPillButton label={i18n.t('CONVERSATION.HEADER.DONE')} onPress={onRightIconPress} />
        </Animated.View>
      </Animated.View>
    );
  }

  if (isSplit) {
    return (
      <Animated.View style={tailwind.style('flex flex-row items-center px-4 pt-1 pb-3')}>
        <Animated.View style={tailwind.style('w-24 flex-row items-center')}>
          {currentState === 'Filter' ? (
            <GlassPillButton
              label={i18n.t('CONVERSATION.HEADER.CLEAR_FILTER')}
              onPress={onClearFilter}
              disabled={filtersAppliedCount === 0}
              count={filtersAppliedCount}
            />
          ) : (
            <GlassCircleButton
              icon={<SearchIcon stroke={tailwind.color('text-gray-950')} />}
              onPress={onLeftIconPress}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.SEARCH')}
            />
          )}
        </Animated.View>
        <HeaderTitle />
        <Animated.View style={tailwind.style('w-24 flex-row items-center justify-end')}>
          {isModal ? (
            <GlassCircleButton
              icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />}
              onPress={onRightIconPress}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.CLOSE')}
            />
          ) : (
            <ConversationFilterMenu>
              <GlassCircleButton
                icon={<FilterIcon stroke={tailwind.color('text-gray-950')} />}
                showBadge={filtersAppliedCount > 0}
                accessibilityLabel={i18n.t('CONVERSATION.HEADER.FILTER')}
              />
            </ConversationFilterMenu>
          )}
        </Animated.View>
      </Animated.View>
    );
  }

  if (isSideLayout) {
    return (
      <Animated.View style={tailwind.style('flex flex-row items-center gap-3 px-4 pt-2 pb-3')}>
        <LargeHeaderTitle
          title={
            currentState !== 'Select'
              ? i18n.t('CONVERSATION.HEADER.TITLE')
              : selectedCount > 0
                ? i18n.t('CONVERSATION.HEADER.SELECTED_COUNT', { count: selectedCount })
                : i18n.t('CONVERSATION.HEADER.SELECT_ITEMS')
          }
        />
        <SideLayoutListAction
          currentState={currentState}
          isSelectedAll={isSelectedAll}
          filtersAppliedCount={filtersAppliedCount}
          onLeftIconPress={onLeftIconPress}
          onClearFilter={onClearFilter}
        />
      </Animated.View>
    );
  }

  return (
    <BrandHeader
      {...{
        currentState,
        isSelectedAll,
        selectedCount,
        onLeftIconPress,
        onRightIconPress,
        advancedFiltersCount,
        onFilterPress,
        onSelectConversations,
        showListActions,
      }}
    />
  );
};
