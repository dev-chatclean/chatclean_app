import React, { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { StackActions, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';

import i18n from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { useRefsContext } from '@/context';
import { BottomSheetHeader, AvailabilityStatusList, SwitchAccount } from '@/components-next';
import { BrandIcon } from '@/components-next/brand';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { PhoneOutlineIcon } from '@/svg-icons';
import { brandType, useBrandColors, type BrandColors } from '@/theme/brand';
import type { Account, AvailabilityStatus } from '@/types';
import { useHaptic } from '@/utils';
import { switchAccount } from '@/utils/accountUtils';
import { showToast } from '@/utils/toastUtils';
import AnalyticsHelper from '@/utils/analyticsUtils';
import { PROFILE_EVENTS } from '@/constants/analyticsEvents';
import { RecentSearches } from '@/screens/search/utils/recentSearches';
import { SettingsRow, SettingsSection } from '@/screens/settings/components/SettingsGroup';
import { WorkPausedNote } from '@/screens/settings/components/WorkPausedNote';
import { useWorkPreferences } from '@/screens/settings/hooks/useWorkPreferences';
import {
  selectAccounts,
  selectCurrentUserAvailability,
  selectSupportsWorkPreferences,
  selectUser,
} from '@/store/auth/authSelectors';
import { authActions } from '@/store/auth/authActions';
import { logout } from '@/store/auth/authSlice';
import { callActions } from '@/store/call/callActions';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { selectPushToken } from '@/store/settings/settingsSelectors';
import { getVoipToken } from '@/services/voice/chatwootCalls';
import { isVoiceCallEnabled } from '@/utils/inboxUtils';

const AVATAR_SIZE = 64;
const STATUS_DOT = 14;

const statusColor = (status: AvailabilityStatus, colors: BrandColors) => {
  if (status === 'online') return colors.primary;
  if (status === 'busy') return colors.busy;
  return colors.offline;
};

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0))
    .join('')
    .toUpperCase();

type ProfileAvatarProps = { name: string; url?: string; status: AvailabilityStatus };

// ChatClean (CCV2-117): 64pt avatar with the initials in Alata and the availability dot.
const ProfileAvatar = ({ name, url, status }: ProfileAvatarProps) => {
  const colors = useBrandColors();
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <View
      style={{
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primaryContainer,
      }}>
      {url && !imageFailed ? (
        <Image
          source={{ uri: url }}
          onError={() => setImageFailed(true)}
          style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 }}
        />
      ) : (
        <Text style={[brandType.title22, { color: colors.primary }]}>{initialsOf(name)}</Text>
      )}
      <View
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          width: STATUS_DOT,
          height: STATUS_DOT,
          borderRadius: STATUS_DOT / 2,
          borderWidth: 2,
          borderColor: colors.background,
          backgroundColor: statusColor(status, colors),
        }}
      />
    </View>
  );
};

