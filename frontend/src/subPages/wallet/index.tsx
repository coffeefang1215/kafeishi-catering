import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function WalletPage() {
  const member = useCateringStore((s) => s.member);
  const balanceLogs = useCateringStore((s) => s.balanceLogs);

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <Text className={styles.heroSub}>咖飞狮会员储值钱包</Text>
        <Text style={{ display: 'block', fontSize: '56rpx', fontWeight: 800, margin: '10rpx 0' }}>
          ¥{member.balance.toFixed(2)}
        </Text>
        <View className={styles.row} style={{ marginTop: '14rpx' }}>
          <View className={styles.btnCaramel} style={{ height: '66rpx' }} onClick={() => Taro.navigateTo({ url: '/subPages/wallet/recharge' })}>
            立即充送
          </View>
          <View className={styles.btnGhost} style={{ height: '66rpx' }} onClick={() => Taro.navigateTo({ url: '/subPages/pay/index' })}>
            余额买单
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>余额账单明细</Text>
        {balanceLogs.map((log) => (
          <View key={log.id} className={styles.rowBetween} style={{ padding: '16rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View>
              <Text style={{ display: 'block', fontWeight: 600 }}>{log.title}</Text>
              <Text className={styles.subText}>{log.createdAt}</Text>
            </View>
            <Text style={{ fontWeight: 700, color: log.amount >= 0 ? '#2f7d4d' : '#a84a24' }}>
              {log.amount >= 0 ? `+¥${log.amount.toFixed(2)}` : `-¥${Math.abs(log.amount).toFixed(2)}`}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
