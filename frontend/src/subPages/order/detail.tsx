import { useState } from 'react';
import { View, Text, Image, Input } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import ReceiptModal from '@/components/ReceiptModal';
import { useCateringStore } from '@/store/useCateringStore';
import type { PrintTicket } from '@/types';
import styles from '@/styles/subpage.module.scss';

export default function OrderDetailPage() {
  const { params } = useRouter();
  const orders = useCateringStore((s) => s.orders);
  const printTickets = useCateringStore((s) => s.printTickets);
  const cancelOrder = useCateringStore((s) => s.cancelOrder);
  const completeOrder = useCateringStore((s) => s.completeOrder);
  const reprintOrder = useCateringStore((s) => s.reprintOrder);
  const submitOrderComment = useCateringStore((s) => s.submitOrderComment);

  const [commentText, setCommentText] = useState('');
  const [ticket, setTicket] = useState<PrintTicket | null>(null);

  const order = orders.find((o) => o.id === params.id) || orders[0];
  if (!order) return <View className={styles.page}>订单不存在</View>;

  const orderTickets = printTickets.filter((t) => t.orderNo === order.orderNo);

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <Text className={styles.heroTitle}>取餐码：{order.pickupCode}</Text>
        <Text className={styles.heroSub}>
          {order.storeName} · {order.mode === 'dinein' ? `堂食桌台 ${order.tableCode}` : order.mode === 'pickup' ? '门店自取' : '骑手外送'}
        </Text>
        <Text className={styles.heroSub}>核销码：{order.verifyCode} {order.isVerified ? '(已核销)' : '(待核销/取餐)'}</Text>
        {order.bookingTime ? (
          <Text className={styles.heroSub} style={{ color: '#ffe5a3', fontWeight: 600 }}>
            📅 预约时段：{order.bookingTime}
          </Text>
        ) : null}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>餐品明细</Text>
        {order.items.map((it, idx) => (
          <View key={idx} className={styles.rowBetween} style={{ marginBottom: '14rpx' }}>
            <View className={styles.row}>
              <Image src={it.image} style={{ width: '84rpx', height: '84rpx', borderRadius: '10rpx' }} mode="aspectFill" />
              <View>
                <Text style={{ display: 'block', fontWeight: 600 }}>{it.name}</Text>
                <Text className={styles.subText}>{it.specText} × {it.quantity}</Text>
              </View>
            </View>
            <Text className={styles.price}>¥{(it.price * it.quantity).toFixed(2)}</Text>
          </View>
        ))}
        <View className={styles.divider} />
        <View className={styles.rowBetween}><Text className={styles.subText}>订单编号</Text><Text>{order.orderNo}</Text></View>
        <View className={styles.rowBetween}><Text className={styles.subText}>下单时间</Text><Text>{order.createdAt}</Text></View>
        {order.bookingTime ? (
          <View className={styles.rowBetween}>
            <Text className={styles.subText}>预约时段</Text>
            <Text style={{ color: '#1F6FEB', fontWeight: 600 }}>📅 {order.bookingTime}</Text>
          </View>
        ) : null}
        <View className={styles.rowBetween}><Text className={styles.subText}>实付金额</Text><Text className={styles.price}>¥{order.payAmount.toFixed(2)}</Text></View>
      </View>

      <View className={styles.card}>
        <View className={styles.rowBetween}>
          <Text className={styles.title} style={{ marginBottom: 0 }}>电子取餐凭条</Text>
          <Text
            className={styles.btnSm}
            onClick={() => {
              if (orderTickets[0]) {
                setTicket(orderTickets[0]);
              } else {
                const list = reprintOrder(order.id);
                if (list[0]) setTicket(list[0]);
              }
            }}
          >
            查看凭条
          </Text>
        </View>
        <Text className={styles.subText} style={{ display: 'block', marginTop: '10rpx' }}>
          取餐号 {order.pickupCode} · 凭核销码 {order.verifyCode} 到店取餐
        </Text>
      </View>

      {order.status === 'completed' && !order.commented ? (
        <View className={styles.card}>
          <Text className={styles.title}>评价本单咖啡</Text>
          <Input
            className={styles.input}
            value={commentText}
            onInput={(e) => setCommentText(e.detail.value)}
            placeholder="分享口感与出餐体验..."
          />
          <View
            className={styles.btnPrimary}
            style={{ marginTop: '16rpx', height: '72rpx' }}
            onClick={() => {
              submitOrderComment(order.id, 5, commentText || '咖飞狮出品稳定，香气浓郁！');
              Taro.showToast({ title: '感谢您的五星好评', icon: 'success' });
            }}
          >
            提交五星评价
          </View>
        </View>
      ) : null}

      <View className={styles.fixedBar}>
        {order.status === 'making' || order.status === 'ready' ? (
          <>
            <View className={styles.btnGhost} onClick={() => cancelOrder(order.id)}>取消订单</View>
            <View className={styles.btnPrimary} style={{ flex: 1 }} onClick={() => completeOrder(order.id)}>确认已取餐</View>
          </>
        ) : (
          <View
            className={styles.btnGhost}
            style={{ flex: 1 }}
            onClick={() => Taro.navigateTo({ url: `/subPages/refund/index?orderId=${order.id}` })}
          >
            申请售后/退款
          </View>
        )}
      </View>

      <ReceiptModal visible={!!ticket} ticket={ticket} onClose={() => setTicket(null)} />
    </View>
  );
}
