import { useState } from 'react';
import { View, Text, Textarea } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function RefundPage() {
  const { params } = useRouter();
  const orders = useCateringStore((s) => s.orders);
  const refunds = useCateringStore((s) => s.refunds);
  const applyRefund = useCateringStore((s) => s.applyRefund);
  const [reason, setReason] = useState('错点/想更换饮品规格');

  const targetOrder = orders.find((o) => o.id === params.orderId);

  return (
    <View className={styles.page}>
      {targetOrder ? (
        <View className={styles.card}>
          <Text className={styles.title}>申请售后 · {targetOrder.orderNo}</Text>
          <Text className={styles.subText} style={{ display: 'block', marginBottom: '12rpx' }}>
            可退金额：¥{targetOrder.payAmount.toFixed(2)}
          </Text>
          <Textarea
            className={styles.textarea}
            value={reason}
            onInput={(e) => setReason(e.detail.value)}
            placeholder="请填写售后原因..."
          />
          <View
            className={styles.btnPrimary}
            style={{ marginTop: '18rpx' }}
            onClick={() => {
              const res = applyRefund(targetOrder.id, reason);
              Taro.showToast({ title: res.message, icon: 'none' });
            }}
          >
            提交退款申请
          </View>
        </View>
      ) : null}

      <View className={styles.card}>
        <Text className={styles.title}>售后记录 ({refunds.length})</Text>
        {refunds.length === 0 ? (
          <Text className={styles.subText}>暂无售后退款记录</Text>
        ) : (
          refunds.map((r) => (
            <View key={r.id} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
              <View className={styles.rowBetween}>
                <Text style={{ fontWeight: 700 }}>{r.orderNo}</Text>
                <Text className={styles.badge}>
                  {r.status === 'pending' ? '审核中' : r.status === 'approved' ? '已退款' : '已驳回'}
                </Text>
              </View>
              <Text className={styles.subText} style={{ display: 'block', marginTop: '4rpx' }}>
                金额 ¥{r.amount.toFixed(2)} · 原因：{r.reason}
              </Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
}
