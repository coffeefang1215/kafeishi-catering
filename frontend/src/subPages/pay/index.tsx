import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function PayStorePage() {
  const stores = useCateringStore((s) => s.stores);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const member = useCateringStore((s) => s.member);
  const rechargeBalance = useCateringStore((s) => s.rechargeBalance);
  const [amount, setAmount] = useState('35');

  const store = stores.find((s) => s.id === currentStoreId) || stores[0];

  const handlePay = () => {
    const val = Number(amount);
    if (!val || val <= 0) {
      Taro.showToast({ title: '请输入有效买单金额', icon: 'none' });
      return;
    }
    if (member.balance < val) {
      Taro.showToast({ title: '余额不足，请先充值', icon: 'none' });
      return;
    }
    rechargeBalance(-val, 0);
    Taro.showToast({ title: `已向 ${store.name} 付款 ¥${val.toFixed(2)}`, icon: 'success' });
    setTimeout(() => Taro.navigateBack(), 900);
  };

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <Text className={styles.heroTitle}>{store.name}</Text>
        <Text className={styles.heroSub}>到店快捷买单 · 付款即享会员积分累计</Text>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>输入消费金额（元）</Text>
        <Input
          className={styles.input}
          type="digit"
          value={amount}
          onInput={(e) => setAmount(e.detail.value)}
          placeholder="请输入应付金额"
        />
        <Text className={styles.subText} style={{ display: 'block', marginTop: '14rpx' }}>
          当前储值余额：¥{member.balance.toFixed(2)}
        </Text>
        <View className={styles.btnPrimary} style={{ marginTop: '24rpx' }} onClick={handlePay}>
          立即付款 ¥{Number(amount || 0).toFixed(2)}
        </View>
      </View>
    </View>
  );
}
