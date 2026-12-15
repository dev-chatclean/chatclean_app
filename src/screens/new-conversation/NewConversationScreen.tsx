import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation } from '@react-navigation/native';

import { Avatar, Icon } from '@/components-next';
import { CloseIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectUserId } from '@/store/auth/authSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { teamActions } from '@/store/team/teamActions';
import { selectAllTeams } from '@/store/team/teamSelectors';
import type { Inbox } from '@/types/Inbox';
import type { NormalizedTemplate, TemplateSendParams } from '@/types';
import { getTemplatesForInbox } from '@/utils/messageTemplateUtils';
import { showToast } from '@/utils/toastUtils';
import WhatsAppTemplateItem from '@/screens/chat-screen/components/whatsapp-templates/WhatsAppTemplateItem';
import WhatsAppTemplateForm from '@/screens/chat-screen/components/whatsapp-templates/WhatsAppTemplateForm';
import i18n from '@/i18n';

import {
  ContactResult,
  createConversation,
  findOrCreateContactByPhone,
  onlyDigits,
  searchContacts,
} from './newConversationService';

// ChatClean (CCV2-119): start a conversation from the app — a typed number or an existing
// contact, the channel, an optional department, and the first message (a template on the
// official WhatsApp, since a new contact has no open reply window).

const BRAND_GREEN = '#237A3E';
const DEFAULT_COUNTRY_CODE = '55';
const MIN_PHONE_DIGITS = 8;
const SEARCH_DEBOUNCE_MS = 350;
const NONE = 0;

// Channels that reach a contact by phone number.
const PHONE_CHANNELS = ['Channel::Whatsapp', 'Channel::TwilioSms', 'Channel::Sms', 'Channel::Api'];

const needsTemplate = (inbox: Inbox | undefined) =>
  !!inbox &&
  (inbox.channelType === 'Channel::Whatsapp' ||
    (inbox.channelType === 'Channel::TwilioSms' && inbox.medium === 'whatsapp'));

type ContactMode = 'phone' | 'contact';

const Label = ({ text }: { text: string }) => {
  const tailwind = useTailwind();
  return (
    <Text style={tailwind.style('text-[13px] font-inter-580-24 uppercase text-gray-700')}>
      {text}
    </Text>
  );
};

const Chip = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[
        tailwind.style('h-9 px-3.5 rounded-full items-center justify-center border'),
        selected
          ? { backgroundColor: BRAND_GREEN, borderColor: BRAND_GREEN }
          : tailwind.style('bg-white border-gray-300'),
      ]}>
      <Text
        numberOfLines={1}
        style={tailwind.style(
          'text-[14px] font-inter-medium-24',
          selected ? 'text-white' : 'text-gray-900',
        )}>
        {label}
      </Text>
    </Pressable>
  );
};

