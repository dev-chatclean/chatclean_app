import { TextStyle } from 'react-native';

// ChatClean (CCV2-117): the upstream components ask for Inter weights by file name; every
// weight now maps to Instrument Sans, the text face of the Figma layout.
const INTER_TO_BRAND_FONT: Record<string, string> = {
  'Inter-400-20': 'InstrumentSans-Regular',
  'Inter-420-20': 'InstrumentSans-Regular',
  'Inter-500-24': 'InstrumentSans-SemiBold',
  'Inter-580-24': 'InstrumentSans-SemiBold',
  'Inter-600-20': 'InstrumentSans-SemiBold',
};

export const appFont = (interFontFile: string): TextStyle => ({
  fontFamily: INTER_TO_BRAND_FONT[interFontFile] ?? 'InstrumentSans-Regular',
});
