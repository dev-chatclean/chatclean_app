import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { ContactService } from '@/store/contact/contactService';
import { updateContact } from '@/store/contact/contactSlice';
import { selectContactById } from '@/store/contact/contactSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { showToast } from '@/utils/toastUtils';

export const ContactBlockAction = ({ contactId }: { contactId: number }) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const blocked = useAppSelector(state => selectContactById(state, contactId)?.blocked);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'saving'>('loading');
  const [attempt, setAttempt] = useState(0);

  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let active = true;
    setState('loading');
    ContactService.getContact(contactId)
      .then(contact => {
        if (!active) return;
        dispatch(updateContact(contact));
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [contactId, dispatch, attempt, focused]);

  const save = async () => {
    setState('saving');
    try {
      const contact = await ContactService.setBlocked(contactId, !blocked);
      dispatch(updateContact(contact));
      showToast({
        message: i18n.t(
          contact.blocked ? 'CHATCLEAN.MODERATION.BLOCKED' : 'CHATCLEAN.MODERATION.UNBLOCKED',
        ),
      });
      setState('ready');
    } catch {
      setState('error');
    }
  };

  const title = i18n.t(blocked ? 'CHATCLEAN.MODERATION.UNBLOCK' : 'CHATCLEAN.MODERATION.BLOCK');
  const confirm = () =>
    Alert.alert(
      title,
      i18n.t(blocked ? 'CHATCLEAN.MODERATION.ALLOW' : 'CHATCLEAN.MODERATION.RESTRICT'),
      [
        { text: i18n.t('CHATCLEAN.PROFILE.CANCEL'), style: 'cancel' },
        { text: title, onPress: save, style: blocked ? 'default' : 'destructive' },
      ],
    );

  const busy = state === 'saving' || state === 'loading';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={state === 'error' ? () => setAttempt(value => value + 1) : confirm}
      style={tailwind.style('mx-4 mt-3 rounded-xl bg-white py-3 items-center')}>
      {busy ? (
        <ActivityIndicator />
      ) : (
        <Text
          style={tailwind.style(
            'text-base font-inter-580-24',
            blocked || state === 'error' ? 'text-blue-900' : 'text-red-700',
          )}>
          {state === 'error' ? i18n.t('CHATCLEAN.MODERATION.RETRY') : title}
        </Text>
      )}
    </Pressable>
  );
};