export const NewConversationScreen = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const userId = useAppSelector(selectUserId);
  const teams = useAppSelector(selectAllTeams);
  const allInboxes = useAppSelector(selectAllInboxes);
  const inboxes = useMemo(
    () => allInboxes.filter(inbox => PHONE_CHANNELS.includes(inbox.channelType)),
    [allInboxes],
  );

  const [mode, setMode] = useState<ContactMode>('phone');
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ContactResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [contact, setContact] = useState<ContactResult | null>(null);
  const [inboxId, setInboxId] = useState(inboxes.length === 1 ? inboxes[0].id : NONE);
  const [teamId, setTeamId] = useState(NONE);
  const [message, setMessage] = useState('');
  const [template, setTemplate] = useState<NormalizedTemplate | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const inbox = inboxes.find(item => item.id === inboxId);
  const templateRequired = needsTemplate(inbox);
  const templates = useMemo(() => getTemplatesForInbox(inbox), [inbox]);

  useEffect(() => {
    dispatch(teamActions.fetchTeams());
  }, [dispatch]);

  useEffect(() => {
    if (mode !== 'contact' || query.trim().length < 2) {
      setResults([]);
      return;
    }
    setIsSearching(true);
    const timer = setTimeout(() => {
      searchContacts(query)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setIsSearching(false));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [mode, query]);

  const phoneNumber = `+${onlyDigits(countryCode)}${onlyDigits(phone)}`;
  const hasRecipient =
    mode === 'phone' ? onlyDigits(phone).length >= MIN_PHONE_DIGITS : contact !== null;
  const canContinue = hasRecipient && inboxId !== NONE && !isSaving;

  const close = () => navigation.dispatch(StackActions.pop());

  const submit = async (content: string, templateParams?: TemplateSendParams) => {
    if (!canContinue || !userId) return;
    setIsSaving(true);
    try {
      const recipient = contact ?? (await findOrCreateContactByPhone(phoneNumber, name));
      const conversationId = await createConversation({
        inboxId,
        contactId: recipient.id,
        teamId: teamId === NONE ? null : teamId,
        assigneeId: userId,
        content,
        templateParams,
      });
      await dispatch(conversationActions.fetchConversation(conversationId));
      showToast({ message: i18n.t('CHATCLEAN.NEW_CONVERSATION.SUCCESS') });
      navigation.dispatch(
        StackActions.replace('ChatScreen', {
          conversationId,
          isConversationOpenedExternally: false,
        }),
      );
    } catch {
      setIsSaving(false);
    }
  };

  if (template) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
        <WhatsAppTemplateForm
          template={template}
          onBack={() => setTemplate(null)}
          onSend={({ message: content, templateParams }) => submit(content, templateParams)}
        />
        {isSaving && (
          <View style={tailwind.style('absolute inset-0 items-center justify-center bg-blackA-A6')}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        )}
      </SafeAreaView>
    );
  }

  const inputStyle = tailwind.style(
    'h-12 px-3.5 rounded-xl border border-gray-300 bg-white',
    'text-[16px] font-inter-420-20 text-gray-950',
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <View style={tailwind.style('h-14 flex-row items-center gap-1 px-1')}>
        <Pressable
          onPress={close}
          disabled={isSaving}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={tailwind.style('h-12 w-12 items-center justify-center')}>
          <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={24} />
        </Pressable>
        <Text style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {i18n.t('CHATCLEAN.NEW_CONVERSATION.TITLE')}
        </Text>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={tailwind.style('px-4 pt-1 pb-6 gap-6')}>
        <View style={tailwind.style('gap-2.5')}>
          <Label text={i18n.t('CHATCLEAN.NEW_CONVERSATION.RECIPIENT')} />
          <View style={tailwind.style('flex-row rounded-2xl p-1 gap-1 bg-gray-100')}>
            {(['phone', 'contact'] as const).map(item => (
              <Pressable
                key={item}
                onPress={() => setMode(item)}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === item }}
                style={tailwind.style(
                  'flex-1 h-9 rounded-xl items-center justify-center',
                  mode === item ? 'bg-white shadow-sm' : '',
                )}>
                <Text style={tailwind.style('text-cxs font-inter-580-24 text-gray-950')}>
                  {i18n.t(
                    item === 'phone'
                      ? 'CHATCLEAN.NEW_CONVERSATION.BY_NUMBER'
                      : 'CHATCLEAN.NEW_CONVERSATION.BY_CONTACT',
                  )}
                </Text>
              </Pressable>
            ))}
          </View>

          {mode === 'phone' ? (
            <>
              <View style={tailwind.style('flex-row gap-2')}>
                <View style={tailwind.style('w-[84px]')}>
                  <TextInput
                    value={`+${countryCode}`}
                    onChangeText={value => setCountryCode(onlyDigits(value))}
                    keyboardType="phone-pad"
                    accessibilityLabel={i18n.t('CHATCLEAN.NEW_CONVERSATION.COUNTRY_CODE')}
                    style={inputStyle}
                  />
                </View>
                <View style={tailwind.style('flex-1')}>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.PHONE_PLACEHOLDER')}
                    placeholderTextColor={tailwind.color('text-gray-700')}
                    style={inputStyle}
                  />
                </View>
              </View>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.NAME_PLACEHOLDER')}
                placeholderTextColor={tailwind.color('text-gray-700')}
                style={inputStyle}
              />
            </>
          ) : contact ? (
            <View style={tailwind.style('flex-row items-center gap-3 p-3 rounded-xl bg-white')}>
              <Avatar size="xl" name={contact.name ?? ''} src={{ uri: contact.thumbnail ?? '' }} />
              <View style={tailwind.style('flex-1')}>
                <Text style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
                  {contact.name}
                </Text>
                <Text style={tailwind.style('text-[13px] text-gray-700')}>
                  {contact.phone_number}
                </Text>
              </View>
              <Pressable onPress={() => setContact(null)} hitSlop={8}>
                <Text
                  style={[tailwind.style('text-[14px] font-inter-580-24'), { color: BRAND_GREEN }]}>
                  {i18n.t('CHATCLEAN.NEW_CONVERSATION.CHANGE')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={tailwind.style('gap-2')}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
                placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.SEARCH_PLACEHOLDER')}
                placeholderTextColor={tailwind.color('text-gray-700')}
                style={inputStyle}
              />
              {isSearching && <ActivityIndicator />}
              {results.length > 0 && (
                <View style={tailwind.style('rounded-xl bg-white overflow-hidden')}>
                  {results.map((item, index) => (
                    <Pressable
                      key={item.id}
                      onPress={() => setContact(item)}
                      style={tailwind.style(
                        'flex-row items-center gap-3 px-3 py-2.5',
                        index > 0 ? 'border-t border-gray-100' : '',
                      )}>
                      <Avatar
                        size="lg"
                        name={item.name ?? ''}
                        src={{ uri: item.thumbnail ?? '' }}
                      />
                      <View style={tailwind.style('flex-1')}>
                        <Text
                          numberOfLines={1}
                          style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
                          {item.name}
                        </Text>
                        {item.phone_number ? (
                          <Text style={tailwind.style('text-[13px] text-gray-700')}>
                            {item.phone_number}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        <View style={tailwind.style('gap-2.5')}>
          <Label text={i18n.t('CHATCLEAN.NEW_CONVERSATION.INBOX')} />
          <View style={tailwind.style('flex-row flex-wrap gap-2')}>
            {inboxes.map(item => (
              <Chip
                key={item.id}
                label={item.name}
                selected={inboxId === item.id}
                onPress={() => {
                  setInboxId(item.id);
                  setTemplate(null);
                }}
              />
            ))}
          </View>
        </View>

        {teams.length > 0 && (
          <View style={tailwind.style('gap-2.5')}>
            <Label text={i18n.t('CHATCLEAN.FILTERS.TEAM')} />
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              <Chip
                label={i18n.t('CHATCLEAN.TRANSFER.NONE')}
                selected={teamId === NONE}
                onPress={() => setTeamId(NONE)}
              />
              {teams.map(team => (
                <Chip
                  key={team.id}
                  label={team.name}
                  selected={teamId === team.id}
                  onPress={() => setTeamId(team.id)}
                />
              ))}
            </View>
          </View>
        )}

        {inbox && templateRequired && (
          <View style={tailwind.style('gap-2.5')}>
            <Label text={i18n.t('CHATCLEAN.NEW_CONVERSATION.TEMPLATE')} />
            <Text style={tailwind.style('text-[13px] text-gray-700')}>
              {i18n.t('CHATCLEAN.NEW_CONVERSATION.TEMPLATE_HINT')}
            </Text>
            {templates.length === 0 ? (
              <Text style={tailwind.style('text-[14px] text-gray-900')}>
                {i18n.t('CHATCLEAN.NEW_CONVERSATION.NO_TEMPLATES')}
              </Text>
            ) : (
              <View style={tailwind.style('rounded-xl bg-white overflow-hidden')}>
                {templates.map((item, index) => (
                  <WhatsAppTemplateItem
                    key={item.id}
                    template={item}
                    isLastItem={index === templates.length - 1}
                    onPress={selected => canContinue && setTemplate(selected)}
                  />
                ))}
              </View>
            )}
            {!hasRecipient && (
              <Text style={tailwind.style('text-[13px] text-amber-900')}>
                {i18n.t('CHATCLEAN.NEW_CONVERSATION.RECIPIENT_FIRST')}
              </Text>
            )}
          </View>
        )}

        {inbox && !templateRequired && (
          <View style={tailwind.style('gap-2.5')}>
            <Label text={i18n.t('CHATCLEAN.NEW_CONVERSATION.MESSAGE')} />
            <TextInput
              value={message}
              onChangeText={setMessage}
              multiline
              textAlignVertical="top"
              placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.MESSAGE_PLACEHOLDER')}
              placeholderTextColor={tailwind.color('text-gray-700')}
              style={tailwind.style(
                'min-h-[96px] px-3.5 py-3 rounded-xl border border-gray-300 bg-white',
                'text-[16px] font-inter-420-20 text-gray-950',
              )}
            />
          </View>
        )}
      </KeyboardAwareScrollView>

      {!templateRequired && (
        <View
          style={tailwind.style(
            'flex-row gap-3 px-4 pt-3 border-t border-t-blackA-A3 bg-white',
            `pb-[${Math.max(insets.bottom, 12)}px]`,
          )}>
          <Pressable
            onPress={close}
            disabled={isSaving}
            accessibilityRole="button"
            style={tailwind.style(
              'flex-1 h-12 rounded-2xl items-center justify-center border border-gray-300 bg-white',
            )}>
            <Text style={tailwind.style('text-[15px] font-inter-580-24 text-gray-950')}>
              {i18n.t('CHATCLEAN.NEW_CONVERSATION.CANCEL')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => submit(message.trim())}
            disabled={!canContinue}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canContinue }}
            style={[
              tailwind.style('flex-1 h-12 rounded-2xl items-center justify-center'),
              { backgroundColor: BRAND_GREEN, opacity: canContinue ? 1 : 0.5 },
            ]}>
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={tailwind.style('text-[15px] font-inter-580-24 text-white')}>
                {i18n.t('CHATCLEAN.NEW_CONVERSATION.CONFIRM')}
              </Text>
            )}
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
};

export default NewConversationScreen;
