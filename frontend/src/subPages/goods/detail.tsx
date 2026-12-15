import { useState } from 'react';
import { View, Text, Image, Swiper, SwiperItem } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import SkuModal from '@/components/SkuModal';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function GoodsDetailPage() {
  const { params } = useRouter();
  const goodsList = useCateringStore((s) => s.goods);
  const categories = useCateringStore((s) => s.categories);
  const uiConfig = useCateringStore((s) => s.uiConfig);
  const addToCart = useCateringStore((s) => s.addToCart);
  const [showSku, setShowSku] = useState(false);

  const item = goodsList.find((g) => String(g.id) === String(params.id)) || goodsList[0];
  const category = categories.find((c) => Number(c.id) === Number(item.categoryId));
  const gallery = item.detailImages && item.detailImages.length > 0 ? item.detailImages : [item.image];
  const specGroups = item.specGroups || [];
  const enabledToppings = item.toppingConfig?.enabled
    ? (item.toppingConfig.items || []).filter((t) => t.enabled !== false)
    : [];
  const hasSpecsOrToppings = specGroups.length > 0 || enabledToppings.length > 0;

  const handleAdd = () => {
    if (!hasSpecsOrToppings && item.isSingleSpec) {
      addToCart(item, 1, '标准', 'default', 0);
      Taro.showToast({ title: '已加入购物袋', icon: 'success' });
    } else {
      setShowSku(true);
    }
  };

  return (
    <View className={styles.page} style={{ backgroundColor: uiConfig.pageBgColor }}>
      <Swiper
        autoplay
        circular
        indicatorDots
        indicatorActiveColor={uiConfig.accentColor}
        style={{ height: '480rpx', borderRadius: '20rpx', overflow: 'hidden', marginBottom: '20rpx' }}
      >
        {gallery.map((img, i) => (
          <SwiperItem key={i}>
            <Image src={img} mode="aspectFill" style={{ width: '100%', height: '100%' }} />
          </SwiperItem>
        ))}
      </Swiper>

      <View className={styles.card}>
        <View className={styles.rowBetween}>
          <View className={styles.row}>
            <Text className={styles.price}>¥{item.memberPrice || item.price}</Text>
            {item.memberPrice ? (
              <Text style={{ fontSize: '24rpx', color: '#94877c', textDecoration: 'line-through' }}>¥{item.price}</Text>
            ) : null}
          </View>
          <View className={styles.row} style={{ flexWrap: 'wrap', gap: '8rpx' }}>
            {item.isPourOver ? (
              <Text className={styles.badge} style={{ background: '#FDF3E7', color: '#9A5B13' }}>🫖 精品手冲</Text>
            ) : null}
            {item.requiresBooking ? (
              <Text className={styles.badge} style={{ background: '#EBF5FF', color: '#1F6FEB' }}>📅 需预约商品</Text>
            ) : null}
            <Text className={styles.badge}>
              {category ? `${category.icon} ${category.name}` : '招牌'} · 月售 {item.sales}
            </Text>
          </View>
        </View>
        <Text className={styles.title} style={{ marginTop: '12rpx', color: uiConfig.primaryColor }}>{item.name}</Text>
        {item.salePoint ? (
          <Text style={{ display: 'block', fontSize: '24rpx', color: uiConfig.accentColor, fontWeight: 600, marginBottom: '10rpx' }}>
            {item.salePoint}
          </Text>
        ) : null}
        {item.detailNotes ? (
          <View style={{ background: '#faf7f2', padding: '12rpx 16rpx', borderRadius: '12rpx', marginBottom: '12rpx' }}>
            <Text style={{ fontSize: '22rpx', color: '#5d4e43' }}>☕ 风味贴士：{item.detailNotes}</Text>
          </View>
        ) : null}
        <Text className={styles.bodyText}>{item.description}</Text>
      </View>

      {item.isPourOver && item.pourOverInfo ? (
        <View className={styles.card} style={{ background: '#fffaf3', border: '1rpx solid #f1dfca' }}>
          <View className={styles.rowBetween}>
            <Text className={styles.title} style={{ marginBottom: 0, color: '#7b4310' }}>🫖 手冲咖啡风味档案</Text>
            <Text style={{ fontSize: '21rpx', color: '#9a5b13' }}>{item.pourOverInfo.roastLevel || '浅中烘焙'}</Text>
          </View>
          <View style={{ marginTop: '14rpx', display: 'flex', flexDirection: 'column', gap: '8rpx' }}>
            {item.pourOverInfo.origin ? (
              <Text className={styles.bodyText}>🌍 产区/处理：{item.pourOverInfo.origin}</Text>
            ) : null}
            {item.pourOverInfo.flavorNotes ? (
              <Text className={styles.bodyText}>🌸 风味描述：{item.pourOverInfo.flavorNotes}</Text>
            ) : null}
            {item.pourOverInfo.brewTemp ? (
              <Text className={styles.bodyText}>🌡️ 推荐水温：{item.pourOverInfo.brewTemp}</Text>
            ) : null}
            {item.pourOverInfo.brewMethod ? (
              <Text className={styles.bodyText}>☕ 冲煮方式：{item.pourOverInfo.brewMethod}</Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {item.requiresBooking ? (
        <View className={styles.card} style={{ background: '#f5f9ff', border: '1rpx solid #cfe2ff' }}>
          <View className={styles.rowBetween}>
            <Text className={styles.title} style={{ marginBottom: 0, color: '#164b9a' }}>📅 产品预约说明</Text>
            <Text style={{ fontSize: '21rpx', color: '#1f6feb', fontWeight: 600 }}>结算时必选预约时段</Text>
          </View>
          <Text className={styles.bodyText} style={{ display: 'block', marginTop: '10rpx', color: '#274472' }}>
            {item.bookingAdvanceText || '需提前预约，到店现制或按预约时段取餐'}
          </Text>
          {item.bookingSlots && item.bookingSlots.length > 0 ? (
            <View style={{ display: 'flex', flexWrap: 'wrap', gap: '10rpx', marginTop: '12rpx' }}>
              {item.bookingSlots.map((slot) => (
                <Text
                  key={slot}
                  style={{
                    fontSize: '21rpx',
                    padding: '6rpx 14rpx',
                    borderRadius: '999rpx',
                    background: '#ffffff',
                    color: '#1f6feb',
                    border: '1rpx solid #bdd7ff',
                  }}
                >
                  {slot}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {hasSpecsOrToppings ? (
        <View className={styles.card} onClick={() => setShowSku(true)}>
          <View className={styles.rowBetween}>
            <Text className={styles.title} style={{ marginBottom: 0 }}>可选规格与加料说明</Text>
            <Text style={{ fontSize: '23rpx', color: uiConfig.accentColor, fontWeight: 600 }}>点击选择 ›</Text>
          </View>
          <View style={{ marginTop: '12rpx', display: 'flex', flexDirection: 'column', gap: '8rpx' }}>
            {specGroups.map((sg) => (
              <View key={sg.id} className={styles.rowBetween}>
                <Text className={styles.bodyText}>
                  {sg.name}（{sg.required ? '必选' : '可选'} · {sg.selectType === 'multiple' ? `多选最多${sg.maxSelect || 3}项` : '单选'}）
                </Text>
                <Text className={styles.subText}>{sg.options.map((o) => o.name).join(' / ')}</Text>
              </View>
            ))}
            {enabledToppings.length > 0 ? (
              <View className={styles.rowBetween}>
                <Text className={styles.bodyText}>
                  {item.toppingConfig?.title || '加料'}（{item.toppingConfig?.required ? '必选' : '可选'} · {item.toppingConfig?.selectType === 'multiple' ? `多选最多${item.toppingConfig?.maxSelect || 3}项` : '单选'}）
                </Text>
                <Text className={styles.subText}>{enabledToppings.map((t) => `${t.name}+¥${t.priceDelta}`).join(' / ')}</Text>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      <View className={styles.card}>
        <Text className={styles.title}>顾客评价 ({item.comments.length})</Text>
        {item.comments.length === 0 ? (
          <Text className={styles.subText}>暂无评价，下单完成后可发表评价~</Text>
        ) : (
          item.comments.map((c) => (
            <View key={c.id} style={{ paddingBottom: '16rpx', borderBottom: '1rpx solid #f0e9df', marginBottom: '16rpx' }}>
              <View className={styles.rowBetween}>
                <Text style={{ fontWeight: 600 }}>{c.userName}</Text>
                <Text style={{ color: '#c47e1d' }}>{'★'.repeat(c.rating)}</Text>
              </View>
              <Text className={styles.subText} style={{ display: 'block', margin: '4rpx 0' }}>{c.specText} · {c.createdAt}</Text>
              <Text className={styles.bodyText}>{c.content}</Text>
            </View>
          ))
        )}
      </View>

      <View className={styles.fixedBar}>
        <View className={styles.btnGhost} onClick={() => Taro.switchTab({ url: '/pages/category/index' })}>返回点单</View>
        <View
          className={styles.btnPrimary}
          style={{ flex: 1, background: uiConfig.primaryColor }}
          onClick={handleAdd}
        >
          {item.requiresBooking
            ? '预约并加入购物袋'
            : item.isPourOver
            ? '选择水温/冲煮参数'
            : hasSpecsOrToppings
            ? '选规格 / 加料加入购物袋'
            : '加入购物袋'}
        </View>
      </View>

      <SkuModal
        visible={showSku}
        goods={item}
        onClose={() => setShowSku(false)}
        onConfirm={(g, q, st, sk, ep) => {
          addToCart(g, q, st, sk, ep);
          Taro.showToast({ title: '已加入购物袋', icon: 'success' });
        }}
      />
    </View>
  );
}
