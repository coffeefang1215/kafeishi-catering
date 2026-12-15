import { useMemo } from 'react';
import { View, Text } from '@tarojs/components';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function MerchantDataPage() {
  const orders = useCateringStore((s) => s.orders);
  const goods = useCateringStore((s) => s.goods);
  const printTickets = useCateringStore((s) => s.printTickets);
  const member = useCateringStore((s) => s.member);

  const validOrders = useMemo(() => orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded'), [orders]);
  const totalRevenue = useMemo(() => validOrders.reduce((s, o) => s + o.payAmount, 0), [validOrders]);
  const avgPrice = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;
  const topGoods = useMemo(() => [...goods].sort((a, b) => b.sales - a.sales).slice(0, 5), [goods]);

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <Text className={styles.heroTitle}>咖飞狮经营分析看板</Text>
        <Text className={styles.heroSub}>实时联动点单、POS收银、云打印与会员资产数据</Text>
        <View className={styles.grid2} style={{ marginTop: '20rpx' }}>
          <View>
            <Text style={{ display: 'block', fontSize: '40rpx', fontWeight: 800 }}>¥{totalRevenue.toFixed(2)}</Text>
            <Text className={styles.heroSub}>累计营收额</Text>
          </View>
          <View>
            <Text style={{ display: 'block', fontSize: '40rpx', fontWeight: 800 }}>¥{avgPrice.toFixed(2)}</Text>
            <Text className={styles.heroSub}>平均客单价</Text>
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <View className={styles.grid3} style={{ textAlign: 'center' }}>
          <View>
            <Text className={styles.price}>{validOrders.length}</Text>
            <Text className={styles.subText} style={{ display: 'block' }}>有效订单</Text>
          </View>
          <View>
            <Text className={styles.price}>{printTickets.length}</Text>
            <Text className={styles.subText} style={{ display: 'block' }}>已出单小票</Text>
          </View>
          <View>
            <Text className={styles.price}>¥{member.balance.toFixed(0)}</Text>
            <Text className={styles.subText} style={{ display: 'block' }}>会员沉淀储值</Text>
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>热销咖啡/甜点 TOP 5</Text>
        {topGoods.map((g, i) => (
          <View key={g.id} className={styles.rowBetween} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <Text style={{ fontWeight: 600 }}>TOP {i + 1} · {g.name}</Text>
            <Text className={styles.badge}>已售 {g.sales}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
