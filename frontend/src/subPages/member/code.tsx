import { useState } from 'react';
import { View, Text, Image, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { BRAND_LOGO } from '@/assets/photos';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function MemberCodePage() {
  const member = useCateringStore((s) => s.member);
  const uiConfig = useCateringStore((s) => s.uiConfig);
  const claimOpenGift = useCateringStore((s) => s.claimOpenGift);
  const updateMemberProfile = useCateringStore((s) => s.updateMemberProfile);
  const setPayPassword = useCateringStore((s) => s.setPayPassword);

  const [name, setName] = useState(member.name);
  const [phone, setPhone] = useState(member.phone);
  const [pwd, setPwd] = useState('');

  return (
    <View className={styles.page}>
      <View className={styles.card} style={{ textAlign: 'center' }}>
        <Image src={uiConfig.logoUrl || BRAND_LOGO} style={{ width: '96rpx', height: '96rpx', borderRadius: '50%' }} mode="aspectFit" />
        <Text className={styles.title} style={{ marginTop: '10rpx' }}>咖飞狮动态会员码</Text>
        <View
          style={{
            margin: '16rpx auto',
            padding: '28rpx',
            background: '#faf7f2',
            border: '2rpx dashed #b56134',
            borderRadius: '18rpx',
            width: '460rpx',
          }}
        >
          <Text style={{ display: 'block', fontSize: '36rpx', fontWeight: 800, letterSpacing: '6rpx', color: '#2b1d14' }}>
            {member.memberCode}
          </Text>
          <Text className={styles.subText} style={{ display: 'block', marginTop: '10rpx' }}>
            收银员扫码即可识别会员 · 积分/余额支付
          </Text>
        </View>
        {!member.openGiftClaimed ? (
          <View
            className={styles.btnCaramel}
            onClick={() => Taro.showToast({ title: claimOpenGift().message, icon: 'none' })}
          >
            🎁 立即领取新客开卡礼
          </View>
        ) : (
          <Text className={styles.badgeOk}>新客开卡礼已领取</Text>
        )}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>个人信息设置</Text>
        <Input className={styles.input} value={name} onInput={(e) => setName(e.detail.value)} placeholder="会员昵称" />
        <Input className={styles.input} style={{ marginTop: '12rpx' }} value={phone} onInput={(e) => setPhone(e.detail.value)} placeholder="绑定手机号" />
        <View
          className={styles.btnPrimary}
          style={{ marginTop: '16rpx', height: '72rpx' }}
          onClick={() => {
            updateMemberProfile(name, phone);
            Taro.showToast({ title: '个人资料已更新', icon: 'success' });
          }}
        >
          保存资料
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>储值支付密码 ({member.hasPayPassword ? '已设置' : '未设置'})</Text>
        <Input
          className={styles.input}
          password
          maxlength={6}
          value={pwd}
          onInput={(e) => setPwd(e.detail.value)}
          placeholder="设置6位数字支付密码"
        />
        <View
          className={styles.btnGhost}
          style={{ marginTop: '14rpx' }}
          onClick={() => {
            if (pwd.length < 6) {
              Taro.showToast({ title: '请输入6位密码', icon: 'none' });
              return;
            }
            setPayPassword(pwd);
            setPwd('');
            Taro.showToast({ title: '支付密码设置成功', icon: 'success' });
          }}
        >
          更新支付密码
        </View>
      </View>
    </View>
  );
}
