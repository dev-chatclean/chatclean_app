// Conversation Filter Slice is used to manage the filters for the conversations screen

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ConversationFilterOptions } from '@/types';
import { RootState } from '@/store';

export type FilterState = Record<ConversationFilterOptions, string>;

export const defaultFilterState: FilterState = {
  assignee_type: 'me',
  status: 'open',
  sort_by: 'latest',
  inbox_id: '0',
  // ChatClean (CCV2-118): advanced filters. Labels are comma separated; the flags are 'true'/'false'.
  team_id: '0',
  labels: '',
  unattended: 'false',
  unread: 'false',
};

interface ConversationFilterState {
  filters: FilterState;
}

const initialState: ConversationFilterState = {
  filters: defaultFilterState,
};

const conversationFilterSlice = createSlice({
  name: 'conversationFilter',
  initialState,
  reducers: {
    setFilters: (
      state,
      action: PayloadAction<{ key: ConversationFilterOptions; value: string }>,
    ) => {
      const { key, value } = action.payload;
      state.filters[key] = value;
    },
    resetFilters: state => {
      state.filters = defaultFilterState;
    },
    setAdvancedFilters: (
      state,
      action: PayloadAction<
        Pick<FilterState, 'inbox_id' | 'team_id' | 'labels' | 'unattended' | 'unread'>
      >,
    ) => {
      state.filters = { ...state.filters, ...action.payload };
    },
  },
});

export const { setFilters, resetFilters, setAdvancedFilters } = conversationFilterSlice.actions;

export const selectFilters = (state: RootState) => state.conversationFilter.filters;

export default conversationFilterSlice.reducer;
