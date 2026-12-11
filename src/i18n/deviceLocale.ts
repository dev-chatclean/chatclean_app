import { getLocales } from 'expo-localization';

// ChatClean (CCV2-71): until the user picks a language, follow the device.
// Portuguese devices open in pt_BR; any other language keeps the upstream default, en.
export const getDeviceLocale = () => (getLocales()[0]?.languageCode === 'pt' ? 'pt_BR' : 'en');
