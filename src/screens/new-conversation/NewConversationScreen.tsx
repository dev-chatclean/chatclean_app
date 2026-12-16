import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation } from '@react-navigation/native';

import { Avatar, getInitials } from '@/components-next';
import { BrandIcon, PressableScale } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectUserId } from '@/store/auth/authSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { teamActions } from '@/store/team/teamActions';
import { selectAllTeams } from '@/store/team/teamSelectors';
import type { Inbox } from '@/types/Inbox';
import type { NormalizedTemplate, TemplateSendParams } from '@/types';
import { expandTabs } from '@/utils/expandTabs';
import {
  getHeaderSubtitle,
  getTemplatesForInbox,
  renderTemplateLabel,
} from '@/utils/messageTemplateUtils';
import { showToast } from '@/utils/toastUtils';
import WhatsAppTemplateForm from '@/screens/chat-screen/components/whatsapp-templates/WhatsAppTemplateForm';
import { Chip, SectionLabel } from '@/screens/pipeline/components/Chip';
import {
  PillButton,
  SheetFooter,
  SheetHeader,
  useFieldStyles,
} from '@/screens/pipeline/components/SheetParts';
import i18n from '@/i18n';

import {
  ContactResult,
  createConversation,
  fetchRecentContacts,
  findOrCreateContactByPhone,
  onlyDigits,
  searchContacts,
} from './newConversationService';

// ChatClean (CCV2-119): start a conversation from the app — a typed number or an existing
// contact, the channel, an optional department, and the first message (a template on the
// official WhatsApp, since a new contact has no open reply window).
// ChatClean (CCV2-117): drawn as the Figma "Novo atendimento" modal, with the contact list of
// the Figma "Contatos" screen (latest contacts first, then search results).

const DEFAULT_COUNTRY_CODE = '55';
const MIN_PHONE_DIGITS = 8;
const SEARCH_DEBOUNCE_MS = 350;
const NONE = 0;
const SEGMENT_GAP = 4;

// Channels that reach a contact by phone number.
const PHONE_CHANNELS = ['Channel::Whatsapp', 'Channel::TwilioSms', 'Channel::Sms', 'Channel::Api'];

const needsTemplate = (inbox: Inbox | undefined) =>
  !!inbox &&
  (inbox.channelType === 'Channel::Whatsapp' ||
    (inbox.channelType === 'Channel::TwilioSms' && inbox.medium === 'whatsapp'));

type ContactMode = 'phone' | 'contact';
const MODES: ContactMode[] = ['phone', 'contact'];

// "Número | Contato existente" with the white pill sliding under the picked option.
const ModeSwitch = ({
  mode,
  onChange,
}: {
  mode: ContactMode;
  onChange: (mode: ContactMode) => void;
}) => {
  const colors = useBrandColors();
  const [segmentWidth, setSegmentWidth] = useState(0);
  const offset = useSharedValue(0);

  useEffect(() => {
    offset.value = withTiming(MODES.indexOf(mode) * (segmentWidth + SEGMENT_GAP), {
      duration: 300,
    });
  }, [mode, segmentWidth, offset]);

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <View
      onLayout={event =>
        setSegmentWidth((event.nativeEvent.layout.width - 8 - SEGMENT_GAP) / MODES.length)
      }
      style={{
        flexDirection: 'row',
        gap: SEGMENT_GAP,
        padding: 4,
        borderRadius: 999,
        backgroundColor: colors.surfaceContainer,
      }}>
      {segmentWidth > 0 ? (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 4,
              bottom: 4,
              left: 4,
              width: segmentWidth,
              borderRadius: 999,
              backgroundColor: colors.background,
              shadowColor: '#000000',
              shadowOpacity: 0.05,
              shadowRadius: 2,
              shadowOffset: { width: 0, height: 1 },
              elevation: 1,
            },
            pillStyle,
          ]}
        />
      ) : null}
      {MODES.map(item => (
        <Pressable
          key={item}
          onPress={() => onChange(item)}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === item }}
          style={{ flex: 1, height: 32, alignItems: 'center', justifyContent: 'center' }}>
          <Text
            numberOfLines={1}
            style={[
              brandType.label14,
              { color: mode === item ? colors.primary : colors.onSurfaceVariant },
            ]}>
            {i18n.t(
              item === 'phone'
                ? 'CHATCLEAN.NEW_CONVERSATION.BY_NUMBER'
                : 'CHATCLEAN.NEW_CONVERSATION.BY_CONTACT',
            )}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};

