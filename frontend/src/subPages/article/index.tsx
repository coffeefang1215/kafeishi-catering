import { View, Text, Image } from '@tarojs/components';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function ArticlePage() {
  const articles = useCateringStore((s) => s.articles);

  return (
    <View className={styles.page}>
      {articles.map((a) => (
        <View key={a.id} className={styles.card}>
          <Image src={a.image} mode="aspectFill" style={{ width: '100%', height: '280rpx', borderRadius: '14rpx', marginBottom: '16rpx' }} />
          <Text className={styles.badge}>{a.category}</Text>
          <Text className={styles.title} style={{ marginTop: '10rpx' }}>{a.title}</Text>
          <Text className={styles.bodyText}>{a.content}</Text>
          <Text className={styles.subText} style={{ display: 'block', marginTop: '12rpx' }}>{a.createdAt} · {a.views} 次浏览</Text>
        </View>
      ))}
    </View>
  );
}
