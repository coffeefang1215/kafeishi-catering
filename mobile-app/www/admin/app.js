let state = null;
let currentTab = 'dashboard';
let posCart = [];
let posPayMethod = 'scan';
let posTable = 'A01';
let posUseMember = true;
let editingGoods = null;

const NAVS = [
  { id: 'dashboard', icon: '📊', label: '经营数据总览' },
  { id: 'uidesign', icon: '🎨', label: '小程序页面装修' },
  { id: 'categories', icon: '📂', label: '菜单分类管理' },
  { id: 'goods', icon: '☕', label: '菜品与详情管理' },
  { id: 'cashier', icon: '🖥️', label: 'Web POS 收银台' },
  { id: 'kds', icon: '🔥', label: '厨房 KDS 看板' },
  { id: 'orders', icon: '🧾', label: '订单核销与售后' },
  { id: 'coupons', icon: '🎫', label: '卡券与储值营销' },
  { id: 'members', icon: '👑', label: '会员管理' },
  { id: 'printers', icon: '🖨️', label: '云打印与桌台' },
  { id: 'stock', icon: '📦', label: '食材采购与库存' },
  { id: 'marketing', icon: '🤝', label: '分销与预约管理' },
  { id: 'stores', icon: '🏪', label: '门店与员工管理' },
];

const PRESET_THEMES = [
  { name: '深烘黑金(默认)', primaryColor: '#2b1d14', accentColor: '#b56134', pageBgColor: '#f6f3ee' },
  { name: '焦糖工坊', primaryColor: '#5e321a', accentColor: '#c96f32', pageBgColor: '#faf4ec' },
  { name: '森林庄园', primaryColor: '#1e3328', accentColor: '#8d5b3e', pageBgColor: '#f3f6f3' },
  { name: '北欧极简白', primaryColor: '#1e1c1a', accentColor: '#c47e1d', pageBgColor: '#fafafa' },
];

const PRESET_GALLERY = [
  '/assets/photos/iced-latte.jpg',
  '/assets/photos/caramel-macchiato.jpg',
  '/assets/photos/iced-americano.jpg',
  '/assets/photos/cappuccino.jpg',
  '/assets/photos/matcha-latte.jpg',
  '/assets/photos/espresso.jpg',
  '/assets/photos/croissant.jpg',
  '/assets/photos/tiramisu.jpg',
  '/assets/photos/strawberry-cake.jpg',
  '/assets/photos/waffle.jpg',
  '/assets/photos/bean-geisha.jpg',
  '/assets/photos/bean-yirgacheffe.jpg',
];

function isNativeAppShell() {
  return Boolean(
    window.Capacitor?.isNativePlatform?.() ||
    location.protocol === 'capacitor:' ||
    location.protocol === 'file:' ||
    (location.hostname === 'localhost' && !location.port),
  );
}

function getServerBase() {
  if (!isNativeAppShell()) return '';
  const saved = (localStorage.getItem('kfs_server_url') || 'http://192.168.110.80:3880').trim();
  return saved.replace(/\/+$/, '');
}

function resUrl(u) {
  if (!u) return '/assets/logo.png';
  if (/^(https?:|data:|blob:)/i.test(u)) return u;
  const base = getServerBase();
  if (base && u.startsWith('/uploads/')) return `${base}${u}`;
  return u;
}

function getAdminToken() {
  return localStorage.getItem('kfs_admin_token') || '';
}

function setAdminToken(token) {
  if (token) localStorage.setItem('kfs_admin_token', token);
  else localStorage.removeItem('kfs_admin_token');
}

function handleUnauthorized(msg) {
  setAdminToken('');
  document.getElementById('app-shell')?.classList.add('hidden');
  document.getElementById('login-screen')?.classList.remove('hidden');
  toast(msg || '登录状态已过期，请重新登录');
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2400);
}

async function api(path, method = 'GET', body) {
  const url = `${getServerBase()}${path}`;
  const token = getAdminToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    if (res.status === 401 && path !== '/api/auth/login') {
      handleUnauthorized(data?.message);
    }
    return data;
  } catch (err) {
    toast('无法连接后台服务，请检查服务器地址或同一 WiFi');
    return { code: 500, message: err?.message || '网络连接失败' };
  }
}

function uploadFileInput(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await api('/api/upload', 'POST', { filename: file.name, dataUrl: reader.result });
      if (res.code === 200) resolve(res.data.url);
      else {
        toast(res.message || '图片上传失败');
        resolve(null);
      }
    };
    reader.readAsDataURL(file);
  });
}

function applyAdminBrandLogo() {
  const logo = resUrl(state?.uiConfig?.logoUrl || '/assets/logo.png');
  const sideLogo = document.querySelector('.brand-logo');
  const loginLogo = document.querySelector('.login-logo');
  const tkLogo = document.querySelector('.ticket-logo');
  if (sideLogo) sideLogo.src = logo;
  if (loginLogo) loginLogo.src = logo;
  if (tkLogo) tkLogo.src = logo;
}

async function loadState(silent = false) {
  const res = await api('/api/bootstrap');
  if (res.code === 200) {
    state = res.data;
    applyAdminBrandLogo();
    renderView();
    if (!silent) toast('已与后台数据库同步');
  }
}

function showTicket(t) {
  if (!t) return;
  applyAdminBrandLogo();
  document.getElementById('tk-brand').textContent = state?.uiConfig?.brandName || '咖飞狮 KAFEISHI';
  document.getElementById('tk-store').textContent = t.storeName || '';
  document.getElementById('tk-code').textContent = t.pickupCode || '';
  document.getElementById('tk-mode').textContent = t.modeLabel || '';
  document.getElementById('tk-items').innerHTML = (t.itemsSummary || []).map((l) => `<div>${l}</div>`).join('');
  document.getElementById('tk-remark').textContent = t.remark ? `备注：${t.remark}` : '';
  document.getElementById('tk-orderno').textContent = t.orderNo || '';
  document.getElementById('tk-pay').textContent = t.payLabel || '';
  document.getElementById('tk-total').textContent = `¥${Number(t.totalAmount || 0).toFixed(2)}`;
  document.getElementById('tk-printer').textContent = t.printerName || '';
  document.getElementById('tk-time').textContent = t.printedAt || '';
  document.getElementById('ticket-modal').classList.remove('hidden');
}

function openDrawer() {
  document.getElementById('sidebar')?.classList.add('open');
  document.getElementById('drawer-mask')?.classList.remove('hidden');
}

function closeDrawer() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('drawer-mask')?.classList.add('hidden');
}

