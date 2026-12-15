import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import PipelineScreen from '@/screens/pipeline/PipelineScreen';

export type PipelineStackParamList = {
  PipelineScreen: undefined;
};

const Stack = createNativeStackNavigator<PipelineStackParamList>();

export const PipelineStack = () => (
  <Stack.Navigator initialRouteName="PipelineScreen">
    <Stack.Screen
      options={{ headerShown: false }}
      name="PipelineScreen"
      component={PipelineScreen}
    />
  </Stack.Navigator>
);
