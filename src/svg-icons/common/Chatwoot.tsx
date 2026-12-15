import React from 'react';
import { Path, Svg } from 'react-native-svg';

import { IconProps } from '../../types';

// ChatClean (CCV2-69): a plain speech bubble, no longer the Chatwoot mark. Used for API channels and
// the "Chat with us" item.
export const ChatwootIcon = ({ stroke = '#858585', strokeWidth = 1.5 }: IconProps): JSX.Element => {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.5 4h13A2.5 2.5 0 0 1 21 6.5v8.5a2.5 2.5 0 0 1-2.5 2.5H12l-5 3.5v-3.5H5.5A2.5 2.5 0 0 1 3 15V6.5A2.5 2.5 0 0 1 5.5 4Z"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </Svg>
  );
};
