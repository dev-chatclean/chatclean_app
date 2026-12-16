import { useTailwind } from '@/theme/useTailwind';
import React, { useCallback, useEffect, useMemo } from 'react';
import { BackHandler } from 'react-native';
import Animated from 'react-native-reanimated';

import { useConversationListStateContext } from '@/context';
import { useHaptic, useSideTabBarLayout } from '@/utils';
import { countAdvancedFilters } from '@/utils/conversationUtils';
import { getFilteredConversations } from '@/store/conversation/conversationSelectors';
import { selectUserId } from '@/store/auth/authSelectors';
import {
  resetFilters,
  selectFilters,
  defaultFilterState,
  FilterState,
} from '@/store/conversation/conversationFilterSlice';
import {
  clearSelection,
  selectAll,
  selectSelectedConversations,
} from '@/store/conversation/conversationSelectedSlice';
import { selectCurrentState, setCurrentState } from '@/store/conversation/conversationHeaderSlice';
import { ConversationFilterBar } from '../conversation-filters';
import { ConversationHeaderPresenter } from './ConversationHeaderPresenter';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';

const getFiltersAppliedCount = (defaultState: FilterState, updatedState: FilterState): number => {
  let count = 0;
  for (const objKey in defaultState) {
    const key = objKey as keyof FilterState;
    if (defaultState[key] !== updatedState[key]) {
      count++;
    }
  }
  return count;
};

// ChatClean (CCV2-117): the filter and more buttons only apply to the Atendimentos tab.
export const ConversationHeader = ({ showListActions = true }: { showListActions?: boolean }) => {
  const tailwind = useTailwind();
  const currentState = useAppSelector(selectCurrentState);
  const sideTabBar = useSideTabBarLayout();

  const filters = useAppSelector(selectFilters);
  const dispatch = useAppDispatch();
  const userId = useAppSelector(selectUserId);
  const navigation = useNavigation();

  const { openedRowIndex } = useConversationListStateContext();

  const allConversations = useAppSelector(state =>
    getFilteredConversations(state, filters, userId),
  );

  const selectedConversations = useAppSelector(selectSelectedConversations);

  const isSelectedAll = useMemo(
    () => selectedConversations.length === allConversations.length,
    [selectedConversations, allConversations],
  );

  const hapticSuccess = useHaptic('success');

  useEffect(() => {
    if (currentState !== 'none') {
      openedRowIndex.value = -1;
    }
  }, [currentState, openedRowIndex]);

  const handleLeftIconPress = () => {
    if (currentState === 'Select') {
      if (isSelectedAll) {
        dispatch(clearSelection());
      } else {
        dispatch(selectAll(allConversations));
      }
    } else {
      // Navigate to search screen
      const pushToSearchScreen = StackActions.push('SearchScreen');
      navigation.dispatch(pushToSearchScreen);
    }
  };

  const exitSelectMode = useCallback(() => {
    dispatch(clearSelection());
    dispatch(setCurrentState('none'));
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      if (currentState !== 'Select') {
        return undefined;
      }
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        exitSelectMode();
        return true;
      });
      return () => subscription.remove();
    }, [currentState, exitSelectMode]),
  );

  const handleRightIconPress = () => {
    if (currentState === 'Filter') {
      dispatch(setCurrentState('none'));
    } else if (currentState === 'Select') {
      exitSelectMode();
    } else {
      dispatch(setCurrentState('Filter'));
    }
  };

  const filtersAppliedCount = useMemo(
    () => getFiltersAppliedCount(defaultFilterState, filters),
    [filters],
  );

  const handleFilterPress = () => {
    navigation.dispatch(StackActions.push('ConversationFilters'));
  };

  const handleSelectConversations = () => {
    dispatch(clearSelection());
    dispatch(setCurrentState('Select'));
  };

  const handleClearFilter = () => {
    hapticSuccess?.();
    dispatch(resetFilters());
  };

  return (
    <Animated.View
      style={[tailwind.style('z-10'), { paddingTop: sideTabBar?.contentTopPadding ?? 0 }]}>
      <ConversationHeaderPresenter
        currentState={currentState}
        isSelectedAll={isSelectedAll}
        selectedCount={selectedConversations.length}
        filtersAppliedCount={filtersAppliedCount}
        onLeftIconPress={handleLeftIconPress}
        onRightIconPress={handleRightIconPress}
        onClearFilter={handleClearFilter}
        advancedFiltersCount={countAdvancedFilters(filters)}
        onFilterPress={handleFilterPress}
        onSelectConversations={handleSelectConversations}
        showListActions={showListActions}
      />
      {currentState === 'Filter' ? <ConversationFilterBar /> : null}
    </Animated.View>
  );
};
