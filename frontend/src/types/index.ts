export type HomeSectionKey = 'banner' | 'notice' | 'member' | 'scan' | 'modes' | 'quickNav' | 'featured' | 'articles';

export interface QuickNavItem {
  id: string;
  icon: string;
  label: string;
  url: string;
  enabled: boolean;
}

export interface UiConfig {
  navTitle: string;
  brandName: string;
  slogan: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  pageBgColor: string;
  cardBgColor: string;
  textPrimaryColor: string;
  priceColor: string;
  navBgColor: string;
  navTextStyle: 'white' | 'black';
  tabBgColor: string;
  tabColor: string;
  tabSelectedColor: string;
  tabLabels: {
    index: string;
    category: string;
    order: string;
    user: string;
  };
  cardRadius: number; // rpx: 8 | 16 | 24
  buttonShape: 'pill' | 'rounded' | 'square';
  fontScale: 'compact' | 'standard' | 'large';
  cardShadow: boolean;
  logoShape: 'circle' | 'rounded';
  headerStyle: 'banner' | 'minimal' | 'card';
  showStoreSelector: boolean;
  showNoticeBar: boolean;
  noticeText: string;
  scanTitle: string;
  scanDesc: string;
  modeLabels: {
    dineinTitle: string;
    dineinSub: string;
    pickupTitle: string;
    pickupSub: string;
    deliveryTitle: string;
    deliverySub: string;
  };
  quickNavCols: 4 | 5;
  quickNavItems: QuickNavItem[];
  featuredTitle: string;
  featuredMoreText: string;
  featuredCount: number;
  featuredColumns: 1 | 2;
  articlesTitle: string;
  homeLayout: 'classic' | 'compact' | 'editorial';
  homeSections: HomeSectionKey[];
  showBanner: boolean;
  showMemberCard: boolean;
  showScanEntry: boolean;
  showModeGrid: boolean;
  showQuickNav: boolean;
  showFeatured: boolean;
  showArticles: boolean;
  categoryLayout: 'left-right' | 'top-tabs';
  goodsCardStyle: 'list' | 'grid';
  showGoodsStock: boolean;
  showMemberPriceTag: boolean;
  orderDefaultTab: 'all' | 'making' | 'ready';
  orderShowReceiptBtn: boolean;
  userHeaderStyle: 'dark-gold' | 'caramel' | 'minimal';
  userShowMsgBar: boolean;
}

export interface CommissionConfig {
  enabled: boolean;
  rate: number; // 返佣百分比，例如 8 表示 8%
  minWithdraw: number;
  ruleText: string;
}

export interface ApiConfig {
  brandName: string;
  brandEn: string;
  slogan: string;
  useMock: boolean;
  apiUrl: string;
  merchantNo: string;
}

export type OrderMode = 'dinein' | 'pickup' | 'delivery';
export type PayMethod = 'balance' | 'wxpay' | 'cash' | 'scan';
export type OrderStatus = 'pending_pay' | 'making' | 'ready' | 'delivering' | 'completed' | 'cancelled' | 'refunding' | 'refunded';
export type KdsStatus = 'waiting' | 'making' | 'ready' | 'served';
export type RiderStatus = 'pool' | 'pickup' | 'delivering' | 'done';

export interface TableItem {
  id: number;
  code: string;
  area: string;
  seats: number;
  status: 'free' | 'occupied';
}

export interface StoreItem {
  id: number;
  name: string;
  address: string;
  phone: string;
  hours: string;
  distance: string;
  isDefault?: boolean;
  isOpen: boolean;
  supportsDineIn: boolean;
  supportsPickup: boolean;
  supportsDelivery: boolean;
  deliveryFee: number;
  minDeliveryAmount: number;
  notice: string;
  tables: TableItem[];
}

export interface SpecOption {
  id: string;
  name: string;
  priceDelta: number;
}

export interface SpecGroup {
  id: string;
  name: string;
  selectType: 'single' | 'multiple';
  required: boolean;
  minSelect?: number;
  maxSelect?: number;
  options: SpecOption[];
}

export interface ToppingItem {
  id: string;
  name: string;
  priceDelta: number;
  enabled: boolean;
}

export interface ToppingConfig {
  enabled: boolean;
  title: string;
  selectType: 'single' | 'multiple';
  required: boolean;
  minSelect?: number;
  maxSelect?: number;
  items: ToppingItem[];
}

export interface GoodsComment {
  id: string;
  userName: string;
  avatar: string;
  rating: number;
  content: string;
  specText: string;
  createdAt: string;
}

export interface CategoryItem {
  id: number;
  name: string;
  icon: string;
  sort: number;
  enabled?: boolean;
}

export interface PourOverInfo {
  origin: string;
  roastLevel: string;
  flavorNotes: string;
  brewTemp: string;
  brewMethod: string;
  brewDuration?: string;
}

export interface GoodsItem {
  id: number;
  categoryId: number;
  name: string;
  salePoint: string;
  description: string;
  detailNotes?: string;
  detailImages?: string[];
  image: string;
  price: number;
  memberPrice?: number;
  linePrice?: number;
  stock: number;
  sales: number;
  isSingleSpec: boolean;
  isMemberExclusive?: boolean;
  isPourOver?: boolean;
  pourOverInfo?: PourOverInfo;
  requiresBooking?: boolean;
  bookingAdvanceText?: string;
  bookingSlots?: string[];
  status: 'on' | 'off';
  specGroups?: SpecGroup[];
  toppingConfig?: ToppingConfig;
  ingredients?: { ingredientId: number; qty: number }[];
  comments: GoodsComment[];
}

