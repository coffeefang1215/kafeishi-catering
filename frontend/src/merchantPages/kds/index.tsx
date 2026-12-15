import { useMemo, useState } from 'react';
import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import ReceiptModal from '@/components/ReceiptModal';
import { useCateringStore } from '@/store/useCateringStore';
import type { KdsStatus, PrintTicket } from '@/types';
import styles from '@/styles/subpage.module.scss';

export default function KdsBoardPage() {
  const orders = useCateringStore((s) => s.orders);
  const advanceKdsStatus = useCateringStore((s) => s.advanceKdsStatus);
  const reprintOrder = useCateringStore((s) => s.reprintOrder);

  const [tab, setTab] = useState<KdsStatus>('waiting');
  const [ticket, setTicket] = useState<PrintTicket | null>(null);

  const list = useMemo(() => orders.filter((o) => o.kdsStatus === tab && o.status !== 'cancelled'), [orders, tab]);

  const tabs: { key: KdsStatus; label: string }[] = [
    { key: 'waiting', label: '待制作' },
    { key: 'making', label: '制作中' },
    { key: 'ready', label: '待出餐/叫号' },
    { key: 'served', label: '已出餐' },
  ];

  return (
    <View className={styles.page}>
      <View className={styles.tabs}>
        {tabs.map((t) => (
          <View key={t.key} className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`} onClick={() => setTab(t.key)}>
            {t.label} ({orders.filter((o) => o.kdsStatus === t.key && o.status !== 'cancelled').length})
          </View>
        ))}
      </View>

      {list.length === 0 ? (
        <View className={styles.card} style={{ textAlign: 'center', padding: '60rpx 20rpx' }}>
          <Text className={styles.subText}>当前环节暂无待处理餐品</Text>
        </View>
      ) : (
        list.map((o) => (
          <View key={o.id} className={styles.card}>
            <View className={styles.rowBetween}>
              <Text style={{ fontSize: '36rpx', fontWeight: 800, color: '#2b1d14' }}>取餐号 {o.pickupCode}</Text>
              <Text className={styles.badge}>
                {o.mode === 'dinein' ? `堂食 ${o.tableCode}` : o.mode === 'pickup' ? '自取' : '外卖'}
              </Text>
            </View>
            <Text className={styles.subText} style={{ display: 'block', marginTop: '6rpx' }}>
              订单 {o.orderNo} · {o.createdAt}
            </Text>
            <View className={styles.divider} />
            {o.items.map((it, i) => (
              <View key={i} className={styles.rowBetween} style={{ marginBottom: '8rpx' }}>
                <Text style={{ fontWeight: 600 }}>{it.name} ({it.specText})</Text>
                <Text style={{ fontWeight: 700, color: '#b56134' }}>×{it.quantity}</Text>
              </View>
            ))}
            {o.remark ? <Text style={{ color: '#bf4337', fontSize: '23rpx' }}>备注：{o.remark}</Text> : null}
            <View className={styles.rowBetween} style={{ marginTop: '18rpx' }}>
              <View
                className={styles.btnSmGhost}
                onClick={() => {
                  const listTickets = reprintOrder(o.id);
                  if (listTickets[0]) setTicket(listTickets[0]);
                }}
              >
                🖨️ 补打标签/单据
              </View>
              {tab === 'waiting' ? (
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    advanceKdsStatus(o.id, 'making');
                    Taro.showToast({ title: '已开始制作', icon: 'success' });
                  }}
                >
                  开始制作
                </View>
              ) : tab === 'making' ? (
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    advanceKdsStatus(o.id, 'ready');
                    Taro.showToast({ title: `取餐号 ${o.pickupCode} 已叫号`, icon: 'success' });
                  }}
                >
                  出杯叫号
                </View>
              ) : tab === 'ready' ? (
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    advanceKdsStatus(o.id, 'served');
                    Taro.showToast({ title: '已完成出餐', icon: 'success' });
                  }}
                >
                  确认已取餐
                </View>
              ) : null}
            </View>
          </View>
        ))
      )}

      <ReceiptModal visible={!!ticket} ticket={ticket} onClose={() => setTicket(null)} />
    </View>
  );
}
