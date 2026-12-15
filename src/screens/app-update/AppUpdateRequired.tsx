import React from 'react';
import { Linking, Modal, Platform, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DeviceInfo from 'react-native-device-info';

import { Button } from '@/components-next';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectAppMinVersion } from '@/store/settings/settingsSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { isAppUpdateRequired } from '@/utils/serverUtils';

// ChatClean (CCV2-73): blocks the app when the server asks for a newer version (Super Admin, app
// config MOBILE_APP_MIN_ANDROID_VERSION / MOBILE_APP_MIN_IOS_VERSION). It cannot be closed.

const ANDROID_STORE_URL = 'market://details?id=br.com.chatclean.app';
const ANDROID_STORE_WEB_URL = 'https://play.google.com/store/apps/details?id=br.com.chatclean.app';
// The App Store id only exists after Apple approves the app (CCV2-72); until then, search for it.
const IOS_STORE_URL = 'https://apps.apple.com/br/search?term=ChatClean';

const openStore = async () => {
  if (Platform.OS === 'ios') {
    await Linking.openURL(IOS_STORE_URL);
    return;
  }
  try {
    await Linking.openURL(ANDROID_STORE_URL);
  } catch {
    await Linking.openURL(ANDROID_STORE_WEB_URL);
  }
};

export const AppUpdateRequired = () => {
  const tailwind = useTailwind();
  const minVersion = useAppSelector(selectAppMinVersion);
  const minimum = Platform.OS === 'ios' ? minVersion.ios : minVersion.android;

  if (!isAppUpdateRequired(DeviceInfo.getVersion(), minimum)) return null;

  return (
    <Modal visible animationType="fade" onRequestClose={() => {}}>
      <SafeAreaView style={tailwind.style('flex-1 bg-white')}>
        <View style={tailwind.style('flex-1 justify-center px-6')}>
          <Text style={tailwind.style('text-2xl font-semibold text-gray-950 mb-3')}>
            {i18n.t('CHATCLEAN.APP_UPDATE.TITLE')}
          </Text>
          <Text style={tailwind.style('text-base text-gray-800 mb-8')}>
            {i18n.t('CHATCLEAN.APP_UPDATE.MESSAGE', { version: minimum })}
          </Text>
          <Button text={i18n.t('CHATCLEAN.APP_UPDATE.BUTTON')} handlePress={openStore} />
        </View>
      </SafeAreaView>
    </Modal>
  );
};
