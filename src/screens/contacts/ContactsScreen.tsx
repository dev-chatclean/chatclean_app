import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  type NavigationProp,
  type ParamListBase,
  StackActions,
  useNavigation,
} from '@react-navigation/native';

import { BrandIconButton } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import { useAppDispatch } from '@/hooks';
import { handleContactPress } from '@/screens/search/utils/handlers';
import { SearchPill } from '@/screens/pipeline/components/SheetParts';
import type { ContactResult } from '@/screens/new-conversation/newConversationService';
import { transformContact } from '@/utils/camelCaseKeys';
import i18n from '@/i18n';

import { ContactRow } from './ContactRow';
import { fetchContactsPage } from './contactsService';

const SEARCH_DEBOUNCE_MS = 350;

// ChatClean (CCV2-125): the address book of the Figma "Contatos" screen, opened from the Home
// shortcut. Lists every contact of the account (paged, alphabetical), searches by name, e-mail
// or phone, and opens the contact details on tap.
export const ContactsScreen = () => {
  const colors = useBrandColors();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const dispatch = useAppDispatch();
  const { bottom } = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState<ContactResult[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);
  const loaded = useRef<ContactResult[]>([]);

  const load = useCallback(async (nextPage: number, search: string) => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const { payload, meta } = await fetchContactsPage(nextPage, search);
      if (id !== requestId.current) return;
      const merged = nextPage === 1 ? payload : [...loaded.current, ...payload];
      loaded.current = merged;
      setContacts(merged);
      setHasMore(payload.length > 0 && merged.length < meta.count);
      setTotal(meta.count);
      setPage(nextPage);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => load(1, query), query ? SEARCH_DEBOUNCE_MS : 0);
    return () => clearTimeout(timer);
  }, [query, load]);

  const loadMore = () => {
    if (!loading && hasMore) load(page + 1, query);
  };

  const openContact = (contact: ContactResult) =>
    handleContactPress(navigation, transformContact(contact), dispatch);

  const searching = query.trim().length > 0;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          height: 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingLeft: 8,
          paddingRight: 16,
        }}>
        <BrandIconButton
          icon="arrowBack"
          color={colors.onSurface}
          label={i18n.t('CHATCLEAN.CONTACTS.BACK')}
          onPress={() => navigation.goBack()}
        />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            accessibilityRole="header"
            style={[brandType.title24, { color: colors.onSurface }]}>
            {i18n.t('CHATCLEAN.CONTACTS.TITLE')}
          </Text>
          {total !== null && !searching ? (
            <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
              {i18n.t('CHATCLEAN.CONTACTS.COUNT', { count: total })}
            </Text>
          ) : null}
        </View>
        <BrandIconButton
          icon="newAttendance"
          color={colors.primary}
          label={i18n.t('CHATCLEAN.NEW_CONVERSATION.TITLE')}
          onPress={() => navigation.dispatch(StackActions.push('NewConversation'))}
        />
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <SearchPill
          value={query}
          onChangeText={setQuery}
          placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.SEARCH_PLACEHOLDER')}
        />
      </View>
      <FlatList
        data={contacts}
        keyExtractor={item => String(item.id)}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingBottom: bottom + 24 }}
        renderItem={({ item, index }) => (
          <ContactRow contact={item} first={index === 0} onPress={() => openContact(item)} />
        )}
        ListFooterComponent={
          loading ? (
            <ActivityIndicator style={{ paddingVertical: 24 }} color={colors.primary} />
          ) : null
        }
        ListEmptyComponent={
          loading ? null : (
            <Text
              style={[
                brandType.body14,
                { color: colors.onSurfaceVariant, textAlign: 'center', padding: 32 },
              ]}>
              {i18n.t(
                searching ? 'CHATCLEAN.NEW_CONVERSATION.NO_CONTACTS' : 'CHATCLEAN.CONTACTS.EMPTY',
              )}
            </Text>
          )
        }
      />
    </SafeAreaView>
  );
};
