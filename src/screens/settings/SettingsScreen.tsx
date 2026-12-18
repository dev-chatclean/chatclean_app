import { useTailwind } from '@/theme/useTailwind';
import { useEffect, useState, useRef } from 'react';
import {
  StatusBar,
  Text,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import DeviceInfo from 'react-native-device-info';
import ChatWootWidget from '@chatwoot/react-native-widget';
import { useSelector } from 'react-redux';
import * as Application from 'expo-application';

import i18n from 'i18n';
import { HELP_URL } from '@/constants/url';
import { openURL } from '@/utils/urlUtils';
import { runningUpdateId } from '@/utils/updateUtils';

import { BottomSheetHeader, LanguageList, NotificationPreferences } from '@/components-next';
import { AppearancePicker } from './components/AppearancePicker';
import { Theme } from '@/types/common/Theme';
import { selectTheme } from '@/store/settings/settingsSelectors';
import { SheetRef } from '@/components-next/common/sheet/Sheet';
import { Sheet } from '@/components-next/common/sheet/Sheet';

import { LANGUAGES } from '@/constants';
import { useRefsContext } from '@/context';
import { TranslateIcon } from '@/svg-icons';

import { IOS_DESIGN, useHaptic, useIsSplitLayout, useTabBarHeight } from '@/utils';
import { SettingsHeader } from './SettingsHeader';
import { SettingsRow, SettingsSection } from './components/SettingsGroup';
import { DebugActions } from './components/DebugActions';
import { StackActions, useNavigation } from '@react-navigation/native';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { selectLocale } from '@/store/settings/settingsSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { setLocale } from '@/store/settings/settingsSlice';

import { getUserPermissions } from '@/utils/permissionUtils';
import { CONVERSATION_PERMISSIONS } from '@/constants/permissions';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { brandType, useBrandColors } from '@/theme/brand';
import { PaneHeader } from '@/navigation/split/PaneHeader';
import { PageHeader } from '@/navigation/split/PageHeader';
import { SwipeBackPage } from '@/navigation/split/SwipeBackPage';
import { useProfileSection } from '@/screens/profile/useProfileSection';

const appName = Application.applicationName;
const appVersion = Application.nativeApplicationVersion;

const buildNumber = Application.nativeBuildVersion;
const appVersionDetails = buildNumber ? `${appVersion} (${buildNumber})` : appVersion;
const updateId = runningUpdateId();

// ChatClean (CCV2-125): one Settings tab with the profile on top (card, availability, account
// and sign out), then the app preferences, notifications and support.
type SettingsPane = 'notifications' | 'language' | 'appearance';

const SettingsScreen = () => {
  const tailwind = useTailwind();
  const colors = useBrandColors();
  const appearance = useAppSelector(selectTheme) ?? 'system';
  const appearanceSheetRef = useRef<SheetRef>(null);
  const isSplit = useIsSplitLayout();
  const { width } = useWindowDimensions();
  const [pane, setPane] = useState<SettingsPane>('appearance');
  const [iosPage, setIosPage] = useState<SettingsPane | null>(null);
  const hapticSelection = useHaptic();
  const openPane = (next: SettingsPane, openSheetInstead: () => void) => () => {
    if (isSplit) {
      hapticSelection?.();
      setPane(next);
    } else if (IOS_DESIGN) {
      hapticSelection?.();
      setIosPage(next);
    } else {
      openSheetInstead();
    }
  };
  const dispatch = useAppDispatch();
  const tabBarHeight = useTabBarHeight();
  const profile = useProfileSection();
  const navigation = useNavigation();
  const isAdmin = useAppSelector(selectCurrentUserAccount)?.role === 'administrator';

  const [showWidget, toggleWidget] = useState(false);
  const user = useSelector(selectUser);
  const {
    name,
    email,
    avatar_url: avatarUrl,
    identifier_hash: identifierHash,
    account_id: activeAccountId,
  } = user || {};

  // Refetch when the active account changes; notification settings are account-scoped.
  useEffect(() => {
    dispatch(settingsActions.getNotificationSettings());
  }, [dispatch, activeAccountId]);

  const userPermissions = getUserPermissions(user, activeAccountId);

  const hasConversationPermission = CONVERSATION_PERMISSIONS.some(permission =>
    userPermissions.includes(permission),
  );

  const userDetails = {
    identifier: email,
    name,
    avatar_url: avatarUrl,
    email,
    identifier_hash: identifierHash,
  };

  const customAttributes = {
    originatedFrom: 'mobile-app',
    appName,
    appVersion: appVersionDetails,
    deviceId: DeviceInfo.getDeviceId(),
    packageName: appName,
    operatingSystem: Platform.OS, // android/ios
  };

  const activeLocale = useSelector(selectLocale);
  const { languagesModalSheetRef, notificationPreferencesSheetRef, debugActionsSheetRef } =
    useRefsContext();

  const onChangeLanguage = (locale: string) => {
    dispatch(setLocale(locale));
  };

  useEffect(() => {
    languagesModalSheetRef.current?.dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocale]);

  const openHelpCenter = () => {
    openURL({ URL: HELP_URL });
  };

  // ChatClean (CCV2-69): the chat widget needs a website token; without one the item opens nothing.
  const hasChatWidget = !!process.env.EXPO_PUBLIC_CHATWOOT_WEBSITE_TOKEN;

  const listContent = (
    <SafeAreaView
      edges={isSplit ? ['top', 'left'] : ['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={tailwind.isDark ? 'light-content' : 'dark-content'}
      />
      <SettingsHeader title={i18n.t('SETTINGS.HEADER_TITLE')} />
      {/* ChatClean (CCV2-117): green section titles over rounded cards, as in the Figma. */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 20,
          paddingHorizontal: 16,
          paddingBottom: tabBarHeight + 32,
          gap: 24,
        }}>
        {profile.card}
        {profile.section}
        <SettingsSection title={i18n.t('SETTINGS.PREFERENCES')}>
          <SettingsRow
            icon="silence"
            title={i18n.t('SETTINGS.APPEARANCE')}
            subtitle={i18n.t(`SETTINGS.APPEARANCE_${(appearance as Theme).toUpperCase()}`)}
            selected={isSplit && pane === 'appearance'}
            onPress={openPane('appearance', () => appearanceSheetRef.current?.present())}
          />
          <SettingsRow
            icon={<TranslateIcon stroke={colors.primary} />}
            title={i18n.t('CHATCLEAN.SETTINGS.LANGUAGE')}
            subtitle={LANGUAGES[activeLocale as keyof typeof LANGUAGES]}
            selected={isSplit && pane === 'language'}
            onPress={openPane('language', () => languagesModalSheetRef.current?.present())}
          />
        </SettingsSection>
        {hasConversationPermission ? (
          <SettingsSection title={i18n.t('SETTINGS.NOTIFICATIONS')}>
            <SettingsRow
              icon="messageAlert"
              title={i18n.t('SETTINGS.NOTIFICATION_PREFERENCES')}
              subtitle={i18n.t('CHATCLEAN.SETTINGS.NOTIFICATIONS_SUBTITLE')}
              selected={isSplit && pane === 'notifications'}
              onPress={openPane('notifications', () =>
                notificationPreferencesSheetRef.current?.present(),
              )}
            />
          </SettingsSection>
        ) : null}
        <SettingsSection title={i18n.t('SETTINGS.SUPPORT')}>
          {isAdmin && (
            <SettingsRow
              icon="messageAlert"
              title={i18n.t('CHATCLEAN.MODERATION.QUEUE')}
              subtitle={i18n.t('CHATCLEAN.MODERATION.PENDING')}
              onPress={() => navigation.dispatch(StackActions.push('MessageReports'))}
            />
          )}
          <SettingsRow
            icon="icon40"
            title={i18n.t('SETTINGS.READ_DOCS')}
            subtitle={i18n.t('CHATCLEAN.SETTINGS.DOCS_SUBTITLE')}
            onPress={openHelpCenter}
          />
          {hasChatWidget ? (
            <SettingsRow
              icon="chat"
              title={i18n.t('SETTINGS.CHAT_WITH_US')}
              subtitle={i18n.t('CHATCLEAN.SETTINGS.CHAT_SUBTITLE')}
              onPress={() => toggleWidget(true)}
            />
          ) : null}
        </SettingsSection>
        {profile.signOutButton}
        <Pressable
          style={{ alignItems: 'center', paddingVertical: 4 }}
          onLongPress={() => debugActionsSheetRef.current?.present()}>
          <Text style={[brandType.body12, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>
            {updateId
              ? `${appName} ${appVersionDetails} · ${i18n.t('CHATCLEAN.SETTINGS.RUNNING_UPDATE', { id: updateId })}`
              : `${appName} ${appVersionDetails}`}
          </Text>
        </Pressable>
      </ScrollView>
      {profile.sheets}
      <Sheet ref={appearanceSheetRef} autoSize>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.APPEARANCE')} />
        <AppearancePicker />
      </Sheet>
      <Sheet ref={languagesModalSheetRef} detents={[0.7]} scrollable>
        <ScrollView showsVerticalScrollIndicator={false}>
          <BottomSheetHeader headerText={i18n.t('SETTINGS.SET_LANGUAGE')} />
          <LanguageList onChangeLanguage={onChangeLanguage} currentLanguage={activeLocale} />
        </ScrollView>
      </Sheet>
      <Sheet ref={notificationPreferencesSheetRef} detents={[0.7]} scrollable>
        <ScrollView showsVerticalScrollIndicator={false}>
          <BottomSheetHeader headerText={i18n.t('SETTINGS.NOTIFICATION_PREFERENCES')} />
          <NotificationPreferences />
        </ScrollView>
      </Sheet>
      <Sheet ref={debugActionsSheetRef} detents={[0.36]}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.DEBUG_ACTIONS')} />
        <DebugActions />
      </Sheet>
      {hasChatWidget && !!process.env.EXPO_PUBLIC_CHATWOOT_BASE_URL && !!showWidget && (
        <ChatWootWidget
          websiteToken={process.env.EXPO_PUBLIC_CHATWOOT_WEBSITE_TOKEN}
          locale="en"
          baseUrl={process.env.EXPO_PUBLIC_CHATWOOT_BASE_URL}
          closeModal={() => toggleWidget(false)}
          isModalVisible={showWidget}
          user={userDetails}
          customAttributes={customAttributes}
        />
      )}
    </SafeAreaView>
  );

  const titleFor = (p: SettingsPane) =>
    ({
      appearance: i18n.t('SETTINGS.APPEARANCE'),
      notifications: i18n.t('SETTINGS.NOTIFICATION_PREFERENCES'),
      language: i18n.t('SETTINGS.SET_LANGUAGE'),
    })[p];

  const renderPaneCard = (p: SettingsPane) => (
    <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surfaceLow }}>
      {p === 'appearance' ? <AppearancePicker /> : null}
      {p === 'notifications' ? <NotificationPreferences /> : null}
      {p === 'language' ? (
        <LanguageList onChangeLanguage={onChangeLanguage} currentLanguage={activeLocale} />
      ) : null}
    </View>
  );

  // One tree so folding doesn't remount.
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.background }}>
      <View style={isSplit ? { width: Math.max(320, Math.round(width * 0.4)) } : { flex: 1 }}>
        {listContent}
      </View>
      {isSplit ? (
        <>
          <View style={{ width: 1, backgroundColor: colors.outlineStrong }} />
          <SafeAreaView
            edges={['top', 'right', 'bottom']}
            style={{ flex: 1, backgroundColor: colors.background }}>
            <PaneHeader title={titleFor(pane)} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={tailwind.style('px-4 pt-2', `pb-[${tabBarHeight}px]`)}>
              {renderPaneCard(pane)}
            </ScrollView>
          </SafeAreaView>
        </>
      ) : null}
      {!isSplit && IOS_DESIGN && iosPage ? (
        <Animated.View
          entering={SlideInRight.duration(280)}
          exiting={SlideOutRight.duration(240)}
          style={tailwind.style('absolute inset-0')}>
          <SwipeBackPage
            onBack={() => setIosPage(null)}
            style={{ flex: 1, backgroundColor: colors.background }}>
            <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
              <PageHeader title={titleFor(iosPage)} onBack={() => setIosPage(null)} />
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={tailwind.style('px-4 pt-2', `pb-[${tabBarHeight}px]`)}>
                {renderPaneCard(iosPage)}
              </ScrollView>
            </SafeAreaView>
          </SwipeBackPage>
        </Animated.View>
      ) : null}
    </View>
  );
};

export default SettingsScreen;
