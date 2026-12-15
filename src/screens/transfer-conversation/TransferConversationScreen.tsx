import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation, useRoute } from '@react-navigation/native';

import { Button, Icon } from '@/components-next';
import { GlassCircleButton } from '@/components-next/side-toolbar/GlassCircleButton';
import { GlassPillButton } from '@/components-next/side-toolbar/GlassPillButton';
import { PaneHeader } from '@/navigation/split/PaneHeader';
import { CloseIcon, TickIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { teamActions } from '@/store/team/teamActions';
import { selectAllTeams } from '@/store/team/teamSelectors';
import { assignableAgentActions } from '@/store/assignable-agent/assignableAgentActions';
import { selectAssignableAgentsByInboxId } from '@/store/assignable-agent/assignableAgentSelectors';
import { selectUserId, selectUserThumbnail } from '@/store/auth/authSelectors';
import { IOS_DESIGN } from '@/utils';
import { showToast } from '@/utils/toastUtils';

export type TransferConversationParams = {
  conversationId: number;
};

type Option = { id: number; name: string };

const NONE = 0;

const OptionList = ({
  title,
  options,
  selectedId,
  onSelect,
}: {
  title: string;
  options: Option[];
  selectedId: number;
  onSelect: (id: number) => void;
}) => {
  const tailwind = useTailwind();
  const rows = [{ id: NONE, name: i18n.t('CHATCLEAN.TRANSFER.NONE') }, ...options];
  return (
    <View style={tailwind.style('gap-1.5')}>
      <Text style={tailwind.style('text-sm leading-5 font-inter-medium-24 text-gray-950')}>
        {title}
      </Text>
      <View
        style={tailwind.style('rounded-[13px] bg-white border border-blackA-A3 overflow-hidden')}>
        {rows.map((option, index) => {
          const isSelected = option.id === selectedId;
          return (
            <Pressable
              key={option.id}
              onPress={() => onSelect(option.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              style={tailwind.style(
                'min-h-[48px] px-4 py-3 flex-row items-center justify-between',
                index < rows.length - 1 ? 'border-b border-b-blackA-A3' : '',
                isSelected ? 'bg-blue-100' : '',
              )}>
              <Text
                style={tailwind.style(
                  'flex-1 text-base leading-[22px] text-gray-950',
                  isSelected ? 'font-inter-medium-24' : 'font-inter-420-20',
                )}>
                {option.name}
              </Text>
              {isSelected ? <Icon icon={<TickIcon />} size={20} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

// ChatClean (CCV2-116): transfer like the web (TransferConversationDialog): pick a team and/or an
// agent and leave an internal note. Without an agent the conversation waits in the team queue.
const TransferConversationScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { conversationId } = route.params as TransferConversationParams;

  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const inboxId = conversation?.inboxId ?? 0;
  const teams = useAppSelector(selectAllTeams);
  const agents = useAppSelector(state => selectAssignableAgentsByInboxId(state, inboxId, ''));
  const userId = useAppSelector(selectUserId);
  const userThumbnail = useAppSelector(selectUserThumbnail);

  const [teamId, setTeamId] = useState(NONE);
  const [agentId, setAgentId] = useState(NONE);
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    dispatch(teamActions.fetchTeams());
    if (inboxId) dispatch(assignableAgentActions.fetchAgents({ inboxIds: [inboxId] }));
  }, [dispatch, inboxId]);

  const canSubmit = (teamId !== NONE || agentId !== NONE) && !isSaving;

  const close = () => {
    navigation.dispatch(StackActions.pop());
  };

  const submit = async () => {
    if (!canSubmit || !conversation || !userId) return;
    setIsSaving(true);
    try {
      // The note goes first, while the sender still has access to the conversation.
      if (note.trim()) {
        await dispatch(
          conversationActions.sendMessage({
            conversationId,
            message: note.trim(),
            private: true,
            sender: { id: userId, thumbnail: userThumbnail },
          }),
        ).unwrap();
      }
      await dispatch(
        conversationActions.assignConversation({ conversationId, assigneeId: agentId }),
      ).unwrap();
      if (teamId !== NONE) {
        await dispatch(conversationActions.assignConversation({ conversationId, teamId })).unwrap();
      }
      if (conversation.status !== 'open') {
        await dispatch(
          conversationActions.toggleConversationStatus({
            conversationId,
            payload: { status: 'open', snoozed_until: null },
          }),
        ).unwrap();
      }
      showToast({ message: i18n.t('CHATCLEAN.TRANSFER.SUCCESS') });
      close();
    } catch {
      showToast({ message: i18n.t('CHATCLEAN.TRANSFER.FAILED') });
    } finally {
      setIsSaving(false);
    }
  };

  const body = (
    <KeyboardAwareScrollView
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={tailwind.style('px-4 pt-1 pb-6 gap-5')}>
      <OptionList
        title={i18n.t('CHATCLEAN.TRANSFER.TEAM')}
        options={teams.map(team => ({ id: team.id, name: team.name }))}
        selectedId={teamId}
        onSelect={setTeamId}
      />
      <OptionList
        title={i18n.t('CHATCLEAN.TRANSFER.AGENT')}
        options={agents.map(agent => ({ id: agent.id, name: agent.name ?? '' }))}
        selectedId={agentId}
        onSelect={setAgentId}
      />
      <View style={tailwind.style('gap-1.5')}>
        <Text style={tailwind.style('text-sm leading-5 font-inter-medium-24 text-gray-950')}>
          {i18n.t('CHATCLEAN.TRANSFER.NOTE')}
        </Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          placeholder={i18n.t('CHATCLEAN.TRANSFER.NOTE_PLACEHOLDER')}
          placeholderTextColor={tailwind.color('text-gray-700')}
          textAlignVertical="top"
          style={tailwind.style(
            'min-h-[96px] px-3.5 py-3 rounded-[10px] border border-gray-500 bg-white',
            'text-base leading-[22px] font-inter-420-20 text-gray-950',
          )}
        />
      </View>
    </KeyboardAwareScrollView>
  );

  if (IOS_DESIGN) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
        <View style={tailwind.style('pt-3')}>
          <PaneHeader
            title={i18n.t('CHATCLEAN.TRANSFER.TITLE')}
            left={
              <GlassCircleButton
                icon={<CloseIcon stroke={tailwind.color('text-gray-950')} strokeWidth={1.5} />}
                onPress={close}
                disabled={isSaving}
                accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
              />
            }
            right={
              <GlassPillButton
                label={i18n.t('CHATCLEAN.TRANSFER.CONFIRM')}
                onPress={submit}
                disabled={!canSubmit}
                isLoading={isSaving}
              />
            }
          />
        </View>
        {body}
      </SafeAreaView>
    );
  }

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
        <Text
          numberOfLines={1}
          style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {i18n.t('CHATCLEAN.TRANSFER.TITLE')}
        </Text>
      </View>
      {body}
      <View
        style={tailwind.style(
          'px-4 pt-3 border-t border-t-blackA-A3 bg-white',
          `pb-[${Math.max(insets.bottom, 12)}px]`,
        )}>
        <Button
          text={i18n.t('CHATCLEAN.TRANSFER.CONFIRM')}
          handlePress={submit}
          disabled={!canSubmit}
          isLoading={isSaving}
        />
      </View>
    </SafeAreaView>
  );
};

export default TransferConversationScreen;
