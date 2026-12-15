import { View, Text, Image } from '@tarojs/components';
import { BRAND_LOGO } from '@/assets/photos';
import { useCateringStore } from '@/store/useCateringStore';
import type { PrintTicket } from '@/types';
import styles from './index.module.scss';

interface Props {
  visible: boolean;
  ticket: PrintTicket | null;
  onClose: () => void;
}

export default function ReceiptModal({ visible, ticket, onClose }: Props) {
  const uiConfig = useCateringStore((s) => s.uiConfig);
  if (!visible || !ticket) return null;

  const typeLabel = '咖飞狮电子取餐凭条';

  return (
    <View className={styles.mask} onClick={onClose}>
      <View className={styles.paper} onClick={(e) => e.stopPropagation()}>
        <View className={styles.topTag}>{typeLabel}</View>
        <View className={styles.brandRow}>
          <Image className={styles.logo} src={uiConfig.logoUrl || BRAND_LOGO} mode="aspectFit" />
          <View>
            <Text className={styles.brand}>{uiConfig.brandName || '咖飞狮 KAFEISHI'}</Text>
            <Text className={styles.store}>{ticket.storeName}</Text>
          </View>
        </View>

        <View className={styles.pickupBox}>
          <Text className={styles.pickupLabel}>取餐码 / 出单号</Text>
          <Text className={styles.pickupCode}>{ticket.pickupCode}</Text>
          <Text className={styles.modeText}>{ticket.modeLabel}</Text>
        </View>

        <View className={styles.dash} />

        <View className={styles.items}>
          {ticket.itemsSummary.map((line, i) => (
            <Text key={i} className={styles.itemLine}>
              {line}
            </Text>
          ))}
        </View>

        {ticket.remark ? <Text className={styles.remark}>备注：{ticket.remark}</Text> : null}

        <View className={styles.dash} />

        <View className={styles.metaLine}>
          <Text>订单号</Text>
          <Text>{ticket.orderNo}</Text>
        </View>
        <View className={styles.metaLine}>
          <Text>支付方式</Text>
          <Text>{ticket.payLabel}</Text>
        </View>
        <View className={styles.metaLine}>
          <Text>实付金额</Text>
          <Text className={styles.total}>¥{ticket.totalAmount.toFixed(2)}</Text>
        </View>
        <View className={styles.metaLine}>
          <Text>出单时间</Text>
          <Text>{ticket.printedAt}</Text>
        </View>

        <View className={styles.closeBtn} onClick={onClose}>
          完成查看
        </View>
      </View>
    </View>
  );
}
