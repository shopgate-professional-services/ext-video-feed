import { useSelector } from 'react-redux';
import { useWidgetSettings } from '@shopgate/engage/core/hooks';
import {
  getAreAppSettingsHydrated, getTabBarSettings,
} from '@shopgate/engage/settings/selectors/appSettings';

interface TabBarSettings {
  variant?: string;
  hideOnScroll?: boolean;
}

/**
 * Reads the settings of the tab bar like the tab bar itself: from the theme settings, or from the
 * widget settings as long as a shop has no theme settings.
 * @returns The settings.
 */
export const useTabBarSettings = (): TabBarSettings => {
  const isHydrated = useSelector(getAreAppSettingsHydrated);
  const settings = useSelector(getTabBarSettings) as TabBarSettings;
  const widgetSettings = useWidgetSettings('@shopgate/engage/components/TabBar') as TabBarSettings;

  return isHydrated ? settings : widgetSettings;
};
