import { StyleSheet } from 'react-native';

import { useAppAppearance } from './appearance';

// ChatClean (CCV2-117): colour tokens of the Figma layout, in light and dark.
const LIGHT = {
  background: '#F6FBF2',
  surfaceContainer: '#EAEFE7',
  surfaceLow: '#F0F5ED',
  surfaceHigh: '#E4EAE1',
  card: '#FFFFFF',
  primary: '#006A36',
  onPrimary: '#FFFFFF',
  primaryContainer: '#C3EDC9',
  onSurface: '#171D18',
  onSurfaceVariant: '#3E4A3F',
  outline: 'rgba(190, 202, 189, 0.2)',
  outlineSoft: 'rgba(190, 202, 189, 0.15)',
  outlineStrong: 'rgba(190, 202, 189, 0.35)',
  // Solid outline of form inputs and the dashed "add" buttons.
  outlineVariant: '#BECABD',
  pressed: 'rgba(190, 202, 189, 0.18)',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  proposal: '#9D3A4A',
  lost: '#BA1A1A',
  won: '#006A36',
  bar: '#138647',
  track: '#DFE4DC',
  switchOff: '#DFE4DC',
  switchKnob: '#3E4A3F',
  scrim: 'rgba(23, 29, 24, 0.42)',
  busy: '#D97706',
  offline: '#8A958B',
  incomingBubble: '#FFFFFF',
  outgoingBubble: '#C3EDC9',
  onOutgoingBubble: '#00210E',
  noteBubble: '#FFF1CC',
  onNoteBubble: '#3D2E00',
  chatBackground: '#EEF3EB',
  // Deep green band behind the login logo; the same in both themes.
  brandBand: '#13371F',
  onBrandBand: '#FFFFFF',
  // Green chat header with light ink (the Figma only drew the dark one).
  chatHeader: '#006A36',
  onChatHeader: '#FFFFFF',
  onChatHeaderVariant: 'rgba(255, 255, 255, 0.8)',
  chatHeaderAccent: '#C3EDC9',
  chatHeaderAvatar: '#C3EDC9',
  onChatHeaderAvatar: '#006A36',
};

export type BrandColors = typeof LIGHT;

const DARK: BrandColors = {
  background: '#0F1510',
  surfaceContainer: '#1B211C',
  surfaceLow: '#171D18',
  surfaceHigh: '#262B26',
  card: '#1B211C',
  primary: '#75DB93',
  onPrimary: '#00391A',
  primaryContainer: '#2D5136',
  onSurface: '#DFE4DC',
  onSurfaceVariant: '#BECABD',
  outline: 'rgba(62, 74, 63, 0.2)',
  outlineSoft: 'rgba(62, 74, 63, 0.15)',
  outlineStrong: 'rgba(62, 74, 63, 0.6)',
  outlineVariant: '#3E4A3F',
  pressed: 'rgba(62, 74, 63, 0.35)',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  proposal: '#FFB2B9',
  lost: '#FFB4AB',
  won: '#3CA361',
  bar: '#3CA361',
  track: '#303631',
  switchOff: '#303631',
  switchKnob: '#BECABD',
  scrim: 'rgba(0, 0, 0, 0.6)',
  busy: '#F59E0B',
  offline: '#8A958B',
  incomingBubble: '#262B26',
  outgoingBubble: '#2D5136',
  onOutgoingBubble: '#DFE4DC',
  noteBubble: '#3A3220',
  onNoteBubble: '#F5E3B5',
  chatBackground: '#0F1510',
  brandBand: '#13371F',
  onBrandBand: '#FFFFFF',
  chatHeader: '#13371F',
  onChatHeader: '#DFE4DC',
  onChatHeaderVariant: '#BECABD',
  chatHeaderAccent: '#75DB93',
  chatHeaderAvatar: '#2D5136',
  onChatHeaderAvatar: '#75DB93',
};

export const BRAND_COLORS = { light: LIGHT, dark: DARK };

export const useBrandColors = (): BrandColors =>
  useAppAppearance() === 'dark' ? BRAND_COLORS.dark : BRAND_COLORS.light;

// Type scale of the Figma layout: Alata titles, Instrument Sans text, Spline Sans Mono figures.
export const brandType = StyleSheet.create({
  title28: { fontFamily: 'Alata-Regular', fontSize: 28, lineHeight: 34, letterSpacing: -0.25 },
  title24: { fontFamily: 'Alata-Regular', fontSize: 24, lineHeight: 30, letterSpacing: -0.15 },
  title22: { fontFamily: 'Alata-Regular', fontSize: 22, lineHeight: 28 },
  title18: { fontFamily: 'Alata-Regular', fontSize: 18, lineHeight: 24 },
  body12: {
    fontFamily: 'InstrumentSans-Regular',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.1,
  },
  body14: { fontFamily: 'InstrumentSans-Regular', fontSize: 14, lineHeight: 20 },
  body16: { fontFamily: 'InstrumentSans-Regular', fontSize: 16, lineHeight: 22 },
  label11: {
    fontFamily: 'InstrumentSans-SemiBold',
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.2,
  },
  label12: {
    fontFamily: 'InstrumentSans-SemiBold',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  label14: {
    fontFamily: 'InstrumentSans-SemiBold',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  label16: { fontFamily: 'InstrumentSans-SemiBold', fontSize: 16, lineHeight: 22 },
  label18: { fontFamily: 'InstrumentSans-SemiBold', fontSize: 18, lineHeight: 24 },
  mono12: { fontFamily: 'SplineSansMono-Medium', fontSize: 12, lineHeight: 16 },
});
