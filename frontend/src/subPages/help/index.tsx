import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function HelpPage() {
  const commissionConfig = useCateringStore((s) => s.commissionConfig);
  const resetDemoData = useCateringStore((s) => s.resetDemoData);

  const faqs = [
    { q: '如何扫码点餐与自取外送？', a: '在首页点击「堂食扫码点餐」或进入点单页切换「堂食 / 自取 / 外卖」，选好杯型、温度与风味加料后下单，门店将自动制作出杯并提醒取餐。' },
    { q: '储值余额、计次卡和积分如何抵扣？', a: '在「领券中心」领取或购买计次卡、储值卡，结算页支持自动匹配可用优惠券并开启积分抵扣（100积分=¥1）。' },
    { q: '如何邀请好友赚取现金佣金？', a: `在「我的 -> 分销邀请有礼」复制您的专属邀请口令分享给好友，好友消费即可按门店当前设置（${commissionConfig?.rate ?? 8}%）返佣至您的佣金钱包，可随时提现至储值余额。` },
  ];

  return (
    <View className={styles.page}>
      {faqs.map((f, i) => (
        <View key={i} className={styles.card}>
          <Text className={styles.title}>{f.q}</Text>
          <Text className={styles.bodyText}>{f.a}</Text>
        </View>
      ))}

      <View className={styles.card}>
        <Text className={styles.title}>本地缓存清理</Text>
        <Text className={styles.subText} style={{ display: 'block', marginBottom: '16rpx' }}>
          清空本地缓存并重新同步门店最新菜单与会员资产。
        </Text>
        <View
          className={styles.btnGhost}
          onClick={() => {
            resetDemoData();
            Taro.showToast({ title: '已刷新本地缓存', icon: 'success' });
          }}
        >
          重置本地缓存
        </View>
      </View>
    </View>
  );
}
