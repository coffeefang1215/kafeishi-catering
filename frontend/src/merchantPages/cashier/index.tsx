import { useMemo, useState } from 'react';
import { View, Text, Image, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import ReceiptModal from '@/components/ReceiptModal';
import { useCateringStore } from '@/store/useCateringStore';
import type { CartItem, GoodsItem, PayMethod, PrintTicket } from '@/types';
import styles from '@/styles/subpage.module.scss';

export default function PosCashierPage() {
  const goods = useCateringStore((s) => s.goods);
  const member = useCateringStore((s) => s.member);
  const createOrder = useCateringStore((s) => s.createOrder);

  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [customerPhone, setCustomerPhone] = useState(member.phone);
  const [isMemberPay, setIsMemberPay] = useState(true);
  const [payMethod, setPayMethod] = useState<PayMethod>('scan');
  const [tableCode, setTableCode] = useState('A01');
  const [ticket, setTicket] = useState<PrintTicket | null>(null);

  const addItem = (g: GoodsItem) => {
    setPosCart((prev) => {
      const idx = prev.findIndex((p) => p.goodsId === g.id);
      if (idx > -1) {
        return prev.map((p, i) => (i === idx ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [
        ...prev,
        {
          cartId: `pos-${g.id}`,
          goodsId: g.id,
          name: g.name,
          image: g.image,
          price: g.price,
          memberPrice: isMemberPay ? g.memberPrice : undefined,
          quantity: 1,
          specText: '标准',
          specKey: 'pos',
        },
      ];
    });
  };

  const totalAmount = useMemo(
    () => posCart.reduce((s, c) => s + (isMemberPay && c.memberPrice ? c.memberPrice : c.price) * c.quantity, 0),
    [posCart, isMemberPay],
  );

  const handleSettle = () => {
    if (posCart.length === 0) {
      Taro.showToast({ title: '请先点选餐品', icon: 'none' });
      return;
    }
    const res = createOrder({
      mode: 'dinein',
      tableCode,
      peopleCount: 1,
      payMethod,
      isCashierOrder: true,
      customerName: isMemberPay ? member.name : '散客',
      customerPhone,
      remark: 'POS收银台代客下单',
      customItems: posCart,
    });
    if (!res.ok || !res.order) {
      Taro.showToast({ title: res.message, icon: 'none' });
      return;
    }
    setPosCart([]);
    const latestTicket = useCateringStore.getState().printTickets.find((t) => t.orderNo === res.order!.orderNo) || null;
    setTicket(latestTicket);
    Taro.showToast({ title: '收银成功并已自动打印', icon: 'success' });
  };

  const payOptions: { key: PayMethod; label: string }[] = [
    { key: 'scan', label: '扫码枪收款' },
    { key: 'wxpay', label: '微信收款' },
    { key: 'balance', label: '会员余额' },
    { key: 'cash', label: '现金收银' },
  ];

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <View className={styles.rowBetween}>
          <Text className={styles.title} style={{ marginBottom: 0 }}>会员识别 / 桌台</Text>
          <Text
            className={isMemberPay ? styles.badgeOk : styles.badge}
            onClick={() => setIsMemberPay((v) => !v)}
          >
            {isMemberPay ? `会员价 (${member.name})` : '散客原价 (点击切换)'}
          </Text>
        </View>
        <View className={styles.grid2} style={{ marginTop: '14rpx' }}>
          <Input className={styles.input} value={customerPhone} onInput={(e) => setCustomerPhone(e.detail.value)} placeholder="会员手机号" />
          <Input className={styles.input} value={tableCode} onInput={(e) => setTableCode(e.detail.value)} placeholder="桌号 如 A01" />
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>快速点选商品 ({goods.filter((g) => g.status === 'on').length})</Text>
        <View className={styles.grid2}>
          {goods
            .filter((g) => g.status === 'on')
            .slice(0, 8)
            .map((g) => (
              <View
                key={g.id}
                onClick={() => addItem(g)}
                style={{
                  background: '#faf7f2',
                  border: '1rpx solid #e7dfd3',
                  borderRadius: '14rpx',
                  padding: '14rpx',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12rpx',
                }}
              >
                <Image src={g.image} style={{ width: '76rpx', height: '76rpx', borderRadius: '10rpx' }} mode="aspectFill" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ display: 'block', fontSize: '23rpx', fontWeight: 700 }}>{g.name}</Text>
                  <Text className={styles.price} style={{ fontSize: '24rpx' }}>
                    ¥{isMemberPay && g.memberPrice ? g.memberPrice : g.price}
                  </Text>
                </View>
              </View>
            ))}
        </View>
      </View>

      <View className={styles.card}>
        <View className={styles.rowBetween}>
          <Text className={styles.title} style={{ marginBottom: 0 }}>收银台购物车 ({posCart.reduce((s, c) => s + c.quantity, 0)})</Text>
          <Text className={styles.subText} onClick={() => setPosCart([])}>清空</Text>
        </View>
        {posCart.map((c) => (
          <View key={c.cartId} className={styles.rowBetween} style={{ padding: '12rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <Text style={{ fontWeight: 600 }}>{c.name} ×{c.quantity}</Text>
            <View className={styles.row}>
              <Text className={styles.price}>¥{((isMemberPay && c.memberPrice ? c.memberPrice : c.price) * c.quantity).toFixed(2)}</Text>
              <Text
                className={styles.btnSmGhost}
                onClick={() =>
                  setPosCart((prev) =>
                    prev.map((x) => (x.cartId === c.cartId ? { ...x, quantity: x.quantity - 1 } : x)).filter((x) => x.quantity > 0),
                  )
                }
              >
                -1
              </Text>
            </View>
          </View>
        ))}

        <Text className={styles.subText} style={{ display: 'block', margin: '18rpx 0 10rpx' }}>收款方式</Text>
        <View className={styles.grid2}>
          {payOptions.map((po) => (
            <View
              key={po.key}
              className={payMethod === po.key ? styles.btnPrimary : styles.btnGhost}
              style={{ height: '66rpx' }}
              onClick={() => setPayMethod(po.key)}
            >
              {po.label}
            </View>
          ))}
        </View>
      </View>

      <View className={styles.fixedBar}>
        <View>
          <Text className={styles.subText}>应收总额</Text>
          <Text className={styles.price} style={{ marginLeft: '10rpx' }}>¥{totalAmount.toFixed(2)}</Text>
        </View>
        <View className={styles.btnCaramel} onClick={handleSettle}>
          收银结账 & 打印小票
        </View>
      </View>

      <ReceiptModal visible={!!ticket} ticket={ticket} onClose={() => setTicket(null)} />
    </View>
  );
}
