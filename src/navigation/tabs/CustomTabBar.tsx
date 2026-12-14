import { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { useSideTabBarLayout } from '@/utils';
import { BottomTabBar } from './BottomTabBar';
import { BrandTabBar } from './BrandTabBar';

// ChatClean (CCV2-117): phones get the floating brand capsule; wide layouts keep the side bar.
export const CustomTabBar = (props: BottomTabBarProps) =>
  useSideTabBarLayout() ? <BottomTabBar {...props} /> : <BrandTabBar {...props} />;
