import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Animated, Image, Pressable, ScrollView, StatusBar, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { EMAIL_REGEX } from '@/constants';
import { EyeIcon, EyeSlash, LockIcon } from '@/svg-icons';
import { tailwind } from '@/theme';
import i18n from '@/i18n';
import { resetAuth } from '@/store/auth/authSlice';
import { authActions } from '@/store/auth/authActions';
import { useAppDispatch, useAppSelector } from '@/hooks';

import { BottomSheetHeader, LanguageList, Icon, AuthButton } from '@/components-next';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import {
  selectInstallationUrl,
  selectBaseUrl,
  selectLocale,
} from '@/store/settings/settingsSelectors';
import { selectIsLoggingIn } from '@/store/auth/authSelectors';
import { setLocale } from '@/store/settings/settingsSlice';
import { useRefsContext } from '@/context/RefsContext';
import { SsoUtils } from '@/utils/ssoUtils';
import { showMfaSetupRequiredAlert } from './utils/mfaSetupRequiredAlert';

const BRAND_DARK = '#0E3B22';
const BRAND_GREEN = '#237A3E';
const BRAND_MUTED = '#C4DDCB';
const INPUT_STYLE =
  'h-12 rounded-2xl border-[1.5px] border-[#D5DED6] bg-[#FAFCFA] text-base font-inter-normal-20 text-gray-950';

type FormData = {
  email: string;
  password: string;
};

