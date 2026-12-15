import { useMemo } from 'react';
import { View, Text, Image, Swiper, SwiperItem } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { BRAND_LOGO } from '@/assets/photos';
import { useCateringStore } from '@/store/useCateringStore';
import { applyGlobalUiTheme, getUiStyleTokens } from '@/utils/applyTheme';
import type { HomeSectionKey } from '@/types';
import styles from './index.module.scss';

export default function IndexPage() {
  const uiConfig = useCateringStore((s) => s.uiConfig);
  const commissionConfig = useCateringStore((s) => s.commissionConfig);
  const banners = useCateringStore((s) => s.banners);
  const stores = useCateringStore((s) => s.stores);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const orderMode = useCateringStore((s) => s.orderMode);
  const tableCode = useCateringStore((s) => s.tableCode);
  const member = useCateringStore((s) => s.member);
  const grades = useCateringStore((s) => s.grades);
  const userCoupons = useCateringStore((s) => s.userCoupons);
  const goods = useCateringStore((s) => s.goods);
  const articles = useCateringStore((s) => s.articles);
  const setOrderMode = useCateringStore((s) => s.setOrderMode);
  const setTableInfo = useCateringStore((s) => s.setTableInfo);
  const syncFromServer = useCateringStore((s) => s.syncFromServer);

  useDidShow(() => {
    applyGlobalUiTheme(uiConfig, { isTabPage: true });
    syncFromServer().then(() => {
      applyGlobalUiTheme(useCateringStore.getState().uiConfig, { isTabPage: true });
    });
  });

  const tokens = useMemo(() => getUiStyleTokens(uiConfig), [uiConfig]);

  const currentStore = useMemo(
    () => stores.find((s) => s.id === currentStoreId) || stores[0],
    [stores, currentStoreId],
  );
  const grade = useMemo(
    () => grades.find((g) => g.level === member.gradeLevel) || grades[0],
    [grades, member.gradeLevel],
  );
  const unusedCoupons = useMemo(() => userCoupons.filter((c) => c.status === 'unused').length, [userCoupons]);
  const hotGoods = useMemo(
    () => goods.filter((g) => g.status === 'on').slice(0, Math.max(1, Number(uiConfig.featuredCount) || 4)),
    [goods, uiConfig.featuredCount],
  );

  const goOrderWithMode = (mode: 'dinein' | 'pickup' | 'delivery') => {
    setOrderMode(mode);
    Taro.switchTab({ url: '/pages/category/index' });
  };

  const handleScanTable = () => {
    Taro.showActionSheet({
      itemList: ['模拟扫码：A01 窗边双人桌 (2人)', '模拟扫码：A03 吧台区 (4人)', '模拟扫码：VIP01 品鉴室 (6人)', '调用微信扫一扫'],
      success: (res) => {
        if (res.tapIndex === 0) {
          setTableInfo('A01', 2);
          setOrderMode('dinein');
          Taro.switchTab({ url: '/pages/category/index' });
        } else if (res.tapIndex === 1) {
          setTableInfo('A03', 4);
          setOrderMode('dinein');
          Taro.switchTab({ url: '/pages/category/index' });
        } else if (res.tapIndex === 2) {
          setTableInfo('VIP01', 6);
          setOrderMode('dinein');
          Taro.switchTab({ url: '/pages/category/index' });
        } else {
          Taro.scanCode({
            success: (scanRes) => {
              const code = scanRes.result?.slice(0, 6) || 'A01';
              setTableInfo(code, 2);
              setOrderMode('dinein');
              Taro.switchTab({ url: '/pages/category/index' });
            },
          });
        }
      },
    });
  };

  const navigateItem = (url: string) => {
    if (url.startsWith('/pages/')) {
      Taro.switchTab({ url });
    } else {
      Taro.navigateTo({ url });
    }
  };

  const sectionsOrder: HomeSectionKey[] =
    uiConfig.homeSections && uiConfig.homeSections.length > 0
      ? uiConfig.homeSections
      : ['banner', 'notice', 'member', 'scan', 'modes', 'quickNav', 'featured', 'articles'];

  const renderSection = (key: HomeSectionKey) => {
    if (key === 'banner') {
      if (!uiConfig.showBanner || banners.length === 0) return null;
      return (
        <Swiper
          key="banner"
          className={styles.swiper}
          style={{
            height: uiConfig.homeLayout === 'editorial' ? '360rpx' : uiConfig.homeLayout === 'compact' ? '230rpx' : '300rpx',
            marginTop: '18rpx',
            borderRadius: tokens.cardRadius,
          }}
          autoplay
          circular
          indicatorDots
          indicatorActiveColor={uiConfig.accentColor}
        >
          {banners.map((b) => (
            <SwiperItem key={b.id} className={styles.bannerItem} onClick={() => navigateItem(b.linkUrl)}>
              <Image className={styles.bannerImg} src={b.image} mode="aspectFill" />
              <View className={styles.bannerMask}>
                <Text className={styles.bannerTag} style={{ backgroundColor: uiConfig.accentColor, borderRadius: tokens.btnRadius }}>
                  {b.tag}
                </Text>
                <Text className={styles.bannerTitle}>{b.title}</Text>
                <Text className={styles.bannerDesc}>{b.subtitle}</Text>
              </View>
            </SwiperItem>
          ))}
        </Swiper>
      );
    }

    if (key === 'notice') {
      if (!uiConfig.showNoticeBar || !uiConfig.noticeText) return null;
      return (
        <View
          key="notice"
          style={{
            margin: '18rpx 28rpx 0',
            padding: '14rpx 22rpx',
            ...tokens.cardStyle,
            display: 'flex',
            alignItems: 'center',
            gap: '12rpx',
          }}
        >
          <Text style={{ fontSize: '26rpx' }}>📢</Text>
          <Text style={{ fontSize: `${23 * tokens.fontScale}rpx`, color: uiConfig.accentColor, flex: 1 }}>
            {uiConfig.noticeText}
          </Text>
        </View>
      );
    }

    if (key === 'member') {
      if (!uiConfig.showMemberCard) return null;
      return (
        <View key="member" className={styles.memberCard} style={{ ...tokens.cardStyle, marginTop: '20rpx' }}>
          <View className={styles.memberHead}>
            <View className={styles.memberUser}>
              <Image className={styles.avatar} src={member.avatar} mode="aspectFill" />
              <View>
                <View className={styles.memberNameRow}>
                  <Text className={styles.memberName} style={{ color: tokens.textColor }}>{member.name}</Text>
                  <Text className={styles.gradeTag} style={{ background: uiConfig.accentColor, borderRadius: tokens.btnRadius }}>
                    {grade.name}
                  </Text>
                </View>
                <Text className={styles.memberTips}>
                  当前：{orderMode === 'dinein' ? `堂食(${tableCode})` : orderMode === 'pickup' ? '到店自取' : '咖啡外送'}
                </Text>
              </View>
            </View>
            <View
              className={styles.codeBtn}
              style={{ color: uiConfig.primaryColor, borderRadius: tokens.btnRadius }}
              onClick={() => Taro.navigateTo({ url: '/subPages/member/code' })}
            >
              会员码
            </View>
          </View>
          <View className={styles.assetGrid}>
            <View className={styles.assetCell} onClick={() => Taro.navigateTo({ url: '/subPages/wallet/index' })}>
              <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>¥{member.balance.toFixed(2)}</Text>
              <Text className={styles.assetLbl}>储值余额</Text>
            </View>
            <View className={styles.assetCell} onClick={() => Taro.navigateTo({ url: '/subPages/points/index' })}>
              <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>{member.points}</Text>
              <Text className={styles.assetLbl}>可用积分</Text>
            </View>
            <View className={styles.assetCell} onClick={() => Taro.navigateTo({ url: '/subPages/coupon/index' })}>
              <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>{unusedCoupons}</Text>
              <Text className={styles.assetLbl}>优惠券/次卡</Text>
            </View>
            {commissionConfig?.enabled !== false ? (
              <View className={styles.assetCell} onClick={() => Taro.navigateTo({ url: '/subPages/commission/index' })}>
                <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>¥{member.commissionBalance.toFixed(1)}</Text>
                <Text className={styles.assetLbl}>邀请佣金</Text>
              </View>
            ) : (
              <View className={styles.assetCell} onClick={() => Taro.navigateTo({ url: '/subPages/book/index' })}>
                <Text className={styles.assetVal} style={{ color: uiConfig.primaryColor }}>预约</Text>
                <Text className={styles.assetLbl}>门店订座</Text>
              </View>
            )}
          </View>
        </View>
      );
    }

    if (key === 'scan') {
      if (!uiConfig.showScanEntry) return null;
      return (
        <View
          key="scan"
          className={styles.scanCard}
          style={{ background: uiConfig.accentColor, borderRadius: tokens.cardRadius }}
          onClick={handleScanTable}
        >
          <View className={styles.scanLeft}>
            <Text className={styles.scanIcon}>📷</Text>
            <View>
              <Text className={styles.scanTitle}>{uiConfig.scanTitle}</Text>
              <Text className={styles.scanDesc}>当前桌台 {tableCode} · {uiConfig.scanDesc}</Text>
            </View>
          </View>
          <Text className={styles.scanArrow} style={{ borderRadius: tokens.btnRadius }}>去扫码 ›</Text>
        </View>
      );
    }

    if (key === 'modes') {
      if (!uiConfig.showModeGrid) return null;
      return (
        <View key="modes" className={styles.modeGrid}>
          <View className={styles.modeCard} style={tokens.cardStyle} onClick={() => goOrderWithMode('dinein')}>
            <Text className={styles.modeEmoji}>🍽️</Text>
            <Text className={styles.modeTitle} style={{ color: tokens.textColor }}>{uiConfig.modeLabels.dineinTitle}</Text>
            <Text className={styles.modeSub}>{uiConfig.modeLabels.dineinSub}</Text>
          </View>
          <View className={styles.modeCard} style={tokens.cardStyle} onClick={() => goOrderWithMode('pickup')}>
            <Text className={styles.modeEmoji}>🛍️</Text>
            <Text className={styles.modeTitle} style={{ color: tokens.textColor }}>{uiConfig.modeLabels.pickupTitle}</Text>
            <Text className={styles.modeSub}>{uiConfig.modeLabels.pickupSub}</Text>
          </View>
          <View className={styles.modeCard} style={tokens.cardStyle} onClick={() => goOrderWithMode('delivery')}>
            <Text className={styles.modeEmoji}>🛵</Text>
            <Text className={styles.modeTitle} style={{ color: tokens.textColor }}>{uiConfig.modeLabels.deliveryTitle}</Text>
            <Text className={styles.modeSub}>{uiConfig.modeLabels.deliverySub}</Text>
          </View>
        </View>
      );
    }

    if (key === 'quickNav') {
      if (!uiConfig.showQuickNav) return null;
      const items = (uiConfig.quickNavItems || []).filter(
        (q) =>
          q.enabled !== false &&
          !String(q.url || '').startsWith('/merchantPages') &&
          (commissionConfig?.enabled !== false || !String(q.url || '').includes('commission')),
      );
      if (items.length === 0) return null;
      return (
        <View
          key="quickNav"
          className={styles.navBox}
          style={{ ...tokens.cardStyle, gridTemplateColumns: `repeat(${uiConfig.quickNavCols || 4}, 1fr)` }}
        >
          {items.map((it) => (
            <View key={it.id} className={styles.navItem} onClick={() => navigateItem(it.url)}>
              <View className={styles.navIcon}>{it.icon}</View>
              <Text className={styles.navText} style={{ color: tokens.textColor }}>{it.label}</Text>
            </View>
          ))}
        </View>
      );
    }

    if (key === 'featured') {
      if (!uiConfig.showFeatured) return null;
      return (
        <View key="featured">
          <View className={styles.sectionHeader}>
            <Text className={styles.sectionTitle} style={{ color: uiConfig.primaryColor }}>{uiConfig.featuredTitle}</Text>
            <Text
              className={styles.sectionMore}
              style={{ color: uiConfig.accentColor }}
              onClick={() => Taro.switchTab({ url: '/pages/category/index' })}
            >
              {uiConfig.featuredMoreText}
            </Text>
          </View>
          <View
            className={styles.goodsGrid}
            style={{ gridTemplateColumns: uiConfig.featuredColumns === 1 ? '1fr' : 'repeat(2, 1fr)' }}
          >
            {hotGoods.map((item) => (
              <View
                key={item.id}
                className={styles.goodsCard}
                style={tokens.cardStyle}
                onClick={() => Taro.navigateTo({ url: `/subPages/goods/detail?id=${item.id}` })}
              >
                <Image
                  className={styles.goodsImg}
                  style={{ height: uiConfig.featuredColumns === 1 ? '320rpx' : '220rpx' }}
                  src={item.image}
                  mode="aspectFill"
                />
                <View className={styles.goodsBody}>
                  <Text className={styles.goodsTitle} style={{ color: tokens.textColor }}>{item.name}</Text>
                  <Text className={styles.goodsSub}>{item.salePoint}</Text>
                  <View className={styles.goodsBottom}>
                    <Text className={styles.goodsPrice} style={{ color: tokens.priceColor }}>
                      ¥{item.memberPrice || item.price}
                    </Text>
                    <Text
                      className={styles.goodsBuy}
                      style={{ backgroundColor: uiConfig.primaryColor, borderRadius: tokens.btnRadius }}
                    >
                      选购
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      );
    }

    if (key === 'articles') {
      if (!uiConfig.showArticles) return null;
      return (
        <View key="articles">
          <View className={styles.sectionHeader}>
            <Text className={styles.sectionTitle} style={{ color: uiConfig.primaryColor }}>{uiConfig.articlesTitle}</Text>
            <Text
              className={styles.sectionMore}
              style={{ color: uiConfig.accentColor }}
              onClick={() => Taro.navigateTo({ url: '/subPages/article/index' })}
            >
              更多文章 ›
            </Text>
          </View>
          <View className={styles.articleList}>
            {articles.map((art) => (
              <View
                key={art.id}
                className={styles.articleCard}
                style={tokens.cardStyle}
                onClick={() => Taro.navigateTo({ url: `/subPages/article/index?id=${art.id}` })}
              >
                <Image className={styles.articleImg} src={art.image} mode="aspectFill" />
                <View className={styles.articleBody}>
                  <Text className={styles.articleCat} style={{ color: uiConfig.accentColor }}>{art.category}</Text>
                  <Text className={styles.articleTitle} style={{ color: tokens.textColor }}>{art.title}</Text>
                  <Text className={styles.articleMeta}>{art.createdAt} · {art.views} 阅读</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      );
    }

    return null;
  };

  const isMinimalHeader = uiConfig.headerStyle === 'minimal';

  return (
    <View className={styles.page} style={{ backgroundColor: uiConfig.pageBgColor }}>
      {/* 品牌顶栏 */}
      <View
        className={styles.brandTop}
        style={{
          background: isMinimalHeader ? uiConfig.cardBgColor : uiConfig.primaryColor,
          color: isMinimalHeader ? tokens.textColor : '#ffffff',
          paddingBottom: '24rpx',
        }}
      >
        <View className={styles.brandLeft}>
          <Image
            className={styles.logo}
            style={{
              borderColor: uiConfig.accentColor,
              borderRadius: uiConfig.logoShape === 'rounded' ? '18rpx' : '50%',
            }}
            src={uiConfig.logoUrl || BRAND_LOGO}
            mode="aspectFit"
          />
          <View>
            <Text className={styles.brandName}>{uiConfig.brandName}</Text>
            <Text
              className={styles.brandSub}
              style={{ color: isMinimalHeader ? '#78695d' : 'rgba(255, 245, 236, 0.78)' }}
            >
              {uiConfig.slogan}
            </Text>
          </View>
        </View>
        {uiConfig.showStoreSelector ? (
          <View
            className={styles.storePill}
            style={{ background: isMinimalHeader ? '#f3ece2' : 'rgba(255, 255, 255, 0.14)' }}
            onClick={() => Taro.navigateTo({ url: '/subPages/location/index' })}
          >
            <Text className={styles.storeName}>{currentStore.name.replace('咖飞狮 · ', '')}</Text>
            <Text className={styles.storeDist} style={{ color: uiConfig.accentColor }}>{currentStore.distance} ›</Text>
          </View>
        ) : null}
      </View>

      {sectionsOrder.map((secKey) => renderSection(secKey))}
    </View>
  );
}
