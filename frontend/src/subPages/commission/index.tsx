import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function CommissionPage() {
  const member = useCateringStore((s) => s.member);
  const commissionConfig = useCateringStore((s) => s.commissionConfig);
  const commissionOrders = useCateringStore((s) => s.commissionOrders);
  const withdrawCommission = useCateringStore((s) => s.withdrawCommission);
  const syncFromServer = useCateringStore((s) => s.syncFromServer);
  const [wdAmt, setWdAmt] = useState('50');

  useDidShow(() => {
    syncFromServer();
  });

  if (!commissionConfig?.enabled) {
    return (
      <View className={styles.page}>
        <View className={styles.card} style={{ textAlign: 'center', padding: '60rpx 24rpx' }}>
          <Text className={styles.title}>邀请返佣活动暂未开启</Text>
          <Text className={styles.subText}>门店当前未开启邀请分销，欢迎体验积分商城与储值礼遇。</Text>
        </View>
      </View>
    );
  }

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <Text className={styles.heroSub}>专属邀请码：{member.inviteCode} · 好友下单享 {commissionConfig.rate}% 返佣</Text>
        <View className={styles.rowBetween} style={{ marginTop: '14rpx' }}>
          <View>
            <Text style={{ display: 'block', fontSize: '46rpx', fontWeight: 800 }}>¥{member.commissionBalance.toFixed(2)}</Text>
            <Text className={styles.heroSub}>可提现佣金（累计 ¥{member.totalCommission.toFixed(2)}）</Text>
          </View>
          <View
            className={styles.btnCaramel}
            style={{ height: '66rpx' }}
            onClick={() => {
              Taro.setClipboardData({ data: `来咖飞狮领新人券，填我的邀请码 ${member.inviteCode}！` });
            }}
          >
            复制邀请口令
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>佣金提现至储值钱包（满 ¥{commissionConfig.minWithdraw} 可提）</Text>
        <View className={styles.rowBetween}>
          <Input
            className={styles.input}
            style={{ flex: 1 }}
            type="digit"
            value={wdAmt}
            onInput={(e) => setWdAmt(e.detail.value)}
            placeholder="输入提现金额"
          />
          <View
            className={styles.btnPrimary}
            style={{ height: '76rpx', flexShrink: 0 }}
            onClick={() => Taro.showToast({ title: withdrawCommission(Number(wdAmt)).message, icon: 'none' })}
          >
            立即提现
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>邀请返佣订单明细 ({commissionOrders.length})</Text>
        {commissionOrders.map((c) => (
          <View key={c.id} className={styles.rowBetween} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View>
              <Text style={{ display: 'block', fontWeight: 600 }}>{c.friendName} · {c.orderNo}</Text>
              <Text className={styles.subText}>消费 ¥{c.orderAmount} · {c.createdAt}</Text>
            </View>
            <Text style={{ fontWeight: 700, color: '#2f7d4d' }}>+¥{c.commissionAmount.toFixed(2)}</Text>
          </View>
        ))}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>邀请返佣规则说明</Text>
        <Text className={styles.bodyText}>
          当前返佣比例：{commissionConfig.rate}%（最低提现 ¥{commissionConfig.minWithdraw}）{"\n"}
          {commissionConfig.ruleText}
        </Text>
      </View>
    </View>
  );
}
