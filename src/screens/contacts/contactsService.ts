import { apiService } from '@/services/APIService';
import type { ContactResult } from '@/screens/new-conversation/newConversationService';

type ContactsPage = { payload: ContactResult[]; meta: { count: number } };

// ChatClean (CCV2-125): one page of the account's contacts, in alphabetical order, or of the
// contacts that match a name, e-mail or phone search.
export const fetchContactsPage = async (page: number, query: string) => {
  const trimmed = query.trim();
  const { data } = trimmed
    ? await apiService.get<ContactsPage>('contacts/search', { params: { q: trimmed, page } })
    : await apiService.get<ContactsPage>('contacts', { params: { sort: 'name', page } });
  return data;
};
