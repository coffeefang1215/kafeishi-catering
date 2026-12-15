import { useState } from 'react';
import { View, Text, Image, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCateringStore } from '@/store/useCateringStore';
import styles from '@/styles/subpage.module.scss';

export default function PointsCenterPage() {
  const member = useCateringStore((s) => s.member);
  const pointGoods = useCateringStore((s) => s.pointGoods);
  const pointLogs = useCateringStore((s) => s.pointLogs);
  const dailySign = useCateringStore((s) => s.dailySign);
  const spinLottery = useCateringStore((s) => s.spinLottery);
  const exchangePointGoods = useCateringStore((s) => s.exchangePointGoods);
  const transferPoints = useCateringStore((s) => s.transferPoints);

  const [tab, setTab] = useState<'mall' | 'gift' | 'rank' | 'log'>('mall');
  const [toPhone, setToPhone] = useState('13900139000');
  const [giftPts, setGiftPts] = useState('50');
  const [lotteryMsg, setLotteryMsg] = useState('消耗20积分抽大奖（最高100积分或满减券）');

  const rankList = [
    { name: '咖飞狮黑金VIP', points: 4680 },
    { name: member.name, points: member.points },
    { name: '林小鹿', points: 920 },
    { name: '张大狮', points: 640 },
  ].sort((a, b) => b.points - a.points);

  return (
    <View className={styles.page}>
      <View className={styles.heroCard}>
        <View className={styles.rowBetween}>
          <View>
            <Text className={styles.heroSub}>当前可用积分（连续签到 {member.signStreak} 天）</Text>
            <Text style={{ display: 'block', fontSize: '54rpx', fontWeight: 800, marginTop: '6rpx' }}>{member.points}</Text>
          </View>
          <View
            className={styles.btnCaramel}
            style={{ height: '68rpx' }}
            onClick={() => Taro.showToast({ title: dailySign().message, icon: 'none' })}
          >
            每日签到
          </View>
        </View>
      </View>

      {/* 积分大转盘抽奖卡片 */}
      <View className={styles.card}>
        <View className={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text className={styles.title} style={{ marginBottom: '4rpx' }}>🎰 狮王幸运抽奖</Text>
            <Text className={styles.subText}>{lotteryMsg}</Text>
          </View>
          <View
            className={styles.btnSm}
            onClick={() => {
              const res = spinLottery();
              setLotteryMsg(res.ok ? `🎉 恭喜抽中：${res.prizeText}` : res.prizeText);
              Taro.showToast({ title: res.ok ? `中奖：${res.prizeText}` : res.prizeText, icon: 'none' });
            }}
          >
            抽一次 (-20分)
          </View>
        </View>
      </View>

      <View className={styles.tabs}>
        <View className={`${styles.tab} ${tab === 'mall' ? styles.tabActive : ''}`} onClick={() => setTab('mall')}>积分兑换</View>
        <View className={`${styles.tab} ${tab === 'gift' ? styles.tabActive : ''}`} onClick={() => setTab('gift')}>积分转赠</View>
        <View className={`${styles.tab} ${tab === 'rank' ? styles.tabActive : ''}`} onClick={() => setTab('rank')}>积分榜</View>
        <View className={`${styles.tab} ${tab === 'log' ? styles.tabActive : ''}`} onClick={() => setTab('log')}>明细</View>
      </View>

      {tab === 'mall' ? (
        pointGoods.map((pg) => (
          <View key={pg.id} className={styles.card}>
            <View className={styles.rowBetween}>
              <View className={styles.row} style={{ flex: 1 }}>
                <Image src={pg.image} style={{ width: '110rpx', height: '110rpx', borderRadius: '14rpx' }} mode="aspectFill" />
                <View>
                  <Text style={{ display: 'block', fontWeight: 700 }}>{pg.name}</Text>
                  <Text className={styles.subText} style={{ display: 'block', margin: '4rpx 0' }}>{pg.desc}</Text>
                  <Text className={styles.price}>{pg.pointsCost} 积分</Text>
                </View>
              </View>
              <View
                className={styles.btnSm}
                onClick={() => Taro.showToast({ title: exchangePointGoods(pg.id).message, icon: 'none' })}
              >
                立即兑换
              </View>
            </View>
          </View>
        ))
      ) : tab === 'gift' ? (
        <View className={styles.card}>
          <Text className={styles.title}>转赠积分给好友</Text>
          <Input
            className={styles.input}
            value={toPhone}
            onInput={(e) => setToPhone(e.detail.value)}
            placeholder="好友手机号"
          />
          <Input
            className={styles.input}
            style={{ marginTop: '14rpx' }}
            type="number"
            value={giftPts}
            onInput={(e) => setGiftPts(e.detail.value)}
            placeholder="转赠积分数"
          />
          <View
            className={styles.btnPrimary}
            style={{ marginTop: '20rpx' }}
            onClick={() => Taro.showToast({ title: transferPoints(toPhone, Number(giftPts)).message, icon: 'none' })}
          >
            确认转赠
          </View>
        </View>
      ) : tab === 'rank' ? (
        <View className={styles.card}>
          <Text className={styles.title}>门店积分荣誉榜单</Text>
          {rankList.map((r, i) => (
            <View key={r.name} className={styles.rowBetween} style={{ padding: '16rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
              <Text style={{ fontWeight: 700 }}>No.{i + 1}  {r.name}</Text>
              <Text className={styles.price}>{r.points} 积分</Text>
            </View>
          ))}
        </View>
      ) : (
        <View className={styles.card}>
          {pointLogs.map((l) => (
            <View key={l.id} className={styles.rowBetween} style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
              <View>
                <Text style={{ display: 'block', fontWeight: 600 }}>{l.title}</Text>
                <Text className={styles.subText}>{l.createdAt}</Text>
              </View>
              <Text style={{ fontWeight: 700, color: l.points >= 0 ? '#2f7d4d' : '#a84a24' }}>
                {l.points >= 0 ? `+${l.points}` : l.points}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
