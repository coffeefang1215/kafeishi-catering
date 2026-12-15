import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function MerchantOrderVerifyPage() {
  const orders = useCateringStore((s) => s.orders);
  const refunds = useCateringStore((s) => s.refunds);
  const verifyOrderByCode = useCateringStore((s) => s.verifyOrderByCode);
  const verifyCouponByCode = useCateringStore((s) => s.verifyCouponByCode);
  const auditRefund = useCateringStore((s) => s.auditRefund);

  const [code, setCode] = useState('');

  const handleVerify = () => {
    if (!code.trim()) {
      Taro.showToast({ title: '请输入核销码、取餐码或卡券码', icon: 'none' });
      return;
    }
    if (code.trim().toUpperCase().startsWith('KFS-')) {
      const res = verifyCouponByCode(code);
      Taro.showToast({ title: res.message, icon: 'none' });
      if (res.ok) setCode('');
      return;
    }
    const res = verifyOrderByCode(code);
    Taro.showToast({ title: res.message, icon: 'none' });
    if (res.ok) setCode('');
  };

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <Text className={styles.title}>扫码 / 输码核销（订单 & 卡券计次卡）</Text>
        <View className={styles.rowBetween}>
          <Input
            className={styles.input}
            style={{ flex: 1 }}
            value={code}
            onInput={(e) => setCode(e.detail.value)}
            placeholder="输入取餐号/6位核销码/KFS-卡券码"
          />
          <View className={styles.btnCaramel} style={{ height: '76rpx', flexShrink: 0 }} onClick={handleVerify}>
            核销
          </View>
        </View>
      </View>

      {refunds.length > 0 ? (
        <View className={styles.card}>
          <Text className={styles.title}>售后退款审核 ({refunds.length})</Text>
          {refunds.map((r) => (
            <View key={r.id} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
              <View className={styles.rowBetween}>
                <Text style={{ fontWeight: 700 }}>{r.orderNo} · ¥{r.amount.toFixed(2)}</Text>
                <Text className={styles.badge}>{r.status}</Text>
              </View>
              <Text className={styles.subText} style={{ display: 'block', margin: '6rpx 0' }}>原因：{r.reason}</Text>
              {r.status === 'pending' ? (
                <View className={styles.row}>
                  <Text className={styles.btnSm} onClick={() => auditRefund(r.id, true, '已同意退款')}>同意退款</Text>
                  <Text className={styles.btnSmGhost} onClick={() => auditRefund(r.id, false, '已驳回')}>驳回</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      <View className={styles.card}>
        <Text className={styles.title}>门店订单列表 ({orders.length})</Text>
        {orders.map((o) => (
          <View key={o.id} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View className={styles.rowBetween}>
              <Text style={{ fontWeight: 700 }}>{o.pickupCode} · {o.orderNo}</Text>
              <Text className={o.isVerified ? styles.badgeOk : styles.badge}>
                {o.isVerified ? '已核销' : `核销码 ${o.verifyCode}`}
              </Text>
            </View>
            <Text className={styles.subText} style={{ display: 'block', marginTop: '4rpx' }}>
              {o.customerName} · 实付 ¥{o.payAmount.toFixed(2)} · 状态 {o.status}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
