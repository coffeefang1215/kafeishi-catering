import { useMemo, useState } from 'react';
import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import type { RiderStatus } from '@/types';
import styles from '@/styles/subpage.module.scss';

export default function RiderConsolePage() {
  const orders = useCateringStore((s) => s.orders);
  const riderGrabOrder = useCateringStore((s) => s.riderGrabOrder);
  const riderPickupOrder = useCateringStore((s) => s.riderPickupOrder);
  const riderCompleteOrder = useCateringStore((s) => s.riderCompleteOrder);

  const [tab, setTab] = useState<RiderStatus>('pool');

  const deliveryOrders = useMemo(
    () => orders.filter((o) => o.mode === 'delivery' && o.status !== 'cancelled'),
    [orders],
  );
  const list = useMemo(() => deliveryOrders.filter((o) => (o.riderStatus || 'pool') === tab), [deliveryOrders, tab]);
  const doneCount = useMemo(() => deliveryOrders.filter((o) => o.riderStatus === 'done').length, [deliveryOrders]);

  const tabs: { key: RiderStatus; label: string }[] = [
    { key: 'pool', label: '抢单池' },
    { key: 'pickup', label: '待取餐' },
    { key: 'delivering', label: '配送中' },
    { key: 'done', label: '已完成' },
  ];

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <Text className={styles.heroTitle}>骑手专送工作台 · 赵飞驰</Text>
        <Text className={styles.heroSub}>累计完成 {doneCount} 单 · 预估配送收入 ¥{(doneCount * 6).toFixed(2)}</Text>
      </View>

      <View className={styles.tabs}>
        {tabs.map((t) => (
          <View key={t.key} className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`} onClick={() => setTab(t.key)}>
            {t.label} ({deliveryOrders.filter((o) => (o.riderStatus || 'pool') === t.key).length})
          </View>
        ))}
      </View>

      {list.length === 0 ? (
        <View className={styles.card} style={{ textAlign: 'center', padding: '60rpx 20rpx' }}>
          <Text className={styles.subText}>当前状态下暂无外卖配送单</Text>
        </View>
      ) : (
        list.map((o) => (
          <View key={o.id} className={styles.card}>
            <View className={styles.rowBetween}>
              <Text style={{ fontWeight: 800, fontSize: '30rpx' }}>取餐号 {o.pickupCode}</Text>
              <Text className={styles.badge}>配送费 ¥{o.deliveryFee || 5}</Text>
            </View>
            <Text className={styles.bodyText} style={{ display: 'block', marginTop: '8rpx' }}>
              门店：{o.storeName}
            </Text>
            <Text className={styles.subText} style={{ display: 'block', marginTop: '4rpx' }}>
              送往：{o.address ? `${o.address.region} ${o.address.detail} (${o.address.name})` : `${o.customerName} ${o.customerPhone}`}
            </Text>
            <View className={styles.rowBetween} style={{ marginTop: '16rpx' }}>
              <Text className={styles.subText}>餐品 {o.items.length} 件</Text>
              {tab === 'pool' ? (
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    riderGrabOrder(o.id);
                    Taro.showToast({ title: '抢单成功，请前往门店取餐', icon: 'success' });
                  }}
                >
                  立即抢单
                </View>
              ) : tab === 'pickup' ? (
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    riderPickupOrder(o.id);
                    Taro.showToast({ title: '已确认取餐，开始配送', icon: 'success' });
                  }}
                >
                  确认到店取餐
                </View>
              ) : tab === 'delivering' ? (
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    riderCompleteOrder(o.id);
                    Taro.showToast({ title: '已送达完成！', icon: 'success' });
                  }}
                >
                  确认已送达
                </View>
              ) : (
                <Text className={styles.badgeOk}>已完成配送</Text>
              )}
            </View>
          </View>
        ))
      )}
    </View>
  );
}
