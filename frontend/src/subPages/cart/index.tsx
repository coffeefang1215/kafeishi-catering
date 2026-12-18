import { useMemo, useState } from 'react';
import { View, Text, Image, Input, Switch } from '@tarojs/components';
import Taro from '@tarojs/taro';
import ReceiptModal from '@/components/ReceiptModal';
import { APP_CONFIG } from '@/config';
import { useCateringStore } from '@/store/useCateringStore';
import type { OrderMode, PayMethod, PrintTicket } from '@/types';
import styles from '@/styles/subpage.module.scss';

export default function CartCheckoutPage() {
  const stores = useCateringStore((s) => s.stores);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const orderMode = useCateringStore((s) => s.orderMode);
  const tableCode = useCateringStore((s) => s.tableCode);
  const peopleCount = useCateringStore((s) => s.peopleCount);
  const cart = useCateringStore((s) => s.cart);
  const member = useCateringStore((s) => s.member);
  const grades = useCateringStore((s) => s.grades);
  const goodsList = useCateringStore((s) => s.goods);
  const addresses = useCateringStore((s) => s.addresses);
  const userCoupons = useCateringStore((s) => s.userCoupons);
  const printTickets = useCateringStore((s) => s.printTickets);
  const setOrderMode = useCateringStore((s) => s.setOrderMode);
  const setTableInfo = useCateringStore((s) => s.setTableInfo);
  const createOrder = useCateringStore((s) => s.createOrder);

  const [selectedCouponId, setSelectedCouponId] = useState<string>('');
  const [usePoints, setUsePoints] = useState(false);
  const [payMethod, setPayMethod] = useState<PayMethod>('balance');
  const [remark, setRemark] = useState('');
  const [selectedBookingSlot, setSelectedBookingSlot] = useState('');
  const [customBookingTime, setCustomBookingTime] = useState('');
  const [ticketModal, setTicketModal] = useState<PrintTicket | null>(null);
  const [createdOrderId, setCreatedOrderId] = useState<string>('');

  const store = useMemo(() => stores.find((s) => s.id === currentStoreId) || stores[0], [stores, currentStoreId]);
  const grade = useMemo(() => grades.find((g) => g.level === member.gradeLevel) || grades[0], [grades, member.gradeLevel]);
  const defaultAddr = useMemo(() => addresses.find((a) => a.isDefault) || addresses[0], [addresses]);

  const bookingGoods = useMemo(() => {
    const matched = cart
      .map((c) => goodsList.find((g) => g.id === c.goodsId))
      .filter((g): g is NonNullable<typeof g> => Boolean(g && g.requiresBooking));
    return matched;
  }, [cart, goodsList]);
  const hasBookingRequired = useMemo(
    () => cart.some((c) => c.requiresBooking) || bookingGoods.length > 0,
    [cart, bookingGoods],
  );
  const bookingSlotOptions = useMemo(() => {
    const set = new Set<string>();
    bookingGoods.forEach((g) => {
      (g.bookingSlots || []).forEach((slot) => {
        if (slot) set.add(slot);
      });
    });
    if (set.size === 0) {
      ['今天 14:00-15:00', '今天 16:00-17:00', '明天 10:00-11:00', '明天 14:00-16:00'].forEach((s) => set.add(s));
    }
    return Array.from(set);
  }, [bookingGoods]);
  const finalBookingTime = (customBookingTime || selectedBookingSlot).trim();

  const goodsAmount = useMemo(
    () => Number(cart.reduce((s, c) => s + (c.memberPrice || c.price) * c.quantity, 0).toFixed(2)),
    [cart],
  );
  const deliveryFee = orderMode === 'delivery' ? store.deliveryFee : 0;
  const validCoupons = useMemo(
    () => userCoupons.filter((c) => c.status === 'unused' && goodsAmount >= c.minSpend),
    [userCoupons, goodsAmount],
  );
  const chosenCoupon = validCoupons.find((c) => c.id === selectedCouponId);
  const couponDiscount = chosenCoupon ? Math.min(chosenCoupon.amount, goodsAmount) : 0;
  const memberDiscount = grade.discount < 1 ? Number((goodsAmount * (1 - grade.discount) * 0.5).toFixed(2)) : 0;
  const pointsDiscount =
    usePoints && member.points >= 100 ? Math.min(Math.floor(member.points / 100), Math.floor(goodsAmount * 0.2)) : 0;

  const finalPay = Math.max(0.01, Number((goodsAmount + deliveryFee - couponDiscount - memberDiscount - pointsDiscount).toFixed(2)));

  const handleSubmit = async () => {
    if (orderMode === 'delivery' && !defaultAddr) {
      Taro.showToast({ title: '请先新增收货地址', icon: 'none' });
      return;
    }
    if (hasBookingRequired && !finalBookingTime) {
      Taro.showToast({ title: '含需预约商品，请先选择预约时段', icon: 'none' });
      return;
    }
    if (payMethod === 'wxpay' && APP_CONFIG.apiUrl) {
      try {
        const prepay = await Taro.request<{
          code: number;
          data?: {
            configured?: boolean;
            ok?: boolean;
            message?: string;
            paymentParams?: { timeStamp: string; nonceStr: string; package: string; signType: 'RSA'; paySign: string };
          };
        }>({
          url: `${APP_CONFIG.apiUrl}/api/pay/prepay`,
          method: 'POST',
          data: {
            orderNo: `KFS${Date.now()}`,
            amountYuan: finalPay,
            description: `咖飞狮点单(${cart.length}件)`,
            openid: Taro.getStorageSync('kfs_wx_openid') || undefined,
          },
          timeout: 4000,
        });
        const pData = prepay.data?.data;
        if (pData?.configured) {
          if (!pData.ok || !pData.paymentParams) {
            Taro.showToast({ title: pData?.message || '拉起微信支付失败', icon: 'none' });
            return;
          }
          try {
            await Taro.requestPayment(pData.paymentParams);
          } catch {
            Taro.showToast({ title: '已取消微信支付', icon: 'none' });
            return;
          }
        } else if (pData) {
          Taro.showToast({ title: '未配商户号，按到店核销体验下单', icon: 'none' });
        }
      } catch {
        // 离线或体验模式降级到店核销下单
      }
    }
    const res = createOrder({
      mode: orderMode,
      tableCode,
      peopleCount,
      address: defaultAddr,
      couponId: selectedCouponId || undefined,
      usePoints,
      payMethod,
      bookingTime: hasBookingRequired ? finalBookingTime : undefined,
      remark,
    });
    if (!res.ok || !res.order) {
      Taro.showToast({ title: res.message, icon: 'none' });
      return;
    }
    setCreatedOrderId(res.order.id);
    const firstTicket = useCateringStore.getState().printTickets.find((t) => t.orderNo === res.order!.orderNo) || printTickets[0];
    if (firstTicket) {
      setTicketModal(firstTicket);
    } else {
      Taro.redirectTo({ url: `/subPages/order/detail?id=${res.order.id}` });
    }
  };

  const modes: { key: OrderMode; label: string }[] = [
    { key: 'dinein', label: '堂食点餐' },
    { key: 'pickup', label: '到店自取' },
    { key: 'delivery', label: '外卖配送' },
  ];

  return (
    <View className={styles.page}>
      <View className={styles.tabs}>
        {modes.map((m) => (
          <View
            key={m.key}
            className={`${styles.tab} ${orderMode === m.key ? styles.tabActive : ''}`}
            onClick={() => setOrderMode(m.key)}
          >
            {m.label}
          </View>
        ))}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>{store.name}</Text>
        {orderMode === 'dinein' ? (
          <View className={styles.rowBetween}>
            <Text className={styles.bodyText}>桌号：{tableCode} · 就餐人数：{peopleCount} 人</Text>
            <Text
              className={styles.btnSmGhost}
              onClick={() => {
                Taro.showActionSheet({
                  itemList: ['A01 (2人)', 'A02 (2人)', 'A03 (4人)', 'B01 (4人)', 'VIP01 (8人)'],
                  success: (r) => {
                    const map = [
                      ['A01', 2],
                      ['A02', 2],
                      ['A03', 4],
                      ['B01', 4],
                      ['VIP01', 8],
                    ] as const;
                    const item = map[r.tapIndex];
                    if (item) setTableInfo(item[0], item[1]);
                  },
                });
              }}
            >
              修改桌台
            </Text>
          </View>
        ) : orderMode === 'pickup' ? (
          <Text className={styles.bodyText}>自取地址：{store.address}（预计 5 分钟出杯）</Text>
        ) : (
          <View className={styles.rowBetween} onClick={() => Taro.navigateTo({ url: '/subPages/address/index' })}>
            <View>
              <Text className={styles.bodyText}>
                {defaultAddr ? `${defaultAddr.name} ${defaultAddr.phone}` : '请选择收货地址'}
              </Text>
              <Text className={styles.subText}>
                {defaultAddr ? `${defaultAddr.region} ${defaultAddr.detail}` : '点击新增配送地址'}
              </Text>
            </View>
            <Text className={styles.subText}>更换 ›</Text>
          </View>
        )}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>餐品清单 ({cart.length})</Text>
        {cart.map((c) => (
          <View key={c.cartId} className={styles.rowBetween} style={{ marginBottom: '16rpx' }}>
            <View className={styles.row} style={{ flex: 1 }}>
              <Image src={c.image} style={{ width: '88rpx', height: '88rpx', borderRadius: '10rpx' }} mode="aspectFill" />
              <View>
                <View className={styles.row} style={{ gap: '8rpx' }}>
                  <Text style={{ fontWeight: 600 }}>{c.name}</Text>
                  {c.requiresBooking || goodsList.find((g) => g.id === c.goodsId)?.requiresBooking ? (
                    <Text
                      style={{
                        fontSize: '18rpx',
                        padding: '2rpx 8rpx',
                        borderRadius: '6rpx',
                        background: '#EBF5FF',
                        color: '#1F6FEB',
                      }}
                    >
                      需预约
                    </Text>
                  ) : null}
                </View>
                <Text className={styles.subText}>{c.specText} × {c.quantity}</Text>
              </View>
            </View>
            <Text className={styles.price}>¥{((c.memberPrice || c.price) * c.quantity).toFixed(2)}</Text>
          </View>
        ))}
      </View>

      {hasBookingRequired ? (
        <View className={styles.card} style={{ background: '#f5f9ff', border: '1rpx solid #cfe2ff' }}>
          <View className={styles.rowBetween} style={{ marginBottom: '10rpx' }}>
            <Text className={styles.title} style={{ marginBottom: 0, color: '#164b9a' }}>📅 预约取餐 / 现制时段（必选）</Text>
            <Text style={{ fontSize: '21rpx', color: '#1f6feb', fontWeight: 600 }}>
              {finalBookingTime ? `已选：${finalBookingTime}` : '请选择时段'}
            </Text>
          </View>
          {bookingGoods[0]?.bookingAdvanceText ? (
            <Text className={styles.subText} style={{ display: 'block', color: '#274472', marginBottom: '12rpx' }}>
              {bookingGoods[0].bookingAdvanceText}
            </Text>
          ) : null}
          <View style={{ display: 'flex', flexWrap: 'wrap', gap: '12rpx', marginBottom: '14rpx' }}>
            {bookingSlotOptions.map((slot) => {
              const active = !customBookingTime && selectedBookingSlot === slot;
              return (
                <View
                  key={slot}
                  onClick={() => {
                    setSelectedBookingSlot(slot);
                    setCustomBookingTime('');
                  }}
                  style={{
                    padding: '10rpx 18rpx',
                    borderRadius: '999rpx',
                    fontSize: '22rpx',
                    background: active ? '#1f6feb' : '#ffffff',
                    color: active ? '#ffffff' : '#164b9a',
                    border: active ? '1rpx solid #1f6feb' : '1rpx solid #bdd7ff',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {slot}
                </View>
              );
            })}
          </View>
          <Input
            className={styles.input}
            value={customBookingTime}
            onInput={(e) => setCustomBookingTime(e.detail.value)}
            placeholder="或填写自定义预约时间：如 明天 15:30 到店"
          />
        </View>
      ) : null}

      <View className={styles.card}>
        <Text className={styles.title}>优惠与抵扣</Text>
        <View className={styles.rowBetween} style={{ marginBottom: '16rpx' }}>
          <Text className={styles.bodyText}>可用卡券/次卡 ({validCoupons.length})</Text>
          <Text
            className={styles.btnSmGhost}
            onClick={() => {
              if (validCoupons.length === 0) {
                Taro.showToast({ title: '暂无满足门槛的卡券', icon: 'none' });
                return;
              }
              Taro.showActionSheet({
                itemList: [...validCoupons.map((c) => `${c.title} (-¥${c.amount})`), '不使用卡券'],
                success: (r) => {
                  const chosen = validCoupons[r.tapIndex];
                  setSelectedCouponId(chosen ? chosen.id : '');
                },
              });
            }}
          >
            {chosenCoupon ? `${chosenCoupon.title} (-¥${couponDiscount})` : '选择卡券 ›'}
          </Text>
        </View>
        <View className={styles.rowBetween} style={{ marginBottom: '16rpx' }}>
          <View>
            <Text className={styles.bodyText}>积分抵扣</Text>
            <Text className={styles.subText} style={{ display: 'block' }}>
              当前 {member.points} 积分（100积分=¥1）
            </Text>
          </View>
          <Switch checked={usePoints} color="#b56134" onChange={(e) => setUsePoints(e.detail.value)} />
        </View>
        <Input
          className={styles.input}
          value={remark}
          onInput={(e) => setRemark(e.detail.value)}
          placeholder="填写口味备注：如少冰、可颂加热、要吸管等"
        />
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>支付方式</Text>
        <View className={styles.grid2}>
          <View
            className={payMethod === 'balance' ? styles.btnPrimary : styles.btnGhost}
            onClick={() => setPayMethod('balance')}
          >
            储值余额 (¥{member.balance.toFixed(1)})
          </View>
          <View
            className={payMethod === 'wxpay' ? styles.btnPrimary : styles.btnGhost}
            onClick={() => setPayMethod('wxpay')}
          >
            微信支付 / 到店核销
          </View>
        </View>
        <View className={styles.divider} />
        <View className={styles.rowBetween}><Text className={styles.subText}>商品小计</Text><Text>¥{goodsAmount.toFixed(2)}</Text></View>
        {deliveryFee > 0 ? <View className={styles.rowBetween}><Text className={styles.subText}>外送费</Text><Text>¥{deliveryFee.toFixed(2)}</Text></View> : null}
        {memberDiscount > 0 ? <View className={styles.rowBetween}><Text className={styles.subText}>会员等级优惠</Text><Text>-¥{memberDiscount.toFixed(2)}</Text></View> : null}
        {couponDiscount > 0 ? <View className={styles.rowBetween}><Text className={styles.subText}>卡券抵扣</Text><Text>-¥{couponDiscount.toFixed(2)}</Text></View> : null}
        {pointsDiscount > 0 ? <View className={styles.rowBetween}><Text className={styles.subText}>积分抵扣</Text><Text>-¥{pointsDiscount.toFixed(2)}</Text></View> : null}
      </View>

      <View className={styles.fixedBar}>
        <View>
          <Text className={styles.subText}>实付金额</Text>
          <Text className={styles.price} style={{ marginLeft: '10rpx' }}>¥{finalPay.toFixed(2)}</Text>
        </View>
        <View className={styles.btnCaramel} onClick={handleSubmit}>
          提交并自动出单
        </View>
      </View>

      <ReceiptModal
        visible={!!ticketModal}
        ticket={ticketModal}
        onClose={() => {
          setTicketModal(null);
          if (createdOrderId) {
            Taro.redirectTo({ url: `/subPages/order/detail?id=${createdOrderId}` });
          }
        }}
      />
    </View>
  );
}