const ContactAvatar = ({ contact }: { contact: ContactResult }) => {
  const colors = useBrandColors();
  const name = contact.name ?? contact.phone_number ?? '';
  return (
    <Avatar
      size="2xl"
      name={name}
      src={contact.thumbnail ? { uri: contact.thumbnail } : undefined}
      fallback={
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primaryContainer,
          }}>
          <Text style={[brandType.label14, { color: colors.primary }]}>
            {getInitials(name) ?? '#'}
          </Text>
        </View>
      }
    />
  );
};

const ContactRow = ({
  contact,
  selected,
  first,
  trailing,
  onPress,
}: {
  contact: ContactResult;
  selected?: boolean;
  first?: boolean;
  trailing?: React.ReactNode;
  onPress?: () => void;
}) => {
  const colors = useBrandColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.outlineSoft,
        backgroundColor: pressed || selected ? colors.surfaceContainer : 'transparent',
      })}>
      <ContactAvatar contact={contact} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={1} style={[brandType.label16, { color: colors.onSurface }]}>
          {contact.name}
        </Text>
        {contact.phone_number ? (
          <Text numberOfLines={1} style={[brandType.body14, { color: colors.onSurfaceVariant }]}>
            {contact.phone_number}
          </Text>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
};

// Template preview of the Figma modal: name, category and language, the text and its buttons.
const TemplateCard = ({
  template,
  disabled,
  onPress,
}: {
  template: NormalizedTemplate;
  disabled: boolean;
  onPress: () => void;
}) => {
  const colors = useBrandColors();
  const subtitle = getHeaderSubtitle(template);
  const meta = [template.category, template.language].filter(Boolean).join(' · ');
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={template.name}
      style={{
        gap: 10,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.outlineStrong,
        backgroundColor: colors.surfaceLow,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text numberOfLines={1} style={[brandType.label14, { flex: 1, color: colors.onSurface }]}>
          {template.name}
        </Text>
        {meta ? (
          <Text style={[brandType.mono12, { color: colors.onSurfaceVariant }]}>{meta}</Text>
        ) : null}
      </View>
      {subtitle ? (
        <Text style={[brandType.label14, { color: colors.onSurface }]}>{expandTabs(subtitle)}</Text>
      ) : null}
      <Text style={[brandType.body14, { color: colors.onSurface }]}>
        {expandTabs(renderTemplateLabel(template.body))}
      </Text>
      {template.actions && template.actions.length > 0 ? (
        <View
          style={{
            gap: 6,
            paddingTop: 8,
            borderTopWidth: 1,
            borderTopColor: colors.outlineStrong,
          }}>
          {template.actions.map((action, index) => (
            <View
              key={`${index}-${action}`}
              style={{
                height: 32,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                backgroundColor: colors.primaryContainer,
              }}>
              <BrandIcon name="template" size={16} color={colors.primary} />
              <Text numberOfLines={1} style={[brandType.label12, { color: colors.primary }]}>
                {action}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </PressableScale>
  );
};

export const NewConversationScreen = () => {
  const colors = useBrandColors();
  const fields = useFieldStyles();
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
  const [recent, setRecent] = useState<ContactResult[]>([]);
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

  // The latest contacts fill the list until the agent types a search.
  useEffect(() => {
    if (mode !== 'contact' || recent.length) return;
    fetchRecentContacts()
      .then(setRecent)
      .catch(() => setRecent([]));
  }, [mode, recent.length]);

  useEffect(() => {
    if (mode !== 'contact' || query.trim().length < 2) {
      setResults([]);
      setIsSearching(false);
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
  const searching = query.trim().length >= 2;
  const listed = searching ? results : recent;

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
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}>
        <WhatsAppTemplateForm
          template={template}
          onBack={() => setTemplate(null)}
          onSend={({ message: content, templateParams }) => submit(content, templateParams)}
        />
        {isSaving && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.scrim,
            }}>
            <ActivityIndicator color={colors.onPrimary} />
          </View>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
        <SheetHeader
          icon="icon40"
          title={i18n.t('CHATCLEAN.NEW_CONVERSATION.TITLE')}
          onClose={close}
          closeDisabled={isSaving}
        />
      </View>

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 16 }}>
        <View style={{ gap: 8 }}>
          <SectionLabel text={i18n.t('CHATCLEAN.NEW_CONVERSATION.RECIPIENT')} />
          <ModeSwitch mode={mode} onChange={setMode} />

          {mode === 'phone' ? (
            <>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={`+${countryCode}`}
                  onChangeText={value => setCountryCode(onlyDigits(value))}
                  keyboardType="phone-pad"
                  accessibilityLabel={i18n.t('CHATCLEAN.NEW_CONVERSATION.COUNTRY_CODE')}
                  style={[fields.input, { width: 73, textAlign: 'center', paddingHorizontal: 8 }]}
                />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.PHONE_PLACEHOLDER')}
                  placeholderTextColor={fields.placeholder}
                  accessibilityLabel={i18n.t('CHATCLEAN.NEW_CONVERSATION.PHONE_PLACEHOLDER')}
                  style={[fields.input, { flex: 1 }]}
                />
              </View>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.NAME_PLACEHOLDER')}
                placeholderTextColor={fields.placeholder}
                accessibilityLabel={i18n.t('CHATCLEAN.NEW_CONVERSATION.NAME_PLACEHOLDER')}
                style={fields.input}
              />
            </>
          ) : contact ? (
            <View
              style={{
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.outlineVariant,
                backgroundColor: colors.surfaceLow,
                overflow: 'hidden',
              }}>
              <ContactRow
                contact={contact}
                first
                trailing={
                  <Pressable
                    onPress={() => setContact(null)}
                    hitSlop={8}
                    accessibilityRole="button">
                    <Text style={[brandType.label14, { color: colors.primary }]}>
                      {i18n.t('CHATCLEAN.NEW_CONVERSATION.CHANGE')}
                    </Text>
                  </Pressable>
                }
              />
            </View>
          ) : (
            <>
              <View style={[fields.box, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
                <BrandIcon name="search" size={18} color={colors.onSurfaceVariant} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                  placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.SEARCH_PLACEHOLDER')}
                  placeholderTextColor={fields.placeholder}
                  accessibilityLabel={i18n.t('CHATCLEAN.NEW_CONVERSATION.SEARCH_PLACEHOLDER')}
                  style={[fields.input, { flex: 1, borderWidth: 0, paddingHorizontal: 0 }]}
                />
                {isSearching ? <ActivityIndicator size="small" color={colors.primary} /> : null}
              </View>
              {!searching && recent.length > 0 ? (
                <SectionLabel text={i18n.t('CHATCLEAN.NEW_CONVERSATION.RECENT_CONTACTS')} />
              ) : null}
              {listed.length > 0 ? (
                <View
                  style={{
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.outlineStrong,
                    backgroundColor: colors.background,
                    overflow: 'hidden',
                  }}>
                  {listed.map((item, index) => (
                    <ContactRow
                      key={item.id}
                      contact={item}
                      first={index === 0}
                      onPress={() => setContact(item)}
                    />
                  ))}
                </View>
              ) : searching && !isSearching ? (
                <Text
                  style={[
                    brandType.body14,
                    { color: colors.onSurfaceVariant, textAlign: 'center', paddingVertical: 16 },
                  ]}>
                  {i18n.t('CHATCLEAN.NEW_CONVERSATION.NO_CONTACTS')}
                </Text>
              ) : null}
            </>
          )}
        </View>

        <View style={{ gap: 8 }}>
          <SectionLabel text={i18n.t('CHATCLEAN.NEW_CONVERSATION.INBOX')} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {inboxes.map(item => {
              const selected = inboxId === item.id;
              const ink = selected ? colors.onPrimary : colors.onSurfaceVariant;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setInboxId(item.id);
                    setTemplate(null);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => ({
                    maxWidth: '100%',
                    height: 34,
                    paddingHorizontal: 16,
                    borderRadius: 999,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    backgroundColor: selected ? colors.primary : colors.surfaceContainer,
                    opacity: pressed ? 0.85 : 1,
                  })}>
                  <BrandIcon name="whatsapp" size={18} color={ink} />
                  <Text
                    numberOfLines={1}
                    style={[brandType.label12, { flexShrink: 1, color: ink }]}>
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {teams.length > 0 ? (
          <View style={{ gap: 8 }}>
            <SectionLabel text={i18n.t('CHATCLEAN.FILTERS.TEAM')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip
                tone="tonal"
                label={i18n.t('CHATCLEAN.TRANSFER.NONE')}
                selected={teamId === NONE}
                onPress={() => setTeamId(NONE)}
              />
              {teams.map(team => (
                <Chip
                  key={team.id}
                  tone="tonal"
                  label={team.name}
                  selected={teamId === team.id}
                  onPress={() => setTeamId(team.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        {inbox && templateRequired ? (
          <View style={{ gap: 8 }}>
            <View style={{ gap: 2 }}>
              <SectionLabel text={i18n.t('CHATCLEAN.NEW_CONVERSATION.TEMPLATE')} />
              <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                {i18n.t('CHATCLEAN.NEW_CONVERSATION.TEMPLATE_HINT')}
              </Text>
            </View>
            {templates.length === 0 ? (
              <Text style={[brandType.body14, { color: colors.onSurface }]}>
                {i18n.t('CHATCLEAN.NEW_CONVERSATION.NO_TEMPLATES')}
              </Text>
            ) : (
              templates.map(item => (
                <TemplateCard
                  key={item.id}
                  template={item}
                  disabled={!canContinue}
                  onPress={() => setTemplate(item)}
                />
              ))
            )}
            {templates.length > 0 ? (
              <Text
                style={[
                  brandType.body12,
                  { color: hasRecipient ? colors.primary : colors.onSurfaceVariant },
                ]}>
                {i18n.t(
                  hasRecipient
                    ? 'CHATCLEAN.NEW_CONVERSATION.TEMPLATE_READY'
                    : 'CHATCLEAN.NEW_CONVERSATION.RECIPIENT_FIRST',
                )}
              </Text>
            ) : null}
          </View>
        ) : null}

        {inbox && !templateRequired ? (
          <View style={{ gap: 8 }}>
            <SectionLabel text={i18n.t('CHATCLEAN.NEW_CONVERSATION.MESSAGE')} />
            <TextInput
              value={message}
              onChangeText={setMessage}
              multiline
              textAlignVertical="top"
              placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.MESSAGE_PLACEHOLDER')}
              placeholderTextColor={fields.placeholder}
              accessibilityLabel={i18n.t('CHATCLEAN.NEW_CONVERSATION.MESSAGE')}
              style={fields.multiline}
            />
          </View>
        ) : null}
      </KeyboardAwareScrollView>

      {!templateRequired ? (
        <SheetFooter bottom={insets.bottom}>
          <PillButton
            icon="send"
            label={i18n.t('CHATCLEAN.NEW_CONVERSATION.CONFIRM')}
            onPress={() => submit(message.trim())}
            disabled={!canContinue}
            loading={isSaving}
          />
        </SheetFooter>
      ) : null}
    </SafeAreaView>
  );
};

export default NewConversationScreen;
