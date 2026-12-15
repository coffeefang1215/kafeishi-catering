import { useMemo } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { BRAND_LOGO } from '@/assets/photos';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function MerchantHomePage() {
  const stores = useCateringStore((s) => s.stores);
  const uiConfig = useCateringStore((s) => s.uiConfig);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const orders = useCateringStore((s) => s.orders);
  const ingredients = useCateringStore((s) => s.ingredients);
  const refunds = useCateringStore((s) => s.refunds);
  const printTickets = useCateringStore((s) => s.printTickets);

  const store = stores.find((s) => s.id === currentStoreId) || stores[0];
  const todaySales = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded').reduce((s, o) => s + o.payAmount, 0),
    [orders],
  );
  const pendingKds = useMemo(() => orders.filter((o) => o.kdsStatus === 'waiting' || o.kdsStatus === 'making').length, [orders]);
  const lowStockCount = useMemo(() => ingredients.filter((i) => i.stock <= i.minStock).length, [ingredients]);
  const pendingRefunds = useMemo(() => refunds.filter((r) => r.status === 'pending').length, [refunds]);

  const modules = [
    { icon: '🖥️', title: 'POS 收银台', sub: '代客下单 · 扫码收款', url: '/merchantPages/cashier/index' },
    { icon: '🔥', title: '厨房 KDS 看板', sub: `待制/制作中 ${pendingKds} 单`, url: '/merchantPages/kds/index' },
    { icon: '🖨️', title: '云打印与桌台', sub: `已出单 ${printTickets.length} 份`, url: '/merchantPages/printer/index' },
    { icon: '📦', title: '食材采购库存', sub: lowStockCount > 0 ? `${lowStockCount} 项预警` : '库存充足', url: '/merchantPages/stock/index' },
    { icon: '🧾', title: '订单核销与售后', sub: pendingRefunds > 0 ? `${pendingRefunds} 待审核` : '扫码核销', url: '/merchantPages/order/index' },
    { icon: '☕', title: '商品与分类管理', sub: '上下架 · 调价改库存', url: '/merchantPages/goods/index' },
    { icon: '👑', title: '会员运营管理', sub: '代充值 · 发卡券', url: '/merchantPages/member/index' },
    { icon: '👥', title: '员工权限管理', sub: '店长/咖啡师/收银员', url: '/merchantPages/staff/index' },
    { icon: '📊', title: '经营数据报表', sub: '营业额与热销排行', url: '/merchantPages/data/index' },
    { icon: '🛵', title: '骑手配送端', sub: '外卖抢单 · 送达', url: '/merchantPages/rider/index' },
  ];

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <View className={styles.row}>
          <Image src={uiConfig.logoUrl || BRAND_LOGO} style={{ width: '80rpx', height: '80rpx', borderRadius: '50%', background: '#f6f3ee' }} mode="aspectFit" />
          <View>
            <Text className={styles.heroTitle}>{store.name}</Text>
            <Text className={styles.heroSub}>咖飞狮 SaaS 智慧门店管理 · 一体化点餐收银系统</Text>
          </View>
        </View>
        <View className={styles.grid3} style={{ marginTop: '24rpx', textAlign: 'center' }}>
          <View>
            <Text style={{ display: 'block', fontSize: '36rpx', fontWeight: 800 }}>¥{todaySales.toFixed(1)}</Text>
            <Text className={styles.heroSub}>今日营业额</Text>
          </View>
          <View>
            <Text style={{ display: 'block', fontSize: '36rpx', fontWeight: 800 }}>{orders.length}</Text>
            <Text className={styles.heroSub}>累计订单</Text>
          </View>
          <View>
            <Text style={{ display: 'block', fontSize: '36rpx', fontWeight: 800 }}>{pendingKds}</Text>
            <Text className={styles.heroSub}>KDS 待出餐</Text>
          </View>
        </View>
      </View>

      <View className={styles.grid2}>
        {modules.map((m) => (
          <View key={m.title} className={styles.card} style={{ marginBottom: 0 }} onClick={() => Taro.navigateTo({ url: m.url })}>
            <Text style={{ fontSize: '42rpx', display: 'block' }}>{m.icon}</Text>
            <Text style={{ display: 'block', fontSize: '27rpx', fontWeight: 700, color: '#2b1d14', marginTop: '10rpx' }}>
              {m.title}
            </Text>
            <Text className={styles.subText} style={{ display: 'block', marginTop: '4rpx' }}>{m.sub}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
