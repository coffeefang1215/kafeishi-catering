import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function MerchantMemberPage() {
  const member = useCateringStore((s) => s.member);
  const grades = useCateringStore((s) => s.grades);
  const couponTemplates = useCateringStore((s) => s.couponTemplates);
  const rechargeBalance = useCateringStore((s) => s.rechargeBalance);
  const receiveOrBuyCoupon = useCateringStore((s) => s.receiveOrBuyCoupon);

  const [amt, setAmt] = useState('100');

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <Text className={styles.title}>会员档案与代充值</Text>
        <Text style={{ display: 'block', fontWeight: 700 }}>{member.name} ({member.phone})</Text>
        <Text className={styles.subText} style={{ display: 'block', margin: '6rpx 0 16rpx' }}>
          余额 ¥{member.balance.toFixed(2)} · 积分 {member.points} · 成长值 {member.growth}
        </Text>
        <View className={styles.rowBetween}>
          <Input className={styles.input} style={{ flex: 1 }} type="number" value={amt} onInput={(e) => setAmt(e.detail.value)} />
          <View
            className={styles.btnCaramel}
            style={{ height: '76rpx', flexShrink: 0 }}
            onClick={() => {
              const v = Number(amt) || 100;
              rechargeBalance(v, Math.floor(v * 0.1));
              Taro.showToast({ title: `已代充 ¥${v}`, icon: 'success' });
            }}
          >
            商家代充值
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>定向发放卡券</Text>
        {couponTemplates.slice(0, 2).map((t) => (
          <View key={t.id} className={styles.rowBetween} style={{ padding: '12rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <Text style={{ fontWeight: 600 }}>{t.title}</Text>
            <Text
              className={styles.btnSm}
              onClick={() => Taro.showToast({ title: receiveOrBuyCoupon(t.id).message, icon: 'none' })}
            >
              立即发放
            </Text>
          </View>
        ))}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>会员等级权益体系 ({grades.length}级)</Text>
        {grades.map((g) => (
          <View key={g.level} style={{ padding: '12rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View className={styles.rowBetween}>
              <Text style={{ fontWeight: 700 }}>{g.name}</Text>
              <Text className={styles.badge}>成长值 ≥ {g.minPoints} · {g.pointRate}倍积分</Text>
            </View>
            <Text className={styles.subText} style={{ display: 'block', marginTop: '4rpx' }}>{g.benefits.join(' / ')}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
