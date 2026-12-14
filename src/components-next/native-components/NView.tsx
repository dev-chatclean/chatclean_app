import * as ReactNative from 'react-native';
import Animated from 'react-native-reanimated';

// The host view without the JS wrapper of <View>; react-native exports it publicly but leaves it untyped.
export const NativeView = (
  ReactNative as unknown as { unstable_NativeView: typeof ReactNative.View }
).unstable_NativeView;

export const AnimatedNativeView = Animated.createAnimatedComponent(
  NativeView,
) as unknown as typeof Animated.View;
