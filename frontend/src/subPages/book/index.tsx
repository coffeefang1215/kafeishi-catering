import { useState } from 'react';
import { View, Text, Image, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function BookPage() {
  const bookProjects = useCateringStore((s) => s.bookProjects);
  const bookRecords = useCateringStore((s) => s.bookRecords);
  const stores = useCateringStore((s) => s.stores);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const member = useCateringStore((s) => s.member);
  const createBooking = useCateringStore((s) => s.createBooking);
  const cancelBooking = useCateringStore((s) => s.cancelBooking);

  const [activeId, setActiveId] = useState(bookProjects[0]?.id || 1);
  const [slotIdx, setSlotIdx] = useState(0);
  const [date, setDate] = useState('2026-12-16');
  const [people, setPeople] = useState('2');

  const store = stores.find((s) => s.id === currentStoreId) || stores[0];
  const project = bookProjects.find((p) => p.id === activeId) || bookProjects[0];

  return (
    <View className={styles.page}>
      {bookProjects.map((p) => (
        <View
          key={p.id}
          className={styles.card}
          style={{ border: activeId === p.id ? '3rpx solid #b56134' : 'none' }}
          onClick={() => {
            setActiveId(p.id);
            setSlotIdx(0);
          }}
        >
          <View className={styles.row}>
            <Image src={p.image} style={{ width: '130rpx', height: '130rpx', borderRadius: '14rpx' }} mode="aspectFill" />
            <View style={{ flex: 1 }}>
              <Text className={styles.title} style={{ marginBottom: '4rpx' }}>{p.title}</Text>
              <Text className={styles.subText} style={{ display: 'block' }}>{p.subtitle}</Text>
              <Text className={styles.badge} style={{ marginTop: '8rpx' }}>
                {p.price === 0 ? '会员免费预约' : `¥${p.price}`} · {p.duration}
              </Text>
            </View>
          </View>
        </View>
      ))}

      <View className={styles.card}>
        <Text className={styles.title}>预约时段 · {project.title}</Text>
        <View style={{ display: 'flex', gap: '12rpx', flexWrap: 'wrap', marginBottom: '16rpx' }}>
          {project.slots.map((sl, i) => (
            <Text
              key={sl}
              className={slotIdx === i ? styles.btnSm : styles.btnSmGhost}
              onClick={() => setSlotIdx(i)}
            >
              {sl}
            </Text>
          ))}
        </View>
        <View className={styles.grid2}>
          <Input className={styles.input} value={date} onInput={(e) => setDate(e.detail.value)} placeholder="日期" />
          <Input className={styles.input} type="number" value={people} onInput={(e) => setPeople(e.detail.value)} placeholder="人数" />
        </View>
        <View
          className={styles.btnPrimary}
          style={{ marginTop: '20rpx' }}
          onClick={() => {
            createBooking({
              projectId: project.id,
              projectTitle: project.title,
              storeName: store.name,
              date,
              slot: project.slots[slotIdx] || project.slots[0],
              people: Number(people) || 2,
              contactName: member.name,
              contactPhone: member.phone,
              remark: '',
            });
            Taro.showToast({ title: '预约成功，门店已收到通知', icon: 'success' });
          }}
        >
          确认提交预约
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>我的预约记录 ({bookRecords.length})</Text>
        {bookRecords.map((b) => (
          <View key={b.id} className={styles.rowBetween} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View>
              <Text style={{ display: 'block', fontWeight: 700 }}>{b.projectTitle}</Text>
              <Text className={styles.subText}>{b.date} {b.slot} · {b.people}人 · {b.storeName}</Text>
            </View>
            {b.status === 'confirmed' ? (
              <Text className={styles.btnSmGhost} onClick={() => cancelBooking(b.id)}>取消</Text>
            ) : (
              <Text className={styles.badge}>已取消</Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