// ChatClean (CCV2-125): the profile now lives at the top of the Settings tab. This hook gives
// that screen the profile card, the availability and account rows, the sign out button and
// the sheets they open.
export const useProfileSection = () => {
  const colors = useBrandColors();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const hapticSelection = useHaptic();
  const reduceMotion = useReducedMotion();
  const { userAvailabilityStatusSheetRef, switchAccountSheetRef } = useRefsContext();

  const user = useAppSelector(selectUser);
  const { name = '', email, avatar_url: avatarUrl, account_id: activeAccountId } = user || {};
  const accounts = (useAppSelector(selectAccounts) || []) as Account[];
  const activeAccountName = accounts.find(account => account.id === activeAccountId)?.name || '';
  const enableAccountSwitch = accounts.length > 1;
  const pushToken = useAppSelector(selectPushToken);

  const savedAvailabilityStatus =
    (useAppSelector(selectCurrentUserAvailability) as AvailabilityStatus) || 'offline';
  const [pendingAvailability, setPendingAvailability] = useState<AvailabilityStatus | null>(null);
  const availabilityStatus = pendingAvailability ?? savedAvailabilityStatus;
  const isOnline = availabilityStatus === 'online';

  const hasVoiceInbox = useAppSelector(state => selectAllInboxes(state).some(isVoiceCallEnabled));
  const supportsWorkPreferences = useAppSelector(selectSupportsWorkPreferences);
  const showWorkPreferences = hasVoiceInbox && supportsWorkPreferences;
  const {
    preferences: workPreferences,
    isLocked: isWorkPreferenceLocked,
    toggle: toggleWorkPreference,
  } = useWorkPreferences();

  const openAvailability = () => {
    hapticSelection?.();
    userAvailabilityStatusSheetRef.current?.present();
  };

  const changeAvailabilityStatus = (updatedStatus: string) => {
    userAvailabilityStatusSheetRef.current?.dismiss();
    AnalyticsHelper.track(PROFILE_EVENTS.TOGGLE_AVAILABILITY_STATUS, {
      from: availabilityStatus,
      to: updatedStatus,
    });
    const payload = { profile: { availability: updatedStatus, account_id: activeAccountId } };
    setPendingAvailability(updatedStatus as AvailabilityStatus);
    // @ts-expect-error TODO: Fix typing for dispatch
    dispatch(authActions.updateAvailability(payload))
      .unwrap()
      .catch(() => showToast({ message: i18n.t('SETTINGS.AVAILABILITY_ERROR') }))
      .finally(() => setPendingAvailability(null));
  };

  const changeAccount = (accountId: number) => {
    switchAccountSheetRef.current?.dismiss();
    if (!switchAccount(dispatch, accountId)) return;
    navigation.dispatch(StackActions.replace('Tab'));
  };

  const signOut = useCallback(async () => {
    // Server hangup requires the current session.
    await dispatch(callActions.endLocalCalls()).catch(() => {});
    await AsyncStorage.removeItem('cwCookie');
    await RecentSearches.clearAll();
    await dispatch(settingsActions.removeDevice({ pushToken }));
    const voipToken = getVoipToken();
    if (voipToken) await dispatch(settingsActions.removeDevice({ pushToken: voipToken }));
    dispatch(logout());
  }, [dispatch, pushToken]);

  // ChatClean (CCV2-117): confirm before signing out, as in the prototype.
  const confirmSignOut = () =>
    Alert.alert(
      i18n.t('CHATCLEAN.PROFILE.LOGOUT_CONFIRM_TITLE'),
      i18n.t('CHATCLEAN.PROFILE.LOGOUT_CONFIRM_MESSAGE'),
      [
        { text: i18n.t('CHATCLEAN.PROFILE.CANCEL'), style: 'cancel' },
        { text: i18n.t('CHATCLEAN.PROFILE.LOGOUT'), style: 'destructive', onPress: signOut },
      ],
    );

  const entering = (delay: number) =>
    reduceMotion ? undefined : FadeInDown.duration(320).delay(delay);

  const card = (
    <Animated.View
      entering={entering(0)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: 16,
        borderRadius: 16,
        backgroundColor: colors.surfaceLow,
      }}>
      <ProfileAvatar name={name} url={avatarUrl} status={availabilityStatus} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          accessibilityRole="header"
          style={[brandType.label18, { color: colors.onSurface }]}>
          {name}
        </Text>
        <Text numberOfLines={1} style={[brandType.body14, { color: colors.onSurfaceVariant }]}>
          {email}
        </Text>
      </View>
    </Animated.View>
  );

  const section = (
    <Animated.View entering={entering(60)} style={{ gap: 8 }}>
      <SettingsSection title={i18n.t('CHATCLEAN.PROFILE.SECTION')}>
        <SettingsRow
          icon="status"
          title={i18n.t('CHATCLEAN.PROFILE.STATUS')}
          subtitle={i18n.t(`AVAILABILITY.${availabilityStatus.toUpperCase()}`)}
          accentSubtitle={availabilityStatus === 'online'}
          onPress={openAvailability}
        />
        {showWorkPreferences ? (
          <SettingsRow
            icon="chat"
            title={i18n.t('SETTINGS.RECEIVE_CONVERSATIONS')}
            inactive={!isOnline}
            toggle={{
              value: workPreferences.accepts_conversations,
              locked: isWorkPreferenceLocked('accepts_conversations'),
            }}
            onPress={() => toggleWorkPreference('accepts_conversations')}
          />
        ) : null}
        {showWorkPreferences ? (
          <SettingsRow
            icon={<PhoneOutlineIcon stroke={colors.primary} />}
            title={i18n.t('SETTINGS.RECEIVE_VOICE_CALLS')}
            inactive={!isOnline}
            toggle={{
              value: workPreferences.accepts_calls,
              locked: isWorkPreferenceLocked('accepts_calls'),
            }}
            onPress={() => toggleWorkPreference('accepts_calls')}
          />
        ) : null}
        <SettingsRow
          icon="switchAccount"
          title={i18n.t('CHATCLEAN.PROFILE.SWITCH_ACCOUNT')}
          subtitle={activeAccountName}
          onPress={enableAccountSwitch ? () => switchAccountSheetRef.current?.present() : undefined}
        />
      </SettingsSection>
      {showWorkPreferences && !isOnline ? <WorkPausedNote /> : null}
    </Animated.View>
  );

  const signOutButton = (
    <Pressable
      accessibilityRole="button"
      onPress={confirmSignOut}
      style={({ pressed }) => ({
        height: 42,
        borderRadius: 999,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: colors.errorContainer,
        opacity: pressed ? 0.8 : 1,
      })}>
      <BrandIcon name="logout" size={18} color={colors.onErrorContainer} />
      <Text style={[brandType.label14, { color: colors.onErrorContainer }]}>
        {i18n.t('CHATCLEAN.PROFILE.LOGOUT')}
      </Text>
    </Pressable>
  );

  const sheets = (
    <>
      <Sheet ref={userAvailabilityStatusSheetRef} height={190}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.SET_AVAILABILITY')} />
        <AvailabilityStatusList
          changeAvailabilityStatus={changeAvailabilityStatus}
          availabilityStatus={availabilityStatus}
        />
      </Sheet>
      <Sheet ref={switchAccountSheetRef} detents={[0.5]}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.SWITCH_ACCOUNT')} />
        <SwitchAccount
          currentAccountId={activeAccountId}
          changeAccount={changeAccount}
          accounts={accounts}
        />
      </Sheet>
    </>
  );

  return { card, section, signOutButton, sheets };
};
