import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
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
import { useAppDispatch } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import { IOS_DESIGN } from '@/utils';
import { showToast } from '@/utils/toastUtils';

import { ClosingReason, getActiveClosingReasons } from './closingReasonService';

export type CloseConversationParams = {
  conversationIds: number[];
};

// The server takes a dot as the decimal separator; agents in Brazil type a comma.
const toSaleValue = (text: string) => text.trim().replace(',', '.');

// ChatClean (CCV2-115): closing a conversation asks for the reason, like the web (US 16). Without an
// active reason the conversation cannot be closed; the screen asks the agent to call an administrator.
const CloseConversationScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { conversationIds } = route.params as CloseConversationParams;

  const [reasons, setReasons] = useState<ClosingReason[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [saleValue, setSaleValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadReasons = useCallback(async () => {
    setIsLoading(true);
    try {
      setReasons(await getActiveClosingReasons());
    } catch {
      showToast({ message: i18n.t('CHATCLEAN.CLOSING.LOAD_ERROR') });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReasons();
  }, [loadReasons]);

  const selectedReason = reasons.find(reason => reason.id === selectedId);
  const asksSaleValue = !!selectedReason?.askSaleValue;
  const isSaleValueValid = saleValue.trim() !== '' && Number(toSaleValue(saleValue)) >= 0;
  const canSubmit = !!selectedReason && (!asksSaleValue || isSaleValueValid) && !isSaving;

  const close = () => {
    navigation.dispatch(StackActions.pop());
  };

  // If the server refuses (e.g. the reason was deactivated meanwhile), the list is reloaded.
  const submit = async () => {
    if (!canSubmit || !selectedReason) return;
    setIsSaving(true);
    const closing = {
      closing_reason_id: selectedReason.id,
      sale_value: asksSaleValue ? toSaleValue(saleValue) : null,
    };
    try {
      if (conversationIds.length === 1) {
        await dispatch(
          conversationActions.toggleConversationStatus({
            conversationId: conversationIds[0],
            payload: { status: 'resolved', snoozed_until: null, ...closing },
          }),
        ).unwrap();
      } else {
        await dispatch(
          conversationActions.bulkAction({
            type: 'Conversation',
            ids: conversationIds,
            fields: { status: 'resolved' },
            ...closing,
          }),
        ).unwrap();
      }
      showToast({ message: i18n.t('CONVERSATION.STATUS_CHANGE') });
      close();
    } catch (error) {
      const serverMessage = (error as { error?: string } | undefined)?.error;
      showToast({ message: serverMessage || i18n.t('CHATCLEAN.CLOSING.ERROR') });
      setSelectedId(null);
      await loadReasons();
    } finally {
      setIsSaving(false);
    }
  };

  const description =
    conversationIds.length > 1
      ? i18n.t('CHATCLEAN.CLOSING.BULK_DESCRIPTION', { count: conversationIds.length })
      : i18n.t('CHATCLEAN.CLOSING.DESCRIPTION');

  const body = (
    <KeyboardAwareScrollView
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={tailwind.style('px-4 pt-1 pb-6 gap-4')}>
      <Text style={tailwind.style('text-sm leading-5 font-inter-420-20 text-gray-900')}>
        {description}
      </Text>
      {isLoading ? (
        <ActivityIndicator color={tailwind.color('text-blue-800')} />
      ) : reasons.length === 0 ? (
        <Text style={tailwind.style('text-sm leading-5 font-inter-420-20 text-amber-900')}>
          {i18n.t('CHATCLEAN.CLOSING.NO_REASONS')}
        </Text>
      ) : (
        <View
          style={tailwind.style('rounded-[13px] bg-white border border-blackA-A3 overflow-hidden')}>
          {reasons.map((reason, index) => {
            const isSelected = reason.id === selectedId;
            return (
              <Pressable
                key={reason.id}
                onPress={() => setSelectedId(reason.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                style={tailwind.style(
                  'min-h-[48px] px-4 py-3 flex-row items-center justify-between',
                  index < reasons.length - 1 ? 'border-b border-b-blackA-A3' : '',
                  isSelected ? 'bg-blue-100' : '',
                )}>
                <Text
                  style={tailwind.style(
                    'flex-1 text-base leading-[22px] text-gray-950',
                    isSelected ? 'font-inter-medium-24' : 'font-inter-420-20',
                  )}>
                  {reason.name}
                </Text>
                {isSelected ? <Icon icon={<TickIcon />} size={20} /> : null}
              </Pressable>
            );
          })}
        </View>
      )}
      {asksSaleValue ? (
        <View style={tailwind.style('gap-1.5')}>
          <Text style={tailwind.style('text-sm leading-5 font-inter-medium-24 text-gray-950')}>
            {i18n.t('CHATCLEAN.CLOSING.SALE_VALUE_LABEL')}
          </Text>
          <TextInput
            value={saleValue}
            onChangeText={setSaleValue}
            keyboardType="decimal-pad"
            placeholder={i18n.t('CHATCLEAN.CLOSING.SALE_VALUE_PLACEHOLDER')}
            placeholderTextColor={tailwind.color('text-gray-700')}
            style={tailwind.style(
              'min-h-[48px] px-3.5 rounded-[10px] border border-gray-500 bg-white',
              'text-base leading-[22px] font-inter-420-20 text-gray-950',
            )}
          />
        </View>
      ) : null}
    </KeyboardAwareScrollView>
  );

  if (IOS_DESIGN) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
        <View style={tailwind.style('pt-3')}>
          <PaneHeader
            title={i18n.t('CHATCLEAN.CLOSING.TITLE')}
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
                label={i18n.t('CHATCLEAN.CLOSING.CONFIRM')}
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
          {i18n.t('CHATCLEAN.CLOSING.TITLE')}
        </Text>
      </View>
      {body}
      <View
        style={tailwind.style(
          'px-4 pt-3 border-t border-t-blackA-A3 bg-white',
          `pb-[${Math.max(insets.bottom, 12)}px]`,
        )}>
        <Button
          text={i18n.t('CHATCLEAN.CLOSING.CONFIRM')}
          handlePress={submit}
          disabled={!canSubmit}
          isLoading={isSaving}
        />
      </View>
    </SafeAreaView>
  );
};

export default CloseConversationScreen;
