import Taro from '@tarojs/taro';
import dayjs from 'dayjs';
import { create } from 'zustand';
import { BRAND_LOGO, PHOTOS } from '@/assets/photos';
import { APP_CONFIG } from '@/config';
import {
  SEED_ADDRESSES,
  SEED_ARTICLES,
  SEED_BALANCE_LOGS,
  SEED_BANNERS,
  SEED_BOOK_PROJECTS,
  SEED_BOOK_RECORDS,
  SEED_CATEGORIES,
  SEED_COMMISSION_CONFIG,
  SEED_COMMISSION_ORDERS,
  SEED_COUPON_TEMPLATES,
  SEED_GOODS,
  SEED_GRADES,
  SEED_INGREDIENTS,
  SEED_MEMBER,
  SEED_MESSAGES,
  SEED_ORDERS,
  SEED_POINT_GOODS,
  SEED_POINT_LOGS,
  SEED_PRINTERS,
  SEED_PURCHASES,
  SEED_REFUNDS,
  SEED_STAFF,
  SEED_STORES,
  SEED_TICKETS,
  SEED_UI_CONFIG,
  SEED_USER_COUPONS,
} from '@/data/seed';
import type {
  AddressItem,
  ArticleItem,
  BalanceLog,
  BannerItem,
  BookProject,
  BookRecord,
  CartItem,
  CategoryItem,
  CommissionConfig,
  CommissionOrder,
  CouponTemplate,
  GoodsItem,
  IngredientItem,
  KdsStatus,
  MemberGrade,
  MemberProfile,
  MessageItem,
  OrderItem,
  OrderMode,
  PayMethod,
  PointGoodsItem,
  PointLog,
  PrinterItem,
  PrintTicket,
  PurchaseRecord,
  RefundItem,
  StaffItem,
  StoreItem,
  UiConfig,
  UserCoupon,
} from '@/types';

const STORAGE_KEY = 'KAFEISHI_CATERING_STATE_V1';

interface PersistedData {
  uiConfig: UiConfig;
  commissionConfig: CommissionConfig;
  banners: BannerItem[];
  currentStoreId: number;
  orderMode: OrderMode;
  tableCode: string;
  peopleCount: number;
  stores: StoreItem[];
  categories: CategoryItem[];
  goods: GoodsItem[];
  cart: CartItem[];
  member: MemberProfile;
  addresses: AddressItem[];
  couponTemplates: CouponTemplate[];
  userCoupons: UserCoupon[];
  orders: OrderItem[];
  refunds: RefundItem[];
  printers: PrinterItem[];
  printTickets: PrintTicket[];
  balanceLogs: BalanceLog[];
  pointLogs: PointLog[];
  pointGoods: PointGoodsItem[];
  commissionOrders: CommissionOrder[];
  bookProjects: BookProject[];
  bookRecords: BookRecord[];
  ingredients: IngredientItem[];
  purchases: PurchaseRecord[];
  staff: StaffItem[];
  messages: MessageItem[];
}

function getInitialData(): PersistedData {
  const defaults: PersistedData = {
    uiConfig: SEED_UI_CONFIG,
    commissionConfig: SEED_COMMISSION_CONFIG,
    banners: SEED_BANNERS,
    currentStoreId: 1,
    orderMode: 'dinein',
    tableCode: 'A01',
    peopleCount: 2,
    stores: SEED_STORES,
    categories: SEED_CATEGORIES,
    goods: SEED_GOODS,
    cart: [],
    member: SEED_MEMBER,
    addresses: SEED_ADDRESSES,
    couponTemplates: SEED_COUPON_TEMPLATES,
    userCoupons: SEED_USER_COUPONS,
    orders: SEED_ORDERS,
    refunds: SEED_REFUNDS,
    printers: SEED_PRINTERS,
    printTickets: SEED_TICKETS,
    balanceLogs: SEED_BALANCE_LOGS,
    pointLogs: SEED_POINT_LOGS,
    pointGoods: SEED_POINT_GOODS,
    commissionOrders: SEED_COMMISSION_ORDERS,
    bookProjects: SEED_BOOK_PROJECTS,
    bookRecords: SEED_BOOK_RECORDS,
    ingredients: SEED_INGREDIENTS,
    purchases: SEED_PURCHASES,
    staff: SEED_STAFF,
    messages: SEED_MESSAGES,
  };
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY);
    if (raw && typeof raw === 'object') {
      const mergedUi = { ...SEED_UI_CONFIG, ...(raw.uiConfig || {}) };
      if (Array.isArray(mergedUi.quickNavItems)) {
        mergedUi.quickNavItems = mergedUi.quickNavItems.filter(
          (q: { url?: string }) => !String(q.url || '').startsWith('/merchantPages'),
        );
      }
      return {
        ...defaults,
        ...raw,
        uiConfig: mergedUi,
        commissionConfig: { ...SEED_COMMISSION_CONFIG, ...(raw.commissionConfig || {}) },
      };
    }
  } catch {
    // ignore storage read error
  }
  return defaults;
}

function mapPhotoUrl(img?: string): string {
  if (!img) return PHOTOS.icedLatte;
  if (img === '/assets/logo.png' || img.endsWith('/logo.png')) return BRAND_LOGO;
  if (img.includes('iced-latte')) return PHOTOS.icedLatte;
  if (img.includes('caramel-macchiato')) return PHOTOS.caramelMacchiato;
  if (img.includes('iced-americano')) return PHOTOS.icedAmericano;
  if (img.includes('cappuccino')) return PHOTOS.cappuccino;
  if (img.includes('espresso')) return PHOTOS.espresso;
  if (img.includes('matcha-latte')) return PHOTOS.matchaLatte;
  if (img.includes('bean-geisha')) return PHOTOS.beanGeisha;
  if (img.includes('bean-yirgacheffe')) return PHOTOS.beanYirgacheffe;
  if (img.includes('bean-yunnan')) return PHOTOS.beanYunnan;
  if (img.includes('croissant')) return PHOTOS.croissant;
  if (img.includes('tiramisu')) return PHOTOS.tiramisu;
  if (img.includes('strawberry-cake')) return PHOTOS.strawberryCake;
  if (img.includes('waffle')) return PHOTOS.waffle;
  if (img.includes('avatar-1')) return PHOTOS.avatar1;
  if (img.includes('ad-1')) return PHOTOS.ad1;
  if (img.includes('ad-2')) return PHOTOS.ad2;
  if (img.includes('ad-3')) return PHOTOS.ad3;
  if (img.startsWith('/uploads/')) return `${APP_CONFIG.apiUrl}${img}`;
  if (img.startsWith('/assets/')) return PHOTOS.icedLatte;
  return img;
}

