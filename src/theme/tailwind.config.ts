/* eslint-disable @typescript-eslint/no-require-imports */
import radixUIDarkColors from './colors/dark';

const defaultTheme = require('tailwindcss/defaultTheme');

// Light theme colors
const radixUILightColors = require('./colors/light');

// Black with alpha variations
const blackA = require('./colors/blackA');
// White with alpha variations
const whiteA = require('./colors/whiteA');
const { plugin } = require('twrnc');
const { appFont } = require('./appFont');
// Call screen colours the Radix palette above does not have
const callColors = require('./colors/call');

const chatwootAppColors = {
  ...blackA,
  ...whiteA,
  ...radixUILightColors,
  ...radixUIDarkColors,
  ...callColors,
  // ChatClean (CCV2-69): the accent scale (blue) uses the brand green, as on the web app (CCV2-18).
  blue: radixUILightColors.grass,
  blueA: radixUILightColors.grassA,
  blueDark: radixUIDarkColors.grassDark,
  blueDarkA: radixUIDarkColors.grassDarkA,
};

export const twConfig = {
  theme: {
    ...defaultTheme,
    extend: {
      colors: { ...chatwootAppColors },
      fontSize: {
        xs: '12px',
        cxs: '13px',
        md: '15px',
      },
    },
  },
  // ChatClean (CCV2-117): the upstream font utilities keep their names and draw Instrument Sans;
  // font-alata and font-mono-brand are the title and figure faces of the Figma layout.
  plugins: [
    plugin(({ addUtilities }: { addUtilities: (utilities: Record<string, object>) => void }) => {
      addUtilities({
        'font-inter-normal-20': appFont('Inter-400-20'),
        'font-inter-420-20': appFont('Inter-420-20'),
        'font-inter-medium-24': appFont('Inter-500-24'),
        'font-inter-580-24': appFont('Inter-580-24'),
        'font-inter-semibold-20': appFont('Inter-600-20'),
        'font-alata': { fontFamily: 'Alata-Regular' },
        'font-mono-brand': { fontFamily: 'SplineSansMono-Medium' },
      });
    }),
  ],
};
