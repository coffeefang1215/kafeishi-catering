import Taro from '@tarojs/taro';
import type { UiConfig } from '@/types';

export function applyGlobalUiTheme(ui: UiConfig, options?: { isTabPage?: boolean; overrideTitle?: string }) {
  try {
    Taro.setNavigationBarColor({
      frontColor: ui.navTextStyle === 'black' ? '#000000' : '#ffffff',
      backgroundColor: ui.navBgColor || ui.primaryColor || '#2b1d14',
      animation: { duration: 150, timingFunc: 'easeIn' },
    }).catch(() => {});
  } catch {
    // ignore
  }

  if (options?.overrideTitle || ui.navTitle) {
    try {
      Taro.setNavigationBarTitle({
        title: options?.overrideTitle || ui.navTitle || '咖飞狮',
      }).catch(() => {});
    } catch {
      // ignore
    }
  }

  if (options?.isTabPage) {
    try {
      Taro.setTabBarStyle({
        color: ui.tabColor || '#94877c',
        selectedColor: ui.tabSelectedColor || ui.primaryColor || '#2b1d14',
        backgroundColor: ui.tabBgColor || '#ffffff',
      }).catch(() => {});
      const labels = [
        ui.tabLabels?.index || '首页',
        ui.tabLabels?.category || '点单',
        ui.tabLabels?.order || '订单',
        ui.tabLabels?.user || '我的',
      ];
      labels.forEach((text, index) => {
        Taro.setTabBarItem({ index, text }).catch(() => {});
      });
    } catch {
      // ignore
    }
  }
}

export function getUiStyleTokens(ui: UiConfig) {
  const cardRadius = `${ui.cardRadius ?? 20}rpx`;
  const btnRadius = ui.buttonShape === 'square' ? '8rpx' : ui.buttonShape === 'rounded' ? '16rpx' : '999rpx';
  const cardShadow = ui.cardShadow !== false ? '0 4rpx 16rpx rgba(31, 23, 18, 0.06)' : 'none';
  const fontScale = ui.fontScale === 'compact' ? 0.92 : ui.fontScale === 'large' ? 1.12 : 1;

  return {
    cardStyle: {
      backgroundColor: ui.cardBgColor || '#ffffff',
      borderRadius: cardRadius,
      boxShadow: cardShadow,
    },
    btnRadius,
    cardRadius,
    fontScale,
    textColor: ui.textPrimaryColor || '#1f1712',
    priceColor: ui.priceColor || '#a84a24',
  };
}
