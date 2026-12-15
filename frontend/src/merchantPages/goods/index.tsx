import { useState } from 'react';
import { View, Text, Image, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function MerchantGoodsPage() {
  const goods = useCateringStore((s) => s.goods);
  const categories = useCateringStore((s) => s.categories);
  const toggleGoodsStatus = useCateringStore((s) => s.toggleGoodsStatus);
  const updateGoodsQuick = useCateringStore((s) => s.updateGoodsQuick);
  const addNewGoods = useCateringStore((s) => s.addNewGoods);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('28');
  const [stock, setStock] = useState('100');
  const [salePoint, setSalePoint] = useState('');

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <Text className={styles.title}>快速上新餐品</Text>
        <Input className={styles.input} value={name} onInput={(e) => setName(e.detail.value)} placeholder="餐品名称（如：咖飞狮桂花燕麦拿铁）" />
        <View className={styles.grid2} style={{ marginTop: '12rpx' }}>
          <Input className={styles.input} type="digit" value={price} onInput={(e) => setPrice(e.detail.value)} placeholder="售价" />
          <Input className={styles.input} type="number" value={stock} onInput={(e) => setStock(e.detail.value)} placeholder="库存" />
        </View>
        <Input className={styles.input} style={{ marginTop: '12rpx' }} value={salePoint} onInput={(e) => setSalePoint(e.detail.value)} placeholder="卖点描述" />
        <View
          className={styles.btnPrimary}
          style={{ marginTop: '16rpx', height: '72rpx' }}
          onClick={() => {
            if (!name.trim()) {
              Taro.showToast({ title: '请输入餐品名称', icon: 'none' });
              return;
            }
            addNewGoods({
              name: name.trim(),
              categoryId: categories[0]?.id || 1,
              price: Number(price) || 28,
              stock: Number(stock) || 100,
              salePoint,
            });
            setName('');
            setSalePoint('');
            Taro.showToast({ title: '新品已上架菜单', icon: 'success' });
          }}
        >
          立即上架商品
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>在售与下架商品 ({goods.length})</Text>
        {goods.map((g) => (
          <View key={g.id} className={styles.rowBetween} style={{ padding: '16rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View className={styles.row} style={{ flex: 1 }}>
              <Image src={g.image} style={{ width: '88rpx', height: '88rpx', borderRadius: '12rpx' }} mode="aspectFill" />
              <View>
                <Text style={{ display: 'block', fontWeight: 700 }}>{g.name}</Text>
                <Text className={styles.subText}>售价 ¥{g.price} · 库存 {g.stock} · 销量 {g.sales}</Text>
              </View>
            </View>
            <View className={styles.row}>
              <Text className={styles.btnSmGhost} onClick={() => updateGoodsQuick(g.id, g.price, g.stock + 20)}>+20库存</Text>
              <Text className={styles.btnSm} onClick={() => toggleGoodsStatus(g.id)}>
                {g.status === 'on' ? '下架' : '上架'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
