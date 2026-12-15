import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import type { StaffItem } from '@/types';
import styles from '@/styles/subpage.module.scss';

export default function MerchantStaffPage() {
  const staff = useCateringStore((s) => s.staff);
  const toggleStaffStatus = useCateringStore((s) => s.toggleStaffStatus);
  const addStaff = useCateringStore((s) => s.addStaff);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<StaffItem['role']>('咖啡师');

  const roles: StaffItem['role'][] = ['店长', '咖啡师', '收银员', '核销员', '骑手'];

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <Text className={styles.title}>新增员工权限</Text>
        <Input className={styles.input} value={name} onInput={(e) => setName(e.detail.value)} placeholder="员工姓名" />
        <Input className={styles.input} style={{ marginTop: '12rpx' }} value={phone} onInput={(e) => setPhone(e.detail.value)} placeholder="手机号" />
        <View style={{ display: 'flex', gap: '10rpx', flexWrap: 'wrap', marginTop: '14rpx' }}>
          {roles.map((r) => (
            <Text key={r} className={role === r ? styles.btnSm : styles.btnSmGhost} onClick={() => setRole(r)}>
              {r}
            </Text>
          ))}
        </View>
        <View
          className={styles.btnPrimary}
          style={{ marginTop: '16rpx', height: '72rpx' }}
          onClick={() => {
            if (!name || !phone) {
              Taro.showToast({ title: '请填写姓名和手机号', icon: 'none' });
              return;
            }
            addStaff(name, phone, role);
            setName('');
            setPhone('');
            Taro.showToast({ title: '已添加员工', icon: 'success' });
          }}
        >
          添加员工
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>在职员工 ({staff.length})</Text>
        {staff.map((st) => (
          <View key={st.id} className={styles.rowBetween} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View>
              <Text style={{ display: 'block', fontWeight: 700 }}>{st.name} · {st.role}</Text>
              <Text className={styles.subText}>{st.phone} · {st.storeName}</Text>
            </View>
            <Text className={st.enabled ? styles.badgeOk : styles.badge} onClick={() => toggleStaffStatus(st.id)}>
              {st.enabled ? '启用中' : '已停用'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
