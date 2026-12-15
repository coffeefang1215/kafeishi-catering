import { useEffect, useMemo, useState } from 'react';
import { View, Text, Image, ScrollView } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import SkuModal from '@/components/SkuModal';
import { BRAND_LOGO } from '@/assets/photos';
import { useCateringStore } from '@/store/useCateringStore';
import { applyGlobalUiTheme, getUiStyleTokens } from '@/utils/applyTheme';
import type { GoodsItem, OrderMode } from '@/types';
import styles from './index.module.scss';

export default function CategoryPage() {
  const uiConfig = useCateringStore((s) => s.uiConfig);
  const stores = useCateringStore((s) => s.stores);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const orderMode = useCateringStore((s) => s.orderMode);
  const tableCode = useCateringStore((s) => s.tableCode);
  const peopleCount = useCateringStore((s) => s.peopleCount);
  const categories = useCateringStore((s) => s.categories);
  const goods = useCateringStore((s) => s.goods);
  const cart = useCateringStore((s) => s.cart);
  const setOrderMode = useCateringStore((s) => s.setOrderMode);
  const setTableInfo = useCateringStore((s) => s.setTableInfo);
  const addToCart = useCateringStore((s) => s.addToCart);
  const updateCartQty = useCateringStore((s) => s.updateCartQty);
  const clearCart = useCateringStore((s) => s.clearCart);
  const syncFromServer = useCateringStore((s) => s.syncFromServer);

  useDidShow(() => {
    applyGlobalUiTheme(uiConfig, { isTabPage: true });
    syncFromServer().then(() => {
      applyGlobalUiTheme(useCateringStore.getState().uiConfig, { isTabPage: true });
    });
  });

  const tokens = useMemo(() => getUiStyleTokens(uiConfig), [uiConfig]);

  const visibleCategories = useMemo(
    () => [...categories].filter((c) => c.enabled !== false).sort((a, b) => Number(a.sort || 0) - Number(b.sort || 0)),
    [categories],
  );

  const [activeCatId, setActiveCatId] = useState<number>(visibleCategories[0]?.id || 1);
  const [skuGoods, setSkuGoods] = useState<GoodsItem | null>(null);
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  useEffect(() => {
    if (visibleCategories.length > 0 && !visibleCategories.some((c) => c.id === activeCatId)) {
      setActiveCatId(visibleCategories[0].id);
    }
  }, [visibleCategories, activeCatId]);

  const currentStore = useMemo(
    () => stores.find((s) => s.id === currentStoreId) || stores[0],
    [stores, currentStoreId],
  );

  const activeGoods = useMemo(
    () => goods.filter((g) => g.status === 'on' && Number(g.categoryId) === Number(activeCatId)),
    [goods, activeCatId],
  );

  const catCartMap = useMemo(() => {
    const map: Record<number, number> = {};
    cart.forEach((c) => {
      const g = goods.find((item) => item.id === c.goodsId);
      if (g) {
        map[g.categoryId] = (map[g.categoryId] || 0) + c.quantity;
      }
    });
    return map;
  }, [cart, goods]);

  const goodsCartQtyMap = useMemo(() => {
    const map: Record<number, number> = {};
    cart.forEach((c) => {
      map[c.goodsId] = (map[c.goodsId] || 0) + c.quantity;
    });
    return map;
  }, [cart]);

  const totalQty = useMemo(() => cart.reduce((s, c) => s + c.quantity, 0), [cart]);
  const totalAmount = useMemo(
    () => cart.reduce((s, c) => s + (c.memberPrice || c.price) * c.quantity, 0),
    [cart],
  );

  const pickTable = () => {
    const list = currentStore.tables.map((t) => `${t.code} · ${t.area} (${t.seats}座)`);
    Taro.showActionSheet({
      itemList: list,
      success: (res) => {
        const picked = currentStore.tables[res.tapIndex];
        if (picked) {
          setTableInfo(picked.code, picked.seats);
          Taro.showToast({ title: `已切换桌台 ${picked.code}`, icon: 'none' });
        }
      },
    });
  };

  const modes: { key: OrderMode; label: string }[] = [
    { key: 'dinein', label: '堂食' },
    { key: 'pickup', label: '自取' },
    { key: 'delivery', label: '外卖' },
  ];

  const hasCustomOptions = (item: GoodsItem) => {
    const hasSpecs = (item.specGroups || []).length > 0;
    const hasToppings = Boolean(
      item.toppingConfig?.enabled && (item.toppingConfig.items || []).some((t) => t.enabled !== false),
    );
    return hasSpecs || hasToppings || !item.isSingleSpec;
  };

  const isTopTabs = uiConfig.categoryLayout === 'top-tabs';
  const isGridGoods = uiConfig.goodsCardStyle === 'grid';

  return (
    <View className={styles.page} style={{ backgroundColor: uiConfig.pageBgColor }}>
      {/* 门店与就餐模式吸顶头 */}
      <View className={styles.header} style={{ backgroundColor: uiConfig.cardBgColor }}>
        <View className={styles.storeRow}>
          <View className={styles.storeInfo} onClick={() => Taro.navigateTo({ url: '/subPages/location/index' })}>
            <Image
              className={styles.miniLogo}
              style={{ borderRadius: uiConfig.logoShape === 'rounded' ? '12rpx' : '50%' }}
              src={uiConfig.logoUrl || BRAND_LOGO}
              mode="aspectFit"
            />
            <View>
              <Text className={styles.storeName} style={{ color: uiConfig.primaryColor }}>{currentStore.name} ›</Text>
              <Text className={styles.storeNotice} style={{ color: uiConfig.accentColor }}>
                {orderMode === 'dinein'
                  ? `桌号 ${tableCode} (${peopleCount}人就餐) · 点击换桌`
                  : currentStore.notice}
              </Text>
            </View>
          </View>
          <View className={styles.modeSwitch}>
            {modes.map((m) => (
              <Text
                key={m.key}
                className={`${styles.modeTab} ${orderMode === m.key ? styles.modeActive : ''}`}
                style={orderMode === m.key ? { backgroundColor: uiConfig.primaryColor, borderRadius: tokens.btnRadius } : undefined}
                onClick={() => setOrderMode(m.key)}
              >
                {m.label}
              </Text>
            ))}
          </View>
        </View>

        <View className={styles.toolRow}>
          <View className={styles.searchBar} onClick={() => Taro.navigateTo({ url: '/subPages/search/index' })}>
            <Text>🔍 搜索咖飞狮咖啡、甜点、豆袋...</Text>
          </View>
          {orderMode === 'dinein' ? (
            <View className={styles.tableBtn} style={{ borderRadius: tokens.btnRadius }} onClick={pickTable}>
              桌台 {tableCode} ▾
            </View>
          ) : null}
        </View>
      </View>

      {/* 顶部横向分类模式 */}
      {isTopTabs ? (
        <ScrollView scrollX className={styles.topCatScroll} style={{ backgroundColor: uiConfig.cardBgColor }}>
          <View className={styles.topCatRow}>
            {visibleCategories.map((cat) => {
              const active = activeCatId === cat.id;
              return (
                <View
                  key={cat.id}
                  className={`${styles.topCatPill} ${active ? styles.topCatActive : ''}`}
                  style={active ? { backgroundColor: uiConfig.primaryColor, borderRadius: tokens.btnRadius } : { borderRadius: tokens.btnRadius }}
                  onClick={() => setActiveCatId(cat.id)}
                >
                  <Text>{cat.icon} {cat.name}</Text>
                  {catCartMap[cat.id] ? (
                    <Text className={styles.topBadge} style={{ backgroundColor: uiConfig.accentColor }}>
                      {catCartMap[cat.id]}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {/* 分栏/全宽菜单 */}
      <View className={styles.menuBody}>
        {!isTopTabs ? (
          <ScrollView scrollY className={styles.leftNav}>
            {visibleCategories.map((cat) => (
              <View
                key={cat.id}
                className={`${styles.catItem} ${activeCatId === cat.id ? styles.catActive : ''}`}
                style={activeCatId === cat.id ? { borderLeftColor: uiConfig.accentColor } : undefined}
                onClick={() => setActiveCatId(cat.id)}
              >
                {catCartMap[cat.id] ? (
                  <Text className={styles.catBadge} style={{ backgroundColor: uiConfig.accentColor }}>
                    {catCartMap[cat.id]}
                  </Text>
                ) : null}
                <Text className={styles.catIcon}>{cat.icon}</Text>
                <Text className={styles.catName}>{cat.name}</Text>
              </View>
            ))}
          </ScrollView>
        ) : null}

        <ScrollView scrollY className={styles.rightList} style={{ backgroundColor: uiConfig.pageBgColor }}>
          <View className={styles.catHeader}>
            <Text className={styles.catTitle} style={{ color: uiConfig.primaryColor }}>
              {visibleCategories.find((c) => c.id === activeCatId)?.name || '全部'}
            </Text>
            <Text className={styles.catCount}>{activeGoods.length} 款现制可选</Text>
          </View>

          <View
            style={
              isGridGoods
                ? { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14rpx' }
                : { display: 'flex', flexDirection: 'column', gap: '14rpx' }
            }
          >
            {activeGoods.map((item) => {
              const qty = goodsCartQtyMap[item.id] || 0;
              const multi = hasCustomOptions(item);
              return (
                <View
                  key={item.id}
                  style={{
                    ...tokens.cardStyle,
                    padding: '16rpx',
                    display: isGridGoods ? 'flex' : 'flex',
                    flexDirection: isGridGoods ? 'column' : 'row',
                    gap: '14rpx',
                  }}
                >
                  <Image
                    className={styles.goodsImg}
                    style={
                      isGridGoods
                        ? { width: '100%', height: '190rpx', borderRadius: tokens.cardRadius }
                        : { borderRadius: tokens.cardRadius }
                    }
                    src={item.image}
                    mode="aspectFill"
                    onClick={() => Taro.navigateTo({ url: `/subPages/goods/detail?id=${item.id}` })}
                  />
                  <View className={styles.goodsMeta}>
                    <View onClick={() => Taro.navigateTo({ url: `/subPages/goods/detail?id=${item.id}` })}>
                      <View className={styles.nameRow}>
                        <Text className={styles.goodsName} style={{ color: tokens.textColor }}>{item.name}</Text>
                        {item.isPourOver ? (
                          <Text
                            className={styles.exTag}
                            style={{ backgroundColor: '#FDF3E7', color: '#9A5B13', border: '1rpx solid #EBD3B5' }}
                          >
                            🫖 手冲
                          </Text>
                        ) : null}
                        {item.requiresBooking ? (
                          <Text
                            className={styles.exTag}
                            style={{ backgroundColor: '#EBF5FF', color: '#1F6FEB', border: '1rpx solid #B8D9FF' }}
                          >
                            📅 需预约
                          </Text>
                        ) : null}
                        {item.isMemberExclusive ? <Text className={styles.exTag}>会员专属</Text> : null}
                      </View>
                      <Text className={styles.goodsSale}>{item.salePoint}</Text>
                      {item.isPourOver && item.pourOverInfo ? (
                        <Text className={styles.goodsSale} style={{ color: '#8C5E35', fontSize: '20rpx', marginTop: '4rpx' }}>
                          {item.pourOverInfo.brewTemp || '90℃'} · {item.pourOverInfo.flavorNotes || item.pourOverInfo.origin || '风味手冲'}
                        </Text>
                      ) : null}
                      {item.requiresBooking && item.bookingAdvanceText ? (
                        <Text className={styles.goodsSale} style={{ color: '#1F6FEB', fontSize: '20rpx', marginTop: '4rpx' }}>
                          {item.bookingAdvanceText}
                        </Text>
                      ) : null}
                      {uiConfig.showGoodsStock ? (
                        <Text className={styles.goodsStock}>库存 {item.stock} · 月售 {item.sales}</Text>
                      ) : null}
                    </View>

                    <View className={styles.priceAction}>
                      <View>
                        <View className={styles.memPriceRow}>
                          <Text className={styles.price} style={{ color: tokens.priceColor }}>
                            ¥{item.memberPrice || item.price}
                          </Text>
                          {uiConfig.showMemberPriceTag && item.memberPrice ? (
                            <Text className={styles.memTag} style={{ color: uiConfig.accentColor }}>会员价</Text>
                          ) : null}
                        </View>
                        {item.memberPrice ? <Text className={styles.origPrice}>¥{item.price}</Text> : null}
                      </View>

                      {!multi ? (
                        <View className={styles.stepper}>
                          {qty > 0 ? (
                            <>
                              <View className={styles.minusBtn} onClick={() => updateCartQty(`${item.id}__default`, -1)}>-</View>
                              <Text className={styles.qtyText}>{qty}</Text>
                            </>
                          ) : null}
                          <View
                            className={styles.plusBtn}
                            style={{ backgroundColor: uiConfig.primaryColor }}
                            onClick={() => addToCart(item, 1, '标准', 'default', 0)}
                          >
                            +
                          </View>
                        </View>
                      ) : (
                        <View className={styles.specBtnWrap} onClick={() => setSkuGoods(item)}>
                          {qty > 0 ? (
                            <Text className={styles.specBadge} style={{ backgroundColor: uiConfig.accentColor }}>{qty}</Text>
                          ) : null}
                          <Text
                            className={styles.specBtn}
                            style={{ backgroundColor: uiConfig.primaryColor, borderRadius: tokens.btnRadius }}
                          >
                            {item.isPourOver ? '选水温/冲煮' : item.requiresBooking ? '预约选购' : '选规格/加料'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* 底部悬浮购物袋栏 */}
      <View className={styles.cartBar} style={{ background: uiConfig.primaryColor, borderRadius: tokens.btnRadius }}>
        <View className={styles.cartLeft} onClick={() => setShowCartDrawer((v) => !v)}>
          <View className={styles.bagIcon}>
            <Text>🛍️</Text>
            {totalQty > 0 ? (
              <Text className={styles.bagBadge} style={{ backgroundColor: uiConfig.accentColor }}>{totalQty}</Text>
            ) : null}
          </View>
          <View>
            <Text className={styles.totalMoney}>¥{totalAmount.toFixed(2)}</Text>
            <Text className={styles.feeHint}>支持储值余额、优惠券、计次卡与积分抵扣</Text>
          </View>
        </View>
        <View
          className={`${styles.checkoutBtn} ${totalQty === 0 ? styles.checkoutDisabled : ''}`}
          style={totalQty > 0 ? { backgroundColor: uiConfig.accentColor, borderRadius: tokens.btnRadius } : { borderRadius: tokens.btnRadius }}
          onClick={() => {
            if (totalQty === 0) {
              Taro.showToast({ title: '请先选择餐品', icon: 'none' });
              return;
            }
            Taro.navigateTo({ url: '/subPages/cart/index' });
          }}
        >
          去结算 ({totalQty})
        </View>
      </View>

      {/* 购物袋抽屉 */}
      {showCartDrawer ? (
        <View className={styles.drawerMask} onClick={() => setShowCartDrawer(false)}>
          <View className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <View className={styles.drawerHeader}>
              <Text className={styles.drawerTitle}>已选餐品 ({totalQty})</Text>
              <Text className={styles.clearBtn} onClick={clearCart}>清空购物袋</Text>
            </View>
            {cart.length === 0 ? (
              <View className={styles.emptyCart}>购物袋还是空的，快去挑选咖啡吧~</View>
            ) : (
              cart.map((c) => (
                <View key={c.cartId} className={styles.drawerItem}>
                  <Image className={styles.drawerImg} src={c.image} mode="aspectFill" />
                  <View className={styles.drawerMeta}>
                    <Text className={styles.drawerName}>{c.name}</Text>
                    <Text className={styles.drawerSpec}>{c.specText}</Text>
                    <Text className={styles.drawerPrice} style={{ color: tokens.priceColor }}>
                      ¥{((c.memberPrice || c.price) * c.quantity).toFixed(2)}
                    </Text>
                  </View>
                  <View className={styles.stepper}>
                    <View className={styles.minusBtn} onClick={() => updateCartQty(c.cartId, -1)}>-</View>
                    <Text className={styles.qtyText}>{c.quantity}</Text>
                    <View className={styles.plusBtn} onClick={() => updateCartQty(c.cartId, 1)}>+</View>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      ) : null}

      <SkuModal
        visible={!!skuGoods}
        goods={skuGoods}
        onClose={() => setSkuGoods(null)}
        onConfirm={(g, q, st, sk, ep) => {
          addToCart(g, q, st, sk, ep);
          Taro.showToast({ title: '已加入购物袋', icon: 'success' });
        }}
      />
    </View>
  );
}
