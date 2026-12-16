import { apiService } from '@/services/APIService';
import type { TemplateSendParams } from '@/types';

export interface ContactResult {
  id: number;
  name: string | null;
  phone_number: string | null;
  thumbnail: string | null;
}

export const onlyDigits = (value: string) => value.replace(/\D/g, '');

export const searchContacts = async (query: string) => {
  const { data } = await apiService.get<{ payload: ContactResult[] }>('contacts/search', {
    params: { q: query.trim() },
  });
  return data.payload;
};

// ChatClean (CCV2-117): contacts with the latest activity, listed before the agent types a search.
export const fetchRecentContacts = async () => {
  const { data } = await apiService.get<{ payload: ContactResult[] }>('contacts', {
    params: { sort: '-last_activity_at', page: 1 },
  });
  return data.payload;
};

// A number typed by hand may already belong to a contact; reuse it instead of failing on the
// server's unique phone number rule.
export const findOrCreateContactByPhone = async (phoneNumber: string, name: string) => {
  const digits = onlyDigits(phoneNumber);
  const matches = await searchContacts(digits);
  const existing = matches.find(contact => onlyDigits(contact.phone_number ?? '') === digits);
  if (existing) return existing;

  const { data } = await apiService.post<{ payload: { contact: ContactResult } }>('contacts', {
    name: name.trim() || phoneNumber,
    phone_number: phoneNumber,
  });
  return data.payload.contact;
};

export const createConversation = async (params: {
  inboxId: number;
  contactId: number;
  teamId: number | null;
  assigneeId: number;
  content: string;
  templateParams?: TemplateSendParams;
}) => {
  const { data } = await apiService.post<{ id: number }>('conversations', {
    inbox_id: params.inboxId,
    contact_id: params.contactId,
    team_id: params.teamId,
    assignee_id: params.assigneeId,
    message: params.content
      ? { content: params.content, template_params: params.templateParams }
      : undefined,
  });
  return data.id;
};