function pushSyncToServer(data: PersistedData) {
  if (!APP_CONFIG.apiUrl) return;
  try {
    Taro.request({
      url: `${APP_CONFIG.apiUrl}/api/sync`,
      method: 'POST',
      data,
      timeout: 3000,
    }).catch(() => {
      // 离线或真机未连本地服务时静默降级为本地存储
    });
  } catch {
    // ignore
  }
}

function saveState(data: PersistedData) {
  try {
    Taro.setStorageSync(STORAGE_KEY, data);
  } catch {
    // ignore storage write error
  }
  pushSyncToServer(data);
}

function pickPersist(s: CateringState): PersistedData {
  return {
    uiConfig: s.uiConfig,
    commissionConfig: s.commissionConfig,
    banners: s.banners,
    currentStoreId: s.currentStoreId,
    orderMode: s.orderMode,
    tableCode: s.tableCode,
    peopleCount: s.peopleCount,
    stores: s.stores,
    categories: s.categories,
    goods: s.goods,
    cart: s.cart,
    member: s.member,
    addresses: s.addresses,
    couponTemplates: s.couponTemplates,
    userCoupons: s.userCoupons,
    orders: s.orders,
    refunds: s.refunds,
    printers: s.printers,
    printTickets: s.printTickets,
    balanceLogs: s.balanceLogs,
    pointLogs: s.pointLogs,
    pointGoods: s.pointGoods,
    commissionOrders: s.commissionOrders,
    bookProjects: s.bookProjects,
    bookRecords: s.bookRecords,
    ingredients: s.ingredients,
    purchases: s.purchases,
    staff: s.staff,
    messages: s.messages,
  };
}

function buildPrintTicketsForOrder(order: OrderItem, printers: PrinterItem[]): PrintTicket[] {
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
  const modeMap: Record<OrderMode, string> = {
    dinein: `堂食 (${order.tableCode || '大厅'} · ${order.peopleCount || 1}人)`,
    pickup: '门店自取',
    delivery: '外送到家',
  };
  const payMap: Record<PayMethod, string> = {
    balance: '会员余额',
    wxpay: '微信支付',
    cash: '现金收银',
    scan: '扫码收款',
  };
  const summary = order.items.map(
    (it) => `${it.name}${it.specText ? `(${it.specText})` : ''} ×${it.quantity}  ¥${(it.price * it.quantity).toFixed(2)}`,
  );
  return printers
    .filter((p) => p.autoPrint && p.online)
    .map((p, idx) => ({
      id: `t-${Date.now()}-${idx}`,
      orderNo: order.orderNo,
      type: p.role,
      printerName: p.name,
      storeName: order.storeName,
      tableCode: order.tableCode,
      pickupCode: order.pickupCode,
      modeLabel: modeMap[order.mode],
      itemsSummary: summary,
      totalAmount: order.payAmount,
      payLabel: payMap[order.payMethod],
      remark: order.remark,
      printedAt: now,
      status: 'success' as const,
    }));
}

export interface CreateOrderPayload {
  mode: OrderMode;
  tableCode?: string;
  peopleCount?: number;
  address?: AddressItem;
  couponId?: string;
  usePoints?: boolean;
  payMethod: PayMethod;
  remark?: string;
  bookingTime?: string;
  isCashierOrder?: boolean;
  customerName?: string;
  customerPhone?: string;
  customItems?: CartItem[];
}

export interface CateringState extends PersistedData {
  banners: BannerItem[];
  grades: MemberGrade[];
  articles: ArticleItem[];
  setStore: (storeId: number) => void;
  setOrderMode: (mode: OrderMode) => void;
  setTableInfo: (tableCode: string, peopleCount: number) => void;
  addToCart: (goods: GoodsItem, quantity?: number, specText?: string, specKey?: string, extraPrice?: number) => void;
  updateCartQty: (cartId: string, delta: number) => void;
  clearCart: () => void;
  createOrder: (payload: CreateOrderPayload) => { ok: boolean; message: string; order?: OrderItem };
  advanceKdsStatus: (orderId: string, nextStatus: KdsStatus) => void;
  cancelOrder: (orderId: string) => void;
  completeOrder: (orderId: string) => void;
  verifyOrderByCode: (code: string) => { ok: boolean; message: string };
  submitOrderComment: (orderId: string, rating: number, content: string) => void;
  applyRefund: (orderId: string, reason: string) => { ok: boolean; message: string };
  auditRefund: (refundId: string, approve: boolean, note?: string) => void;
  reprintOrder: (orderId: string) => PrintTicket[];
  togglePrinterOnline: (printerId: string) => void;
  togglePrinterAutoPrint: (printerId: string) => void;
  testPrint: (printerId: string) => PrintTicket | null;
  claimOpenGift: () => { ok: boolean; message: string };
  dailySign: () => { ok: boolean; points: number; message: string };
  spinLottery: () => { ok: boolean; prizeText: string; pointsDelta: number };
  rechargeBalance: (amount: number, bonus: number) => void;
  setPayPassword: (pwd: string) => void;
  updateMemberProfile: (name: string, phone: string) => void;
  transferPoints: (toPhone: string, amount: number) => { ok: boolean; message: string };
  exchangePointGoods: (goodsId: string) => { ok: boolean; message: string };
  receiveOrBuyCoupon: (templateId: number) => { ok: boolean; message: string };
  redeemCouponCode: (code: string) => { ok: boolean; message: string };
  giftCoupon: (couponId: string, toPhone: string) => { ok: boolean; message: string };
  verifyCouponByCode: (code: string) => { ok: boolean; message: string };
  saveAddress: (addr: Omit<AddressItem, 'id'> & { id?: string }) => void;
  deleteAddress: (id: string) => void;
  withdrawCommission: (amount: number) => { ok: boolean; message: string };
  createBooking: (data: Omit<BookRecord, 'id' | 'status' | 'createdAt'>) => BookRecord;
  cancelBooking: (id: string) => void;
  purchaseIngredient: (ingredientId: number, qty: number) => void;
  toggleGoodsStatus: (goodsId: number) => void;
  updateGoodsQuick: (goodsId: number, price: number, stock: number) => void;
  addNewGoods: (payload: { name: string; categoryId: number; price: number; stock: number; salePoint: string }) => void;
  toggleStaffStatus: (staffId: string) => void;
  addStaff: (name: string, phone: string, role: StaffItem['role']) => void;
  markAllMessagesRead: () => void;
  riderGrabOrder: (orderId: string) => void;
  riderPickupOrder: (orderId: string) => void;
  riderCompleteOrder: (orderId: string) => void;
  wxLogin: () => Promise<string | null>;
  syncFromServer: () => Promise<void>;
  resetDemoData: () => void;
}