function switchAdminTab(tabId) {
  currentTab = tabId;
  document.getElementById('page-title').textContent = NAVS.find((x) => x.id === currentTab)?.label || '经营总览';
  renderNav();
  renderMobileTabbar();
  renderView();
  closeDrawer();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderMobileTabbar() {
  const bar = document.getElementById('mobile-tabbar');
  if (!bar) return;
  const quickTabs = [
    { id: 'dashboard', icon: '📊', label: '总览' },
    { id: 'uidesign', icon: '🎨', label: '装修' },
    { id: 'goods', icon: '☕', label: '菜品' },
    { id: 'orders', icon: '🧾', label: '订单' },
    { id: '__more__', icon: '☰', label: '更多' },
  ];
  bar.innerHTML = quickTabs
    .map(
      (t) => `<div class="mobile-tab-item ${currentTab === t.id ? 'active' : ''}" data-mtab="${t.id}"><span class="mt-icon">${t.icon}</span><span>${t.label}</span></div>`,
    )
    .join('');
  bar.querySelectorAll('[data-mtab]').forEach((el) => {
    el.onclick = () => {
      if (el.dataset.mtab === '__more__') openDrawer();
      else switchAdminTab(el.dataset.mtab);
    };
  });
}

function renderNav() {
  const nav = document.getElementById('nav-menu');
  nav.innerHTML = NAVS.map(
    (n) => `<div class="nav-item ${currentTab === n.id ? 'active' : ''}" data-tab="${n.id}"><span>${n.icon}</span><span>${n.label}</span></div>`,
  ).join('');
  nav.querySelectorAll('.nav-item').forEach((el) => {
    el.onclick = () => switchAdminTab(el.dataset.tab);
  });
  renderMobileTabbar();
}

function wrapTablesResponsive(box) {
  box.querySelectorAll('table').forEach((tbl) => {
    if (tbl.parentElement?.classList.contains('table-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    tbl.parentNode.insertBefore(wrap, tbl);
    wrap.appendChild(tbl);
  });
}

function renderView() {
  if (!state) return;
  const box = document.getElementById('view-container');
  if (currentTab === 'dashboard') renderDashboard(box);
  else if (currentTab === 'uidesign') renderUiDesign(box);
  else if (currentTab === 'categories') renderCategories(box);
  else if (currentTab === 'goods') renderGoods(box);
  else if (currentTab === 'cashier') renderCashier(box);
  else if (currentTab === 'kds') renderKds(box);
  else if (currentTab === 'orders') renderOrders(box);
  else if (currentTab === 'coupons') renderCoupons(box);
  else if (currentTab === 'members') renderMembers(box);
  else if (currentTab === 'printers') renderPrinters(box);
  else if (currentTab === 'stock') renderStock(box);
  else if (currentTab === 'marketing') renderMarketing(box);
  else if (currentTab === 'stores') renderStores(box);
  wrapTablesResponsive(box);
}

/* ==================== 1. 经营数据总览 ==================== */
function renderDashboard(box) {
  const validOrders = state.orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
  const revenue = validOrders.reduce((s, o) => s + Number(o.payAmount || 0), 0);
  const kdsPending = state.orders.filter((o) => o.kdsStatus === 'waiting' || o.kdsStatus === 'making').length;
  const lowStock = state.ingredients.filter((i) => i.stock <= i.minStock).length;
  const topGoods = [...state.goods].sort((a, b) => b.sales - a.sales).slice(0, 5);

  box.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">今日累计营收</div><div class="kpi-val">¥${revenue.toFixed(2)}</div><div class="kpi-sub">有效订单 ${validOrders.length} 笔</div></div>
      <div class="kpi-card"><div class="kpi-label">KDS 待制/制作中</div><div class="kpi-val">${kdsPending}</div><div class="kpi-sub">云打印已出单 ${state.printTickets.length} 份</div></div>
      <div class="kpi-card"><div class="kpi-label">当前会员余额</div><div class="kpi-val">¥${Number(state.member.balance).toFixed(2)}</div><div class="kpi-sub">会员积分 ${state.member.points}</div></div>
      <div class="kpi-card"><div class="kpi-label">原料库存预警</div><div class="kpi-val">${lowStock}</div><div class="kpi-sub">${lowStock > 0 ? '请及时采购补货' : '全店原料充足'}</div></div>
    </div>
    <div class="grid-2">
      <div class="panel">
        <div class="panel-head"><span class="panel-title">热销餐品 TOP 5</span></div>
        <table>
          <thead><tr><th>商品</th><th>售价 / 会员价</th><th>库存</th><th>销量</th></tr></thead>
          <tbody>
            ${topGoods.map((g) => `<tr><td><strong>${g.name}</strong></td><td>¥${g.price} / <span class="caramel">¥${g.memberPrice || g.price}</span></td><td>${g.stock}</td><td><span class="badge">${g.sales}</span></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="panel">
        <div class="panel-head"><span class="panel-title">最新实时订单</span></div>
        <table>
          <thead><tr><th>取餐号</th><th>门店/桌台</th><th>实付</th><th>状态</th><th>小票</th></tr></thead>
          <tbody>
            ${state.orders.slice(0, 6).map((o) => `<tr>
              <td><strong>${o.pickupCode}</strong></td>
              <td>${o.mode === 'dinein' ? `堂食 ${o.tableCode || ''}` : o.mode === 'pickup' ? '自取' : '外卖'}</td>
              <td class="price">¥${Number(o.payAmount).toFixed(2)}</td>
              <td><span class="badge">${o.kdsStatus}</span></td>
              <td><button class="btn-ghost" data-reprint="${o.id}">补打</button></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  box.querySelectorAll('[data-reprint]').forEach((btn) => {
    btn.onclick = async () => {
      const r = await api('/api/orders/reprint', 'POST', { orderId: btn.dataset.reprint });
      if (r.code === 200) {
        showTicket(r.data[0]);
        loadState(true);
      }
    };
  });
}

/* ==================== 2. 小程序全端页面装修（UI / 颜色 / 排版 / 模块排序 / 内容定制） ==================== */
let uiDesignerTab = 'global';
let uiPreviewScreen = 'home';

const SECTION_META = {
  banner: { icon: '🖼️', name: '轮播广告 Banner', key: 'showBanner' },
  notice: { icon: '📢', name: '门店滚动公告条', key: 'showNoticeBar' },
  member: { icon: '👑', name: '会员资产卡片', key: 'showMemberCard' },
  scan: { icon: '📷', name: '扫码点餐横幅', key: 'showScanEntry' },
  modes: { icon: '🍽️', name: '堂食 / 自取 / 外卖入口', key: 'showModeGrid' },
  quickNav: { icon: '🧩', name: '功能金刚区导航', key: 'showQuickNav' },
  featured: { icon: '☕', name: '招牌推荐商品区', key: 'showFeatured' },
  articles: { icon: '📰', name: '品牌资讯区', key: 'showArticles' },
};

function renderUiDesign(box) {
  const ui = JSON.parse(JSON.stringify(state.uiConfig || {}));
  if (!Array.isArray(ui.homeSections)) {
    ui.homeSections = ['banner', 'notice', 'member', 'scan', 'modes', 'quickNav', 'featured', 'articles'];
  }
  if (!Array.isArray(ui.quickNavItems)) ui.quickNavItems = [];
  if (!ui.tabLabels) ui.tabLabels = { index: '首页', category: '点单', order: '订单', user: '我的' };
  if (!ui.modeLabels) ui.modeLabels = { dineinTitle: '堂食点单', dineinSub: '桌边落座慢品', pickupTitle: '到店自取', pickupSub: '提前下单免排队', deliveryTitle: '咖啡外送', deliverySub: '30分钟专送上门' };
  const banners = JSON.parse(JSON.stringify(state.banners || []));

  const btnRadiusPx = ui.buttonShape === 'square' ? '4px' : ui.buttonShape === 'rounded' ? '10px' : '999px';
  const cardRadiusPx = `${Math.round((Number(ui.cardRadius) || 20) / 2)}px`;
  const cardShadowCss = ui.cardShadow !== false ? '0 3px 10px rgba(0,0,0,0.06)' : 'none';

  const renderPreviewBody = () => {
    if (uiPreviewScreen === 'category') {
      const cats = (state.categories || []).filter((c) => c.enabled !== false).slice(0, 5);
      return `
        <div style="padding:10px;background:#fff;border-bottom:1px solid #eee;font-size:11px;display:flex;justify-content:space-between;align-items:center">
          <strong style="color:${ui.primaryColor}">咖飞狮旗舰店 ›</strong>
          <span style="background:${ui.primaryColor};color:#fff;padding:2px 8px;border-radius:${btnRadiusPx};font-size:10px">堂食 A01</span>
        </div>
        ${ui.categoryLayout === 'top-tabs' ? `<div style="display:flex;gap:6px;padding:8px;overflow:hidden;background:#fff">${cats.map((c, idx) => `<span style="padding:3px 8px;border-radius:${btnRadiusPx};font-size:10px;background:${idx === 0 ? ui.primaryColor : '#f6f3ee'};color:${idx === 0 ? '#fff' : ui.textPrimaryColor}">${c.icon}${c.name}</span>`).join('')}</div>` : ''}
        <div style="display:flex;min-height:290px">
          ${ui.categoryLayout !== 'top-tabs' ? `<div style="width:68px;background:#f2ece3;padding:6px 4px;display:flex;flex-direction:column;gap:8px;font-size:10px">${cats.map((c, idx) => `<div style="padding:6px 2px;text-align:center;background:${idx === 0 ? '#fff' : 'transparent'};border-left:3px solid ${idx === 0 ? ui.accentColor : 'transparent'};font-weight:${idx === 0 ? '700' : '400'}">${c.icon}<br/>${c.name}</div>`).join('')}</div>` : ''}
          <div style="flex:1;padding:8px;display:grid;grid-template-columns:${ui.goodsCardStyle === 'grid' ? '1fr 1fr' : '1fr'};gap:8px;align-content:start">
            ${state.goods.slice(0, 4).map((g) => `
              <div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:6px;box-shadow:${cardShadowCss};display:${ui.goodsCardStyle === 'grid' ? 'block' : 'flex'};gap:8px;align-items:center">
                <img src="${resUrl(g.image)}" style="width:${ui.goodsCardStyle === 'grid' ? '100%' : '52px'};height:${ui.goodsCardStyle === 'grid' ? '64px' : '52px'};border-radius:6px;object-fit:cover" />
                <div style="flex:1;min-width:0">
                  <div style="font-size:11px;font-weight:700;color:${ui.textPrimaryColor};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g.name}</div>
                  ${ui.showGoodsStock !== false ? `<div style="font-size:9px;color:#888">库存${g.stock} · 售${g.sales}</div>` : ''}
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
                    <span style="color:${ui.priceColor};font-weight:700;font-size:11px">¥${g.memberPrice || g.price}</span>
                    <span style="background:${ui.primaryColor};color:#fff;font-size:9px;padding:2px 6px;border-radius:${btnRadiusPx}">选规格</span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
    if (uiPreviewScreen === 'user') {
      const heroBg = ui.userHeaderStyle === 'caramel' ? ui.accentColor : ui.userHeaderStyle === 'minimal' ? '#ffffff' : ui.primaryColor;
      const heroTxt = ui.userHeaderStyle === 'minimal' ? ui.textPrimaryColor : '#ffffff';
      return `
        <div style="background:${heroBg};color:${heroTxt};padding:16px 12px 24px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div style="display:flex;align-items:center;gap:8px"><img src="/assets/photos/avatar-1.jpg" style="width:38px;height:38px;border-radius:50%" /><div><strong style="font-size:12px">${state.member.name}</strong><div style="font-size:10px;opacity:0.8">金狮会员 · 成长值 ${state.member.growth}</div></div></div>
            <img src="${resUrl(ui.logoUrl || '/assets/logo.png')}" style="width:32px;height:32px;border-radius:${ui.logoShape === 'rounded' ? '8px' : '50%'};background:#f6f3ee;object-fit:cover" />
          </div>
        </div>
        <div style="margin:-14px 10px 0;background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:10px;display:grid;grid-template-columns:repeat(4,1fr);text-align:center;font-size:10px;box-shadow:${cardShadowCss}">
          <div><strong style="color:${ui.primaryColor}">¥${Number(state.member.balance).toFixed(0)}</strong><div>余额</div></div>
          <div><strong style="color:${ui.primaryColor}">${state.member.points}</strong><div>积分</div></div>
          <div><strong style="color:${ui.primaryColor}">${state.userCoupons.length}</strong><div>卡券</div></div>
          <div><strong style="color:${ui.primaryColor}">¥${state.member.commissionBalance}</strong><div>佣金</div></div>
        </div>
        <div style="padding:10px;display:flex;flex-direction:column;gap:8px">
          ${ui.userShowMsgBar !== false ? `<div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:8px;font-size:10px;color:${ui.accentColor}">🔔 站内消息提醒开启中</div>` : ''}
          <div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:10px;font-size:11px;box-shadow:${cardShadowCss}"><strong>会员服务菜单</strong><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px;text-align:center;font-size:9px"><span>🎫卡券</span><span>💰充值</span><span>🎰抽奖</span><span>🤝分销</span></div></div>
          ${ui.userShowOpsCenter !== false ? `<div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:10px;font-size:11px;box-shadow:${cardShadowCss}"><strong>商家运营中心</strong><div style="font-size:9px;color:#888;margin-top:4px">POS收银 · KDS厨房 · 云打印 · 骑手端</div></div>` : ''}
        </div>
      `;
    }

    // Home preview
    const sectionsHtml = ui.homeSections.map((sec) => {
      if (sec === 'banner' && ui.showBanner !== false) {
        const b0 = banners[0] || { tag: '上新', title: '咖飞狮现烘', image: '/assets/photos/ad-1.jpg' };
        return `<div style="height:${ui.homeLayout === 'editorial' ? '98px' : ui.homeLayout === 'compact' ? '64px' : '82px'};border-radius:${cardRadiusPx};background:url('${b0.image}') center/cover;position:relative;overflow:hidden"><div style="position:absolute;inset:0;background:rgba(0,0,0,0.36);color:#fff;padding:8px;display:flex;flex-direction:column;justify-content:flex-end"><span style="background:${ui.accentColor};font-size:9px;padding:1px 6px;border-radius:4px;align-self:flex-start">${b0.tag}</span><strong style="font-size:11px;margin-top:2px">${b0.title}</strong></div></div>`;
      }
      if (sec === 'notice' && ui.showNoticeBar !== false) {
        return `<div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:6px 10px;font-size:10px;color:${ui.accentColor};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:${cardShadowCss}">📢 ${ui.noticeText}</div>`;
      }
      if (sec === 'member' && ui.showMemberCard !== false) {
        return `<div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:8px 10px;display:flex;justify-content:space-between;font-size:10px;box-shadow:${cardShadowCss}"><span>余额 <strong style="color:${ui.primaryColor}">¥${Number(state.member.balance).toFixed(0)}</strong></span><span>积分 <strong>${state.member.points}</strong></span><span style="color:${ui.accentColor};font-weight:700">会员码</span></div>`;
      }
      if (sec === 'scan' && ui.showScanEntry !== false) {
        return `<div style="background:${ui.accentColor};color:#fff;border-radius:${cardRadiusPx};padding:8px 10px;font-size:11px;font-weight:700">📷 ${ui.scanTitle}</div>`;
      }
      if (sec === 'modes' && ui.showModeGrid !== false) {
        return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;font-size:10px"><div style="background:${ui.cardBgColor};padding:7px;border-radius:${cardRadiusPx};box-shadow:${cardShadowCss}">🍽️ ${ui.modeLabels.dineinTitle}</div><div style="background:${ui.cardBgColor};padding:7px;border-radius:${cardRadiusPx};box-shadow:${cardShadowCss}">🛍️ ${ui.modeLabels.pickupTitle}</div><div style="background:${ui.cardBgColor};padding:7px;border-radius:${cardRadiusPx};box-shadow:${cardShadowCss}">🛵 ${ui.modeLabels.deliveryTitle}</div></div>`;
      }
      if (sec === 'quickNav' && ui.showQuickNav !== false) {
        const navs = ui.quickNavItems.filter((q) => q.enabled !== false);
        return `<div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:8px;display:grid;grid-template-columns:repeat(${Number(ui.quickNavCols) || 4},1fr);gap:6px;text-align:center;font-size:9px;box-shadow:${cardShadowCss}">${navs.map((q) => `<div><div style="font-size:14px">${q.icon}</div><div>${q.label}</div></div>`).join('')}</div>`;
      }
      if (sec === 'featured' && ui.showFeatured !== false) {
        const cols = Number(ui.featuredColumns) || 2;
        return `<div><div style="font-size:11px;font-weight:700;color:${ui.primaryColor};margin-bottom:5px">${ui.featuredTitle}</div><div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px">${state.goods.slice(0, Math.min(2, Number(ui.featuredCount) || 4)).map((g) => `<div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};overflow:hidden;box-shadow:${cardShadowCss}"><img src="${g.image}" style="width:100%;height:${cols === 1 ? '72px' : '54px'};object-fit:cover" /><div style="padding:5px;font-size:10px"><strong style="color:${ui.textPrimaryColor}">${g.name}</strong><div style="color:${ui.priceColor};font-weight:700">¥${g.memberPrice || g.price}</div></div></div>`).join('')}</div></div>`;
      }
      if (sec === 'articles' && ui.showArticles !== false) {
        return `<div style="background:${ui.cardBgColor};border-radius:${cardRadiusPx};padding:8px;font-size:10px;box-shadow:${cardShadowCss}"><strong style="color:${ui.primaryColor}">${ui.articlesTitle}</strong><div style="color:#888;margin-top:2px">第一杯从咖飞狮开始 · 现烘工艺</div></div>`;
      }
      return '';
    }).join('');

    return `
      <div style="background:${ui.headerStyle === 'minimal' ? '#fff' : ui.primaryColor};color:${ui.headerStyle === 'minimal' ? ui.textPrimaryColor : '#fff'};padding:10px 12px;display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <img src="${ui.logoUrl || '/assets/logo.png'}" style="width:32px;height:32px;border-radius:${ui.logoShape === 'rounded' ? '8px' : '50%'};border:2px solid ${ui.accentColor};background:#f6f3ee;object-fit:cover" />
          <div><div style="font-weight:800;font-size:12px">${ui.brandName}</div><div style="font-size:9px;opacity:0.8">${ui.slogan}</div></div>
        </div>
        ${ui.showStoreSelector !== false ? `<span style="font-size:9px;background:rgba(255,255,255,0.16);padding:3px 7px;border-radius:999px">旗舰店 ›</span>` : ''}
      </div>
      <div style="padding:10px;display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto">${sectionsHtml}</div>
    `;
  };

  const renderInner = () => {
    box.innerHTML = `
      <div class="designer-tabs">
        <div class="designer-tab ${uiDesignerTab === 'global' ? 'active' : ''}" data-dtab="global">🎨 全局配色 / 导航 / TabBar</div>
        <div class="designer-tab ${uiDesignerTab === 'sections' ? 'active' : ''}" data-dtab="sections">📐 主页模块排序与文案</div>
        <div class="designer-tab ${uiDesignerTab === 'content' ? 'active' : ''}" data-dtab="content">🖼️ 轮播图与金刚区定制</div>
        <div class="designer-tab ${uiDesignerTab === 'pages' ? 'active' : ''}" data-dtab="pages">📱 点单 / 订单 / 会员页排版</div>
      </div>

      <div class="ui-layout">
        <div style="flex:1;min-width:360px">
          ${uiDesignerTab === 'global' ? `
            <div class="panel">
              <div class="panel-head">
                <span class="panel-title">品牌 Logo 更换与上传</span>
                <button class="btn-ghost" id="ui-logo-reset">恢复默认咖飞狮 Logo</button>
              </div>
              <div class="upload-box">
                <img src="${resUrl(ui.logoUrl || '/assets/logo.png')}" class="upload-preview" style="border-radius:${ui.logoShape === 'rounded' ? '14px' : '50%'}" />
                <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px">
                  <input type="file" id="ui-logo-file" accept="image/*" />
                  <input id="ui-logo-url" value="${ui.logoUrl || '/assets/logo.png'}" placeholder="也可直接粘贴图片 URL 或 /uploads/..." />
                </div>
              </div>
            </div>
            <div class="panel">
              <div class="panel-head"><span class="panel-title">一键预设主题</span></div>
              <div class="form-row">
                ${PRESET_THEMES.map((pt, i) => `<button class="btn-ghost" data-preset="${i}" style="border-color:${pt.accentColor}"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${pt.primaryColor};margin-right:6px"></span>${pt.name}</button>`).join('')}
              </div>
            </div>
            <div class="panel">
              <div class="panel-head"><span class="panel-title">全端色彩系统 (6色精细控制)</span></div>
              <div class="field-grid">
                <div class="field"><label>主品牌色 (按钮/重点)</label><div class="color-row"><input type="color" data-cp="primaryColor" value="${ui.primaryColor}" /><input data-ci="primaryColor" value="${ui.primaryColor}" /></div></div>
                <div class="field"><label>强调色 (角标/高亮)</label><div class="color-row"><input type="color" data-cp="accentColor" value="${ui.accentColor}" /><input data-ci="accentColor" value="${ui.accentColor}" /></div></div>
                <div class="field"><label>页面全局底色</label><div class="color-row"><input type="color" data-cp="pageBgColor" value="${ui.pageBgColor}" /><input data-ci="pageBgColor" value="${ui.pageBgColor}" /></div></div>
                <div class="field"><label>卡片背景色</label><div class="color-row"><input type="color" data-cp="cardBgColor" value="${ui.cardBgColor || '#ffffff'}" /><input data-ci="cardBgColor" value="${ui.cardBgColor || '#ffffff'}" /></div></div>
                <div class="field"><label>主文字颜色</label><div class="color-row"><input type="color" data-cp="textPrimaryColor" value="${ui.textPrimaryColor || '#1f1712'}" /><input data-ci="textPrimaryColor" value="${ui.textPrimaryColor || '#1f1712'}" /></div></div>
                <div class="field"><label>价格数字颜色</label><div class="color-row"><input type="color" data-cp="priceColor" value="${ui.priceColor || '#a84a24'}" /><input data-ci="priceColor" value="${ui.priceColor || '#a84a24'}" /></div></div>
              </div>
            </div>
            <div class="panel">
              <div class="panel-head"><span class="panel-title">顶部导航栏 & 底部 TabBar & 排版规范</span></div>
              <div class="field-grid">
                <div class="field"><label>导航栏标题</label><input data-txt="navTitle" value="${ui.navTitle || '咖飞狮'}" /></div>
                <div class="field"><label>导航栏背景色</label><div class="color-row"><input type="color" data-cp="navBgColor" value="${ui.navBgColor || ui.primaryColor}" /><input data-ci="navBgColor" value="${ui.navBgColor || ui.primaryColor}" /></div></div>
                <div class="field"><label>导航文字风格</label><select data-sel="navTextStyle"><option value="white" ${ui.navTextStyle === 'white' ? 'selected' : ''}>白色文字</option><option value="black" ${ui.navTextStyle === 'black' ? 'selected' : ''}>黑色文字</option></select></div>
                <div class="field"><label>TabBar 背景色</label><div class="color-row"><input type="color" data-cp="tabBgColor" value="${ui.tabBgColor || '#ffffff'}" /><input data-ci="tabBgColor" value="${ui.tabBgColor || '#ffffff'}" /></div></div>
                <div class="field"><label>TabBar 未选中色</label><div class="color-row"><input type="color" data-cp="tabColor" value="${ui.tabColor || '#94877c'}" /><input data-ci="tabColor" value="${ui.tabColor || '#94877c'}" /></div></div>
                <div class="field"><label>TabBar 选中色</label><div class="color-row"><input type="color" data-cp="tabSelectedColor" value="${ui.tabSelectedColor || ui.primaryColor}" /><input data-ci="tabSelectedColor" value="${ui.tabSelectedColor || ui.primaryColor}" /></div></div>
                <div class="field"><label>卡片圆角大小</label><select data-num="cardRadius"><option value="8" ${Number(ui.cardRadius) === 8 ? 'selected' : ''}>硬朗小圆角 (8rpx)</option><option value="20" ${Number(ui.cardRadius) === 20 ? 'selected' : ''}>标准咖啡卡片 (20rpx)</option><option value="32" ${Number(ui.cardRadius) === 32 ? 'selected' : ''}>柔和大气圆角 (32rpx)</option></select></div>
                <div class="field"><label>按钮形状</label><select data-sel="buttonShape"><option value="pill" ${ui.buttonShape === 'pill' ? 'selected' : ''}>全圆角胶囊</option><option value="rounded" ${ui.buttonShape === 'rounded' ? 'selected' : ''}>方圆角矩形</option><option value="square" ${ui.buttonShape === 'square' ? 'selected' : ''}>极简直角</option></select></div>
                <div class="field"><label>字号密度</label><select data-sel="fontScale"><option value="compact" ${ui.fontScale === 'compact' ? 'selected' : ''}>紧凑高密度</option><option value="standard" ${ui.fontScale === 'standard' ? 'selected' : ''}>标准阅读字号</option><option value="large" ${ui.fontScale === 'large' ? 'selected' : ''}>长辈/大字清晰版</option></select></div>
              </div>
              <div class="field-grid" style="margin-top:12px">
                <div class="field"><label>Tab1 名称</label><input data-tablbl="index" value="${ui.tabLabels.index}" /></div>
                <div class="field"><label>Tab2 名称</label><input data-tablbl="category" value="${ui.tabLabels.category}" /></div>
                <div class="field"><label>Tab3 名称</label><input data-tablbl="order" value="${ui.tabLabels.order}" /></div>
                <div class="field"><label>Tab4 名称</label><input data-tablbl="user" value="${ui.tabLabels.user}" /></div>
              </div>
              <div class="switch-grid"><label class="switch-item"><span>启用卡片立体阴影</span><input type="checkbox" data-chk="cardShadow" ${ui.cardShadow !== false ? 'checked' : ''} /></label></div>
            </div>
          ` : uiDesignerTab === 'sections' ? `
            <div class="panel">
              <div class="panel-head"><span class="panel-title">首页模块顺序编排 & 开关控制（上下移动实时生效）</span></div>
              ${ui.homeSections.map((sec, idx) => {
                const meta = SECTION_META[sec] || { icon: '📦', name: sec, key: '' };
                const checked = ui[meta.key] !== false;
                return `<div class="section-order-row">
                  <div style="display:flex;align-items:center;gap:10px"><span>${meta.icon}</span><strong>${idx + 1}. ${meta.name}</strong></div>
                  <div style="display:flex;align-items:center;gap:8px">
                    <button class="btn-ghost" data-up="${idx}" ${idx === 0 ? 'disabled' : ''} style="padding:4px 8px">▲ 上移</button>
                    <button class="btn-ghost" data-dn="${idx}" ${idx === ui.homeSections.length - 1 ? 'disabled' : ''} style="padding:4px 8px">▼ 下移</button>
                    <label style="display:flex;align-items:center;gap:4px;font-size:12px"><input type="checkbox" data-secchk="${meta.key}" ${checked ? 'checked' : ''} style="width:16px;height:16px" /> 显示</label>
                  </div>
                </div>`;
              }).join('')}
            </div>
            <div class="panel">
              <div class="panel-head"><span class="panel-title">首页头部 & 文案与排版细节</span></div>
              <div class="field-grid">
                <div class="field"><label>品牌主标题</label><input data-txt="brandName" value="${ui.brandName}" /></div>
                <div class="field"><label>品牌副标语</label><input data-txt="slogan" value="${ui.slogan}" /></div>
                <div class="field"><label>品牌头部风格</label><select data-sel="headerStyle"><option value="banner" ${ui.headerStyle === 'banner' ? 'selected' : ''}>深色品牌头</option><option value="minimal" ${ui.headerStyle === 'minimal' ? 'selected' : ''}>极简白底头</option></select></div>
                <div class="field"><label>Logo 形状</label><select data-sel="logoShape"><option value="circle" ${ui.logoShape === 'circle' ? 'selected' : ''}>圆形徽章</option><option value="rounded" ${ui.logoShape === 'rounded' ? 'selected' : ''}>圆角方形</option></select></div>
                <div class="field"><label>首页视觉密度</label><select data-sel="homeLayout"><option value="classic" ${ui.homeLayout === 'classic' ? 'selected' : ''}>经典咖啡馆</option><option value="compact" ${ui.homeLayout === 'compact' ? 'selected' : ''}>紧凑高效流</option><option value="editorial" ${ui.homeLayout === 'editorial' ? 'selected' : ''}>杂志画报流</option></select></div>
                <div class="field"><label>招牌推荐列数 / 数量</label><div class="form-row"><select data-num="featuredColumns"><option value="2" ${Number(ui.featuredColumns) === 2 ? 'selected' : ''}>2列网格</option><option value="1" ${Number(ui.featuredColumns) === 1 ? 'selected' : ''}>1列大图</option></select><input data-num="featuredCount" type="number" value="${ui.featuredCount || 4}" style="max-width:75px" /></div></div>
              </div>
              <div class="field" style="margin-top:10px"><label>滚动公告栏文案</label><input data-txt="noticeText" value="${ui.noticeText || ''}" /></div>
              <div class="field-grid" style="margin-top:10px">
                <div class="field"><label>扫码卡片标题</label><input data-txt="scanTitle" value="${ui.scanTitle || ''}" /></div>
                <div class="field"><label>扫码卡片描述</label><input data-txt="scanDesc" value="${ui.scanDesc || ''}" /></div>
                <div class="field"><label>招牌区标题</label><input data-txt="featuredTitle" value="${ui.featuredTitle || '狮王招牌推荐'}" /></div>
                <div class="field"><label>资讯区标题</label><input data-txt="articlesTitle" value="${ui.articlesTitle || '咖飞狮资讯'}" /></div>
                <div class="field"><label>堂食入口标题 / 副标</label><div class="form-row"><input data-ml="dineinTitle" value="${ui.modeLabels.dineinTitle}" /><input data-ml="dineinSub" value="${ui.modeLabels.dineinSub}" /></div></div>
                <div class="field"><label>自取入口标题 / 副标</label><div class="form-row"><input data-ml="pickupTitle" value="${ui.modeLabels.pickupTitle}" /><input data-ml="pickupSub" value="${ui.modeLabels.pickupSub}" /></div></div>
                <div class="field"><label>外卖入口标题 / 副标</label><div class="form-row"><input data-ml="deliveryTitle" value="${ui.modeLabels.deliveryTitle}" /><input data-ml="deliverySub" value="${ui.modeLabels.deliverySub}" /></div></div>
              </div>
              <div class="switch-grid"><label class="switch-item"><span>头部显示门店切换</span><input type="checkbox" data-chk="showStoreSelector" ${ui.showStoreSelector !== false ? 'checked' : ''} /></label></div>
            </div>
          ` : uiDesignerTab === 'content' ? `
            <div class="panel">
              <div class="panel-head">
                <span class="panel-title">首页轮播图管理 (${banners.length})</span>
                <button class="btn-caramel" id="bn-add">+ 新增轮播图</button>
              </div>
              ${banners.map((b, bi) => `
                <div class="spec-card">
                  <div class="form-row" style="align-items:center">
                    <img src="${resUrl(b.image)}" style="width:86px;height:52px;border-radius:8px;object-fit:cover" />
                    <input data-bntag="${bi}" value="${b.tag}" placeholder="角标" style="max-width:95px" />
                    <input data-bntitle="${bi}" value="${b.title}" placeholder="主标题" />
                    <input data-bnsub="${bi}" value="${b.subtitle}" placeholder="副标题" />
                    <select data-bnurl="${bi}" style="max-width:155px">
                      <option value="/pages/category/index" ${b.linkUrl === '/pages/category/index' ? 'selected' : ''}>跳转：点单页</option>
                      <option value="/subPages/wallet/recharge" ${b.linkUrl === '/subPages/wallet/recharge' ? 'selected' : ''}>跳转：储值充送</option>
                      <option value="/subPages/coupon/index" ${b.linkUrl === '/subPages/coupon/index' ? 'selected' : ''}>跳转：领券中心</option>
                      <option value="/subPages/commission/index" ${b.linkUrl === '/subPages/commission/index' ? 'selected' : ''}>跳转：邀请返佣</option>
                      <option value="/subPages/points/index" ${b.linkUrl === '/subPages/points/index' ? 'selected' : ''}>跳转：积分商城</option>
                    </select>
                    <input type="file" data-bnfile="${bi}" accept="image/*" style="max-width:170px" />
                    <button class="btn-danger" data-bndel="${bi}" style="padding:5px 10px">删除</button>
                  </div>
                </div>
              `).join('')}
            </div>
            <div class="panel">
              <div class="panel-head">
                <span class="panel-title">功能金刚区定制</span>
                <div class="form-row">
                  <select data-num="quickNavCols" style="max-width:130px"><option value="4" ${Number(ui.quickNavCols) === 4 ? 'selected' : ''}>每行 4 格</option><option value="5" ${Number(ui.quickNavCols) === 5 ? 'selected' : ''}>每行 5 格</option></select>
                  <button class="btn-caramel" id="qn-add">+ 新增格子</button>
                </div>
              </div>
              ${ui.quickNavItems.map((q, qi) => `
                <div class="form-row" style="margin-bottom:8px">
                  <input type="checkbox" data-qnen="${qi}" ${q.enabled !== false ? 'checked' : ''} style="width:18px;height:18px;flex:0" />
                  <input data-qnicon="${qi}" value="${q.icon}" style="max-width:60px;text-align:center" />
                  <input data-qnlbl="${qi}" value="${q.label}" style="max-width:130px" />
                  <select data-qnurl="${qi}">
                    <option value="/subPages/coupon/index" ${q.url === '/subPages/coupon/index' ? 'selected' : ''}>领券中心</option>
                    <option value="/subPages/wallet/recharge" ${q.url === '/subPages/wallet/recharge' ? 'selected' : ''}>储值充送</option>
                    <option value="/subPages/points/index" ${q.url === '/subPages/points/index' ? 'selected' : ''}>积分商城</option>
                    <option value="/subPages/book/index" ${q.url === '/subPages/book/index' ? 'selected' : ''}>预约订座</option>
                    <option value="/subPages/commission/index" ${q.url === '/subPages/commission/index' ? 'selected' : ''}>邀请返佣</option>
                    <option value="/subPages/pay/index" ${q.url === '/subPages/pay/index' ? 'selected' : ''}>向商家付款</option>
                    <option value="/pages/category/index" ${q.url === '/pages/category/index' ? 'selected' : ''}>立即点单</option>
                    <option value="/pages/order/index" ${q.url === '/pages/order/index' ? 'selected' : ''}>我的订单</option>
                    <option value="/subPages/article/index" ${q.url === '/subPages/article/index' ? 'selected' : ''}>品牌资讯</option>
                  </select>
                  <button class="btn-danger" data-qndel="${qi}" style="padding:5px 10px;flex:0">删</button>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="panel">
              <div class="panel-head"><span class="panel-title">点单页 / 订单页 / 会员中心 跨端排版控制</span></div>
              <div class="field-grid">
                <div class="field"><label>点单页分类导航模式</label><select data-sel="categoryLayout"><option value="left-right" ${ui.categoryLayout === 'left-right' ? 'selected' : ''}>左侧竖排 + 右侧菜单</option><option value="top-tabs" ${ui.categoryLayout === 'top-tabs' ? 'selected' : ''}>顶部横向滚动分类</option></select></div>
                <div class="field"><label>点单页餐品卡片排列</label><select data-sel="goodsCardStyle"><option value="list" ${ui.goodsCardStyle === 'list' ? 'selected' : ''}>经典列表样式</option><option value="grid" ${ui.goodsCardStyle === 'grid' ? 'selected' : ''}>双列大图网格</option></select></div>
                <div class="field"><label>订单页默认选中标签</label><select data-sel="orderDefaultTab"><option value="all" ${ui.orderDefaultTab === 'all' ? 'selected' : ''}>全部订单</option><option value="making" ${ui.orderDefaultTab === 'making' ? 'selected' : ''}>制作中</option><option value="ready" ${ui.orderDefaultTab === 'ready' ? 'selected' : ''}>待取/配送</option></select></div>
                <div class="field"><label>会员中心头部风格</label><select data-sel="userHeaderStyle"><option value="dark-gold" ${ui.userHeaderStyle === 'dark-gold' ? 'selected' : ''}>主品牌色黑金卡</option><option value="caramel" ${ui.userHeaderStyle === 'caramel' ? 'selected' : ''}>温暖焦糖渐变</option><option value="minimal" ${ui.userHeaderStyle === 'minimal' ? 'selected' : ''}>极简白底商务风</option></select></div>
              </div>
              <div class="switch-grid">
                <label class="switch-item"><span>点单页展示库存与销量</span><input type="checkbox" data-chk="showGoodsStock" ${ui.showGoodsStock !== false ? 'checked' : ''} /></label>
                <label class="switch-item"><span>点单页展示会员价标签</span><input type="checkbox" data-chk="showMemberPriceTag" ${ui.showMemberPriceTag !== false ? 'checked' : ''} /></label>
                <label class="switch-item"><span>订单卡片显示查看小票按钮</span><input type="checkbox" data-chk="orderShowReceiptBtn" ${ui.orderShowReceiptBtn !== false ? 'checked' : ''} /></label>
                <label class="switch-item"><span>会员页展示站内消息条</span><input type="checkbox" data-chk="userShowMsgBar" ${ui.userShowMsgBar !== false ? 'checked' : ''} /></label>
              </div>
            </div>
          `}

          <div class="panel" style="display:flex;justify-content:space-between;align-items:center">
            <span class="muted">所有配置实时预览，点击保存后小程序端切换页面立即同步生效</span>
            <button id="ui-save" class="btn-caramel" style="height:42px;padding:0 28px">保存并全端同步装修</button>
          </div>
        </div>

        <!-- 实时交互手机预览（支持切换 首页 / 点单页 / 会员页 + 真实底部 TabBar） -->
        <div class="phone-preview" style="background:${ui.pageBgColor}">
          <div style="background:${ui.navBgColor || ui.primaryColor};color:${ui.navTextStyle === 'black' ? '#000' : '#fff'};text-align:center;padding:8px 12px;font-size:12px;font-weight:700">
            ${ui.navTitle || '咖飞狮'}
          </div>
          <div class="preview-switcher">
            <div class="preview-tab ${uiPreviewScreen === 'home' ? 'active' : ''}" data-ps="home">首页预览</div>
            <div class="preview-tab ${uiPreviewScreen === 'category' ? 'active' : ''}" data-ps="category">点单页预览</div>
            <div class="preview-tab ${uiPreviewScreen === 'user' ? 'active' : ''}" data-ps="user">会员页预览</div>
          </div>
          ${renderPreviewBody()}
          <div class="preview-tabbar" style="background:${ui.tabBgColor || '#fff'}">
            ${['index', 'category', 'order', 'user'].map((k, i) => {
              const active = (uiPreviewScreen === 'home' && k === 'index') || (uiPreviewScreen === k);
              const icons = ['🏠', '☕', '🧾', '👤'];
              return `<div style="color:${active ? (ui.tabSelectedColor || ui.primaryColor) : (ui.tabColor || '#94877c')};font-weight:${active ? '700' : '400'}"><div>${icons[i]}</div><div>${ui.tabLabels[k]}</div></div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    // Bind designer tabs & preview switcher
    box.querySelectorAll('[data-dtab]').forEach((el) => { el.onclick = () => { uiDesignerTab = el.dataset.dtab; renderInner(); }; });
    box.querySelectorAll('[data-ps]').forEach((el) => { el.onclick = () => { uiPreviewScreen = el.dataset.ps; renderInner(); }; });

    // Bind colors
    box.querySelectorAll('[data-cp]').forEach((el) => {
      el.oninput = (e) => { ui[el.dataset.cp] = e.target.value; renderInner(); };
    });
    box.querySelectorAll('[data-ci]').forEach((el) => {
      el.onchange = (e) => { ui[el.dataset.ci] = e.target.value; renderInner(); };
    });
    box.querySelectorAll('[data-txt]').forEach((el) => {
      el.oninput = (e) => { ui[el.dataset.txt] = e.target.value; };
    });
    box.querySelectorAll('[data-sel]').forEach((el) => {
      el.onchange = (e) => { ui[el.dataset.sel] = e.target.value; renderInner(); };
    });
    box.querySelectorAll('[data-num]').forEach((el) => {
      el.onchange = (e) => { ui[el.dataset.num] = Number(e.target.value); renderInner(); };
    });
    box.querySelectorAll('[data-chk]').forEach((el) => {
      el.onchange = (e) => { ui[el.dataset.chk] = e.target.checked; renderInner(); };
    });
    box.querySelectorAll('[data-tablbl]').forEach((el) => {
      el.oninput = (e) => { ui.tabLabels[el.dataset.tablbl] = e.target.value; };
    });
    box.querySelectorAll('[data-ml]').forEach((el) => {
      el.oninput = (e) => { ui.modeLabels[el.dataset.ml] = e.target.value; };
    });
    box.querySelectorAll('[data-preset]').forEach((b) => {
      b.onclick = () => {
        const pt = PRESET_THEMES[Number(b.dataset.preset)];
        Object.assign(ui, {
          primaryColor: pt.primaryColor,
          accentColor: pt.accentColor,
          pageBgColor: pt.pageBgColor,
          navBgColor: pt.primaryColor,
          tabSelectedColor: pt.primaryColor,
        });
        renderInner();
      };
    });

    // Section reorder & toggles
    box.querySelectorAll('[data-up]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.up);
        if (i > 0) { [ui.homeSections[i - 1], ui.homeSections[i]] = [ui.homeSections[i], ui.homeSections[i - 1]]; renderInner(); }
      };
    });
    box.querySelectorAll('[data-dn]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.dn);
        if (i < ui.homeSections.length - 1) { [ui.homeSections[i + 1], ui.homeSections[i]] = [ui.homeSections[i], ui.homeSections[i + 1]]; renderInner(); }
      };
    });
    box.querySelectorAll('[data-secchk]').forEach((el) => {
      el.onchange = (e) => { ui[el.dataset.secchk] = e.target.checked; renderInner(); };
    });

    // Banners
    const bnAdd = box.querySelector('#bn-add');
    if (bnAdd) {
      bnAdd.onclick = () => {
        banners.push({ id: Date.now(), tag: '新活动', title: '咖飞狮会员日活动', subtitle: '点击立即抢鲜体验', image: '/assets/photos/ad-1.jpg', linkUrl: '/pages/category/index' });
        renderInner();
      };
    }
    box.querySelectorAll('[data-bntag]').forEach((el) => { el.oninput = (e) => { banners[Number(el.dataset.bntag)].tag = e.target.value; }; });
    box.querySelectorAll('[data-bntitle]').forEach((el) => { el.oninput = (e) => { banners[Number(el.dataset.bntitle)].title = e.target.value; }; });
    box.querySelectorAll('[data-bnsub]').forEach((el) => { el.oninput = (e) => { banners[Number(el.dataset.bnsub)].subtitle = e.target.value; }; });
    box.querySelectorAll('[data-bnurl]').forEach((el) => { el.onchange = (e) => { banners[Number(el.dataset.bnurl)].linkUrl = e.target.value; }; });
    box.querySelectorAll('[data-bndel]').forEach((el) => { el.onclick = () => { banners.splice(Number(el.dataset.bndel), 1); renderInner(); }; });
    box.querySelectorAll('[data-bnfile]').forEach((el) => {
      el.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const url = await uploadFileInput(file);
        if (url) { banners[Number(el.dataset.bnfile)].image = url; renderInner(); toast('轮播图上传成功'); }
      };
    });

    // Quick Nav
    const qnAdd = box.querySelector('#qn-add');
    if (qnAdd) {
      qnAdd.onclick = () => {
        ui.quickNavItems.push({ id: `q-${Date.now()}`, icon: '✨', label: '新入口', url: '/subPages/coupon/index', enabled: true });
        renderInner();
      };
    }
    box.querySelectorAll('[data-qnen]').forEach((el) => { el.onchange = (e) => { ui.quickNavItems[Number(el.dataset.qnen)].enabled = e.target.checked; renderInner(); }; });
    box.querySelectorAll('[data-qnicon]').forEach((el) => { el.oninput = (e) => { ui.quickNavItems[Number(el.dataset.qnicon)].icon = e.target.value; }; });
    box.querySelectorAll('[data-qnlbl]').forEach((el) => { el.oninput = (e) => { ui.quickNavItems[Number(el.dataset.qnlbl)].label = e.target.value; }; });
    box.querySelectorAll('[data-qnurl]').forEach((el) => { el.onchange = (e) => { ui.quickNavItems[Number(el.dataset.qnurl)].url = e.target.value; }; });
    box.querySelectorAll('[data-qndel]').forEach((el) => { el.onclick = () => { ui.quickNavItems.splice(Number(el.dataset.qndel), 1); renderInner(); }; });

    // Logo upload & reset
    const logoFile = box.querySelector('#ui-logo-file');
    if (logoFile) {
      logoFile.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const url = await uploadFileInput(file);
        if (url) {
          ui.logoUrl = url;
          renderInner();
          toast('品牌 Logo 上传成功，点击底部保存即可全端生效');
        }
      };
    }
    const logoUrlInput = box.querySelector('#ui-logo-url');
    if (logoUrlInput) {
      logoUrlInput.onchange = (e) => { ui.logoUrl = e.target.value.trim() || '/assets/logo.png'; renderInner(); };
    }
    const logoReset = box.querySelector('#ui-logo-reset');
    if (logoReset) {
      logoReset.onclick = () => { ui.logoUrl = '/assets/logo.png'; renderInner(); toast('已恢复默认咖飞狮 Logo'); };
    }

    box.querySelector('#ui-save').onclick = async () => {
      const r = await api('/api/ui-config', 'POST', { uiConfig: ui, banners });
      if (r.code === 200) {
        state.uiConfig = r.data.uiConfig || ui;
        state.banners = r.data.banners || banners;
        applyAdminBrandLogo();
        toast('全端页面装修与 Logo 已保存并同步到小程序！');
        renderInner();
      }
    };
  };

  renderInner();
}

/* ==================== 3. 店铺菜单分类管理 ==================== */
function renderCategories(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head"><span class="panel-title">新增店铺菜单分类</span></div>
      <div class="form-row">
        <input id="cat-icon" value="🍹" placeholder="图标 Emoji" style="max-width:110px" />
        <input id="cat-name" placeholder="分类名称（如：果咖特调 / 轻食沙拉）" />
        <input id="cat-sort" type="number" value="${state.categories.length + 1}" placeholder="排序值" style="max-width:110px" />
        <button id="cat-add" class="btn-caramel">+ 新增分类</button>
      </div>
    </div>
    <div class="panel">
      <div class="panel-head"><span class="panel-title">已有菜单分类 (${state.categories.length})</span></div>
      <table>
        <thead><tr><th>图标</th><th>分类名称</th><th>排序权重</th><th>关联菜品数</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          ${state.categories.map((c) => {
            const cnt = state.goods.filter((g) => Number(g.categoryId) === Number(c.id)).length;
            return `<tr>
              <td><input data-cicon="${c.id}" value="${c.icon}" style="width:64px;text-align:center" /></td>
              <td><input data-cname="${c.id}" value="${c.name}" /></td>
              <td><input data-csort="${c.id}" type="number" value="${c.sort}" style="width:80px" /></td>
              <td>${cnt} 款</td>
              <td><span class="badge ${c.enabled !== false ? 'badge-ok' : 'badge-danger'}">${c.enabled !== false ? '显示中' : '已隐藏'}</span></td>
              <td>
                <button class="btn-caramel" data-csave="${c.id}">保存</button>
                <button class="btn-ghost" data-ctoggle="${c.id}">${c.enabled !== false ? '隐藏' : '显示'}</button>
                <button class="btn-danger" data-cdel="${c.id}">删除</button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  box.querySelector('#cat-add').onclick = async () => {
    const name = box.querySelector('#cat-name').value.trim();
    if (!name) return toast('请输入分类名称');
    await api('/api/categories', 'POST', {
      icon: box.querySelector('#cat-icon').value || '☕',
      name,
      sort: box.querySelector('#cat-sort').value,
    });
    toast('菜单分类已新增');
    loadState(true);
  };
  box.querySelectorAll('[data-csave]').forEach((b) => {
    b.onclick = async () => {
      const id = Number(b.dataset.csave);
      await api('/api/categories', 'POST', {
        action: 'update',
        id,
        icon: box.querySelector(`[data-cicon="${id}"]`).value,
        name: box.querySelector(`[data-cname="${id}"]`).value,
        sort: box.querySelector(`[data-csort="${id}"]`).value,
      });
      toast('分类已更新');
      loadState(true);
    };
  });
  box.querySelectorAll('[data-ctoggle]').forEach((b) => {
    b.onclick = async () => {
      await api('/api/categories', 'POST', { action: 'toggle', id: Number(b.dataset.ctoggle) });
      loadState(true);
    };
  });
  box.querySelectorAll('[data-cdel]').forEach((b) => {
    b.onclick = async () => {
      await api('/api/categories', 'POST', { action: 'delete', id: Number(b.dataset.cdel) });
      toast('分类已删除');
      loadState(true);
    };
  });
}

/* ==================== 4. 菜品与详情管理（图片上传 + 详情编辑 + 属性判断 + 加料） ==================== */
function defaultToppingTemplate() {
  return {
    enabled: true,
    title: '风味加料',
    selectType: 'multiple',
    required: false,
    minSelect: 0,
    maxSelect: 3,
    items: [
      { id: 'oat', name: '换燕麦奶', priceDelta: 4, enabled: true },
      { id: 'shot', name: '加一份浓缩', priceDelta: 5, enabled: true },
      { id: 'cheese', name: '海盐芝士奶盖', priceDelta: 5, enabled: true },
      { id: 'boba', name: '黑糖波霸', priceDelta: 3, enabled: true },
    ],
  };
}

function defaultSpecTemplate() {
  return [
    {
      id: 'size',
      name: '杯型',
      selectType: 'single',
      required: true,
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 'm', name: '中杯 360ml', priceDelta: 0 },
        { id: 'l', name: '大杯 480ml', priceDelta: 4 },
      ],
    },
    {
      id: 'temp',
      name: '温度',
      selectType: 'single',
      required: true,
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 'hot', name: '热', priceDelta: 0 },
        { id: 'ice', name: '标准冰', priceDelta: 0 },
        { id: 'less_ice', name: '少冰', priceDelta: 0 },
      ],
    },
  ];
}

function defaultPourOverSpecTemplate() {
  return [
    {
      id: 'water_temp',
      name: '冲煮水温控制',
      selectType: 'single',
      required: true,
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 't88', name: '88℃ 柔甜花香', priceDelta: 0 },
        { id: 't90', name: '90℃ 均衡标准', priceDelta: 0 },
        { id: 't92', name: '92℃ 高醇明亮', priceDelta: 0 },
        { id: 'iced_po', name: '冰手冲 (急冷锁香)', priceDelta: 2 },
      ],
    },
    {
      id: 'dripper',
      name: '滤杯冲煮方式',
      selectType: 'single',
      required: true,
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 'v60', name: 'V60 锥形滤杯 (清爽高香)', priceDelta: 0 },
        { id: 'kalita', name: '蛋糕滤杯 (甜感厚实)', priceDelta: 0 },
        { id: 'clever', name: '聪明杯 (均衡醇厚)', priceDelta: 0 },
      ],
    },
    {
      id: 'ratio',
      name: '粉水比 / 浓度',
      selectType: 'single',
      required: false,
      minSelect: 0,
      maxSelect: 1,
      options: [
        { id: 'r15', name: '标准 1:15', priceDelta: 0 },
        { id: 'r13', name: '浓郁 1:13', priceDelta: 0 },
        { id: 'r17', name: '清爽 1:17', priceDelta: 0 },
      ],
    },
  ];
}

