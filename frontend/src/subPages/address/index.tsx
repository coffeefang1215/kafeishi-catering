import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function AddressPage() {
  const addresses = useCateringStore((s) => s.addresses);
  const saveAddress = useCateringStore((s) => s.saveAddress);
  const deleteAddress = useCateringStore((s) => s.deleteAddress);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('上海市静安区');
  const [detail, setDetail] = useState('');

  return (
    <View className={styles.page}>
      {addresses.map((a) => (
        <View key={a.id} className={styles.card}>
          <View className={styles.rowBetween}>
            <Text style={{ fontWeight: 700 }}>{a.name} · {a.phone}</Text>
            {a.isDefault ? <Text className={styles.badgeOk}>默认地址</Text> : null}
          </View>
          <Text className={styles.bodyText} style={{ display: 'block', marginTop: '8rpx' }}>
            {a.region} {a.detail}
          </Text>
          <View className={styles.row} style={{ marginTop: '14rpx' }}>
            {!a.isDefault ? (
              <Text className={styles.btnSm} onClick={() => saveAddress({ ...a, isDefault: true })}>设为默认</Text>
            ) : null}
            <Text className={styles.btnSmGhost} onClick={() => deleteAddress(a.id)}>删除</Text>
          </View>
        </View>
      ))}

      <View className={styles.card}>
        <Text className={styles.title}>新增配送地址</Text>
        <Input className={styles.input} value={name} onInput={(e) => setName(e.detail.value)} placeholder="收货人姓名" />
        <Input className={styles.input} style={{ marginTop: '12rpx' }} value={phone} onInput={(e) => setPhone(e.detail.value)} placeholder="联系电话" />
        <Input className={styles.input} style={{ marginTop: '12rpx' }} value={region} onInput={(e) => setRegion(e.detail.value)} placeholder="省市区" />
        <Input className={styles.input} style={{ marginTop: '12rpx' }} value={detail} onInput={(e) => setDetail(e.detail.value)} placeholder="详细街道门牌号" />
        <View
          className={styles.btnPrimary}
          style={{ marginTop: '18rpx' }}
          onClick={() => {
            if (!name || !phone || !detail) {
              Taro.showToast({ title: '请完整填写收货信息', icon: 'none' });
              return;
            }
            saveAddress({ name, phone, region, detail, isDefault: true });
            setName('');
            setPhone('');
            setDetail('');
            Taro.showToast({ title: '地址已保存并设为默认', icon: 'success' });
          }}
        >
          保存地址
        </View>
      </View>
    </View>
  );
}
