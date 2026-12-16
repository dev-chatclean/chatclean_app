import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Svg, { Path } from 'react-native-svg';

import { EMAIL_REGEX } from '@/constants';
import { LockIcon } from '@/svg-icons';
import i18n from '@/i18n';
import { resetAuth } from '@/store/auth/authSlice';
import { authActions } from '@/store/auth/authActions';
import { useAppDispatch, useAppSelector } from '@/hooks';

import { BottomSheetHeader, LanguageList, AuthButton } from '@/components-next';
import { BrandIcon, type BrandIconName } from '@/components-next/brand';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { selectInstallationUrl, selectLocale } from '@/store/settings/settingsSelectors';
import { selectIsLoggingIn } from '@/store/auth/authSelectors';
import { setLocale } from '@/store/settings/settingsSlice';
import { useRefsContext } from '@/context/RefsContext';
import { SsoUtils } from '@/utils/ssoUtils';
import { brandType, useBrandColors } from '@/theme/brand';
import { showMfaSetupRequiredAlert } from './utils/mfaSetupRequiredAlert';

// Figma: the heading sits 16pt below the top bar, the form card starts 177pt below the heading
// and overlaps the green band by 43pt.
const HEADER_TOP = 16;
const HEADER_GAP = 16;
const TITLE_HEIGHT = 30;
const CARD_OFFSET = 177;
const CARD_OVERLAP = 43;
const LOGO_HEIGHT = 40;
const LOGO_ASPECT_RATIO = 848 / 160;
const INPUT_HEIGHT = 45;
// 70% alpha suffix for the placeholder ink, as in the Figma inputs.
const PLACEHOLDER_ALPHA = 'B3';

type FormData = {
  email: string;
  password: string;
};

// Visible-password eye; the Figma set only has the crossed-out one.
const EyeOpenIcon = ({ color }: { color: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
    <Path
      d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5ZM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
      fill={color}
    />
  </Svg>
);

type LoginFieldProps = TextInputProps & {
  label: string;
  icon: BrandIconName;
  error?: string;
  accessory?: React.ReactNode;
};

// ChatClean (CCV2-117): pill input of the Figma login with the leading icon.
const LoginField = ({ label, icon, error, accessory, onBlur, ...inputProps }: LoginFieldProps) => {
  const colors = useBrandColors();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={[brandType.label12, { color: colors.onSurfaceVariant }]}>{label}</Text>
      <View
        style={{
          height: INPUT_HEIGHT,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: error ? colors.lost : focused ? colors.primary : colors.outlineStrong,
          backgroundColor: colors.surfaceLow,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 14 }}>
          <BrandIcon name={icon} size={18} color={colors.onSurfaceVariant} />
        </View>
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          placeholderTextColor={`${colors.onSurfaceVariant}${PLACEHOLDER_ALPHA}`}
          selectionColor={colors.primary}
          onFocus={() => setFocused(true)}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            brandType.body14,
            {
              flex: 1,
              height: '100%',
              paddingLeft: 40,
              paddingRight: accessory ? 48 : 16,
              color: colors.onSurface,
            },
          ]}
        />
        {accessory}
      </View>
      {error ? <Text style={[brandType.body12, { color: colors.lost }]}>{error}</Text> : null}
    </View>
  );
};