function openGoodsEditor(existing) {
  editingGoods = existing
    ? JSON.parse(JSON.stringify(existing))
    : {
        id: null,
        categoryId: state.categories[0]?.id || 1,
        name: '',
        salePoint: '',
        description: '',
        detailNotes: '',
        detailImages: ['/assets/photos/iced-latte.jpg'],
        image: '/assets/photos/iced-latte.jpg',
        price: 28,
        memberPrice: 24,
        linePrice: 32,
        stock: 100,
        status: 'on',
        isMemberExclusive: false,
        isPourOver: false,
        pourOverInfo: {
          origin: '埃塞俄比亚 · 耶加雪菲',
          roastLevel: '浅中度烘焙',
          flavorNotes: '茉莉花香 / 柠檬 / 白桃 / 蜂蜜',
          brewTemp: '88℃ ~ 92℃ 精准温控',
          brewMethod: 'V60 三段式手冲',
        },
        requiresBooking: false,
        bookingAdvanceText: '该商品需提前预约制作时段',
        bookingSlots: ['今日 14:00-15:00', '今日 16:00-17:00', '明日 10:00-11:00', '明日 14:00-15:00'],
        specGroups: defaultSpecTemplate(),
        toppingConfig: defaultToppingTemplate(),
      };
  if (!editingGoods.specGroups) editingGoods.specGroups = [];
  if (!editingGoods.detailImages) editingGoods.detailImages = [editingGoods.image];
  if (!editingGoods.toppingConfig) editingGoods.toppingConfig = { ...defaultToppingTemplate(), enabled: false };
  if (!editingGoods.pourOverInfo) {
    editingGoods.pourOverInfo = {
      origin: '产区精选单品豆',
      roastLevel: '浅中度烘焙',
      flavorNotes: '花果香 / 坚果可可',
      brewTemp: '90℃ 恒温手冲',
      brewMethod: 'V60 分段注水',
    };
  }
  if (!Array.isArray(editingGoods.bookingSlots) || editingGoods.bookingSlots.length === 0) {
    editingGoods.bookingSlots = ['今日 14:00-15:00', '今日 16:00-17:00', '明日 10:00-11:00', '明日 14:00-15:00'];
  }

  document.getElementById('gm-title').textContent = existing ? `编辑菜品：${existing.name}` : '上新菜品（含详情页/图片/属性/加料）';
  renderGoodsEditorBody();
  document.getElementById('goods-modal').classList.remove('hidden');
}

