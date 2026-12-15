import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

const PACKAGES = [
  { amount: 100, bonus: 15, tag: '入门推荐' },
  { amount: 300, bonus: 60, tag: '立省20%' },
  { amount: 500, bonus: 120, tag: '狮王专享' },
  { amount: 1000, bonus: 280, tag: '企业/黑金' },
];

export default function RechargePage() {
  const member = useCateringStore((s) => s.member);
  const rechargeBalance = useCateringStore((s) => s.rechargeBalance);
  const [selectedIdx, setSelectedIdx] = useState(1);
  const [customAmt, setCustomAmt] = useState('');

  const handleRecharge = () => {
    const custom = Number(customAmt);
    if (custom > 0) {
      rechargeBalance(custom, Math.floor(custom * 0.1));
      Taro.showToast({ title: `充值 ¥${custom} 成功！`, icon: 'success' });
      setCustomAmt('');
      return;
    }
    const pkg = PACKAGES[selectedIdx];
    rechargeBalance(pkg.amount, pkg.bonus);
    Taro.showToast({ title: `充值成功！到账 ¥${pkg.amount + pkg.bonus}`, icon: 'success' });
  };

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <Text className={styles.heroTitle}>当前余额：¥{member.balance.toFixed(2)}</Text>
        <Text className={styles.heroSub}>储值即赠额外礼金，全场堂食/自取/外卖与收银台通用</Text>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>选择充值档位</Text>
        <View className={styles.grid2}>
          {PACKAGES.map((p, idx) => (
            <View
              key={p.amount}
              onClick={() => {
                setSelectedIdx(idx);
                setCustomAmt('');
              }}
              style={{
                padding: '22rpx',
                borderRadius: '16rpx',
                border: selectedIdx === idx && !customAmt ? '3rpx solid #b56134' : '2rpx solid #e7dfd3',
                background: selectedIdx === idx && !customAmt ? 'rgba(181,97,52,0.08)' : '#faf7f2',
              }}
            >
              <Text className={styles.badge}>{p.tag}</Text>
              <Text style={{ display: 'block', fontSize: '36rpx', fontWeight: 800, marginTop: '10rpx', color: '#2b1d14' }}>
                ¥{p.amount}
              </Text>
              <Text style={{ display: 'block', fontSize: '22rpx', color: '#a84a24', marginTop: '4rpx' }}>
                赠 ¥{p.bonus}（共到账 ¥{p.amount + p.bonus}）
              </Text>
            </View>
          ))}
        </View>

        <Text className={styles.subText} style={{ display: 'block', margin: '20rpx 0 10rpx' }}>或自定义充值金额（满额赠10%）</Text>
        <Input
          className={styles.input}
          type="number"
          value={customAmt}
          onInput={(e) => setCustomAmt(e.detail.value)}
          placeholder="输入任意金额（元）"
        />

        <View className={styles.btnPrimary} style={{ marginTop: '24rpx' }} onClick={handleRecharge}>
          立即微信充值
        </View>
      </View>
    </View>
  );
}
