import { useMemo, useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import ReceiptModal from '@/components/ReceiptModal';
import { useCateringStore } from '@/store/useCateringStore';
import { applyGlobalUiTheme, getUiStyleTokens } from '@/utils/applyTheme';
import type { OrderItem, PrintTicket } from '@/types';
import styles from './index.module.scss';

const STATUS_LABEL: Record<string, string> = {
  pending_pay: '待付款',
  making: '吧台制作中',
  ready: '待取餐/待配送',
  delivering: '骑手配送中',
  completed: '已完成',
  cancelled: '已取消',
  refunding: '售后处理中',
  refunded: '已退款',
};

export default function OrderPage() {
  const uiConfig = useCateringStore((s) => s.uiConfig);
  const orders = useCateringStore((s) => s.orders);
  const printTickets = useCateringStore((s) => s.printTickets);
  const goodsList = useCateringStore((s) => s.goods);
  const addToCart = useCateringStore((s) => s.addToCart);
  const completeOrder = useCateringStore((s) => s.completeOrder);
  const reprintOrder = useCateringStore((s) => s.reprintOrder);
  const syncFromServer = useCateringStore((s) => s.syncFromServer);

  const [tab, setTab] = useState<'all' | 'making' | 'ready' | 'completed' | 'refund'>(uiConfig.orderDefaultTab || 'all');
  const [previewTicket, setPreviewTicket] = useState<PrintTicket | null>(null);

  useDidShow(() => {
    applyGlobalUiTheme(uiConfig, { isTabPage: true });
    syncFromServer().then(() => {
      applyGlobalUiTheme(useCateringStore.getState().uiConfig, { isTabPage: true });
    });
  });

  const tokens = useMemo(() => getUiStyleTokens(uiConfig), [uiConfig]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (tab === 'all') return true;
      if (tab === 'making') return o.status === 'making';
      if (tab === 'ready') return o.status === 'ready' || o.status === 'delivering';
      if (tab === 'completed') return o.status === 'completed';
      return o.status === 'refunding' || o.status === 'refunded';
    });
  }, [orders, tab]);

  const handleViewReceipt = (order: OrderItem) => {
    const existing = printTickets.find((t) => t.orderNo === order.orderNo);
    if (existing) {
      setPreviewTicket(existing);
      return;
    }
    const created = reprintOrder(order.id);
    if (created[0]) setPreviewTicket(created[0]);
  };

  const handleReorder = (order: OrderItem) => {
    order.items.forEach((it) => {
      const g = goodsList.find((x) => x.id === it.goodsId);
      if (g) addToCart(g, it.quantity, it.specText, 'reorder', 0);
    });
    Taro.switchTab({ url: '/pages/category/index' });
  };

  const tabs: { key: typeof tab; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'making', label: '制作中' },
    { key: 'ready', label: '待取/配送' },
    { key: 'completed', label: '已完成' },
    { key: 'refund', label: '售后' },
  ];

  return (
    <View className={styles.page} style={{ backgroundColor: uiConfig.pageBgColor }}>
      <View className={styles.tabs} style={{ backgroundColor: uiConfig.cardBgColor }}>
        {tabs.map((t) => (
          <Text
            key={t.key}
            className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`}
            style={tab === t.key ? { color: uiConfig.primaryColor, borderBottomColor: uiConfig.accentColor } : undefined}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Text>
        ))}
      </View>

      <View className={styles.list}>
        {filtered.length === 0 ? (
          <View className={styles.empty}>
            <Text className={styles.emptyIcon}>☕</Text>
            <Text className={styles.emptyText}>暂无此类订单</Text>
            <View
              className={styles.goBtn}
              style={{ backgroundColor: uiConfig.primaryColor, borderRadius: tokens.btnRadius }}
              onClick={() => Taro.switchTab({ url: '/pages/category/index' })}
            >
              去点一杯咖飞狮
            </View>
          </View>
        ) : (
          filtered.map((o) => (
            <View key={o.id} className={styles.card} style={tokens.cardStyle}>
              <View
                className={styles.cardHead}
                onClick={() => Taro.navigateTo({ url: `/subPages/order/detail?id=${o.id}` })}
              >
                <View>
                  <Text className={styles.store} style={{ color: uiConfig.primaryColor }}>{o.storeName}</Text>
                  <Text className={styles.meta} style={{ color: uiConfig.accentColor }}>
                    取餐码 {o.pickupCode} · {o.mode === 'dinein' ? `堂食(${o.tableCode})` : o.mode === 'pickup' ? '门店自取' : '咖啡外送'}
                  </Text>
                  {o.bookingTime ? (
                    <Text className={styles.meta} style={{ color: '#1F6FEB', display: 'block', marginTop: '4rpx' }}>
                      📅 预约时段：{o.bookingTime}
                    </Text>
                  ) : null}
                </View>
                <Text className={styles.status} style={{ color: uiConfig.accentColor }}>{STATUS_LABEL[o.status] || o.status}</Text>
              </View>

              <View
                className={styles.itemsBox}
                onClick={() => Taro.navigateTo({ url: `/subPages/order/detail?id=${o.id}` })}
              >
                {o.items.map((it, idx) => (
                  <View key={idx} className={styles.itemRow}>
                    <Image className={styles.itemImg} src={it.image} mode="aspectFill" />
                    <View className={styles.itemInfo}>
                      <Text className={styles.itemName} style={{ color: tokens.textColor }}>{it.name}</Text>
                      <Text className={styles.itemSpec}>{it.specText}</Text>
                    </View>
                    <View className={styles.itemRight}>
                      <Text className={styles.itemPrice}>¥{it.price.toFixed(2)}</Text>
                      <Text className={styles.itemQty}>×{it.quantity}</Text>
                    </View>
                  </View>
                ))}
              </View>

              <View className={styles.totalRow}>
                <Text className={styles.timeText}>{o.createdAt}</Text>
                <Text className={styles.payText}>
                  实付 <Text className={styles.payAmt} style={{ color: tokens.priceColor }}>¥{o.payAmount.toFixed(2)}</Text>
                </Text>
              </View>

              <View className={styles.actions}>
                {uiConfig.orderShowReceiptBtn ? (
                  <View className={styles.btnGhost} style={{ borderRadius: tokens.btnRadius }} onClick={() => handleViewReceipt(o)}>
                    🖨️ 查看小票
                  </View>
                ) : null}
                {(o.status === 'making' || o.status === 'ready') ? (
                  <View className={styles.btnGhost} style={{ borderRadius: tokens.btnRadius }} onClick={() => completeOrder(o.id)}>
                    确认取餐
                  </View>
                ) : null}
                <View
                  className={styles.btnPrimary}
                  style={{ backgroundColor: uiConfig.primaryColor, borderRadius: tokens.btnRadius }}
                  onClick={() => handleReorder(o)}
                >
                  再来一单
                </View>
              </View>
            </View>
          ))
        )}
      </View>

      <ReceiptModal visible={!!previewTicket} ticket={previewTicket} onClose={() => setPreviewTicket(null)} />
    </View>
  );
}
