import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function LocationPage() {
  const stores = useCateringStore((s) => s.stores);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const setStore = useCateringStore((s) => s.setStore);
  const setTableInfo = useCateringStore((s) => s.setTableInfo);
  const setOrderMode = useCateringStore((s) => s.setOrderMode);

  return (
    <View className={styles.page}>
      {stores.map((s) => {
        const active = s.id === currentStoreId;
        return (
          <View key={s.id} className={styles.card}>
            <View className={styles.rowBetween}>
              <Text className={styles.title} style={{ marginBottom: 0 }}>{s.name}</Text>
              <Text className={active ? styles.badgeOk : styles.badge}>{active ? '当前门店' : s.distance}</Text>
            </View>
            <Text className={styles.bodyText} style={{ display: 'block', marginTop: '10rpx' }}>📍 {s.address}</Text>
            <Text className={styles.subText} style={{ display: 'block', marginTop: '6rpx' }}>
              营业时间：{s.hours} · 电话：{s.phone}
            </Text>
            <View style={{ display: 'flex', gap: '10rpx', marginTop: '14rpx', flexWrap: 'wrap' }}>
              {s.tables.map((t) => (
                <Text
                  key={t.id}
                  className={styles.btnSmGhost}
                  onClick={() => {
                    setStore(s.id);
                    setTableInfo(t.code, t.seats);
                    setOrderMode('dinein');
                    Taro.switchTab({ url: '/pages/category/index' });
                  }}
                >
                  桌台 {t.code} ({t.seats}座)
                </Text>
              ))}
            </View>
            <View
              className={styles.btnPrimary}
              style={{ marginTop: '18rpx', height: '72rpx' }}
              onClick={() => {
                setStore(s.id);
                Taro.navigateBack();
              }}
            >
              切换至该门店
            </View>
          </View>
        );
      })}
    </View>
  );
}
