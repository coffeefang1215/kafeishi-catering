import { useState } from 'react';
import { View, Text, Switch } from '@tarojs/components';
import Taro from '@tarojs/taro';
import ReceiptModal from '@/components/ReceiptModal';
import { useCateringStore } from '@/store/useCateringStore';
import type { PrintTicket } from '@/types';
import styles from '@/styles/subpage.module.scss';

export default function PrinterManagePage() {
  const printers = useCateringStore((s) => s.printers);
  const printTickets = useCateringStore((s) => s.printTickets);
  const stores = useCateringStore((s) => s.stores);
  const currentStoreId = useCateringStore((s) => s.currentStoreId);
  const togglePrinterOnline = useCateringStore((s) => s.togglePrinterOnline);
  const togglePrinterAutoPrint = useCateringStore((s) => s.togglePrinterAutoPrint);
  const testPrint = useCateringStore((s) => s.testPrint);
  const setTableInfo = useCateringStore((s) => s.setTableInfo);
  const setOrderMode = useCateringStore((s) => s.setOrderMode);

  const [previewTicket, setPreviewTicket] = useState<PrintTicket | null>(null);
  const store = stores.find((s) => s.id === currentStoreId) || stores[0];

  return (
    <View className={styles.page}>
      <View className={styles.card}>
        <Text className={styles.title}>云打印机配置 (小票 / 标签 / KDS)</Text>
        {printers.map((p) => (
          <View key={p.id} style={{ padding: '16rpx 0', borderBottom: '1rpx solid #f0e9df' }}>
            <View className={styles.rowBetween}>
              <View>
                <Text style={{ display: 'block', fontWeight: 700 }}>{p.name}</Text>
                <Text className={styles.subText}>SN: {p.sn} · {p.roleLabel}</Text>
              </View>
              <Text className={p.online ? styles.badgeOk : styles.badge} onClick={() => togglePrinterOnline(p.id)}>
                {p.online ? '在线' : '离线'}
              </Text>
            </View>
            <View className={styles.rowBetween} style={{ marginTop: '12rpx' }}>
              <View className={styles.row}>
                <Text className={styles.subText}>下单自动出单</Text>
                <Switch checked={p.autoPrint} color="#b56134" onChange={() => togglePrinterAutoPrint(p.id)} />
              </View>
              <View
                className={styles.btnSm}
                onClick={() => {
                  const t = testPrint(p.id);
                  if (t) setPreviewTicket(t);
                }}
              >
                测试出单预览
              </View>
            </View>
          </View>
        ))}
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>门店桌台与桌码管理 ({store.tables.length})</Text>
        <View className={styles.grid2}>
          {store.tables.map((t) => (
            <View
              key={t.id}
              onClick={() => {
                setTableInfo(t.code, t.seats);
                setOrderMode('dinein');
                Taro.switchTab({ url: '/pages/category/index' });
              }}
              style={{
                background: '#faf7f2',
                border: '1rpx solid #e7dfd3',
                borderRadius: '14rpx',
                padding: '16rpx',
              }}
            >
              <View className={styles.rowBetween}>
                <Text style={{ fontWeight: 800, fontSize: '30rpx' }}>{t.code}</Text>
                <Text className={t.status === 'free' ? styles.badgeOk : styles.badge}>
                  {t.status === 'free' ? '空闲' : '就餐中'}
                </Text>
              </View>
              <Text className={styles.subText} style={{ display: 'block', marginTop: '6rpx' }}>
                {t.area} · {t.seats}人桌 · 点击进桌点餐
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.title}>最近云打印出单日志 ({printTickets.length})</Text>
        {printTickets.slice(0, 8).map((t) => (
          <View
            key={t.id}
            className={styles.rowBetween}
            style={{ padding: '14rpx 0', borderBottom: '1rpx solid #f0e9df' }}
            onClick={() => setPreviewTicket(t)}
          >
            <View>
              <Text style={{ display: 'block', fontWeight: 600 }}>{t.pickupCode} · {t.printerName}</Text>
              <Text className={styles.subText}>{t.orderNo} · {t.printedAt}</Text>
            </View>
            <Text className={styles.badgeOk}>查看小票 ›</Text>
          </View>
        ))}
      </View>

      <ReceiptModal visible={!!previewTicket} ticket={previewTicket} onClose={() => setPreviewTicket(null)} />
    </View>
  );
}
