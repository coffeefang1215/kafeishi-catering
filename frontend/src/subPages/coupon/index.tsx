import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function CouponCenterPage() {
  const couponTemplates = useCateringStore((s) => s.couponTemplates);
  const userCoupons = useCateringStore((s) => s.userCoupons);
  const receiveOrBuyCoupon = useCateringStore((s) => s.receiveOrBuyCoupon);
  const redeemCouponCode = useCateringStore((s) => s.redeemCouponCode);
  const giftCoupon = useCateringStore((s) => s.giftCoupon);

  const [tab, setTab] = useState<'center' | 'mine'>('mine');
  const [redeemCode, setRedeemCode] = useState('');
  const [giftPhone, setGiftPhone] = useState('13900139000');

  return (
    <View className={styles.page}>
      <View className={styles.tabs}>
        <View className={`${styles.tab} ${tab === 'mine' ? styles.tabActive : ''}`} onClick={() => setTab('mine')}>
          我的卡券 ({userCoupons.filter((c) => c.status === 'unused').length})
        </View>
        <View className={`${styles.tab} ${tab === 'center' ? styles.tabActive : ''}`} onClick={() => setTab('center')}>
          领券/买次卡储值卡
        </View>
      </View>

      <View className={styles.card}>
        <View className={styles.rowBetween}>
          <Input
            className={styles.input}
            style={{ flex: 1 }}
            value={redeemCode}
            onInput={(e) => setRedeemCode(e.detail.value)}
            placeholder="输入卡券兑换码（如 KFS2026）"
          />
          <View
            className={styles.btnCaramel}
            style={{ height: '76rpx', flexShrink: 0 }}
            onClick={() => {
              const res = redeemCouponCode(redeemCode);
              Taro.showToast({ title: res.message, icon: 'none' });
              if (res.ok) setRedeemCode('');
            }}
          >
            兑换
          </View>
        </View>
      </View>

      {tab === 'center'
        ? couponTemplates.map((t) => (
            <View key={t.id} className={styles.card}>
              <View className={styles.rowBetween}>
                <Text className={styles.badge}>
                  {t.kind === 'coupon' ? '电子优惠券' : t.kind === 'timer' ? '咖啡计次卡' : '精品储值卡'}
                </Text>
                <Text className={styles.subText}>已领 {t.receivedCount}/{t.totalStock}</Text>
              </View>
              <Text className={styles.title} style={{ marginTop: '10rpx' }}>{t.title}</Text>
              <Text className={styles.bodyText}>{t.subtitle}</Text>
              <Text className={styles.subText} style={{ display: 'block', marginTop: '6rpx' }}>{t.rules}</Text>
              <View className={styles.rowBetween} style={{ marginTop: '16rpx' }}>
                <Text className={styles.price}>{t.price === 0 ? '免费领取' : `¥${t.price}`}</Text>
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    const res = receiveOrBuyCoupon(t.id);
                    Taro.showToast({ title: res.message, icon: 'none' });
                  }}
                >
                  {t.price === 0 ? '立即领取' : '余额购买'}
                </View>
              </View>
            </View>
          ))
        : userCoupons.map((c) => (
            <View key={c.id} className={styles.card}>
              <View className={styles.rowBetween}>
                <Text className={c.status === 'unused' ? styles.badgeOk : styles.badge}>
                  {c.status === 'unused' ? '可使用' : c.status === 'gifted' ? `已转赠 ${c.giftedTo}` : '已使用'}
                </Text>
                <Text className={styles.subText}>有效期至 {c.expireAt}</Text>
              </View>
              <Text className={styles.title} style={{ marginTop: '10rpx' }}>{c.title}</Text>
              <Text className={styles.bodyText}>{c.subtitle}</Text>
              <Text className={styles.subText} style={{ display: 'block', marginTop: '8rpx' }}>
                核销码：{c.code}
              </Text>
              {c.status === 'unused' ? (
                <View className={styles.rowBetween} style={{ marginTop: '16rpx' }}>
                  <Input
                    className={styles.input}
                    style={{ flex: 1, height: '64rpx' }}
                    value={giftPhone}
                    onInput={(e) => setGiftPhone(e.detail.value)}
                    placeholder="好友手机号"
                  />
                  <View
                    className={styles.btnSmGhost}
                    onClick={() => {
                      const res = giftCoupon(c.id, giftPhone);
                      Taro.showToast({ title: res.message, icon: 'none' });
                    }}
                  >
                    转赠好友
                  </View>
                  <View
                    className={styles.btnSm}
                    onClick={() => Taro.switchTab({ url: '/pages/category/index' })}
                  >
                    去使用
                  </View>
                </View>
              ) : null}
            </View>
          ))}
    </View>
  );
}