export interface CartItem {
  cartId: string;
  goodsId: number;
  name: string;
  image: string;
  price: number;
  memberPrice?: number;
  quantity: number;
  specText: string;
  specKey: string;
  requiresBooking?: boolean;
}

export interface AddressItem {
  id: string;
  name: string;
  phone: string;
  region: string;
  detail: string;
  isDefault: boolean;
}

export type CouponKind = 'coupon' | 'prestore' | 'timer';

export interface CouponTemplate {
  id: number;
  kind: CouponKind;
  title: string;
  subtitle: string;
  amount: number; // 优惠金额或储值面额
  minSpend: number; // 满减门槛
  discountRate?: number; // 如 0.85 表示 85 折
  totalTimes?: number; // 计次卡总次数
  price: number; // 0 为免费领，>0 为购买价
  expireDays: number;
  rules: string;
  receivedCount: number;
  totalStock: number;
}

export interface UserCoupon {
  id: string;
  templateId: number;
  kind: CouponKind;
  title: string;
  subtitle: string;
  amount: number;
  minSpend: number;
  discountRate?: number;
  remainTimes?: number;
  totalTimes?: number;
  balance?: number;
  code: string;
  status: 'unused' | 'used' | 'expired' | 'gifted';
  expireAt: string;
  receivedAt: string;
  giftedTo?: string;
}

export interface PrintTicket {
  id: string;
  orderNo: string;
  type: 'receipt' | 'label' | 'kds';
  printerName: string;
  storeName: string;
  tableCode?: string;
  pickupCode: string;
  modeLabel: string;
  itemsSummary: string[];
  totalAmount: number;
  payLabel: string;
  remark?: string;
  printedAt: string;
  status: 'success' | 'pending';
}

export interface PrinterItem {
  id: string;
  name: string;
  sn: string;
  role: 'receipt' | 'label' | 'kds';
  roleLabel: string;
  online: boolean;
  autoPrint: boolean;
  copies: number;
}

export interface OrderGoodsLine {
  goodsId: number;
  name: string;
  image: string;
  price: number;
  quantity: number;
  specText: string;
}

export interface OrderItem {
  id: string;
  orderNo: string;
  pickupCode: string;
  storeId: number;
  storeName: string;
  mode: OrderMode;
  tableCode?: string;
  peopleCount?: number;
  address?: AddressItem;
  items: OrderGoodsLine[];
  goodsAmount: number;
  deliveryFee: number;
  couponDiscount: number;
  pointsDiscount: number;
  memberDiscount: number;
  payAmount: number;
  payMethod: PayMethod;
  status: OrderStatus;
  kdsStatus: KdsStatus;
  riderStatus?: RiderStatus;
  riderName?: string;
  verifyCode: string;
  isVerified: boolean;
  isCashierOrder?: boolean;
  customerName: string;
  customerPhone: string;
  bookingTime?: string;
  remark: string;
  createdAt: string;
  paidAt?: string;
  commented?: boolean;
}

export interface RefundItem {
  id: string;
  orderNo: string;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  auditNote?: string;
}

export interface MemberGrade {
  level: number;
  name: string;
  minPoints: number;
  discount: number; // 1 = 无折扣, 0.95 = 95折
  pointRate: number; // 积分倍率
  benefits: string[];
}

export interface MemberProfile {
  id: number;
  memberNo: string;
  name: string;
  phone: string;
  avatar: string;
  balance: number;
  points: number;
  growth: number;
  gradeLevel: number;
  hasPayPassword: boolean;
  payPassword: string;
  openGiftClaimed: boolean;
  lastSignDate: string;
  signStreak: number;
  inviteCode: string;
  commissionBalance: number;
  totalCommission: number;
  memberCode: string;
}

export interface BalanceLog {
  id: string;
  title: string;
  amount: number;
  type: 'recharge' | 'consume' | 'refund' | 'gift';
  createdAt: string;
}

export interface PointLog {
  id: string;
  title: string;
  points: number;
  createdAt: string;
}

export interface PointGoodsItem {
  id: string;
  name: string;
  image: string;
  pointsCost: number;
  stock: number;
  desc: string;
}

export interface CommissionOrder {
  id: string;
  orderNo: string;
  friendName: string;
  orderAmount: number;
  commissionAmount: number;
  status: 'settled' | 'pending';
  createdAt: string;
}

export interface BookProject {
  id: number;
  title: string;
  subtitle: string;
  image: string;
  duration: string;
  price: number;
  slots: string[];
  desc: string;
}

export interface BookRecord {
  id: string;
  projectId: number;
  projectTitle: string;
  storeName: string;
  date: string;
  slot: string;
  people: number;
  contactName: string;
  contactPhone: string;
  remark: string;
  status: 'confirmed' | 'cancelled' | 'completed';
  createdAt: string;
}

export interface IngredientItem {
  id: number;
  name: string;
  unit: string;
  stock: number;
  minStock: number;
  unitCost: number;
  supplier: string;
}

export interface PurchaseRecord {
  id: string;
  ingredientId: number;
  ingredientName: string;
  qty: number;
  unit: string;
  totalCost: number;
  operator: string;
  createdAt: string;
}

export interface StaffItem {
  id: string;
  name: string;
  phone: string;
  role: '店长' | '收银员' | '咖啡师' | '核销员' | '骑手';
  storeName: string;
  enabled: boolean;
}

export interface ArticleItem {
  id: number;
  title: string;
  category: string;
  image: string;
  summary: string;
  content: string;
  views: number;
  createdAt: string;
}

export interface MessageItem {
  id: string;
  title: string;
  content: string;
  category: '订单通知' | '卡券提醒' | '资产变动' | '门店活动';
  read: boolean;
  createdAt: string;
}

export interface BannerItem {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  image: string;
  linkUrl: string;
}
