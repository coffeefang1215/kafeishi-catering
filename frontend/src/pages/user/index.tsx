import { useMemo } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { BRAND_LOGO } from '@/assets/photos';
import { useCateringStore } from '@/store/useCateringStore';
import { applyGlobalUiTheme, getUiStyleTokens } from '@/utils/applyTheme';
import styles from './index.module.scss';

export default function UserPage() {
  const uiConfig = useCateringStore((s) => s.uiConfig);
  const commissionConfig = useCateringStore((s) => s.commissionConfig);
  const member = useCateringStore((s) => s.member);
  const grades = useCateringStore((s) => s.grades);
  const userCoupons = useCateringStore((s) => s.userCoupons);
  const messages = useCateringStore((s) => s.messages);
  const claimOpenGift = useCateringStore((s) => s.claimOpenGift);
  const dailySign = useCateringStore((s) => s.dailySign);
  const markAllMessagesRead = useCateringStore((s) => s.markAllMessagesRead);
  const syncFromServer = useCateringStore((s) => s.syncFromServer);

  useDidShow(() => {
    applyGlobalUiTheme(uiConfig, { isTabPage: true });
    syncFromServer().then(() => {
      applyGlobalUiTheme(useCateringStore.getState().uiConfig, { isTabPage: true });
    });
  });

  const tokens = useMemo(() => getUiStyleTokens(uiConfig), [uiConfig]);
  const grade = useMemo(
    () => grades.find((g) => g.level === member.gradeLevel) || grades[0],
    [grades, member.gradeLevel],
  );
  const unreadCount = useMemo(() => messages.filter((m) => !m.read).length, [messages]);
  const couponCount = useMemo(() => userCoupons.filter((c) => c.status === 'unused').length, [userCoupons]);

  const handleSign = () => {
    const res = dailySign();
    Taro.showToast({ title: res.message, icon: 'none' });
  };

  const handleOpenGift = () => {
    const res = claimOpenGift();
    Taro.showToast({ title: res.message, icon: 'none' });
  };

  const clientMenus = [
    { icon: '🎫', label: '领券/我的卡券', url: '/subPages/coupon/index' },
    { icon: '💰', label: '储值充值', url: '/subPages/wallet/recharge' },
    { icon: '🎰', label: '积分抽奖/兑换', url: '/subPages/points/index' },
    ...(commissionConfig?.enabled !== false
      ? [{ icon: '🤝', label: '分销邀请有礼', url: '/subPages/commission/index' }]
      : []),
    { icon: '📅', label: '预约订座/体验课', url: '/subPages/book/index' },
    { icon: '📍', label: '收货地址管理', url: '/subPages/address/index' },
    { icon: '💳', label: '向商家付款', url: '/subPages/pay/index' },
    { icon: '🛡️', label: '售后退款记录', url: '/subPages/refund/index' },
    { icon: '📰', label: '品牌资讯', url: '/subPages/article/index' },
    { icon: '❓', label: '帮助中心/隐私', url: '/subPages/help/index' },
    { icon: '🪪', label: '会员码与安全设置', url: '/subPages/member/code' },
    { icon: '🏪', label: '门店列表切换', url: '/subPages/location/index' },
  ];

  const isMinimal = uiConfig.userHeaderStyle === 'minimal';
  const heroBg =
    uiConfig.userHeaderStyle === 'caramel'
      ? uiConfig.accentColor
      : isMinimal
        ? uiConfig.cardBgColor
        : uiConfig.primaryColor;

  return (
    <View className={styles.page} style={{ backgroundColor: uiConfig.pageBgColor }}>
      {/* 头部会员卡 */}
      <View
        className={styles.hero}
        style={{ background: heroBg, color: isMinimal ? tokens.textColor : '#ffffff' }}
      >
        <View className={styles.topRow}>
          <View className={styles.userBox}>
            <Image className={styles.avatar} src={member.avatar} mode="aspectFill" />
            <View>
              <View className={styles.nameLine}>
                <Text className={styles.name}>{member.name}</Text>
                <Text
                  className={styles.grade}
                  style={{ backgroundColor: uiConfig.accentColor, color: '#fff', borderRadius: tokens.btnRadius }}
                >
                  {grade.name}
                </Text>
              </View>
              <Text
                className={styles.sub}
                style={{ color: isMinimal ? '#78695d' : 'rgba(255, 245, 236, 0.78)' }}
              >
                会员号 {member.memberNo} · 成长值 {member.growth}
              </Text>
            </View>
          </View>
          <Image
            className={styles.brandBadge}
            style={{ borderRadius: uiConfig.logoShape === 'rounded' ? '16rpx' : '50%' }}
            src={uiConfig.logoUrl || BRAND_LOGO}
            mode="aspectFit"
          />
        </View>

        <View
          className={styles.benefitBar}
          style={{ background: isMinimal ? '#faf7f2' : 'rgba(255, 255, 255, 0.12)' }}
        >
          <Text className={styles.benefitText} style={{ color: isMinimal ? uiConfig.accentColor : '#f6d0a7' }}>
            当前权益：{grade.discount < 1 ? `全场${(grade.discount * 10).toFixed(1)}折` : '标准折扣'} · {grade.pointRate}倍积分
          </Text>
          <View className={styles.actionChips}>
            <Text
              className={styles.chipBtn}
              style={{
                background: isMinimal ? uiConfig.primaryColor : 'rgba(255,255,255,0.2)',
                color: '#fff',
                borderRadius: tokens.btnRadius,
              }}
              onClick={handleSign}
            >
              每日签到
            </Text>
            {!member.openGiftClaimed ? (
              <Text className={styles.chipGold} style={{ borderRadius: tokens.btnRadius }} onClick={handleOpenGift}>
                领开卡礼
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* 资产栏 */}
      <View className={styles.assetCard} style={tokens.cardStyle}>
        <View className={styles.assetItem} onClick={() => Taro.navigateTo({ url: '/subPages/wallet/index' })}>
          <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>¥{member.balance.toFixed(2)}</Text>
          <Text className={styles.assetLbl}>储值余额</Text>
        </View>
        <View className={styles.assetItem} onClick={() => Taro.navigateTo({ url: '/subPages/points/index' })}>
          <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>{member.points}</Text>
          <Text className={styles.assetLbl}>积分</Text>
        </View>
        <View className={styles.assetItem} onClick={() => Taro.navigateTo({ url: '/subPages/coupon/index' })}>
          <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>{couponCount}</Text>
          <Text className={styles.assetLbl}>卡券/次卡</Text>
        </View>
        {commissionConfig?.enabled !== false ? (
          <View className={styles.assetItem} onClick={() => Taro.navigateTo({ url: '/subPages/commission/index' })}>
            <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>¥{member.commissionBalance.toFixed(1)}</Text>
            <Text className={styles.assetLbl}>邀请佣金</Text>
          </View>
        ) : (
          <View className={styles.assetItem} onClick={() => Taro.navigateTo({ url: '/subPages/member/code' })}>
            <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>Lv.{member.gradeLevel}</Text>
            <Text className={styles.assetLbl}>会员等级</Text>
          </View>
        )}
      </View>

      {/* 站内消息提示条 */}
      {uiConfig.userShowMsgBar ? (
        <View className={styles.msgCard} style={tokens.cardStyle} onClick={markAllMessagesRead}>
          <Text className={styles.msgTag} style={{ color: uiConfig.accentColor }}>
            站内消息 {unreadCount > 0 ? `(${unreadCount}未读)` : '全部已读'}
          </Text>
          <Text className={styles.msgPreview}>{messages[0]?.title || '暂无消息'}</Text>
        </View>
      ) : null}

      {/* 纯顾客端：会员服务与权益 */}
      <View className={styles.sectionCard} style={tokens.cardStyle}>
        <Text className={styles.cardTitle} style={{ color: uiConfig.primaryColor }}>会员服务与权益</Text>
        <View className={styles.menuGrid}>
          {clientMenus.map((m) => (
            <View key={m.label} className={styles.menuItem} onClick={() => Taro.navigateTo({ url: m.url })}>
              <Text className={styles.menuIcon}>{m.icon}</Text>
              <Text className={styles.menuLabel} style={{ color: tokens.textColor }}>{m.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