const LoginScreen = () => {
  const navigation = useNavigation();
  const colors = useBrandColors();
  const reduceMotion = useReducedMotion();
  const { top: topInset } = useSafeAreaInsets();
  const bandHeight =
    topInset + HEADER_TOP + LOGO_HEIGHT + HEADER_GAP + TITLE_HEIGHT + CARD_OFFSET + CARD_OVERLAP;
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

  // ChatClean (CCV2-117): Figma login: deep green band with the logo and title, the form on a
  // floating card, and the server and language links at the bottom.
  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        contentContainerStyle={{ flexGrow: 1 }}>
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: bandHeight,
            backgroundColor: colors.brandBand,
            borderBottomLeftRadius: 24,
            borderBottomRightRadius: 24,
          }}
        />
        <View style={{ flexGrow: 1, paddingHorizontal: 16, paddingTop: topInset }}>
          <View style={{ paddingTop: HEADER_TOP, alignItems: 'center', gap: HEADER_GAP }}>
            <Image
              // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
              source={require('@/assets/images/logo-wordmark-light.png')}
              accessibilityLabel="ChatClean"
              style={{ height: LOGO_HEIGHT, aspectRatio: LOGO_ASPECT_RATIO }}
              resizeMode="contain"
            />
            <Text
              accessibilityRole="header"
              style={[brandType.title24, { color: colors.onBrandBand, textAlign: 'center' }]}>
              {i18n.t('LOGIN.TITLE')}
            </Text>
          </View>

          <Animated.View
            entering={reduceMotion ? undefined : FadeInDown.duration(360)}
            style={{
              marginTop: CARD_OFFSET,
              padding: 24,
              gap: 20,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: colors.outlineStrong,
              backgroundColor: colors.card,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 10 },
              shadowRadius: 15,
              shadowOpacity: 0.1,
              elevation: 6,
            }}>
            {showSsoLogin && (
              <View style={{ gap: 16 }}>
                <AuthButton
                  text={i18n.t('LOGIN.LOGIN_VIA_SSO')}
                  icon={<LockIcon />}
                  handlePress={handleSsoLogin}
                  disabled={isLoggingIn}
                  variant="outline"
                />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.outlineStrong }} />
                  <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                    {i18n.t('CHATCLEAN.LOGIN.OR')}
                  </Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.outlineStrong }} />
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
                <LoginField
                  label={i18n.t('CHATCLEAN.LOGIN.EMAIL_LABEL')}
                  icon="mail"
                  placeholder={i18n.t('CHATCLEAN.LOGIN.EMAIL_PLACEHOLDER')}
                  error={errors.email?.message}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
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
                <LoginField
                  label={i18n.t('LOGIN.PASSWORD')}
                  icon="key"
                  placeholder={i18n.t('CHATCLEAN.LOGIN.PASSWORD_PLACEHOLDER')}
                  error={errors.password?.message}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  accessory={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={i18n.t(
                        showPassword
                          ? 'CHATCLEAN.LOGIN.HIDE_PASSWORD'
                          : 'CHATCLEAN.LOGIN.SHOW_PASSWORD',
                      )}
                      onPress={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: 4,
                        width: 36,
                        height: 36,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {showPassword ? (
                        <EyeOpenIcon color={colors.onSurfaceVariant} />
                      ) : (
                        <BrandIcon name="login" size={36} color={colors.onSurfaceVariant} />
                      )}
                    </Pressable>
                  }
                />
              )}
              name="password"
            />

            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              style={{ alignSelf: 'flex-end', marginTop: -6 }}
              onPress={openResetPassword}>
              <Text style={[brandType.label12, { color: colors.primary }]}>
                {i18n.t('LOGIN.FORGOT_PASSWORD')}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('LOGIN.LOGIN')}
              accessibilityState={{ busy: isLoggingIn, disabled: isLoggingIn }}
              disabled={isLoggingIn}
              onPress={handleSubmit(onSubmit)}
              style={({ pressed }) => ({
                height: 42,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.primary,
                opacity: isLoggingIn ? 0.7 : pressed ? 0.85 : 1,
              })}>
              {isLoggingIn ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Text style={[brandType.label14, { color: colors.onPrimary }]}>
                  {i18n.t('LOGIN.LOGIN')}
                </Text>
              )}
            </Pressable>
          </Animated.View>

          <View style={{ marginTop: 'auto', paddingTop: 32, paddingBottom: 8, gap: 12 }}>
            <Pressable
              accessibilityRole="button"
              onPress={openConfigInstallationURL}
              style={({ pressed }) => ({
                alignSelf: 'center',
                alignItems: 'center',
                paddingVertical: 6,
                paddingHorizontal: 14,
                borderRadius: 999,
                backgroundColor: pressed ? colors.pressed : 'transparent',
              })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <BrandIcon name="server" size={16} color={colors.onSurfaceVariant} />
                <Text style={[brandType.label12, { color: colors.onSurfaceVariant }]}>
                  {i18n.t('CHATCLEAN.LOGIN.CHANGE_SERVER')}
                </Text>
              </View>
              {serverHost ? (
                <Text
                  numberOfLines={1}
                  style={[brandType.mono12, { color: colors.onSurfaceVariant, marginTop: 2 }]}>
                  {serverHost}
                </Text>
              ) : null}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              style={{ alignSelf: 'center' }}
              onPress={() => languagesModalSheetRef.current?.present()}>
              <Text style={[brandType.label11, { color: colors.onSurfaceVariant }]}>
                {i18n.t('LOGIN.CHANGE_LANGUAGE')}
              </Text>
            </Pressable>
          </View>
        </View>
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