const LoginScreen = () => {
  const navigation = useNavigation();
  const [showPassword, setShowPassword] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const { languagesModalSheetRef } = useRefsContext();

  const dispatch = useAppDispatch();
  const isLoggingIn = useAppSelector(selectIsLoggingIn);

  const installationUrl = useAppSelector(selectInstallationUrl);
  const baseUrl = useAppSelector(selectBaseUrl);
  const activeLocale = useAppSelector(selectLocale);
  const serverHost = installationUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  useEffect(() => {
    languagesModalSheetRef.current?.dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocale]);

  useEffect(() => {
    dispatch(resetAuth());
    if (!installationUrl) {
      navigation.navigate('ConfigureURL' as never);
    }
  }, [installationUrl, navigation, dispatch]);

  const onSubmit = async (data: FormData) => {
    const { email, password } = data;
    // Clear any existing auth state before login
    dispatch(resetAuth());

    try {
      const result = await dispatch(authActions.login({ email, password })).unwrap();

      if ('mfa_setup_required' in result) {
        showMfaSetupRequiredAlert(installationUrl);
        return;
      }

      // Check if MFA is required in the response
      if ('mfa_required' in result && result.mfa_required) {
        // Navigate directly to MFA screen with the token
        navigation.navigate('MFAScreen' as never);
      }
      // If MFA not required, the auth state will be updated and
      // the app will automatically navigate to the dashboard
    } catch {
      // Login error is handled by Redux and displayed in the UI
    }
  };

  // TODO: Change this condition based on EE check
  // Show SSO login button only if installation URL contains app.chatwoot.com
  const showSsoLogin = installationUrl.includes('app.chatwoot.com');

  const openResetPassword = () => {
    navigation.navigate('ResetPassword' as never);
  };

  const openConfigInstallationURL = () => {
    navigation.navigate('ConfigureURL' as never);
  };

  const onChangeLanguage = (locale: string) => {
    dispatch(setLocale(locale));
  };

  const handleSsoLogin = async () => {
    if (!installationUrl) {
      return;
    }

    try {
      const result = await SsoUtils.loginWithSSO(installationUrl);

      if (result.type === 'success' && result.url) {
        const ssoParams = SsoUtils.parseCallbackUrl(result.url);
        await SsoUtils.handleSsoCallback(ssoParams, dispatch);
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      // SSO login error handled silently
    }
  };

  // ChatClean (CCV2-117): dark green welcome band, the form on a card, and the server
  // always visible with "Alterar URL" next to it.
  return (
    <SafeAreaView edges={['left', 'right']} style={tailwind.style('flex-1 bg-[#F4F7F3]')}>
      <StatusBar translucent backgroundColor={BRAND_DARK} barStyle="light-content" />
      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        contentContainerStyle={tailwind.style('pb-8')}>
        <View
          style={[
            tailwind.style('px-7 pt-20 pb-24 gap-7 rounded-b-[32px]'),
            { backgroundColor: BRAND_DARK },
          ]}>
          <View style={tailwind.style('flex-row items-center gap-2.5')}>
            <Image
              // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
              source={require('@/assets/images/logo.png')}
              style={tailwind.style('w-10 h-10 rounded-full')}
              resizeMode="contain"
            />
            <Animated.Text style={tailwind.style('text-[22px] font-inter-semibold-20 text-white')}>
              ChatClean
            </Animated.Text>
          </View>
          <View style={tailwind.style('gap-2')}>
            <Animated.Text
              style={tailwind.style(
                'text-[28px] leading-[34px] font-inter-semibold-20 text-white',
              )}>
              {i18n.t('LOGIN.TITLE')}
            </Animated.Text>
            <Animated.Text
              style={[
                tailwind.style('text-[15px] leading-[21px] font-inter-normal-20'),
                { color: BRAND_MUTED },
              ]}>
              {i18n.t('LOGIN.DESCRIPTION', { baseUrl })}
            </Animated.Text>
          </View>
        </View>

        <View
          style={[
            tailwind.style('mx-5 -mt-16 p-6 gap-4 rounded-3xl bg-white'),
            {
              shadowColor: BRAND_DARK,
              shadowOffset: { width: 0, height: 12 },
              shadowRadius: 24,
              shadowOpacity: 0.12,
              elevation: 6,
            },
          ]}>
          {showSsoLogin && (
            <View>
              <AuthButton
                text={i18n.t('LOGIN.LOGIN_VIA_SSO')}
                icon={<LockIcon />}
                handlePress={handleSsoLogin}
                disabled={isLoggingIn}
                variant="outline"
              />
              <View style={tailwind.style('flex-row items-center mt-4')}>
                <View style={tailwind.style('flex-1 h-px bg-gray-300')} />
                <Animated.Text style={tailwind.style('px-4 text-sm text-gray-600')}>
                  OR
                </Animated.Text>
                <View style={tailwind.style('flex-1 h-px bg-gray-300')} />
              </View>
            </View>
          )}

          <Controller
            control={control}
            rules={{
              required: i18n.t('LOGIN.EMAIL_REQUIRED'),
              pattern: {
                value: EMAIL_REGEX,
                message: i18n.t('LOGIN.EMAIL_ERROR'),
              },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={tailwind.style('gap-1.5')}>
                <Animated.Text
                  style={tailwind.style('text-[13px] font-inter-580-24 text-[#3F5247]')}>
                  {i18n.t('LOGIN.EMAIL')}
                </Animated.Text>
                <TextInput
                  style={tailwind.style(INPUT_STYLE, 'px-3.5')}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  placeholderTextColor={tailwind.color('text-gray-900')}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {errors.email && (
                  <Animated.Text style={tailwind.style('font-inter-normal-20 text-ruby-900')}>
                    {errors.email.message}
                  </Animated.Text>
                )}
              </View>
            )}
            name="email"
          />

          <Controller
            control={control}
            rules={{
              required: i18n.t('LOGIN.PASSWORD_REQUIRED'),
              minLength: {
                value: 6,
                message: i18n.t('LOGIN.PASSWORD_ERROR'),
              },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={tailwind.style('gap-1.5')}>
                <Animated.Text
                  style={tailwind.style('text-[13px] font-inter-580-24 text-[#3F5247]')}>
                  {i18n.t('LOGIN.PASSWORD')}
                </Animated.Text>
                <View style={tailwind.style('relative')}>
                  <TextInput
                    style={tailwind.style(INPUT_STYLE, 'pl-3.5 pr-12')}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    placeholderTextColor={tailwind.color('text-gray-500')}
                    secureTextEntry={!showPassword}
                  />
                  <Pressable
                    accessibilityRole="button"
                    style={tailwind.style(
                      'absolute right-1 top-0 h-12 w-11 items-center justify-center',
                    )}
                    onPress={() => setShowPassword(!showPassword)}>
                    <Icon size={20} icon={showPassword ? <EyeIcon /> : <EyeSlash />} />
                  </Pressable>
                </View>
                {errors.password && (
                  <Animated.Text style={tailwind.style('text-ruby-900')}>
                    {errors.password.message}
                  </Animated.Text>
                )}
              </View>
            )}
            name="password"
          />

          <Pressable style={tailwind.style('self-end py-1')} onPress={openResetPassword}>
            <Animated.Text style={tailwind.style('text-[13px] font-inter-580-24 text-[#237A3E]')}>
              {i18n.t('LOGIN.FORGOT_PASSWORD')}
            </Animated.Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={isLoggingIn}
            onPress={handleSubmit(onSubmit)}
            style={[
              tailwind.style('h-[52px] rounded-2xl items-center justify-center'),
              { backgroundColor: BRAND_GREEN, opacity: isLoggingIn ? 0.7 : 1 },
            ]}>
            <Animated.Text style={tailwind.style('text-base font-inter-580-24 text-white')}>
              {isLoggingIn ? i18n.t('LOGIN.LOGIN_LOADING') : i18n.t('LOGIN.LOGIN')}
            </Animated.Text>
          </Pressable>
        </View>

        <View
          style={tailwind.style(
            'mx-5 mt-5 px-4 py-3.5 rounded-2xl flex-row items-center gap-3 bg-[#E6F2E8]',
          )}>
          <View style={tailwind.style('flex-1 gap-0.5')}>
            <Animated.Text style={tailwind.style('text-xs font-inter-580-24 text-[#3F5247]')}>
              {i18n.t('CHATCLEAN.LOGIN.SERVER')}
            </Animated.Text>
            <Animated.Text
              numberOfLines={1}
              style={tailwind.style('text-sm font-inter-580-24 text-[#10231A]')}>
              {serverHost}
            </Animated.Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={openConfigInstallationURL}
            style={tailwind.style(
              'h-11 px-3.5 rounded-full items-center justify-center bg-white border-[1.5px] border-[#237A3E]',
            )}>
            <Animated.Text style={tailwind.style('text-[13px] font-inter-580-24 text-[#237A3E]')}>
              {i18n.t('LOGIN.CHANGE_URL')}
            </Animated.Text>
          </Pressable>
        </View>

        <Pressable
          style={tailwind.style('self-center h-11 px-4 mt-3 items-center justify-center')}
          onPress={() => languagesModalSheetRef.current?.present()}>
          <Animated.Text style={tailwind.style('text-sm font-inter-medium-24 text-[#3F5247]')}>
            {i18n.t('LOGIN.CHANGE_LANGUAGE')}
          </Animated.Text>
        </Pressable>
      </KeyboardAwareScrollView>
      <Sheet ref={languagesModalSheetRef} detents={[0.7]} scrollable>
        <ScrollView showsVerticalScrollIndicator={false}>
          <BottomSheetHeader headerText={i18n.t('SETTINGS.SET_LANGUAGE')} />
          <LanguageList onChangeLanguage={onChangeLanguage} currentLanguage={activeLocale} />
        </ScrollView>
      </Sheet>
    </SafeAreaView>
  );
};

export default LoginScreen;
