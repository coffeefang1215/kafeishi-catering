import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function StockPurchasePage() {
  const ingredients = useCateringStore((s) => s.ingredients);
  const purchases = useCateringStore((s) => s.purchases);
  const purchaseIngredient = useCateringStore((s) => s.purchaseIngredient);

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <Text className={styles.title}>门店食材与包材库存（下单自动扣减）</Text>
        {ingredients.map((ing) => {
          const isLow = ing.stock <= ing.minStock;
          const packQty = ing.unit === '套' ? 200 : 2000;
          return (
            <View key={ing.id} style={{ padding: '16rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
              <View className={styles.rowBetween}>
                <View>
                  <Text style={{ display: 'block', fontWeight: 700 }}>{ing.name}</Text>
                  <Text className={styles.subText}>
                    当前：{ing.stock}{ing.unit} · 预警线：{ing.minStock}{ing.unit} · {ing.supplier}
                  </Text>
                </View>
                <Text className={isLow ? styles.badge : styles.badgeOk}>{isLow ? '库存预警' : '正常'}</Text>
              </View>
              <View className={styles.rowBetween} style={{ marginTop: '12rpx' }}>
                <Text className={styles.subText}>采购单价 ¥{ing.unitCost}/{ing.unit}</Text>
                <View
                  className={styles.btnSm}
                  onClick={() => {
                    purchaseIngredient(ing.id, packQty);
                    Taro.showToast({ title: `已采购入库 +${packQty}${ing.unit}`, icon: 'success' });
                  }}
                >
                  + 一键采购 ({packQty}{ing.unit})
                </View>
              </View>
            </View>
          );
        })}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>采购入库流水 ({purchases.length})</Text>
        {purchases.map((p) => (
          <View key={p.id} className={styles.rowBetween} style={{ padding: '12rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View>
              <Text style={{ display: 'block', fontWeight: 600 }}>{p.ingredientName} (+{p.qty}{p.unit})</Text>
              <Text className={styles.subText}>{p.operator} · {p.createdAt}</Text>
            </View>
            <Text className={styles.price}>¥{p.totalCost.toFixed(2)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
