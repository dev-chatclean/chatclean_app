import React from 'react';
import { View } from 'react-native';

import { useBrandColors } from '@/theme/brand';

// Placeholder until the profile tab of the Figma layout is built.
const ProfileScreen = () => {
  const colors = useBrandColors();
  return <View style={{ flex: 1, backgroundColor: colors.background }} />;
};

export default ProfileScreen;
