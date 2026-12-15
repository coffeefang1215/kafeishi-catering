import { useMemo, useState } from 'react';
import { View, Text, Image, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function SearchPage() {
  const goods = useCateringStore((s) => s.goods);
  const addToCart = useCateringStore((s) => s.addToCart);
  const [kw, setKw] = useState('');

  const hotTags = ['生椰', '拿铁', '美式', '瑰夏', '可颂', '提拉米苏', '云南'];

  const results = useMemo(() => {
    const q = kw.trim();
    if (!q) return goods.slice(0, 6);
    return goods.filter((g) => g.name.includes(q) || g.salePoint.includes(q) || g.description.includes(q));
  }, [goods, kw]);

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <Input
          className={styles.input}
          value={kw}
          onInput={(e) => setKw(e.detail.value)}
          placeholder="输入饮品、甜点或咖啡豆关键词"
        />
        <View style={{ display: 'flex', flexWrap: 'wrap', gap: '12rpx', marginTop: '16rpx' }}>
          {hotTags.map((t) => (
            <Text key={t} className={styles.badge} onClick={() => setKw(t)}>{t}</Text>
          ))}
        </View>
      </View>

      {results.map((item) => (
        <View key={item.id} className={styles.card}>
          <View className={styles.rowBetween}>
            <View
              className={styles.row}
              style={{ flex: 1 }}
              onClick={() => Taro.navigateTo({ url: `/subPages/goods/detail?id=${item.id}` })}
            >
              <Image src={item.image} style={{ width: '110rpx', height: '110rpx', borderRadius: '14rpx' }} mode="aspectFill" />
              <View>
                <Text style={{ display: 'block', fontWeight: 700 }}>{item.name}</Text>
                <Text className={styles.subText} style={{ display: 'block', margin: '4rpx 0' }}>{item.salePoint}</Text>
                <Text className={styles.price}>¥{item.memberPrice || item.price}</Text>
              </View>
            </View>
            <View
              className={styles.btnSm}
              onClick={() => {
                addToCart(item, 1, '标准', 'default', 0);
                Taro.showToast({ title: '已加购', icon: 'success' });
              }}
            >
              + 加购
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}
