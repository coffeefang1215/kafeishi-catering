const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { createSeedDb } = require('./seedData');
const { getWechatPayConfig, createJsapiPrepay, decryptNotifyResource, code2Session } = require('./wechatPay');

function loadEnvFile() {
  const candidates = [path.join(__dirname, '.env'), path.resolve(__dirname, '..', '.env')];
  for (const fp of candidates) {
    if (!fs.existsSync(fp)) continue;
    const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      let val = trimmed.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}
loadEnvFile();

const PORT = Number(process.env.PORT || 3880);
const NODE_ENV = process.env.NODE_ENV || 'development';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '123456';
const AUTH_SECRET = process.env.AUTH_SECRET || 'kafeishi-local-dev-secret-2026';
const REQUIRE_ADMIN_AUTH = process.env.REQUIRE_ADMIN_AUTH !== 'false';

function signPayload(payloadB64) {
  return crypto.createHmac('sha256', AUTH_SECRET).update(payloadB64).digest('base64url');
}

function issueAdminToken(username) {
  const payload = Buffer.from(JSON.stringify({ sub: username, exp: Date.now() + 7 * 86400 * 1000 }), 'utf8').toString('base64url');
  return `${payload}.${signPayload(payload)}`;
}

function verifyAdminToken(req) {
  const authHeader = String(req.headers.authorization || '');
  const m = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const parts = m[1].trim().split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = signPayload(payloadB64);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAdmin(req, res) {
  if (!REQUIRE_ADMIN_AUTH) return true;
  const user = verifyAdminToken(req);
  if (!user) {
    sendJson(res, 401, { code: 401, message: '未授权或登录已过期，请重新登录后台' });
    return false;
  }
  return true;
}
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');
const ASSETS_DIR = fs.existsSync(path.join(ROOT_DIR, 'assets')) ? path.join(ROOT_DIR, 'assets') : path.join(ROOT_DIR, 'src', 'assets');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function loadDb() {
  const seed = createSeedDb();
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      parsed.uiConfig = { ...seed.uiConfig, ...(parsed.uiConfig || {}) };
      if (Array.isArray(parsed.uiConfig.quickNavItems)) {
        const hasMerchant = parsed.uiConfig.quickNavItems.some((q) => String(q.url || '').startsWith('/merchantPages'));
        if (hasMerchant) {
          parsed.uiConfig.quickNavItems = seed.uiConfig.quickNavItems;
        }
      }
      if (!parsed.commissionConfig) parsed.commissionConfig = seed.commissionConfig;
      if (!Array.isArray(parsed.banners) || parsed.banners.length === 0) parsed.banners = seed.banners;
      if (Array.isArray(parsed.categories)) {
        parsed.categories = parsed.categories.map((c) => ({ enabled: true, ...c }));
      }
      if (Array.isArray(parsed.goods)) {
        parsed.goods = parsed.goods.map((g) => {
          const sg = seed.goods.find((x) => x.id === g.id);
          const nextIsPourOver = g.isPourOver !== undefined ? g.isPourOver : sg?.isPourOver;
          const nextSpecs =
            Array.isArray(g.specGroups) && (g.specGroups.length > 0 || !nextIsPourOver || !sg?.specGroups?.length)
              ? g.specGroups
              : (sg?.specGroups || []);
          return {
            ...g,
            detailNotes: g.detailNotes !== undefined ? g.detailNotes : (sg?.detailNotes || ''),
            detailImages: g.detailImages !== undefined ? g.detailImages : (sg?.detailImages || [g.image]),
            specGroups: nextSpecs,
            toppingConfig: g.toppingConfig !== undefined ? g.toppingConfig : sg?.toppingConfig,
            isPourOver: nextIsPourOver,
            pourOverInfo: g.pourOverInfo !== undefined ? g.pourOverInfo : sg?.pourOverInfo,
            requiresBooking: g.requiresBooking !== undefined ? g.requiresBooking : sg?.requiresBooking,
            bookingAdvanceText: g.bookingAdvanceText !== undefined ? g.bookingAdvanceText : sg?.bookingAdvanceText,
            bookingSlots: g.bookingSlots !== undefined ? g.bookingSlots : sg?.bookingSlots,
          };
        });
        [115, 116].forEach((sid) => {
          if (!parsed.goods.some((x) => x.id === sid)) {
            const sg = seed.goods.find((x) => x.id === sid);
            if (sg) parsed.goods.push(sg);
          }
        });
      }
      return parsed;
    }
  } catch (e) {
    console.error('[DB] Failed to read db.json, resetting seed:', e.message);
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
  return seed;
}

let db = loadDb();

function saveDb() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function nowStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function serveFile(res, filePath, contentType) {
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': '*',
  });
  fs.createReadStream(filePath).pipe(res);
}

function parseBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) req.destroy();
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
  });
}

function buildPrintTicketsForOrder(order) {
  const now = nowStr();
  const modeMap = {
    dinein: `堂食 (${order.tableCode || '大厅'} · ${order.peopleCount || 1}人)`,
    pickup: '门店自取',
    delivery: '外送到家',
  };
  const payMap = {
    balance: '会员余额',
    wxpay: '微信支付',
    cash: '现金收银',
    scan: '扫码收款',
  };
  const summary = (order.items || []).map(
    (it) => `${it.name}${it.specText ? `(${it.specText})` : ''} ×${it.quantity}  ¥${(it.price * it.quantity).toFixed(2)}`,
  );
  return db.printers
    .filter((p) => p.autoPrint && p.online)
    .map((p, idx) => ({
      id: `t-${Date.now()}-${idx}`,
      orderNo: order.orderNo,
      type: p.role,
      printerName: p.name,
      storeName: order.storeName,
      tableCode: order.tableCode,
      pickupCode: order.pickupCode,
      modeLabel: modeMap[order.mode] || '堂食',
      itemsSummary: summary,
      totalAmount: order.payAmount,
      payLabel: payMap[order.payMethod] || '微信支付',
      remark: order.remark || '',
      printedAt: now,
      status: 'success',
    }));
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const pathname = parsedUrl.pathname;

  // Static admin & assets
  if (pathname === '/' || pathname === '/admin' || pathname === '/admin/') {
    return serveFile(res, path.join(ADMIN_DIR, 'index.html'), 'text/html; charset=utf-8');
  }
  if (pathname === '/app' || pathname === '/app/') {
    return serveFile(res, path.join(ADMIN_DIR, 'app-guide.html'), 'text/html; charset=utf-8');
  }
  if (pathname === '/api/server-info' && req.method === 'GET') {
    const lanIps = getLanIps();
    return sendJson(res, 200, {
      code: 200,
      data: {
        port: PORT,
        lanIps,
        appGuideUrls: lanIps.map((ip) => `http://${ip}:${PORT}/app`),
        adminUrls: lanIps.map((ip) => `http://${ip}:${PORT}/admin`),
        apkUrls: lanIps.map((ip) => `http://${ip}:${PORT}/download/kafeishi-admin.apk`),
      },
    });
  }
  if (pathname === '/api/qr.svg' && req.method === 'GET') {
    const text = parsedUrl.searchParams.get('text') || `http://${getLanIps()[0] || '127.0.0.1'}:${PORT}/app`;
    try {
      const svg = await QRCode.toString(text, { type: 'svg', margin: 1, width: 220, color: { dark: '#2b1d14', light: '#ffffff' } });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      return res.end(svg);
    } catch (e) {
      return sendJson(res, 500, { code: 500, message: e.message });
    }
  }
  if (pathname.startsWith('/admin/')) {
    const rel = pathname.replace(/^\/admin\//, '');
    const safePath = path.normalize(path.join(ADMIN_DIR, rel));
    if (!safePath.startsWith(ADMIN_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    const ext = path.extname(safePath).toLowerCase();
    return serveFile(res, safePath, MIME[ext] || 'application/octet-stream');
  }
  if (pathname.startsWith('/assets/')) {
    const rel = pathname.replace(/^\/assets\//, '');
    const safePath = path.normalize(path.join(ASSETS_DIR, rel));
    if (!safePath.startsWith(ASSETS_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    const ext = path.extname(safePath).toLowerCase();
    return serveFile(res, safePath, MIME[ext] || 'application/octet-stream');
  }
  if (pathname === '/download/kafeishi-admin.apk') {
    const apkPath = path.resolve(__dirname, '..', '咖飞狮商家后台.apk');
    if (!fs.existsSync(apkPath)) {
      return sendJson(res, 404, { code: 404, message: 'APK 尚未生成' });
    }
    res.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="kafeishi-admin.apk"',
      'Access-Control-Allow-Origin': '*',
    });
    return fs.createReadStream(apkPath).pipe(res);
  }
  if (pathname.startsWith('/uploads/')) {
    const rel = pathname.replace(/^\/uploads\//, '');
    const safePath = path.normalize(path.join(UPLOADS_DIR, rel));
    if (!safePath.startsWith(UPLOADS_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    const ext = path.extname(safePath).toLowerCase();
    return serveFile(res, safePath, MIME[ext] || 'application/octet-stream');
  }

  // API Routes
  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      code: 200,
      message: 'ok',
      brand: '咖飞狮 KAFEISHI',
      env: NODE_ENV,
      wechatPayEnabled: getWechatPayConfig().enabled,
      time: nowStr(),
    });
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await parseBody(req);
    const allowQuick = NODE_ENV !== 'production' && body.quick === true;
    if ((body.username === ADMIN_USERNAME && body.password === ADMIN_PASSWORD) || allowQuick) {
      const token = issueAdminToken(ADMIN_USERNAME);
      return sendJson(res, 200, {
        code: 200,
        data: { token, user: { ...db.adminUser, username: ADMIN_USERNAME } },
      });
    }
    return sendJson(res, 401, { code: 401, message: '账号或密码错误' });
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJson(res, 200, { code: 200, data: { user: { ...db.adminUser, username: ADMIN_USERNAME } } });
  }

  if (pathname === '/api/wx/login' && req.method === 'POST') {
    const body = await parseBody(req);
    const wxRes = await code2Session(String(body.code || ''));
    if (wxRes.openid && db.member) {
      db.member.openid = wxRes.openid;
      saveDb();
    }
    return sendJson(res, 200, { code: 200, data: wxRes });
  }

  if (pathname === '/api/pay/config' && req.method === 'GET') {
    return sendJson(res, 200, { code: 200, data: { wechatPayEnabled: getWechatPayConfig().enabled } });
  }

  if (pathname === '/api/pay/prepay' && req.method === 'POST') {
    const body = await parseBody(req);
    const result = await createJsapiPrepay({
      orderNo: String(body.orderNo || `KFS${Date.now()}`),
      amountYuan: Number(body.amountYuan || 0.01),
      description: String(body.description || '咖飞狮咖啡点单'),
      openid: String(body.openid || db.member?.openid || 'demo-openid-kafeishi'),
    });
    return sendJson(res, 200, { code: 200, data: result });
  }

  if (pathname === '/api/pay/notify' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const tx = decryptNotifyResource(body.resource);
      const ord = db.orders.find((o) => o.orderNo === tx.out_trade_no);
      if (ord && tx.trade_state === 'SUCCESS') {
        ord.payStatus = 'paid';
        ord.transactionId = tx.transaction_id;
        saveDb();
      }
      return sendJson(res, 200, { code: 'SUCCESS', message: '成功' });
    } catch (err) {
      return sendJson(res, 400, { code: 'FAIL', message: err.message });
    }
  }

  if (pathname === '/api/bootstrap' && req.method === 'GET') {
    const { adminUser: _admin, ...publicDb } = db;
    return sendJson(res, 200, { code: 200, data: publicDb });
  }

  if (pathname === '/api/sync' && req.method === 'POST') {
    const body = await parseBody(req);
    const customerKeys = [
      'currentStoreId', 'member', 'userCoupons', 'orders', 'refunds',
      'printTickets', 'balanceLogs', 'pointLogs', 'commissionOrders', 'bookRecords',
    ];
    const adminOnlyKeys = [
      'uiConfig', 'commissionConfig', 'banners', 'stores', 'categories', 'goods',
      'couponTemplates', 'printers', 'ingredients', 'purchases', 'staff',
    ];
    const isAdmin = Boolean(verifyAdminToken(req));
    customerKeys.forEach((k) => {
      if (body[k] !== undefined) db[k] = body[k];
    });
    if (isAdmin) {
      adminOnlyKeys.forEach((k) => {
        if (body[k] !== undefined) db[k] = body[k];
      });
    }
    saveDb();
    return sendJson(res, 200, { code: 200, message: 'synced' });
  }

  if (pathname === '/api/commission-config' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    db.commissionConfig = {
      ...(db.commissionConfig || {}),
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : true,
      rate: body.rate !== undefined ? Math.max(0, Math.min(80, Number(body.rate))) : 8,
      minWithdraw: body.minWithdraw !== undefined ? Math.max(0, Number(body.minWithdraw)) : 10,
      ruleText: body.ruleText !== undefined ? String(body.ruleText) : (db.commissionConfig?.ruleText || ''),
    };
    saveDb();
    return sendJson(res, 200, { code: 200, data: db.commissionConfig });
  }

  if (pathname === '/api/upload' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    const dataUrl = String(body.dataUrl || '');
    const m = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!m) {
      return sendJson(res, 400, { code: 400, message: '无效的图片格式' });
    }
    const rawExt = m[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
    const safeExt = ['png', 'jpg', 'gif', 'webp', 'svg'].includes(rawExt) ? rawExt : 'png';
    const fileName = `img-${Date.now()}-${Math.floor(Math.random() * 1000)}.${safeExt}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, fileName), Buffer.from(m[2], 'base64'));
    return sendJson(res, 200, { code: 200, data: { url: `/uploads/${fileName}` } });
  }

  if (pathname === '/api/ui-config' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    if (body.uiConfig) {
      db.uiConfig = { ...(db.uiConfig || {}), ...body.uiConfig };
    } else {
      const { banners: _b, ...rest } = body;
      db.uiConfig = { ...(db.uiConfig || {}), ...rest };
    }
    if (Array.isArray(body.banners)) {
      db.banners = body.banners;
    }
    saveDb();
    return sendJson(res, 200, { code: 200, data: { uiConfig: db.uiConfig, banners: db.banners } });
  }

  if (pathname === '/api/categories' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    if (body.action === 'toggle') {
      const cat = db.categories.find((c) => c.id === Number(body.id));
      if (cat) cat.enabled = cat.enabled === false;
    } else if (body.action === 'update') {
      const cat = db.categories.find((c) => c.id === Number(body.id));
      if (cat) {
        if (body.name !== undefined) cat.name = body.name;
        if (body.icon !== undefined) cat.icon = body.icon;
        if (body.sort !== undefined) cat.sort = Number(body.sort);
        if (body.enabled !== undefined) cat.enabled = Boolean(body.enabled);
      }
    } else if (body.action === 'delete') {
      const targetId = Number(body.id);
      db.categories = db.categories.filter((c) => c.id !== targetId);
    } else {
      db.categories.push({
        id: Date.now(),
        name: body.name || '新分类',
        icon: body.icon || '☕',
        sort: Number(body.sort || db.categories.length + 1),
        enabled: true,
      });
    }
    db.categories.sort((a, b) => Number(a.sort || 0) - Number(b.sort || 0));
    saveDb();
    return sendJson(res, 200, { code: 200, data: db.categories });
  }

  if (pathname === '/api/orders' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJson(res, 200, { code: 200, data: db.orders });
  }

  if (pathname === '/api/orders' && req.method === 'POST') {
    const body = await parseBody(req);
    const store = db.stores.find((s) => s.id === (body.storeId || db.currentStoreId)) || db.stores[0];
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) return sendJson(res, 400, { code: 400, message: '订单商品不能为空' });

    const goodsAmount = Number(items.reduce((s, it) => s + Number(it.price) * Number(it.quantity), 0).toFixed(2));
    const payAmount = Number((body.payAmount ?? goodsAmount).toFixed(2));
    const now = nowStr();
    const d = new Date();
    const seq = String(db.orders.length + 1).padStart(3, '0');
    const orderNo = body.orderNo || `KFS${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${seq}`;
    const pickupCode = body.pickupCode || `${body.mode === 'pickup' ? 'Z' : body.mode === 'delivery' ? 'W' : 'A'}${100 + db.orders.length + 1}`;

    const order = {
      id: body.id || `ord-${Date.now()}`,
      orderNo,
      pickupCode,
      storeId: store.id,
      storeName: store.name,
      mode: body.mode || 'dinein',
      tableCode: body.tableCode || 'A01',
      peopleCount: body.peopleCount || 1,
      items,
      goodsAmount,
      deliveryFee: body.deliveryFee || 0,
      couponDiscount: body.couponDiscount || 0,
      pointsDiscount: body.pointsDiscount || 0,
      memberDiscount: body.memberDiscount || 0,
      payAmount,
      payMethod: body.payMethod || 'scan',
      status: 'making',
      kdsStatus: 'waiting',
      riderStatus: body.mode === 'delivery' ? 'pool' : undefined,
      verifyCode: body.verifyCode || String(Math.floor(100000 + Math.random() * 900000)),
      isVerified: false,
      isCashierOrder: Boolean(body.isCashierOrder),
      customerName: body.customerName || '散客',
      customerPhone: body.customerPhone || '',
      bookingTime: body.bookingTime || '',
      remark: body.bookingTime ? `[预约 ${body.bookingTime}] ${body.remark || ''}`.trim() : (body.remark || ''),
      createdAt: now,
      paidAt: now,
    };

    const tickets = buildPrintTicketsForOrder(order);
    db.orders.unshift(order);
    db.printTickets = [...tickets, ...db.printTickets];

    // Update goods stock & sales
    items.forEach((it) => {
      const g = db.goods.find((x) => x.id === it.goodsId);
      if (g) {
        g.stock = Math.max(0, g.stock - it.quantity);
        g.sales += it.quantity;
      }
    });

    saveDb();
    return sendJson(res, 200, { code: 200, data: { order, tickets } });
  }

  if (pathname === '/api/orders/kds' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { orderId, kdsStatus } = await parseBody(req);
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return sendJson(res, 404, { code: 404, message: '订单不存在' });
    o.kdsStatus = kdsStatus;
    if (kdsStatus === 'making') o.status = 'making';
    if (kdsStatus === 'ready') o.status = 'ready';
    if (kdsStatus === 'served') o.status = o.mode === 'delivery' ? 'delivering' : 'completed';
    saveDb();
    return sendJson(res, 200, { code: 200, data: o });
  }

  if (pathname === '/api/orders/verify' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { code } = await parseBody(req);
    const clean = String(code || '').trim().toUpperCase();
    const o = db.orders.find((x) => x.verifyCode === clean || x.orderNo.toUpperCase() === clean || x.pickupCode.toUpperCase() === clean);
    if (o) {
      if (o.isVerified) return sendJson(res, 400, { code: 400, message: '该订单已核销过' });
      o.isVerified = true;
      o.status = 'completed';
      o.kdsStatus = 'served';
      saveDb();
      return sendJson(res, 200, { code: 200, message: `订单核销成功：${o.orderNo} (${o.pickupCode})`, data: o });
    }
    const c = db.userCoupons.find((x) => x.code.toUpperCase() === clean);
    if (c) {
      if (c.status !== 'unused') return sendJson(res, 400, { code: 400, message: '卡券已使用或失效' });
      if (c.kind === 'timer' && typeof c.remainTimes === 'number') {
        c.remainTimes -= 1;
        c.subtitle = `剩余 ${c.remainTimes}/${c.totalTimes || 5} 次`;
        if (c.remainTimes <= 0) c.status = 'used';
      } else {
        c.status = 'used';
      }
      saveDb();
      return sendJson(res, 200, { code: 200, message: `卡券核销成功：${c.title}`, data: c });
    }
    return sendJson(res, 404, { code: 404, message: '未找到匹配的核销码/取餐码' });
  }

  if (pathname === '/api/orders/reprint' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { orderId } = await parseBody(req);
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return sendJson(res, 404, { code: 404, message: '订单不存在' });
    const tickets = buildPrintTicketsForOrder(o);
    db.printTickets = [...tickets, ...db.printTickets];
    saveDb();
    return sendJson(res, 200, { code: 200, data: tickets });
  }

  if (pathname === '/api/refunds/audit' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { refundId, approve } = await parseBody(req);
    const rf = db.refunds.find((r) => r.id === refundId);
    if (!rf) return sendJson(res, 404, { code: 404, message: '售后单不存在' });
    rf.status = approve ? 'approved' : 'rejected';
    const ord = db.orders.find((o) => o.orderNo === rf.orderNo);
    if (ord) ord.status = approve ? 'refunded' : 'completed';
    if (approve) {
      db.member.balance = Number((db.member.balance + rf.amount).toFixed(2));
      db.balanceLogs.unshift({
        id: `bl-rf-${Date.now()}`,
        title: `后台同意退款 ${rf.orderNo}`,
        amount: rf.amount,
        type: 'refund',
        createdAt: nowStr(),
      });
    }
    saveDb();
    return sendJson(res, 200, { code: 200, data: rf });
  }

  if (pathname === '/api/goods' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    if (body.action === 'toggle') {
      const g = db.goods.find((x) => x.id === Number(body.id));
      if (g) g.status = g.status === 'on' ? 'off' : 'on';
    } else if (body.action === 'delete') {
      db.goods = db.goods.filter((x) => x.id !== Number(body.id));
    } else if (body.action === 'update') {
      const g = db.goods.find((x) => x.id === Number(body.id));
      if (g) {
        const fields = [
          'name', 'categoryId', 'salePoint', 'description', 'detailNotes',
          'detailImages', 'image', 'status', 'isSingleSpec', 'isMemberExclusive',
          'specGroups', 'toppingConfig', 'isPourOver', 'pourOverInfo',
          'requiresBooking', 'bookingAdvanceText', 'bookingSlots',
        ];
        fields.forEach((f) => {
          if (body[f] !== undefined) g[f] = body[f];
        });
        if (body.categoryId !== undefined) g.categoryId = Number(body.categoryId);
        if (body.price !== undefined) g.price = Number(body.price);
        if (body.memberPrice !== undefined) g.memberPrice = Number(body.memberPrice);
        if (body.linePrice !== undefined) g.linePrice = Number(body.linePrice);
        if (body.stock !== undefined) g.stock = Number(body.stock);
      }
    } else {
      const p = Number(body.price || 26);
      const specGroups = Array.isArray(body.specGroups) ? body.specGroups : [];
      const hasTopping = Boolean(body.toppingConfig?.enabled && body.toppingConfig?.items?.length);
      db.goods.unshift({
        id: Date.now(),
        categoryId: Number(body.categoryId || 1),
        name: body.name || '咖飞狮新品咖啡',
        salePoint: body.salePoint || '门店现烘上新',
        description: body.description || '咖飞狮精品现制',
        detailNotes: body.detailNotes || '',
        detailImages: Array.isArray(body.detailImages) && body.detailImages.length ? body.detailImages : [body.image || '/assets/photos/iced-latte.jpg'],
        image: body.image || '/assets/photos/iced-latte.jpg',
        price: p,
        memberPrice: Number(body.memberPrice || (p * 0.88).toFixed(1)),
        linePrice: body.linePrice ? Number(body.linePrice) : undefined,
        stock: Number(body.stock || 100),
        sales: 0,
        isSingleSpec: body.isSingleSpec !== undefined ? Boolean(body.isSingleSpec) : (specGroups.length === 0 && !hasTopping),
        isMemberExclusive: Boolean(body.isMemberExclusive),
        isPourOver: Boolean(body.isPourOver),
        pourOverInfo: body.pourOverInfo,
        requiresBooking: Boolean(body.requiresBooking),
        bookingAdvanceText: body.bookingAdvanceText || '',
        bookingSlots: Array.isArray(body.bookingSlots) ? body.bookingSlots : [],
        status: body.status || 'on',
        specGroups,
        toppingConfig: body.toppingConfig,
      });
    }
    saveDb();
    return sendJson(res, 200, { code: 200, data: db.goods });
  }

  if (pathname === '/api/printers/action' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { id, action } = await parseBody(req);
    const p = db.printers.find((x) => x.id === id);
    if (!p) return sendJson(res, 404, { code: 404, message: '打印机不存在' });
    if (action === 'toggleOnline') p.online = !p.online;
    if (action === 'toggleAuto') p.autoPrint = !p.autoPrint;
    if (action === 'test') {
      const store = db.stores.find((s) => s.id === db.currentStoreId) || db.stores[0];
      const t = {
        id: `t-test-${Date.now()}`,
        orderNo: 'ADMIN-TEST-PRINT',
        type: p.role,
        printerName: p.name,
        storeName: store.name,
        tableCode: 'TEST',
        pickupCode: 'T888',
        modeLabel: '后台云打印测试',
        itemsSummary: ['咖飞狮生椰冰拿铁(后台测试) ×1  ¥22.00'],
        totalAmount: 22,
        payLabel: '测试出单',
        remark: '连接正常',
        printedAt: nowStr(),
        status: 'success',
      };
      db.printTickets.unshift(t);
      saveDb();
      return sendJson(res, 200, { code: 200, data: t });
    }
    saveDb();
    return sendJson(res, 200, { code: 200, data: db.printers });
  }

  if (pathname === '/api/ingredients/purchase' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { id, qty } = await parseBody(req);
    const ing = db.ingredients.find((x) => x.id === id);
    if (!ing) return sendJson(res, 404, { code: 404, message: '原料不存在' });
    const nQty = Number(qty || 1000);
    ing.stock += nQty;
    db.purchases.unshift({
      id: `po-${Date.now()}`,
      ingredientId: ing.id,
      ingredientName: ing.name,
      qty: nQty,
      unit: ing.unit,
      totalCost: Number((nQty * ing.unitCost).toFixed(2)),
      operator: '后台管理员',
      createdAt: nowStr(),
    });
    saveDb();
    return sendJson(res, 200, { code: 200, data: { ingredients: db.ingredients, purchases: db.purchases } });
  }

  if (pathname === '/api/members/recharge' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { amount, memberId } = await parseBody(req);
    const val = Number(amount || 100);
    db.member.balance = Number((db.member.balance + val).toFixed(2));
    db.member.growth += Math.round(val);
    const m = db.members.find((x) => x.id === (memberId || db.member.id));
    if (m) m.balance = Number((m.balance + val).toFixed(2));
    db.balanceLogs.unshift({
      id: `bl-adm-${Date.now()}`,
      title: `后台管理员代充值 ¥${val}`,
      amount: val,
      type: 'recharge',
      createdAt: nowStr(),
    });
    saveDb();
    return sendJson(res, 200, { code: 200, data: { member: db.member, members: db.members } });
  }

  if (pathname === '/api/coupons' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    if (body.action === 'send') {
      const tpl = db.couponTemplates.find((t) => t.id === body.templateId);
      if (!tpl) return sendJson(res, 404, { code: 404, message: '卡券模板不存在' });
      const card = {
        id: `uc-adm-${Date.now()}`,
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
        expireAt: '2027-03-31',
        receivedAt: nowStr().slice(0, 10),
      };
      db.userCoupons.unshift(card);
      tpl.receivedCount += 1;
    } else {
      db.couponTemplates.unshift({
        id: Date.now(),
        kind: body.kind || 'coupon',
        title: body.title || '后台新增满减券',
        subtitle: body.subtitle || '全场通用',
        amount: Number(body.amount || 10),
        minSpend: Number(body.minSpend || 30),
        totalTimes: body.kind === 'timer' ? Number(body.totalTimes || 5) : undefined,
        price: Number(body.price || 0),
        expireDays: Number(body.expireDays || 30),
        rules: '后台创建发券活动',
        receivedCount: 0,
        totalStock: 500,
      });
    }
    saveDb();
    return sendJson(res, 200, { code: 200, data: { couponTemplates: db.couponTemplates, userCoupons: db.userCoupons } });
  }

  if (pathname === '/api/staff' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    if (body.action === 'toggle') {
      const st = db.staff.find((s) => s.id === body.id);
      if (st) st.enabled = !st.enabled;
    } else {
      db.staff.unshift({
        id: `st-${Date.now()}`,
        name: body.name || '新员工',
        phone: body.phone || '13900000000',
        role: body.role || '咖啡师',
        storeName: db.stores[0].name,
        enabled: true,
      });
    }
    saveDb();
    return sendJson(res, 200, { code: 200, data: db.staff });
  }

  if (pathname === '/api/bookings/action' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const { id, status } = await parseBody(req);
    const bk = db.bookRecords.find((b) => b.id === id);
    if (bk) bk.status = status;
    saveDb();
    return sendJson(res, 200, { code: 200, data: db.bookRecords });
  }

  if (pathname === '/api/reset' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    db = createSeedDb();
    saveDb();
    return sendJson(res, 200, { code: 200, data: db });
  }

  return sendJson(res, 404, { code: 404, message: `API not found: ${pathname}` });
});

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  Object.values(nets).forEach((list) => {
    (list || []).forEach((iface) => {
      if (iface.family === 'IPv4' && !iface.internal) ips.push(iface.address);
    });
  });
  return ips.sort((a, b) => {
    const rank = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
    return rank(a) - rank(b);
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[咖飞狮后台服务] 已启动: http://127.0.0.1:${PORT}`);
  console.log(`[咖飞狮后台管理端] 电脑打开: http://127.0.0.1:${PORT}/admin`);
  console.log(`[手机 App 扫码下载中心] 电脑打开: http://127.0.0.1:${PORT}/app`);
  getLanIps().forEach((ip) => {
    console.log(`[咖飞狮手机 App 端] iOS/安卓扫码或浏览器打开: http://${ip}:${PORT}/app`);
  });
});
