import { useEffect, useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro from '@tarojs/taro';
import type { GoodsItem, SpecGroup } from '@/types';
import styles from './index.module.scss';

interface Props {
  visible: boolean;
  goods: GoodsItem | null;
  onClose: () => void;
  onConfirm: (goods: GoodsItem, quantity: number, specText: string, specKey: string, extraPrice: number) => void;
}

export default function SkuModal({ visible, goods, onClose, onConfirm }: Props) {
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (goods) {
      const init: Record<string, string[]> = {};
      (goods.specGroups || []).forEach((g) => {
        if (g.required && g.options[0]) {
          init[g.id] = [g.options[0].id];
        } else {
          init[g.id] = [];
        }
      });
      setSelectedMap(init);
      const tc = goods.toppingConfig;
      const enabledToppings = (tc?.items || []).filter((t) => t.enabled !== false);
      if (tc?.enabled && tc.required && enabledToppings[0]) {
        setSelectedToppings([enabledToppings[0].id]);
      } else {
        setSelectedToppings([]);
      }
      setQty(1);
    }
  }, [goods]);

  if (!visible || !goods) return null;

  const groups = goods.specGroups || [];
  const tc = goods.toppingConfig;
  const enabledToppings = tc?.enabled ? (tc.items || []).filter((t) => t.enabled !== false) : [];

  const handleToggleOption = (g: SpecGroup, optId: string) => {
    const cur = selectedMap[g.id] || [];
    if (g.selectType === 'single') {
      if (!g.required && cur.includes(optId)) {
        setSelectedMap((prev) => ({ ...prev, [g.id]: [] }));
      } else {
        setSelectedMap((prev) => ({ ...prev, [g.id]: [optId] }));
      }
      return;
    }
    // multiple
    if (cur.includes(optId)) {
      if (g.required && cur.length <= 1) {
        Taro.showToast({ title: `${g.name}至少选择1项`, icon: 'none' });
        return;
      }
      setSelectedMap((prev) => ({ ...prev, [g.id]: cur.filter((x) => x !== optId) }));
    } else {
      const max = g.maxSelect || 99;
      if (cur.length >= max) {
        Taro.showToast({ title: `${g.name}最多可选 ${max} 项`, icon: 'none' });
        return;
      }
      setSelectedMap((prev) => ({ ...prev, [g.id]: [...cur, optId] }));
    }
  };

  const handleToggleTopping = (tpId: string) => {
    if (!tc) return;
    if (tc.selectType === 'single') {
      if (!tc.required && selectedToppings.includes(tpId)) {
        setSelectedToppings([]);
      } else {
        setSelectedToppings([tpId]);
      }
      return;
    }
    if (selectedToppings.includes(tpId)) {
      if (tc.required && selectedToppings.length <= 1) {
        Taro.showToast({ title: `${tc.title}至少选择1项`, icon: 'none' });
        return;
      }
      setSelectedToppings((prev) => prev.filter((x) => x !== tpId));
    } else {
      const max = tc.maxSelect || 99;
      if (selectedToppings.length >= max) {
        Taro.showToast({ title: `${tc.title}最多可选 ${max} 项`, icon: 'none' });
        return;
      }
      setSelectedToppings((prev) => [...prev, tpId]);
    }
  };

  let extraPrice = 0;
  const specLabels: string[] = [];
  const specKeys: string[] = [];

  groups.forEach((g) => {
    const ids = selectedMap[g.id] || [];
    ids.forEach((id) => {
      const opt = g.options.find((o) => o.id === id);
      if (opt) {
        extraPrice += opt.priceDelta;
        specLabels.push(opt.name);
        specKeys.push(`${g.id}:${opt.id}`);
      }
    });
  });

  selectedToppings.forEach((tid) => {
    const tp = enabledToppings.find((t) => t.id === tid);
    if (tp) {
      extraPrice += tp.priceDelta;
      specLabels.push(`加${tp.name}`);
      specKeys.push(`top:${tp.id}`);
    }
  });

  const missingRequired = groups.find((g) => g.required && (selectedMap[g.id] || []).length === 0);
  const missingTopping = Boolean(tc?.enabled && enabledToppings.length > 0 && tc.required && selectedToppings.length === 0);

  const basePrice = goods.memberPrice || goods.price;
  const finalUnitPrice = Number((basePrice + extraPrice).toFixed(2));

  const handleConfirm = () => {
    if (missingRequired) {
      Taro.showToast({ title: `请选择必选项：${missingRequired.name}`, icon: 'none' });
      return;
    }
    if (missingTopping) {
      Taro.showToast({ title: `请选择必选项：${tc?.title || '加料'}`, icon: 'none' });
      return;
    }
    onConfirm(
      goods,
      qty,
      specLabels.join(' / ') || '标准',
      specKeys.join('|') || 'default',
      extraPrice,
    );
    onClose();
  };

  return (
    <View className={styles.mask} onClick={onClose}>
      <View className={styles.sheet} onClick={(e) => e.stopPropagation()}>
        <View className={styles.header}>
          <Image className={styles.thumb} src={goods.image} mode="aspectFill" />
          <View className={styles.meta}>
            <Text className={styles.title}>{goods.name}</Text>
            <Text className={styles.chosen}>已选：{specLabels.join(' / ') || '请勾选规格'}</Text>
            <View className={styles.priceRow}>
              <Text className={styles.price}>¥{finalUnitPrice}</Text>
              {goods.memberPrice ? <Text className={styles.tag}>会员价</Text> : null}
            </View>
          </View>
          <View className={styles.closeBtn} onClick={onClose}>✕</View>
        </View>

        <View className={styles.body}>
          {groups.map((g) => {
            const cur = selectedMap[g.id] || [];
            return (
              <View key={g.id} className={styles.group}>
                <View className={styles.groupHeader}>
                  <Text className={styles.groupName}>{g.name}</Text>
                  <View className={styles.ruleBadges}>
                    <Text className={g.required ? styles.reqBadge : styles.optBadge}>
                      {g.required ? '必选' : '可选'}
                    </Text>
                    <Text className={styles.optBadge}>
                      {g.selectType === 'multiple' ? `多选(最多${g.maxSelect || 3}项)` : '单选'}
                    </Text>
                  </View>
                </View>
                <View className={styles.optList}>
                  {g.options.map((o) => {
                    const active = cur.includes(o.id);
                    return (
                      <View
                        key={o.id}
                        className={`${styles.opt} ${active ? styles.optActive : ''}`}
                        onClick={() => handleToggleOption(g, o.id)}
                      >
                        <Text>{o.name}</Text>
                        {o.priceDelta > 0 ? <Text className={styles.delta}>+¥{o.priceDelta}</Text> : null}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {tc?.enabled && enabledToppings.length > 0 ? (
            <View className={styles.group}>
              <View className={styles.groupHeader}>
                <Text className={styles.groupName}>{tc.title || '风味加料'}</Text>
                <View className={styles.ruleBadges}>
                  <Text className={tc.required ? styles.reqBadge : styles.optBadge}>
                    {tc.required ? '必选' : '可选'}
                  </Text>
                  <Text className={styles.optBadge}>
                    {tc.selectType === 'multiple' ? `多选(最多${tc.maxSelect || 3}项)` : '单选'}
                  </Text>
                </View>
              </View>
              <View className={styles.optList}>
                {enabledToppings.map((tp) => {
                  const active = selectedToppings.includes(tp.id);
                  return (
                    <View
                      key={tp.id}
                      className={`${styles.opt} ${active ? styles.optActive : ''}`}
                      onClick={() => handleToggleTopping(tp.id)}
                    >
                      <Text>{tp.name}</Text>
                      {tp.priceDelta > 0 ? <Text className={styles.delta}>+¥{tp.priceDelta}</Text> : null}
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View className={styles.qtyRow}>
            <Text className={styles.groupName}>购买数量</Text>
            <View className={styles.stepper}>
              <View className={styles.stepBtn} onClick={() => setQty((q) => Math.max(1, q - 1))}>-</View>
              <Text className={styles.stepNum}>{qty}</Text>
              <View className={styles.stepBtnActive} onClick={() => setQty((q) => q + 1)}>+</View>
            </View>
          </View>
        </View>

        <View
          className={`${styles.confirmBtn} ${(missingRequired || missingTopping) ? styles.confirmDisabled : ''}`}
          onClick={handleConfirm}
        >
          {missingRequired
            ? `请先选择必选项：${missingRequired.name}`
            : missingTopping
              ? `请先选择必选项：${tc?.title || '加料'}`
              : `加入购物袋 · ¥${(finalUnitPrice * qty).toFixed(2)}`}
        </View>
      </View>
    </View>
  );
}
