import { useContext } from 'react';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';

export function useScreenEdges({ hasHeader, hasFooter, override }) {
  const tabBarHeight = useContext(BottomTabBarHeightContext);
  const inTabs = tabBarHeight !== undefined;

  if (Array.isArray(override)) {
    return {
      top: override.includes('top'),
      bottom: override.includes('bottom'),
    };
  }

  return {
    top: !hasHeader,
    bottom: !hasFooter && !inTabs,
  };
}