function renderGoodsEditorBody() {
  const g = editingGoods;
  const body = document.getElementById('gm-body');
  const tc = g.toppingConfig;

  body.innerHTML = `
    <div class="editor-section">
      <h4>1. 基础信息与上下架</h4>
      <div class="field-grid">
        <div class="field"><label>菜品名称 *</label><input id="gm-name" value="${g.name || ''}" placeholder="如：生椰丝绒拿铁" /></div>
        <div class="field"><label>所属分类</label>
          <select id="gm-cat">${state.categories.map((c) => `<option value="${c.id}" ${Number(g.categoryId) === Number(c.id) ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}</select>
        </div>
        <div class="field"><label>售价 (元)</label><input id="gm-price" type="number" step="0.5" value="${g.price}" /></div>
        <div class="field"><label>会员价 (元)</label><input id="gm-mprice" type="number" step="0.5" value="${g.memberPrice || g.price}" /></div>
        <div class="field"><label>库存数量</label><input id="gm-stock" type="number" value="${g.stock}" /></div>
        <div class="field"><label>上下架状态</label>
          <select id="gm-status">
            <option value="on" ${g.status === 'on' ? 'selected' : ''}>上架销售</option>
            <option value="off" ${g.status === 'off' ? 'selected' : ''}>暂下架</option>
          </select>
        </div>
      </div>
      <div class="field" style="margin-top:10px"><label>一句话卖点</label><input id="gm-salepoint" value="${g.salePoint || ''}" placeholder="如：现萃双份浓缩 + 东南亚冷榨椰乳" /></div>
    </div>

    <div class="editor-section">
      <h4>2. 产品图片上传 & 详情页编辑</h4>
      <div class="upload-box">
        <img id="gm-main-preview" src="${resUrl(g.image)}" class="upload-preview" />
        <div style="flex:1;min-width:220px">
          <label style="font-size:12px;color:#78695d;display:block;margin-bottom:6px">上传主图（支持本地图片直传至服务器）</label>
          <input type="file" id="gm-file-main" accept="image/*" />
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            ${PRESET_GALLERY.slice(0, 6).map((url) => `<img src="${url}" data-pickmain="${url}" style="width:36px;height:36px;border-radius:6px;cursor:pointer;border:${g.image === url ? '2px solid #b56134' : '1px solid #ddd'};object-fit:cover" />`).join('')}
          </div>
        </div>
      </div>

      <div class="field" style="margin-top:12px"><label>详情页风味与冲煮标签</label><input id="gm-notes" value="${g.detailNotes || ''}" placeholder="如：浅中烘 · 茉莉花香 · 推荐少冰" /></div>
      <div class="field" style="margin-top:10px"><label>详情页完整图文说明</label><textarea id="gm-desc" placeholder="输入详细介绍，将展示在小程序商品详情页">${g.description || ''}</textarea></div>

      <div style="margin-top:12px">
        <label style="font-size:12px;color:#78695d;display:block;margin-bottom:6px">详情页轮播图（可上传多张）</label>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          ${(g.detailImages || []).map((img, i) => `
            <div style="position:relative">
              <img src="${resUrl(img)}" style="width:68px;height:68px;border-radius:8px;object-fit:cover;border:1px solid #ddd" />
              <span data-rmdimg="${i}" style="position:absolute;right:-6px;top:-6px;background:#bf4337;color:#fff;width:18px;height:18px;border-radius:50%;font-size:11px;display:flex;align-items:center;justify-content:center;cursor:pointer">×</span>
            </div>
          `).join('')}
          <input type="file" id="gm-file-detail" accept="image/*" style="width:200px" />
        </div>
      </div>
    </div>

    <div class="editor-section">
      <h4>
        <span>3. 产品属性选择（如大杯/小杯、冷热、手冲水温及判断规则）</span>
        <span>
          <button class="btn-ghost" id="gm-import-specs" style="padding:4px 10px;font-size:11px">导入标准咖啡</button>
          <button class="btn-ghost" id="gm-import-pourover" style="padding:4px 10px;font-size:11px">导入手冲水温/滤杯</button>
          <button class="btn-caramel" id="gm-add-group" style="padding:4px 10px;font-size:11px">+ 新增属性组</button>
        </span>
      </h4>
      ${g.specGroups.length === 0 ? '<div class="muted">暂无属性组（当前按单规格直接加购；点击右上角可添加大杯小杯/冷热等属性）</div>' : ''}
      ${g.specGroups.map((sg, gi) => `
        <div class="spec-card">
          <div class="form-row">
            <input data-sgname="${gi}" value="${sg.name}" placeholder="属性组名称如：杯型" style="max-width:140px" />
            <select data-sgtype="${gi}" style="max-width:120px">
              <option value="single" ${sg.selectType === 'single' ? 'selected' : ''}>单选</option>
              <option value="multiple" ${sg.selectType === 'multiple' ? 'selected' : ''}>多选</option>
            </select>
            <select data-sgreq="${gi}" style="max-width:110px">
              <option value="1" ${sg.required ? 'selected' : ''}>必选</option>
              <option value="0" ${!sg.required ? 'selected' : ''}>可选</option>
            </select>
            ${sg.selectType === 'multiple' ? `<input data-sgmax="${gi}" type="number" value="${sg.maxSelect || 2}" placeholder="最多选几项" style="max-width:110px" />` : ''}
            <button class="btn-ghost" data-addopt="${gi}" style="padding:5px 10px">+ 选项</button>
            <button class="btn-danger" data-delgroup="${gi}" style="padding:5px 10px">删组</button>
          </div>
          <div class="opt-chip-row">
            ${sg.options.map((opt, oi) => `
              <div class="opt-chip">
                <input data-optname="${gi}-${oi}" value="${opt.name}" style="width:90px;height:28px" />
                <span>+¥</span>
                <input data-optprice="${gi}-${oi}" type="number" step="0.5" value="${opt.priceDelta}" style="width:56px;height:28px" />
                <span data-delopt="${gi}-${oi}" style="color:#bf4337;cursor:pointer;font-weight:700">×</span>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    </div>

    <div class="editor-section">
      <h4>
        <span>4. 产品加料设置（单选 / 多选 / 必选 / 上限控制）</span>
        <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px">
          <input type="checkbox" id="gm-top-en" ${tc.enabled ? 'checked' : ''} style="width:16px;height:16px" /> 启用加料区
        </label>
      </h4>
      <div class="form-row">
        <input id="gm-top-title" value="${tc.title || '风味加料'}" placeholder="加料区标题" style="max-width:140px" />
        <select id="gm-top-type" style="max-width:120px">
          <option value="multiple" ${tc.selectType === 'multiple' ? 'selected' : ''}>多选</option>
          <option value="single" ${tc.selectType === 'single' ? 'selected' : ''}>单选</option>
        </select>
        <select id="gm-top-req" style="max-width:110px">
          <option value="0" ${!tc.required ? 'selected' : ''}>可选</option>
          <option value="1" ${tc.required ? 'selected' : ''}>必选</option>
        </select>
        <input id="gm-top-max" type="number" value="${tc.maxSelect || 3}" placeholder="最多选几项" style="max-width:120px" />
        <button class="btn-ghost" id="gm-add-topping" style="padding:5px 10px">+ 加料项</button>
      </div>
      <div class="opt-chip-row" style="margin-top:10px">
        ${(tc.items || []).map((tp, ti) => `
          <div class="opt-chip">
            <input type="checkbox" data-tpen="${ti}" ${tp.enabled !== false ? 'checked' : ''} style="width:15px;height:15px" />
            <input data-tpname="${ti}" value="${tp.name}" style="width:92px;height:28px" />
            <span>+¥</span>
            <input data-tpprice="${ti}" type="number" step="0.5" value="${tp.priceDelta}" style="width:54px;height:28px" />
            <span data-deltp="${ti}" style="color:#bf4337;cursor:pointer;font-weight:700">×</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="editor-section">
      <h4>
        <span>5. 手冲咖啡风味与水温选项设置</span>
        <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px">
          <input type="checkbox" id="gm-po-en" ${g.isPourOver ? 'checked' : ''} style="width:16px;height:16px" /> 标记为手冲咖啡品类
        </label>
      </h4>
      <div class="field-grid">
        <div class="field"><label>咖啡豆产地</label><input id="gm-po-origin" value="${g.pourOverInfo.origin || ''}" placeholder="如：巴拿马波奎特" /></div>
        <div class="field"><label>烘焙度</label><input id="gm-po-roast" value="${g.pourOverInfo.roastLevel || ''}" placeholder="如：浅度烘焙" /></div>
        <div class="field"><label>推荐水温控制</label><input id="gm-po-temp" value="${g.pourOverInfo.brewTemp || ''}" placeholder="如：88℃ ~ 92℃ 精准温控" /></div>
        <div class="field"><label>冲煮器具 / 方式</label><input id="gm-po-method" value="${g.pourOverInfo.brewMethod || ''}" placeholder="如：V60 三段式手冲" /></div>
      </div>
      <div class="field" style="margin-top:10px"><label>手冲风味描述（展示在前端风味档案卡）</label><input id="gm-po-flavor" value="${g.pourOverInfo.flavorNotes || ''}" placeholder="如：茉莉花香 / 佛手柑 / 白桃 / 蜂蜜" /></div>
    </div>

    <div class="editor-section">
      <h4>
        <span>6. 产品预定 / 预约规则设置</span>
        <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px">
          <input type="checkbox" id="gm-bk-en" ${g.requiresBooking ? 'checked' : ''} style="width:16px;height:16px" /> 设为需要预约的商品
        </label>
      </h4>
      <div class="field-grid">
        <div class="field"><label>预约提示说明</label><input id="gm-bk-text" value="${g.bookingAdvanceText || ''}" placeholder="如：需提前预约制作/取餐时段" /></div>
        <div class="field"><label>可选预约时段（英文逗号分隔）</label><input id="gm-bk-slots" value="${(g.bookingSlots || []).join(',')}" placeholder="今日 14:00-15:00,明日 10:00-11:00" /></div>
      </div>
    </div>
  `;

  const syncFormFields = () => {
    g.name = body.querySelector('#gm-name').value;
    g.categoryId = Number(body.querySelector('#gm-cat').value);
    g.price = Number(body.querySelector('#gm-price').value);
    g.memberPrice = Number(body.querySelector('#gm-mprice').value);
    g.stock = Number(body.querySelector('#gm-stock').value);
    g.status = body.querySelector('#gm-status').value;
    g.salePoint = body.querySelector('#gm-salepoint').value;
    g.detailNotes = body.querySelector('#gm-notes').value;
    g.description = body.querySelector('#gm-desc').value;

    g.specGroups.forEach((sg, gi) => {
      const nEl = body.querySelector(`[data-sgname="${gi}"]`);
      const tEl = body.querySelector(`[data-sgtype="${gi}"]`);
      const rEl = body.querySelector(`[data-sgreq="${gi}"]`);
      const mEl = body.querySelector(`[data-sgmax="${gi}"]`);
      if (nEl) sg.name = nEl.value;
      if (tEl) sg.selectType = tEl.value;
      if (rEl) sg.required = rEl.value === '1';
      if (mEl) sg.maxSelect = Number(mEl.value) || 2;
      sg.options.forEach((o, oi) => {
        const on = body.querySelector(`[data-optname="${gi}-${oi}"]`);
        const op = body.querySelector(`[data-optprice="${gi}-${oi}"]`);
        if (on) o.name = on.value;
        if (op) o.priceDelta = Number(op.value) || 0;
      });
    });

    tc.enabled = body.querySelector('#gm-top-en').checked;
    tc.title = body.querySelector('#gm-top-title').value;
    tc.selectType = body.querySelector('#gm-top-type').value;
    tc.required = body.querySelector('#gm-top-req').value === '1';
    tc.maxSelect = Number(body.querySelector('#gm-top-max').value) || 3;
    (tc.items || []).forEach((tp, ti) => {
      const en = body.querySelector(`[data-tpen="${ti}"]`);
      const nm = body.querySelector(`[data-tpname="${ti}"]`);
      const pr = body.querySelector(`[data-tpprice="${ti}"]`);
      if (en) tp.enabled = en.checked;
      if (nm) tp.name = nm.value;
      if (pr) tp.priceDelta = Number(pr.value) || 0;
    });

    g.isPourOver = body.querySelector('#gm-po-en').checked;
    g.pourOverInfo = {
      origin: body.querySelector('#gm-po-origin').value,
      roastLevel: body.querySelector('#gm-po-roast').value,
      brewTemp: body.querySelector('#gm-po-temp').value,
      brewMethod: body.querySelector('#gm-po-method').value,
      flavorNotes: body.querySelector('#gm-po-flavor').value,
    };

    g.requiresBooking = body.querySelector('#gm-bk-en').checked;
    g.bookingAdvanceText = body.querySelector('#gm-bk-text').value;
    g.bookingSlots = body.querySelector('#gm-bk-slots').value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  };

  body.querySelector('#gm-file-main').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    syncFormFields();
    const url = await uploadFileInput(file);
    if (url) {
      g.image = url;
      renderGoodsEditorBody();
      toast('主图上传成功');
    }
  };
  body.querySelectorAll('[data-pickmain]').forEach((img) => {
    img.onclick = () => {
      syncFormFields();
      g.image = img.dataset.pickmain;
      renderGoodsEditorBody();
    };
  });
  body.querySelector('#gm-file-detail').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    syncFormFields();
    const url = await uploadFileInput(file);
    if (url) {
      g.detailImages.push(url);
      renderGoodsEditorBody();
      toast('详情图上传成功');
    }
  };
  body.querySelectorAll('[data-rmdimg]').forEach((btn) => {
    btn.onclick = () => {
      syncFormFields();
      g.detailImages.splice(Number(btn.dataset.rmdimg), 1);
      renderGoodsEditorBody();
    };
  });

  body.querySelector('#gm-import-specs').onclick = () => {
    syncFormFields();
    g.specGroups = defaultSpecTemplate();
    renderGoodsEditorBody();
  };
  body.querySelector('#gm-import-pourover').onclick = () => {
    syncFormFields();
    g.isPourOver = true;
    g.specGroups = defaultPourOverSpecTemplate();
    renderGoodsEditorBody();
    toast('已导入手冲咖啡水温/滤杯/粉水比属性');
  };
  body.querySelector('#gm-add-group').onclick = () => {
    syncFormFields();
    g.specGroups.push({
      id: `attr_${Date.now()}`,
      name: '新属性',
      selectType: 'single',
      required: true,
      maxSelect: 1,
      options: [
        { id: `o_${Date.now()}_1`, name: '标准', priceDelta: 0 },
        { id: `o_${Date.now()}_2`, name: '加大', priceDelta: 3 },
      ],
    });
    renderGoodsEditorBody();
  };
  body.querySelectorAll('[data-sgtype]').forEach((sel) => {
    sel.onchange = () => {
      syncFormFields();
      renderGoodsEditorBody();
    };
  });
  body.querySelectorAll('[data-delgroup]').forEach((b) => {
    b.onclick = () => {
      syncFormFields();
      g.specGroups.splice(Number(b.dataset.delgroup), 1);
      renderGoodsEditorBody();
    };
  });
  body.querySelectorAll('[data-addopt]').forEach((b) => {
    b.onclick = () => {
      syncFormFields();
      g.specGroups[Number(b.dataset.addopt)].options.push({ id: `o_${Date.now()}`, name: '新选项', priceDelta: 0 });
      renderGoodsEditorBody();
    };
  });
  body.querySelectorAll('[data-delopt]').forEach((b) => {
    b.onclick = () => {
      syncFormFields();
      const [gi, oi] = b.dataset.delopt.split('-').map(Number);
      g.specGroups[gi].options.splice(oi, 1);
      renderGoodsEditorBody();
    };
  });
  body.querySelector('#gm-add-topping').onclick = () => {
    syncFormFields();
    tc.items.push({ id: `tp_${Date.now()}`, name: '新加料', priceDelta: 3, enabled: true });
    renderGoodsEditorBody();
  };
  body.querySelectorAll('[data-deltp]').forEach((b) => {
    b.onclick = () => {
      syncFormFields();
      tc.items.splice(Number(b.dataset.deltp), 1);
      renderGoodsEditorBody();
    };
  });

  body._sync = syncFormFields;
}

function renderGoods(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <span class="panel-title">菜品列表 (${state.goods.length})</span>
        <button id="g-open-new" class="btn-caramel">+ 上新菜品（传图 / 编辑详情 / 属性加料）</button>
      </div>
      <table>
        <thead><tr><th>主图</th><th>菜品名称 & 卖点</th><th>分类</th><th>售价 / 会员价</th><th>属性与加料</th><th>库存</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          ${state.goods.map((g) => {
            const cat = state.categories.find((c) => Number(c.id) === Number(g.categoryId));
            const attrCount = (g.specGroups || []).length;
            const hasTop = g.toppingConfig?.enabled && (g.toppingConfig.items || []).some((x) => x.enabled !== false);
            return `<tr>
              <td><img src="${resUrl(g.image)}" class="thumb" /></td>
              <td><strong>${g.name}</strong><div class="muted">${g.salePoint || ''}</div></td>
              <td><span class="badge">${cat ? cat.name : '未分类'}</span></td>
              <td class="price">¥${g.price} <span class="muted">/ 会员 ¥${g.memberPrice || g.price}</span></td>
              <td><span class="badge">${attrCount}组属性</span> ${hasTop ? '<span class="badge badge-ok">含加料</span>' : ''} ${g.isPourOver ? '<span class="badge">🫖手冲</span>' : ''} ${g.requiresBooking ? '<span class="badge badge-danger">📅需预约</span>' : ''}</td>
              <td>${g.stock}</td>
              <td><span class="badge ${g.status === 'on' ? 'badge-ok' : 'badge-danger'}">${g.status === 'on' ? '上架中' : '已下架'}</span></td>
              <td>
                <button class="btn-caramel" data-edit="${g.id}">编辑详情/属性</button>
                <button class="btn-ghost" data-toggle="${g.id}">${g.status === 'on' ? '下架' : '上架'}</button>
                <button class="btn-danger" data-del="${g.id}">删除</button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  box.querySelector('#g-open-new').onclick = () => openGoodsEditor(null);
  box.querySelectorAll('[data-edit]').forEach((b) => {
    b.onclick = () => openGoodsEditor(state.goods.find((x) => Number(x.id) === Number(b.dataset.edit)));
  });
  box.querySelectorAll('[data-toggle]').forEach((b) => {
    b.onclick = async () => {
      await api('/api/goods', 'POST', { action: 'toggle', id: Number(b.dataset.toggle) });
      loadState(true);
    };
  });
  box.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = async () => {
      await api('/api/goods', 'POST', { action: 'delete', id: Number(b.dataset.del) });
      toast('菜品已删除');
      loadState(true);
    };
  });
}

/* ==================== 5. 其余经营模块 (POS / KDS / 订单 / 卡券 / 会员 / 打印 / 库存 / 分销 / 门店) ==================== */
function renderCashier(box) {
  const total = posCart.reduce((s, c) => s + (posUseMember && c.memberPrice ? c.memberPrice : c.price) * c.quantity, 0);
  box.innerHTML = `
    <div class="pos-layout">
      <div class="panel">
        <div class="panel-head">
          <span class="panel-title">点选饮品与烘焙</span>
          <button id="pos-mem-toggle" class="${posUseMember ? 'btn-ok' : 'btn-ghost'}">
            ${posUseMember ? `会员价结算 (${state.member.name})` : '散客原价结算 (点击切换)'}
          </button>
        </div>
        <div class="pos-goods-grid">
          ${state.goods.filter((g) => g.status === 'on').map((g) => `
            <div class="pos-goods-card" data-add="${g.id}">
              <img src="${resUrl(g.image)}" class="thumb" />
              <div>
                <div style="font-weight:700;font-size:13px">${g.name}</div>
                <div class="price">¥${posUseMember && g.memberPrice ? g.memberPrice : g.price}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><span class="panel-title">收银台结算单</span><button id="pos-clear" class="btn-ghost">清空</button></div>
        <div class="form-row" style="margin-bottom:12px">
          <input id="pos-table" value="${posTable}" placeholder="桌号 如 A01" />
          <select id="pos-pay">
            <option value="scan" ${posPayMethod === 'scan' ? 'selected' : ''}>扫码枪收款</option>
            <option value="wxpay" ${posPayMethod === 'wxpay' ? 'selected' : ''}>微信收款</option>
            <option value="balance" ${posPayMethod === 'balance' ? 'selected' : ''}>会员余额</option>
            <option value="cash" ${posPayMethod === 'cash' ? 'selected' : ''}>现金收银</option>
          </select>
        </div>
        ${posCart.length === 0 ? '<div class="muted" style="padding:36px 0;text-align:center">点击左侧商品加入收银台</div>' : posCart.map((c, idx) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f0e9df"><div><strong>${c.name}</strong> <span class="muted">×${c.quantity}</span></div><div><span class="price">¥${((posUseMember && c.memberPrice ? c.memberPrice : c.price) * c.quantity).toFixed(2)}</span><button class="btn-ghost" data-minus="${idx}" style="margin-left:8px;padding:3px 9px">-1</button></div></div>`).join('')}
        <div style="margin-top:20px;display:flex;justify-content:space-between;align-items:center">
          <div><span class="muted">应收合计</span> <strong class="price" style="font-size:22px">¥${total.toFixed(2)}</strong></div>
          <button id="pos-submit" class="btn-caramel" style="height:42px">收银结账并打印小票</button>
        </div>
      </div>
    </div>
  `;
  box.querySelector('#pos-mem-toggle').onclick = () => { posUseMember = !posUseMember; renderCashier(box); };
  box.querySelector('#pos-clear').onclick = () => { posCart = []; renderCashier(box); };
  box.querySelector('#pos-table').oninput = (e) => (posTable = e.target.value);
  box.querySelector('#pos-pay').onchange = (e) => (posPayMethod = e.target.value);
  box.querySelectorAll('[data-add]').forEach((el) => {
    el.onclick = () => {
      const g = state.goods.find((x) => String(x.id) === el.dataset.add);
      if (!g) return;
      const found = posCart.find((c) => c.goodsId === g.id);
      if (found) found.quantity += 1;
      else posCart.push({ goodsId: g.id, name: g.name, image: g.image, price: g.price, memberPrice: g.memberPrice, quantity: 1, specText: '标准' });
      renderCashier(box);
    };
  });
  box.querySelectorAll('[data-minus]').forEach((el) => {
    el.onclick = () => {
      const i = Number(el.dataset.minus);
      posCart[i].quantity -= 1;
      if (posCart[i].quantity <= 0) posCart.splice(i, 1);
      renderCashier(box);
    };
  });
  box.querySelector('#pos-submit').onclick = async () => {
    if (posCart.length === 0) return toast('请先选择商品');
    const items = posCart.map((c) => ({ ...c, price: posUseMember && c.memberPrice ? c.memberPrice : c.price }));
    const r = await api('/api/orders', 'POST', {
      mode: 'dinein', tableCode: posTable, items, payAmount: total, payMethod: posPayMethod,
      isCashierOrder: true, customerName: posUseMember ? state.member.name : '散客',
      customerPhone: posUseMember ? state.member.phone : '', remark: 'Web POS收银下单',
    });
    if (r.code === 200) {
      posCart = [];
      toast('收银结账成功，已自动发送云打印');
      await loadState(true);
      if (r.data.tickets && r.data.tickets[0]) showTicket(r.data.tickets[0]);
    }
  };
}

function renderKds(box) {
  const cols = [
    { key: 'waiting', title: '⏳ 待制作', next: 'making', btn: '开始制作' },
    { key: 'making', title: '☕ 制作中', next: 'ready', btn: '出杯叫号' },
    { key: 'ready', title: '🔔 待取餐', next: 'served', btn: '确认取餐' },
  ];
  box.innerHTML = `<div class="kds-cols">${cols.map((col) => {
    const list = state.orders.filter((o) => o.kdsStatus === col.key && o.status !== 'cancelled');
    return `<div class="kds-col"><h4>${col.title} (${list.length})</h4>${list.map((o) => `
      <div class="kds-ticket">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong style="font-size:20px">${o.pickupCode}</strong>
          <span class="badge">${o.mode === 'dinein' ? `堂食 ${o.tableCode}` : o.mode === 'pickup' ? '自取' : '外卖'}</span>
        </div>
        <div class="muted" style="margin:4px 0 8px">${o.orderNo} · ${o.createdAt}</div>
        ${o.bookingTime ? `<div style="margin:6px 0;padding:4px 8px;border-radius:6px;background:#ebf5ff;color:#1f6feb;font-size:12px;font-weight:600">📅 预约时段：${o.bookingTime}</div>` : ''}
        ${(o.items || []).map((it) => `<div>${it.name} (${it.specText}) × <strong>${it.quantity}</strong></div>`).join('')}
        ${o.remark ? `<div class="caramel" style="margin-top:6px">备注：${o.remark}</div>` : ''}
        <div style="margin-top:12px;display:flex;gap:8px">
          <button class="btn-caramel" data-kds="${o.id}" data-next="${col.next}">${col.btn}</button>
          <button class="btn-ghost" data-reprint="${o.id}">重打</button>
        </div>
      </div>`).join('')}</div>`;
  }).join('')}</div>`;
  box.querySelectorAll('[data-kds]').forEach((btn) => {
    btn.onclick = async () => { await api('/api/orders/kds', 'POST', { orderId: btn.dataset.kds, kdsStatus: btn.dataset.next }); toast('KDS 状态已更新'); loadState(true); };
  });
  box.querySelectorAll('[data-reprint]').forEach((btn) => {
    btn.onclick = async () => { const r = await api('/api/orders/reprint', 'POST', { orderId: btn.dataset.reprint }); if (r.code === 200) { showTicket(r.data[0]); loadState(true); } };
  });
}

function renderOrders(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head"><span class="panel-title">扫码 / 输码核销（订单 & 优惠券/计次卡）</span></div>
      <div class="form-row"><input id="verify-input" placeholder="输入取餐号(如 A018)、6位核销码或 KFS-卡券码" /><button id="verify-btn" class="btn-caramel">立即核销</button></div>
    </div>
    ${state.refunds.length > 0 ? `<div class="panel"><div class="panel-head"><span class="panel-title">售后退款审核</span></div><table><thead><tr><th>订单号</th><th>退款金额</th><th>原因</th><th>状态</th><th>操作</th></tr></thead><tbody>${state.refunds.map((r) => `<tr><td>${r.orderNo}</td><td class="price">¥${r.amount}</td><td>${r.reason}</td><td><span class="badge">${r.status}</span></td><td>${r.status === 'pending' ? `<button class="btn-ok" data-rf="${r.id}" data-ok="1">同意</button> <button class="btn-danger" data-rf="${r.id}" data-ok="0">驳回</button>` : '已处理'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <div class="panel">
      <div class="panel-head"><span class="panel-title">全部订单 (${state.orders.length})</span></div>
      <table><thead><tr><th>取餐号</th><th>订单号</th><th>顾客</th><th>实付</th><th>核销码</th><th>状态</th><th>操作</th></tr></thead><tbody>
        ${state.orders.map((o) => `<tr><td><strong>${o.pickupCode}</strong>${o.bookingTime ? `<div style="font-size:11px;color:#1f6feb;margin-top:2px">📅 ${o.bookingTime}</div>` : ''}</td><td>${o.orderNo}</td><td>${o.customerName}</td><td class="price">¥${Number(o.payAmount).toFixed(2)}</td><td>${o.isVerified ? '<span class="badge badge-ok">已核销</span>' : o.verifyCode}</td><td><span class="badge">${o.status}</span></td><td><button class="btn-ghost" data-reprint="${o.id}">查看/补打小票</button></td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
  box.querySelector('#verify-btn').onclick = async () => { const r = await api('/api/orders/verify', 'POST', { code: box.querySelector('#verify-input').value }); toast(r.message || '处理完成'); if (r.code === 200) loadState(true); };
  box.querySelectorAll('[data-rf]').forEach((btn) => { btn.onclick = async () => { await api('/api/refunds/audit', 'POST', { refundId: btn.dataset.rf, approve: btn.dataset.ok === '1' }); toast('售后单已审核'); loadState(true); }; });
  box.querySelectorAll('[data-reprint]').forEach((btn) => { btn.onclick = async () => { const r = await api('/api/orders/reprint', 'POST', { orderId: btn.dataset.reprint }); if (r.code === 200) { showTicket(r.data[0]); loadState(true); } }; });
}

function renderCoupons(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head"><span class="panel-title">创建营销卡券 / 计次卡 / 储值卡</span></div>
      <div class="form-row">
        <select id="c-kind"><option value="coupon">满减优惠券</option><option value="timer">咖啡计次卡</option><option value="prestore">精品储值卡</option></select>
        <input id="c-title" placeholder="卡券标题（如：冬日满40减10）" />
        <input id="c-amt" type="number" value="10" placeholder="面额" />
        <input id="c-min" type="number" value="40" placeholder="门槛" />
        <button id="c-create" class="btn-caramel">创建活动券</button>
      </div>
    </div>
    <div class="panel">
      <div class="panel-head"><span class="panel-title">卡券模板库 (${state.couponTemplates.length})</span></div>
      <table><thead><tr><th>类型</th><th>名称</th><th>面额/门槛</th><th>已领/库存</th><th>操作</th></tr></thead><tbody>
        ${state.couponTemplates.map((t) => `<tr><td><span class="badge">${t.kind}</span></td><td><strong>${t.title}</strong><div class="muted">${t.subtitle}</div></td><td>¥${t.amount} / 满¥${t.minSpend}</td><td>${t.receivedCount} / ${t.totalStock}</td><td><button class="btn-caramel" data-send="${t.id}">向当前会员发券</button></td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
  box.querySelector('#c-create').onclick = async () => { const title = box.querySelector('#c-title').value.trim(); if (!title) return toast('请输入卡券名称'); await api('/api/coupons', 'POST', { kind: box.querySelector('#c-kind').value, title, amount: box.querySelector('#c-amt').value, minSpend: box.querySelector('#c-min').value }); toast('已新增卡券模板'); loadState(true); };
  box.querySelectorAll('[data-send]').forEach((b) => { b.onclick = async () => { await api('/api/coupons', 'POST', { action: 'send', templateId: Number(b.dataset.send) }); toast('已向会员发放卡券'); loadState(true); }; });
}

function renderMembers(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head"><span class="panel-title">会员列表与后台代充值</span></div>
      <table><thead><tr><th>会员号</th><th>昵称</th><th>手机号</th><th>等级</th><th>储值余额</th><th>积分</th><th>操作</th></tr></thead><tbody>
        ${(state.members || [state.member]).map((m, idx) => `<tr><td>${m.memberNo}</td><td><strong>${m.name}</strong></td><td>${m.phone}</td><td><span class="badge">${m.gradeName || '金狮会员'}</span></td><td class="price">¥${Number(idx === 0 ? state.member.balance : m.balance).toFixed(2)}</td><td>${idx === 0 ? state.member.points : m.points}</td><td><button class="btn-caramel" data-rcg="${m.id}">代充 +¥100</button></td></tr>`).join('')}
      </tbody></table>
    </div>
    <div class="panel">
      <div class="panel-head"><span class="panel-title">会员余额流水</span></div>
      <table><thead><tr><th>说明</th><th>变动金额</th><th>时间</th></tr></thead><tbody>
        ${state.balanceLogs.slice(0, 10).map((l) => `<tr><td>${l.title}</td><td class="price">${l.amount >= 0 ? `+¥${l.amount}` : `-¥${Math.abs(l.amount)}`}</td><td>${l.createdAt}</td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
  box.querySelectorAll('[data-rcg]').forEach((b) => { b.onclick = async () => { await api('/api/members/recharge', 'POST', { memberId: Number(b.dataset.rcg), amount: 100 }); toast('管理员代充值 ¥100 成功'); loadState(true); }; });
}

function renderPrinters(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head"><span class="panel-title">云打印机管理（收银小票机 / 杯贴机 / KDS）</span></div>
      <table><thead><tr><th>设备名称</th><th>SN 编号</th><th>用途</th><th>状态</th><th>下单自动打印</th><th>操作</th></tr></thead><tbody>
        ${state.printers.map((p) => `<tr><td><strong>${p.name}</strong></td><td>${p.sn}</td><td>${p.roleLabel}</td><td><span class="badge ${p.online ? 'badge-ok' : 'badge-danger'}">${p.online ? '在线' : '离线'}</span></td><td><button class="btn-ghost" data-auto="${p.id}">${p.autoPrint ? '已开启' : '已关闭'}</button></td><td><button class="btn-ghost" data-online="${p.id}">${p.online ? '下线' : '上线'}</button> <button class="btn-caramel" data-test="${p.id}">测试打印</button></td></tr>`).join('')}
      </tbody></table>
    </div>
    <div class="panel">
      <div class="panel-head"><span class="panel-title">出单打印日志 (${state.printTickets.length})</span></div>
      <table><thead><tr><th>取餐号</th><th>订单号</th><th>打印机</th><th>金额</th><th>时间</th><th>预览</th></tr></thead><tbody>
        ${state.printTickets.slice(0, 10).map((t, idx) => `<tr><td><strong>${t.pickupCode}</strong></td><td>${t.orderNo}</td><td>${t.printerName}</td><td class="price">¥${t.totalAmount}</td><td>${t.printedAt}</td><td><button class="btn-ghost" data-viewtk="${idx}">查看</button></td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
  box.querySelectorAll('[data-online]').forEach((b) => { b.onclick = async () => { await api('/api/printers/action', 'POST', { id: b.dataset.online, action: 'toggleOnline' }); loadState(true); }; });
  box.querySelectorAll('[data-auto]').forEach((b) => { b.onclick = async () => { await api('/api/printers/action', 'POST', { id: b.dataset.auto, action: 'toggleAuto' }); loadState(true); }; });
  box.querySelectorAll('[data-test]').forEach((b) => { b.onclick = async () => { const r = await api('/api/printers/action', 'POST', { id: b.dataset.test, action: 'test' }); if (r.code === 200) { showTicket(r.data); loadState(true); } }; });
  box.querySelectorAll('[data-viewtk]').forEach((b) => { b.onclick = () => showTicket(state.printTickets[Number(b.dataset.viewtk)]); });
}

function renderStock(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head"><span class="panel-title">食材原料库存与安全预警</span></div>
      <table><thead><tr><th>原料名称</th><th>当前库存</th><th>安全预警线</th><th>供应商</th><th>状态</th><th>采购入库</th></tr></thead><tbody>
        ${state.ingredients.map((i) => {
          const low = i.stock <= i.minStock;
          const qty = i.unit === '套' ? 200 : 2000;
          return `<tr><td><strong>${i.name}</strong></td><td>${i.stock} ${i.unit}</td><td>${i.minStock} ${i.unit}</td><td>${i.supplier}</td><td><span class="badge ${low ? 'badge-danger' : 'badge-ok'}">${low ? '库存预警' : '充足'}</span></td><td><button class="btn-caramel" data-buy="${i.id}" data-qty="${qty}">+ 采购 ${qty}${i.unit}</button></td></tr>`;
        }).join('')}
      </tbody></table>
    </div>
    <div class="panel">
      <div class="panel-head"><span class="panel-title">食材采购入库单</span></div>
      <table><thead><tr><th>原料</th><th>数量</th><th>成本</th><th>操作人</th><th>时间</th></tr></thead><tbody>
        ${state.purchases.map((p) => `<tr><td>${p.ingredientName}</td><td>+${p.qty}${p.unit}</td><td class="price">¥${p.totalCost}</td><td>${p.operator}</td><td>${p.createdAt}</td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
  box.querySelectorAll('[data-buy]').forEach((b) => { b.onclick = async () => { await api('/api/ingredients/purchase', 'POST', { id: Number(b.dataset.buy), qty: Number(b.dataset.qty) }); toast('食材采购入库成功'); loadState(true); }; });
}

function renderMarketing(box) {
  const cc = state.commissionConfig || { enabled: true, rate: 8, minWithdraw: 10, ruleText: '' };
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <span class="panel-title">🤝 邀请返佣与佣金比例设置（实时同步小程序）</span>
        <label style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600">
          <input type="checkbox" id="cc-enabled" ${cc.enabled !== false ? 'checked' : ''} style="width:18px;height:18px" /> 开启邀请返佣
        </label>
      </div>
      <div class="field-grid">
        <div class="field"><label>好友下单返佣比例 (%)</label><input id="cc-rate" type="number" step="0.5" min="0" max="80" value="${cc.rate ?? 8}" /></div>
        <div class="field"><label>最低提现门槛 (元)</label><input id="cc-min" type="number" min="0" value="${cc.minWithdraw ?? 10}" /></div>
      </div>
      <div class="field" style="margin-top:10px"><label>分销规则说明文案</label><textarea id="cc-rule">${cc.ruleText || ''}</textarea></div>
      <div style="margin-top:12px;display:flex;justify-content:flex-end">
        <button id="cc-save" class="btn-caramel">保存佣金设置并同步小程序</button>
      </div>
    </div>
    <div class="grid-2">
      <div class="panel">
        <div class="panel-head"><span class="panel-title">分销返佣订单 (${state.commissionOrders.length})</span></div>
        <table><thead><tr><th>好友</th><th>订单号</th><th>消费额</th><th>佣金</th></tr></thead><tbody>
          ${state.commissionOrders.map((c) => `<tr><td>${c.friendName}</td><td>${c.orderNo}</td><td>¥${c.orderAmount}</td><td class="price">+¥${c.commissionAmount}</td></tr>`).join('')}
        </tbody></table>
      </div>
      <div class="panel">
        <div class="panel-head"><span class="panel-title">预约订座与体验课 (${state.bookRecords.length})</span></div>
        <table><thead><tr><th>项目</th><th>时间/人数</th><th>状态</th><th>操作</th></tr></thead><tbody>
          ${state.bookRecords.map((b) => `<tr><td><strong>${b.projectTitle}</strong><div class="muted">${b.contactName}</div></td><td>${b.date} ${b.slot} (${b.people}人)</td><td><span class="badge">${b.status}</span></td><td><button class="btn-ok" data-bk="${b.id}">完成核销</button></td></tr>`).join('')}
        </tbody></table>
      </div>
    </div>
  `;
  box.querySelector('#cc-save').onclick = async () => {
    const r = await api('/api/commission-config', 'POST', {
      enabled: box.querySelector('#cc-enabled').checked,
      rate: Number(box.querySelector('#cc-rate').value),
      minWithdraw: Number(box.querySelector('#cc-min').value),
      ruleText: box.querySelector('#cc-rule').value,
    });
    if (r.code === 200) {
      state.commissionConfig = r.data;
      toast(`返佣比例已更新为 ${r.data.rate}% 并同步小程序`);
    }
  };
  box.querySelectorAll('[data-bk]').forEach((b) => { b.onclick = async () => { await api('/api/bookings/action', 'POST', { id: b.dataset.bk, status: 'completed' }); toast('预约已标记完成'); loadState(true); }; });
}

function renderStores(box) {
  box.innerHTML = `
    <div class="panel">
      <div class="panel-head"><span class="panel-title">咖飞狮多租户门店列表 (${state.stores.length})</span></div>
      <table><thead><tr><th>门店名称</th><th>地址</th><th>营业时间</th><th>桌台数</th><th>状态</th></tr></thead><tbody>
        ${state.stores.map((s) => `<tr><td><strong>${s.name}</strong></td><td>${s.address}</td><td>${s.hours}</td><td>${s.tables.length} 桌</td><td><span class="badge badge-ok">营业中</span></td></tr>`).join('')}
      </tbody></table>
    </div>
    <div class="panel">
      <div class="panel-head"><span class="panel-title">员工权限管理 (${state.staff.length})</span></div>
      <div class="form-row" style="margin-bottom:14px">
        <input id="st-name" placeholder="员工姓名" /><input id="st-phone" placeholder="手机号" />
        <select id="st-role"><option value="店长">店长</option><option value="咖啡师">咖啡师</option><option value="收银员">收银员</option><option value="核销员">核销员</option><option value="骑手">骑手</option></select>
        <button id="st-add" class="btn-caramel">新增员工</button>
      </div>
      <table><thead><tr><th>姓名</th><th>手机号</th><th>角色</th><th>所属门店</th><th>状态</th><th>操作</th></tr></thead><tbody>
        ${state.staff.map((st) => `<tr><td><strong>${st.name}</strong></td><td>${st.phone}</td><td><span class="badge">${st.role}</span></td><td>${st.storeName}</td><td><span class="badge ${st.enabled ? 'badge-ok' : 'badge-danger'}">${st.enabled ? '启用' : '停用'}</span></td><td><button class="btn-ghost" data-sttoggle="${st.id}">${st.enabled ? '停用' : '启用'}</button></td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
  box.querySelector('#st-add').onclick = async () => { const name = box.querySelector('#st-name').value.trim(); const phone = box.querySelector('#st-phone').value.trim(); if (!name || !phone) return toast('请输入员工姓名和手机号'); await api('/api/staff', 'POST', { name, phone, role: box.querySelector('#st-role').value }); toast('员工添加成功'); loadState(true); };
  box.querySelectorAll('[data-sttoggle]').forEach((b) => { b.onclick = async () => { await api('/api/staff', 'POST', { action: 'toggle', id: b.dataset.sttoggle }); loadState(true); }; });
}

document.getElementById('gm-close').onclick = () => document.getElementById('goods-modal').classList.add('hidden');
document.getElementById('gm-cancel').onclick = () => document.getElementById('goods-modal').classList.add('hidden');
document.getElementById('gm-save').onclick = async () => {
  const body = document.getElementById('gm-body');
  if (body._sync) body._sync();
  if (!editingGoods.name || !editingGoods.name.trim()) return toast('请输入菜品名称');
  const hasTopping = Boolean(editingGoods.toppingConfig?.enabled && (editingGoods.toppingConfig.items || []).some((x) => x.enabled !== false));
  const payload = {
    ...editingGoods,
    action: editingGoods.id ? 'update' : undefined,
    isSingleSpec: editingGoods.specGroups.length === 0 && !hasTopping,
  };
  const r = await api('/api/goods', 'POST', payload);
  if (r.code === 200) {
    document.getElementById('goods-modal').classList.add('hidden');
    toast('菜品、详情与属性加料配置已保存');
    loadState(true);
  }
};

document.getElementById('login-btn').onclick = async () => {
  if (isNativeAppShell()) {
    const sUrl = document.getElementById('login-server-url')?.value.trim();
    if (sUrl) localStorage.setItem('kfs_server_url', sUrl.replace(/\/+$/, ''));
  }
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value.trim();
  const r = await api('/api/auth/login', 'POST', { username, password });
  if (r.code !== 200 || !r.data?.token) return toast(r.message || '登录失败');
  setAdminToken(r.data.token);
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  renderNav();
  await loadState(true);
};

async function tryRestoreSession() {
  if (!getAdminToken()) return;
  const r = await api('/api/auth/me', 'GET');
  if (r.code === 200) {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    renderNav();
    await loadState(true);
  }
}
tryRestoreSession();

async function testServerConnection(targetUrl) {
  const base = (targetUrl || getServerBase() || location.origin).replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/api/health`);
    const data = await res.json();
    if (data?.code === 200) {
      toast(`连接成功：${data.brand || '咖飞狮后台'}`);
      return true;
    }
    toast('服务器响应异常');
  } catch {
    toast('连接失败：请确认电脑后台已启动且手机在同一 WiFi');
  }
  return false;
}

if (isNativeAppShell()) {
  document.querySelectorAll('.web-only').forEach((el) => el.classList.add('hidden'));
  const wrap = document.getElementById('login-server-wrap');
  const inp = document.getElementById('login-server-url');
  if (wrap) wrap.classList.remove('hidden');
  if (inp) inp.value = getServerBase();
  document.getElementById('login-server-test')?.addEventListener('click', () => {
    testServerConnection(inp?.value.trim());
  });
}

document.getElementById('server-btn')?.addEventListener('click', () => {
  const sm = document.getElementById('server-modal');
  const inp = document.getElementById('sm-url');
  if (inp) inp.value = getServerBase() || location.origin;
  sm?.classList.remove('hidden');
});
document.getElementById('sm-close')?.addEventListener('click', () => document.getElementById('server-modal')?.classList.add('hidden'));
document.getElementById('sm-test')?.addEventListener('click', () => testServerConnection(document.getElementById('sm-url')?.value.trim()));
document.getElementById('sm-save')?.addEventListener('click', async () => {
  const nextUrl = (document.getElementById('sm-url')?.value || '').trim().replace(/\/+$/, '');
  if (nextUrl && isNativeAppShell()) localStorage.setItem('kfs_server_url', nextUrl);
  const ok = await testServerConnection(nextUrl);
  if (ok) {
    document.getElementById('server-modal')?.classList.add('hidden');
    loadState(true);
  }
});

document.getElementById('refresh-btn').onclick = () => loadState(false);
document.getElementById('reset-btn').onclick = async () => {
  await api('/api/reset', 'POST', {});
  toast('已恢复初始演示数据');
  loadState(true);
};
document.getElementById('logout-btn').onclick = () => {
  setAdminToken('');
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
};
document.getElementById('menu-toggle')?.addEventListener('click', openDrawer);
document.getElementById('drawer-close')?.addEventListener('click', closeDrawer);
document.getElementById('drawer-mask')?.addEventListener('click', closeDrawer);
document.getElementById('tk-close').onclick = () => document.getElementById('ticket-modal').classList.add('hidden');