const initial = getInitialData();

export const useCateringStore = create<CateringState>((set, get) => {
  const commit = (partial: Partial<CateringState>) => {
    set(partial);
    saveState(pickPersist(get()));
  };

  return {
    ...initial,
    banners: SEED_BANNERS,
    grades: SEED_GRADES,
    articles: SEED_ARTICLES,

    setStore: (storeId) => commit({ currentStoreId: storeId }),
    setOrderMode: (orderMode) => commit({ orderMode }),
    setTableInfo: (tableCode, peopleCount) => commit({ tableCode, peopleCount }),

    addToCart: (goods, quantity = 1, specText = '标准', specKey = 'default', extraPrice = 0) => {
      const cart = [...get().cart];
      const cartId = `${goods.id}__${specKey}`;
      const idx = cart.findIndex((c) => c.cartId === cartId);
      const unitPrice = Number((goods.price + extraPrice).toFixed(2));
      const unitMemberPrice = goods.memberPrice ? Number((goods.memberPrice + extraPrice).toFixed(2)) : undefined;
      if (idx > -1) {
        cart[idx] = { ...cart[idx], quantity: cart[idx].quantity + quantity };
      } else {
        cart.push({
          cartId,
          goodsId: goods.id,
          name: goods.name,
          image: goods.image,
          price: unitPrice,
          memberPrice: unitMemberPrice,
          quantity,
          specText,
          specKey,
          requiresBooking: Boolean(goods.requiresBooking),
        });
      }
      commit({ cart });
    },

    updateCartQty: (cartId, delta) => {
      const cart = get()
        .cart.map((c) => (c.cartId === cartId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0);
      commit({ cart });
    },

    clearCart: () => commit({ cart: [] }),

    createOrder: (payload) => {
      const state = get();
      const lines = payload.customItems && payload.customItems.length > 0 ? payload.customItems : state.cart;
      if (lines.length === 0) {
        return { ok: false, message: '请先选择商品' };
      }
      const store = state.stores.find((s) => s.id === state.currentStoreId) || state.stores[0];
      const grade = state.grades.find((g) => g.level === state.member.gradeLevel) || state.grades[0];
      const goodsAmount = Number(
        lines.reduce((sum, it) => sum + (it.memberPrice || it.price) * it.quantity, 0).toFixed(2),
      );
      const deliveryFee = payload.mode === 'delivery' ? store.deliveryFee : 0;

      let couponDiscount = 0;
      let usedCoupon: UserCoupon | undefined;
      if (payload.couponId) {
        usedCoupon = state.userCoupons.find((c) => c.id === payload.couponId && c.status === 'unused');
        if (usedCoupon && goodsAmount >= usedCoupon.minSpend) {
          couponDiscount = Math.min(usedCoupon.amount, goodsAmount);
        }
      }

      const memberDiscount =
        grade.discount < 1 ? Number((goodsAmount * (1 - grade.discount) * 0.5).toFixed(2)) : 0;

      let pointsDiscount = 0;
      let pointsSpent = 0;
      if (payload.usePoints && state.member.points >= 100) {
        const maxDeduct = Math.min(Math.floor(state.member.points / 100) * 1, Math.floor(goodsAmount * 0.2));
        pointsDiscount = maxDeduct;
        pointsSpent = maxDeduct * 100;
      }

      const payAmount = Math.max(
        0.01,
        Number((goodsAmount + deliveryFee - couponDiscount - memberDiscount - pointsDiscount).toFixed(2)),
      );

      if (payload.payMethod === 'balance' && !payload.isCashierOrder && state.member.balance < payAmount) {
        return { ok: false, message: '会员余额不足，请先充值或切换微信支付' };
      }
      if (payload.payMethod === 'balance' && payload.isCashierOrder && state.member.balance < payAmount) {
        return { ok: false, message: '当前选中会员余额不足' };
      }

      const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
      const seq = String(state.orders.length + 1).padStart(3, '0');
      const orderNo = `KFS${dayjs().format('YYYYMMDDHHmm')}${seq}`;
      const pickupCode = `${payload.mode === 'dinein' ? 'A' : payload.mode === 'pickup' ? 'Z' : 'W'}${String(
        100 + state.orders.length + 1,
      )}`;

      const order: OrderItem = {
        id: `ord-${Date.now()}`,
        orderNo,
        pickupCode,
        storeId: store.id,
        storeName: store.name,
        mode: payload.mode,
        tableCode: payload.mode === 'dinein' ? payload.tableCode || state.tableCode : undefined,
        peopleCount: payload.mode === 'dinein' ? payload.peopleCount || state.peopleCount : undefined,
        address: payload.mode === 'delivery' ? payload.address : undefined,
        items: lines.map((it) => ({
          goodsId: it.goodsId,
          name: it.name,
          image: it.image,
          price: it.memberPrice || it.price,
          quantity: it.quantity,
          specText: it.specText,
        })),
        goodsAmount,
        deliveryFee,
        couponDiscount,
        pointsDiscount,
        memberDiscount,
        payAmount,
        payMethod: payload.payMethod,
        status: 'making',
        kdsStatus: 'waiting',
        riderStatus: payload.mode === 'delivery' ? 'pool' : undefined,
        verifyCode: String(Math.floor(100000 + Math.random() * 900000)),
        isVerified: false,
        isCashierOrder: payload.isCashierOrder,
        customerName: payload.customerName || state.member.name,
        customerPhone: payload.customerPhone || state.member.phone,
        bookingTime: payload.bookingTime || undefined,
        remark: payload.remark || '',
        createdAt: now,
        paidAt: now,
      };

      const newTickets = buildPrintTicketsForOrder(order, state.printers);

      // 扣减商品库存与原料库存
      const nextIngredients = state.ingredients.map((ing) => ({ ...ing }));
      const nextGoods = state.goods.map((g) => {
        const boughtQty = lines.filter((l) => l.goodsId === g.id).reduce((s, l) => s + l.quantity, 0);
        if (boughtQty <= 0) return g;
        if (g.ingredients) {
          g.ingredients.forEach((rec) => {
            const target = nextIngredients.find((ing) => ing.id === rec.ingredientId);
            if (target) {
              target.stock = Math.max(0, target.stock - rec.qty * boughtQty);
            }
          });
        }
        return { ...g, stock: Math.max(0, g.stock - boughtQty), sales: g.sales + boughtQty };
      });

      // 更新卡券状态（支持计次卡扣次）
      const nextCoupons = state.userCoupons.map((c) => {
        if (!usedCoupon || c.id !== usedCoupon.id) return c;
        if (c.kind === 'timer' && typeof c.remainTimes === 'number') {
          const left = c.remainTimes - 1;
          return {
            ...c,
            remainTimes: left,
            subtitle: `剩余 ${left}/${c.totalTimes || 5} 次`,
            status: left <= 0 ? ('used' as const) : ('unused' as const),
          };
        }
        return { ...c, status: 'used' as const };
      });

      const earnedPoints = Math.max(5, Math.round(payAmount * grade.pointRate));
      const nextBalance =
        payload.payMethod === 'balance' ? Number((state.member.balance - payAmount).toFixed(2)) : state.member.balance;
      const nextPoints = state.member.points - pointsSpent + earnedPoints;
      const nextGrowth = state.member.growth + Math.round(payAmount);
      const nextGrade =
        [...state.grades].reverse().find((g) => nextGrowth >= g.minPoints)?.level || state.member.gradeLevel;

      const nextBalanceLogs =
        payload.payMethod === 'balance'
          ? [
              { id: `bl-${Date.now()}`, title: `点餐消费 ${orderNo}`, amount: -payAmount, type: 'consume' as const, createdAt: now },
              ...state.balanceLogs,
            ]
          : state.balanceLogs;

      const nextPointLogs = [
        { id: `pl-${Date.now()}`, title: `消费赠积分 ${orderNo}`, points: earnedPoints, createdAt: now },
        ...(pointsSpent > 0
          ? [{ id: `pl-use-${Date.now()}`, title: `下单抵扣 ${orderNo}`, points: -pointsSpent, createdAt: now }]
          : []),
        ...state.pointLogs,
      ];

      const nextMsg: MessageItem = {
        id: `msg-${Date.now()}`,
        title: `出单成功 · 取餐号 ${pickupCode}`,
        content: `订单 ${orderNo} 已完成支付 ¥${payAmount.toFixed(2)}，已自动发送 ${newTickets.length} 份打印任务。`,
        category: '订单通知',
        read: false,
        createdAt: now,
      };

      commit({
        cart: payload.customItems ? state.cart : [],
        orders: [order, ...state.orders],
        printTickets: [...newTickets, ...state.printTickets],
        goods: nextGoods,
        ingredients: nextIngredients,
        userCoupons: nextCoupons,
        member: {
          ...state.member,
          balance: nextBalance,
          points: nextPoints,
          growth: nextGrowth,
          gradeLevel: nextGrade,
        },
        balanceLogs: nextBalanceLogs,
        pointLogs: nextPointLogs,
        messages: [nextMsg, ...state.messages],
      });

      return { ok: true, message: '下单成功，已自动出单打印', order };
    },

    advanceKdsStatus: (orderId, nextStatus) => {
      const orders = get().orders.map((o) => {
        if (o.id !== orderId) return o;
        let orderStatus = o.status;
        if (nextStatus === 'making') orderStatus = 'making';
        if (nextStatus === 'ready') orderStatus = 'ready';
        if (nextStatus === 'served') orderStatus = o.mode === 'delivery' ? 'delivering' : 'completed';
        return { ...o, kdsStatus: nextStatus, status: orderStatus };
      });
      commit({ orders });
    },

    cancelOrder: (orderId) => {
      const state = get();
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return;
      const refundBal = target.payMethod === 'balance' ? target.payAmount : 0;
      commit({
        orders: state.orders.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
        member: {
          ...state.member,
          balance: Number((state.member.balance + refundBal).toFixed(2)),
        },
        balanceLogs:
          refundBal > 0
            ? [
                {
                  id: `bl-ref-${Date.now()}`,
                  title: `取消订单退回 ${target.orderNo}`,
                  amount: refundBal,
                  type: 'refund',
                  createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
                },
                ...state.balanceLogs,
              ]
            : state.balanceLogs,
      });
    },

    completeOrder: (orderId) => {
      commit({
        orders: get().orders.map((o) =>
          o.id === orderId ? { ...o, status: 'completed', kdsStatus: 'served' } : o,
        ),
      });
    },

    verifyOrderByCode: (code) => {
      const clean = code.trim();
      const target = get().orders.find((o) => o.verifyCode === clean || o.orderNo === clean || o.pickupCode === clean);
      if (!target) return { ok: false, message: '未找到匹配的核销订单/取餐码' };
      if (target.isVerified) return { ok: false, message: '该订单已核销过，请勿重复核销' };
      commit({
        orders: get().orders.map((o) =>
          o.id === target.id ? { ...o, isVerified: true, status: 'completed', kdsStatus: 'served' } : o,
        ),
      });
      return { ok: true, message: `核销成功：${target.orderNo}（取餐号 ${target.pickupCode}）` };
    },

    submitOrderComment: (orderId, rating, content) => {
      const state = get();
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return;
      const now = dayjs().format('YYYY-MM-DD HH:mm');
      const firstGoodsId = target.items[0]?.goodsId;
      const goods = state.goods.map((g) => {
        if (g.id !== firstGoodsId) return g;
        return {
          ...g,
          comments: [
            {
              id: `c-${Date.now()}`,
              userName: state.member.name,
              avatar: state.member.avatar,
              rating,
              content,
              specText: target.items[0]?.specText || '标准',
              createdAt: now,
            },
            ...g.comments,
          ],
        };
      });
      commit({
        goods,
        orders: state.orders.map((o) => (o.id === orderId ? { ...o, commented: true } : o)),
      });
    },

    applyRefund: (orderId, reason) => {
      const state = get();
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: '订单不存在' };
      const item: RefundItem = {
        id: `rf-${Date.now()}`,
        orderNo: target.orderNo,
        amount: target.payAmount,
        reason,
        status: 'pending',
        createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      };
      commit({
        refunds: [item, ...state.refunds],
        orders: state.orders.map((o) => (o.id === orderId ? { ...o, status: 'refunding' } : o)),
      });
      return { ok: true, message: '售后申请已提交，等待商家审核' };
    },

    auditRefund: (refundId, approve, note = '') => {
      const state = get();
      const rf = state.refunds.find((r) => r.id === refundId);
      if (!rf) return;
      const nextRefunds = state.refunds.map((r) =>
        r.id === refundId ? { ...r, status: approve ? ('approved' as const) : ('rejected' as const), auditNote: note } : r,
      );
      const nextOrders = state.orders.map((o) =>
        o.orderNo === rf.orderNo ? { ...o, status: approve ? ('refunded' as const) : ('completed' as const) } : o,
      );
      const nextBalance = approve ? Number((state.member.balance + rf.amount).toFixed(2)) : state.member.balance;
      const nextLogs = approve
        ? [
            {
              id: `bl-rf-${Date.now()}`,
              title: `售后退款到账 ${rf.orderNo}`,
              amount: rf.amount,
              type: 'refund' as const,
              createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
            },
            ...state.balanceLogs,
          ]
        : state.balanceLogs;
      commit({ refunds: nextRefunds, orders: nextOrders, member: { ...state.member, balance: nextBalance }, balanceLogs: nextLogs });
    },

    reprintOrder: (orderId) => {
      const state = get();
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return [];
      const tickets = buildPrintTicketsForOrder(order, state.printers);
      commit({ printTickets: [...tickets, ...state.printTickets] });
      return tickets;
    },

    togglePrinterOnline: (printerId) => {
      commit({
        printers: get().printers.map((p) => (p.id === printerId ? { ...p, online: !p.online } : p)),
      });
    },

    togglePrinterAutoPrint: (printerId) => {
      commit({
        printers: get().printers.map((p) => (p.id === printerId ? { ...p, autoPrint: !p.autoPrint } : p)),
      });
    },

    testPrint: (printerId) => {
      const state = get();
      const p = state.printers.find((x) => x.id === printerId);
      if (!p) return null;
      const store = state.stores.find((s) => s.id === state.currentStoreId) || state.stores[0];
      const ticket: PrintTicket = {
        id: `t-test-${Date.now()}`,
        orderNo: 'TEST-PRINT-OK',
        type: p.role,
        printerName: p.name,
        storeName: store.name,
        tableCode: 'TEST',
        pickupCode: 'T001',
        modeLabel: '云打印连通性测试',
        itemsSummary: ['咖飞狮生椰冰拿铁(测试) ×1  ¥22.00'],
        totalAmount: 22,
        payLabel: '测试出单',
        remark: '设备在线，走纸与切刀正常',
        printedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        status: 'success',
      };
      commit({ printTickets: [ticket, ...state.printTickets] });
      return ticket;
    },

    claimOpenGift: () => {
      const state = get();
      if (state.member.openGiftClaimed) {
        return { ok: false, message: '您已领取过新客开卡礼' };
      }
      const giftCoupon: UserCoupon = {
        id: `uc-gift-${Date.now()}`,
        templateId: 2,
        kind: 'coupon',
        title: '开卡礼 · 满20减10咖啡券',
        subtitle: '新会员专属开卡权益',
        amount: 10,
        minSpend: 20,
        code: `KFS-NEW-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'unused',
        expireAt: dayjs().add(15, 'day').format('YYYY-MM-DD'),
        receivedAt: dayjs().format('YYYY-MM-DD'),
      };
      commit({
        member: {
          ...state.member,
          openGiftClaimed: true,
          points: state.member.points + 100,
          growth: state.member.growth + 100,
        },
        userCoupons: [giftCoupon, ...state.userCoupons],
        pointLogs: [
          { id: `pl-gift-${Date.now()}`, title: '领取开卡礼赠积分', points: 100, createdAt: dayjs().format('YYYY-MM-DD HH:mm') },
          ...state.pointLogs,
        ],
      });
      return { ok: true, message: '领取成功！已发放 10元无门槛券 + 100积分' };
    },

    dailySign: () => {
      const state = get();
      const today = dayjs().format('YYYY-MM-DD');
      if (state.member.lastSignDate === today) {
        return { ok: false, points: 0, message: '今日已签到，明天再来吧' };
      }
      const streak = state.member.signStreak + 1;
      const pts = 15 + Math.min(streak * 5, 35);
      commit({
        member: {
          ...state.member,
          lastSignDate: today,
          signStreak: streak,
          points: state.member.points + pts,
        },
        pointLogs: [
          { id: `pl-sign-${Date.now()}`, title: `每日签到 (连签${streak}天)`, points: pts, createdAt: dayjs().format('YYYY-MM-DD HH:mm') },
          ...state.pointLogs,
        ],
      });
      return { ok: true, points: pts, message: `签到成功！获得 ${pts} 积分` };
    },

    spinLottery: () => {
      const state = get();
      if (state.member.points < 20) {
        return { ok: false, prizeText: '积分不足20', pointsDelta: 0 };
      }
      const prizes = [
        { text: '50 积分奖励', points: 50, couponAmt: 0 },
        { text: '满25减8 咖啡券', points: 0, couponAmt: 8 },
        { text: '20 积分回血', points: 20, couponAmt: 0 },
        { text: '100 狮王幸运积分', points: 100, couponAmt: 0 },
        { text: '满30减12 惊喜券', points: 0, couponAmt: 12 },
      ];
      const pick = prizes[Math.floor(Math.random() * prizes.length)];
      const nextCoupons = [...state.userCoupons];
      if (pick.couponAmt > 0) {
        nextCoupons.unshift({
          id: `uc-lot-${Date.now()}`,
          templateId: 1,
          kind: 'coupon',
          title: `抽奖专享 · 满25减${pick.couponAmt}`,
          subtitle: '幸运大转盘中奖礼券',
          amount: pick.couponAmt,
          minSpend: 25,
          code: `KFS-LOT-${Math.floor(1000 + Math.random() * 9000)}`,
          status: 'unused',
          expireAt: dayjs().add(7, 'day').format('YYYY-MM-DD'),
          receivedAt: dayjs().format('YYYY-MM-DD'),
        });
      }
      const delta = pick.points - 20;
      commit({
        member: { ...state.member, points: state.member.points + delta },
        userCoupons: nextCoupons,
        pointLogs: [
          { id: `pl-lot-${Date.now()}`, title: `积分抽奖 (${pick.text})`, points: delta, createdAt: dayjs().format('YYYY-MM-DD HH:mm') },
          ...state.pointLogs,
        ],
      });
      return { ok: true, prizeText: pick.text, pointsDelta: delta };
    },

    rechargeBalance: (amount, bonus) => {
      const state = get();
      const total = amount + bonus;
      const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
      commit({
        member: {
          ...state.member,
          balance: Number((state.member.balance + total).toFixed(2)),
          growth: state.member.growth + amount,
        },
        balanceLogs: [
          { id: `bl-rcg-${Date.now()}`, title: `充值 ¥${amount} 赠送 ¥${bonus}`, amount: total, type: 'recharge', createdAt: now },
          ...state.balanceLogs,
        ],
        messages: [
          {
            id: `msg-rcg-${Date.now()}`,
            title: `余额充值到账 +¥${total}`,
            content: `您已成功充值 ¥${amount}（含赠金 ¥${bonus}），当前余额 ¥${(state.member.balance + total).toFixed(2)}。`,
            category: '资产变动',
            read: false,
            createdAt: now,
          },
          ...state.messages,
        ],
      });
    },

    setPayPassword: (pwd) => {
      commit({ member: { ...get().member, hasPayPassword: true, payPassword: pwd } });
    },

    updateMemberProfile: (name, phone) => {
      commit({ member: { ...get().member, name, phone } });
    },

    transferPoints: (toPhone, amount) => {
      const state = get();
      if (!/^1\d{10}$/.test(toPhone)) return { ok: false, message: '请输入正确的11位受赠手机号' };
      if (amount <= 0 || amount > state.member.points) return { ok: false, message: '转赠积分数量无效或超出余额' };
      commit({
        member: { ...state.member, points: state.member.points - amount },
        pointLogs: [
          { id: `pl-tr-${Date.now()}`, title: `积分转赠给 ${toPhone}`, points: -amount, createdAt: dayjs().format('YYYY-MM-DD HH:mm') },
          ...state.pointLogs,
        ],
      });
      return { ok: true, message: `已成功向 ${toPhone} 转赠 ${amount} 积分` };
    },

    exchangePointGoods: (goodsId) => {
      const state = get();
      const item = state.pointGoods.find((g) => g.id === goodsId);
      if (!item) return { ok: false, message: '兑换商品不存在' };
      if (state.member.points < item.pointsCost) return { ok: false, message: '当前积分不足' };
      const newCoupon: UserCoupon = {
        id: `uc-pg-${Date.now()}`,
        templateId: 1,
        kind: 'coupon',
        title: `积分兑换 · ${item.name}`,
        subtitle: '凭核销码至门店兑换',
        amount: 22,
        minSpend: 0,
        code: `KFS-PTS-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'unused',
        expireAt: dayjs().add(30, 'day').format('YYYY-MM-DD'),
        receivedAt: dayjs().format('YYYY-MM-DD'),
      };
      commit({
        member: { ...state.member, points: state.member.points - item.pointsCost },
        pointGoods: state.pointGoods.map((g) => (g.id === goodsId ? { ...g, stock: Math.max(0, g.stock - 1) } : g)),
        userCoupons: [newCoupon, ...state.userCoupons],
        pointLogs: [
          { id: `pl-ex-${Date.now()}`, title: `兑换 ${item.name}`, points: -item.pointsCost, createdAt: dayjs().format('YYYY-MM-DD HH:mm') },
          ...state.pointLogs,
        ],
      });
      return { ok: true, message: '兑换成功！兑换券已放入「我的卡券」' };
    },

    receiveOrBuyCoupon: (templateId) => {
      const state = get();
      const tpl = state.couponTemplates.find((t) => t.id === templateId);
      if (!tpl) return { ok: false, message: '卡券不存在' };
      if (tpl.price > 0 && state.member.balance < tpl.price) {
        return { ok: false, message: `余额不足 ¥${tpl.price}，请先充值` };
      }
      const nextBalance = tpl.price > 0 ? Number((state.member.balance - tpl.price).toFixed(2)) : state.member.balance;
      const newCard: UserCoupon = {
        id: `uc-${Date.now()}`,
        templateId: tpl.id,
        kind: tpl.kind,
        title: tpl.title,
        subtitle: tpl.kind === 'timer' ? `剩余 ${tpl.totalTimes}/${tpl.totalTimes} 次` : tpl.subtitle,
        amount: tpl.amount,
        minSpend: tpl.minSpend,
        remainTimes: tpl.totalTimes,
        totalTimes: tpl.totalTimes,
        code: `KFS-${tpl.kind.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'unused',
        expireAt: dayjs().add(tpl.expireDays, 'day').format('YYYY-MM-DD'),
        receivedAt: dayjs().format('YYYY-MM-DD'),
      };
      commit({
        member: { ...state.member, balance: nextBalance },
        userCoupons: [newCard, ...state.userCoupons],
        couponTemplates: state.couponTemplates.map((t) =>
          t.id === templateId ? { ...t, receivedCount: t.receivedCount + 1 } : t,
        ),
        balanceLogs:
          tpl.price > 0
            ? [
                { id: `bl-buy-${Date.now()}`, title: `购买 ${tpl.title}`, amount: -tpl.price, type: 'consume', createdAt: dayjs().format('YYYY-MM-DD HH:mm') },
                ...state.balanceLogs,
              ]
            : state.balanceLogs,
      });
      return { ok: true, message: tpl.price > 0 ? '购买成功，已加入我的卡券' : '领取成功！' };
    },

    redeemCouponCode: (code) => {
      const clean = code.trim().toUpperCase();
      if (!clean) return { ok: false, message: '请输入兑换码' };
      const newCard: UserCoupon = {
        id: `uc-rdm-${Date.now()}`,
        templateId: 1,
        kind: 'coupon',
        title: `兑换券 · ${clean}`,
        subtitle: '满30减12 兑换码专属礼券',
        amount: 12,
        minSpend: 30,
        code: `KFS-RDM-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'unused',
        expireAt: dayjs().add(30, 'day').format('YYYY-MM-DD'),
        receivedAt: dayjs().format('YYYY-MM-DD'),
      };
      commit({ userCoupons: [newCard, ...get().userCoupons] });
      return { ok: true, message: '兑换成功，礼券已发放至您的卡包' };
    },

    giftCoupon: (couponId, toPhone) => {
      if (!/^1\d{10}$/.test(toPhone)) return { ok: false, message: '请输入正确的11位好友手机号' };
      commit({
        userCoupons: get().userCoupons.map((c) =>
          c.id === couponId ? { ...c, status: 'gifted', giftedTo: toPhone } : c,
        ),
      });
      return { ok: true, message: `已转赠给好友 ${toPhone}，短信通知已发送` };
    },

    verifyCouponByCode: (code) => {
      const clean = code.trim().toUpperCase();
      const target = get().userCoupons.find((c) => c.code.toUpperCase() === clean);
      if (!target) return { ok: false, message: '未找到该卡券核销码' };
      if (target.status !== 'unused') return { ok: false, message: '该卡券已使用或已转赠' };
      const next = get().userCoupons.map((c) => {
        if (c.id !== target.id) return c;
        if (c.kind === 'timer' && typeof c.remainTimes === 'number') {
          const left = c.remainTimes - 1;
          return {
            ...c,
            remainTimes: left,
            subtitle: `剩余 ${left}/${c.totalTimes} 次`,
            status: left <= 0 ? ('used' as const) : ('unused' as const),
          };
        }
        return { ...c, status: 'used' as const };
      });
      commit({ userCoupons: next });
      return { ok: true, message: `核销成功：${target.title}` };
    },

    saveAddress: (addr) => {
      const list = [...get().addresses].map((a) => (addr.isDefault ? { ...a, isDefault: false } : a));
      if (addr.id) {
        commit({ addresses: list.map((a) => (a.id === addr.id ? { ...addr, id: addr.id } : a)) });
      } else {
        commit({ addresses: [{ ...addr, id: `addr-${Date.now()}` }, ...list] });
      }
    },

    deleteAddress: (id) => commit({ addresses: get().addresses.filter((a) => a.id !== id) }),

    withdrawCommission: (amount) => {
      const state = get();
      const cc = state.commissionConfig || SEED_COMMISSION_CONFIG;
      if (!cc.enabled) {
        return { ok: false, message: '当前暂未开放佣金提现' };
      }
      if (amount < cc.minWithdraw) {
        return { ok: false, message: `最低提现金额为 ¥${cc.minWithdraw}` };
      }
      if (amount <= 0 || amount > state.member.commissionBalance) {
        return { ok: false, message: '提现金额无效或超出可提现余额' };
      }
      commit({
        member: {
          ...state.member,
          commissionBalance: Number((state.member.commissionBalance - amount).toFixed(2)),
          balance: Number((state.member.balance + amount).toFixed(2)),
        },
        balanceLogs: [
          {
            id: `bl-wd-${Date.now()}`,
            title: '分销佣金提现至储值余额',
            amount,
            type: 'gift',
            createdAt: dayjs().format('YYYY-MM-DD HH:mm'),
          },
          ...state.balanceLogs,
        ],
      });
      return { ok: true, message: `¥${amount.toFixed(2)} 已提现至会员储值余额` };
    },

    createBooking: (data) => {
      const rec: BookRecord = {
        ...data,
        id: `bk-${Date.now()}`,
        status: 'confirmed',
        createdAt: dayjs().format('YYYY-MM-DD HH:mm'),
      };
      commit({ bookRecords: [rec, ...get().bookRecords] });
      return rec;
    },

    cancelBooking: (id) => {
      commit({
        bookRecords: get().bookRecords.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)),
      });
    },

    purchaseIngredient: (ingredientId, qty) => {
      const state = get();
      const target = state.ingredients.find((i) => i.id === ingredientId);
      if (!target || qty <= 0) return;
      const po: PurchaseRecord = {
        id: `po-${Date.now()}`,
        ingredientId,
        ingredientName: target.name,
        qty,
        unit: target.unit,
        totalCost: Number((qty * target.unitCost).toFixed(2)),
        operator: '王店长',
        createdAt: dayjs().format('YYYY-MM-DD HH:mm'),
      };
      commit({
        ingredients: state.ingredients.map((i) => (i.id === ingredientId ? { ...i, stock: i.stock + qty } : i)),
        purchases: [po, ...state.purchases],
      });
    },

    toggleGoodsStatus: (goodsId) => {
      commit({
        goods: get().goods.map((g) => (g.id === goodsId ? { ...g, status: g.status === 'on' ? 'off' : 'on' } : g)),
      });
    },

    updateGoodsQuick: (goodsId, price, stock) => {
      commit({
        goods: get().goods.map((g) => (g.id === goodsId ? { ...g, price, stock } : g)),
      });
    },

    addNewGoods: ({ name, categoryId, price, stock, salePoint }) => {
      const state = get();
      const item: GoodsItem = {
        id: Date.now(),
        categoryId,
        name,
        salePoint: salePoint || '门店现制上新',
        description: salePoint || '咖飞狮门店现制饮品/甜点',
        image: state.goods[0]?.image || '',
        price,
        memberPrice: Number((price * 0.88).toFixed(1)),
        stock,
        sales: 0,
        isSingleSpec: true,
        status: 'on',
        comments: [],
      };
      commit({ goods: [item, ...state.goods] });
    },

    toggleStaffStatus: (staffId) => {
      commit({
        staff: get().staff.map((s) => (s.id === staffId ? { ...s, enabled: !s.enabled } : s)),
      });
    },

    addStaff: (name, phone, role) => {
      const store = get().stores.find((s) => s.id === get().currentStoreId) || get().stores[0];
      commit({
        staff: [
          { id: `st-${Date.now()}`, name, phone, role, storeName: store.name, enabled: true },
          ...get().staff,
        ],
      });
    },

    markAllMessagesRead: () => {
      commit({ messages: get().messages.map((m) => ({ ...m, read: true })) });
    },

    riderGrabOrder: (orderId) => {
      commit({
        orders: get().orders.map((o) =>
          o.id === orderId ? { ...o, riderStatus: 'pickup', riderName: '赵飞驰' } : o,
        ),
      });
    },

    riderPickupOrder: (orderId) => {
      commit({
        orders: get().orders.map((o) =>
          o.id === orderId ? { ...o, riderStatus: 'delivering', status: 'delivering' } : o,
        ),
      });
    },

    riderCompleteOrder: (orderId) => {
      commit({
        orders: get().orders.map((o) =>
          o.id === orderId ? { ...o, riderStatus: 'done', status: 'completed', kdsStatus: 'served' } : o,
        ),
      });
    },

    wxLogin: async () => {
      if (!APP_CONFIG.apiUrl) return null;
      try {
        const loginRes = await Taro.login();
        if (!loginRes?.code) return null;
        const res = await Taro.request<{ code: number; data?: { openid?: string } }>({
          url: `${APP_CONFIG.apiUrl}/api/wx/login`,
          method: 'POST',
          data: { code: loginRes.code },
          timeout: 3000,
        });
        const openid = res.data?.data?.openid || null;
        if (openid) {
          Taro.setStorageSync('kfs_wx_openid', openid);
        }
        return openid;
      } catch {
        return null;
      }
    },

    syncFromServer: async () => {
      if (!APP_CONFIG.apiUrl) return;
      try {
        const res = await Taro.request<{ code: number; data: Partial<PersistedData> }>({
          url: `${APP_CONFIG.apiUrl}/api/bootstrap`,
          method: 'GET',
          timeout: 3000,
        });
        if (res.data?.code === 200 && res.data.data) {
          const remote = res.data.data;
          const current = get();
          const mergedGoods = Array.isArray(remote.goods)
            ? remote.goods.map((g) => {
                const localSeed = SEED_GOODS.find((sg) => sg.id === g.id);
                const resolvedPourOver = g.isPourOver !== undefined ? g.isPourOver : localSeed?.isPourOver;
                const resolvedSpecs =
                  Array.isArray(g.specGroups) && (g.specGroups.length > 0 || !resolvedPourOver || !localSeed?.specGroups?.length)
                    ? g.specGroups
                    : localSeed?.specGroups;
                return {
                  ...g,
                  image: mapPhotoUrl(g.image),
                  detailImages: Array.isArray(g.detailImages)
                    ? g.detailImages.map((di) => mapPhotoUrl(di))
                    : [mapPhotoUrl(g.image)],
                  specGroups: resolvedSpecs,
                  toppingConfig: g.toppingConfig !== undefined ? g.toppingConfig : localSeed?.toppingConfig,
                  isPourOver: resolvedPourOver,
                  pourOverInfo: g.pourOverInfo !== undefined ? g.pourOverInfo : localSeed?.pourOverInfo,
                  requiresBooking: g.requiresBooking !== undefined ? g.requiresBooking : localSeed?.requiresBooking,
                  bookingAdvanceText: g.bookingAdvanceText !== undefined ? g.bookingAdvanceText : localSeed?.bookingAdvanceText,
                  bookingSlots: Array.isArray(g.bookingSlots) && g.bookingSlots.length ? g.bookingSlots : localSeed?.bookingSlots,
                  comments: g.comments || localSeed?.comments || [],
                };
              })
            : current.goods;
          const mergedOrders = Array.isArray(remote.orders)
            ? remote.orders.map((o) => ({
                ...o,
                items: (o.items || []).map((it) => ({ ...it, image: mapPhotoUrl(it.image) })),
              }))
            : current.orders;
          const mergedMember = remote.member
            ? { ...current.member, ...remote.member, avatar: mapPhotoUrl(remote.member.avatar) }
            : current.member;
          const mergedBanners = Array.isArray(remote.banners)
            ? remote.banners.map((b) => ({ ...b, image: mapPhotoUrl(b.image) }))
            : current.banners;
          const nextUi = remote.uiConfig
            ? {
                ...SEED_UI_CONFIG,
                ...remote.uiConfig,
                logoUrl: remote.uiConfig.logoUrl ? mapPhotoUrl(remote.uiConfig.logoUrl) : BRAND_LOGO,
              }
            : current.uiConfig;
          if (Array.isArray(nextUi.quickNavItems)) {
            nextUi.quickNavItems = nextUi.quickNavItems.filter((q) => !String(q.url || '').startsWith('/merchantPages'));
          }
          const nextPartial: Partial<CateringState> = {
            uiConfig: nextUi,
            commissionConfig: remote.commissionConfig
              ? { ...SEED_COMMISSION_CONFIG, ...remote.commissionConfig }
              : current.commissionConfig,
            banners: mergedBanners,
            stores: remote.stores || current.stores,
            categories: remote.categories || current.categories,
            goods: mergedGoods,
            member: mergedMember,
            couponTemplates: remote.couponTemplates || current.couponTemplates,
            userCoupons: remote.userCoupons || current.userCoupons,
            orders: mergedOrders,
            refunds: remote.refunds || current.refunds,
            printers: remote.printers || current.printers,
            printTickets: remote.printTickets || current.printTickets,
            balanceLogs: remote.balanceLogs || current.balanceLogs,
            pointLogs: remote.pointLogs || current.pointLogs,
            commissionOrders: remote.commissionOrders || current.commissionOrders,
            bookRecords: remote.bookRecords || current.bookRecords,
            ingredients: remote.ingredients || current.ingredients,
            purchases: remote.purchases || current.purchases,
            staff: remote.staff || current.staff,
          };
          set(nextPartial);
          try {
            Taro.setStorageSync(STORAGE_KEY, pickPersist(get()));
          } catch {
            // ignore
          }
        }
      } catch {
        // 离线静默使用本地演示数据
      }
    },

    resetDemoData: () => {
      try {
        Taro.removeStorageSync(STORAGE_KEY);
      } catch {
        // ignore
      }
      set({
        uiConfig: SEED_UI_CONFIG,
        commissionConfig: SEED_COMMISSION_CONFIG,
        banners: SEED_BANNERS,
        currentStoreId: 1,
        orderMode: 'dinein',
        tableCode: 'A01',
        peopleCount: 2,
        stores: SEED_STORES,
        categories: SEED_CATEGORIES,
        goods: SEED_GOODS,
        cart: [],
        member: SEED_MEMBER,
        addresses: SEED_ADDRESSES,
        couponTemplates: SEED_COUPON_TEMPLATES,
        userCoupons: SEED_USER_COUPONS,
        orders: SEED_ORDERS,
        refunds: SEED_REFUNDS,
        printers: SEED_PRINTERS,
        printTickets: SEED_TICKETS,
        balanceLogs: SEED_BALANCE_LOGS,
        pointLogs: SEED_POINT_LOGS,
        pointGoods: SEED_POINT_GOODS,
        commissionOrders: SEED_COMMISSION_ORDERS,
        bookProjects: SEED_BOOK_PROJECTS,
        bookRecords: SEED_BOOK_RECORDS,
        ingredients: SEED_INGREDIENTS,
        purchases: SEED_PURCHASES,
        staff: SEED_STAFF,
        messages: SEED_MESSAGES,
      });
    },
  };
});
