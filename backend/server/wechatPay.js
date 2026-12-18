const https = require('https');
const crypto = require('crypto');

function requestJson(url, method = 'GET', bodyObj = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const payload = bodyObj ? JSON.stringify(bodyObj) : null;
    const req = https.request(
      {
        hostname: u.hostname,
        port: u.port || 443,
        path: u.pathname + u.search,
        method,
        headers: {
          'User-Agent': 'KaFeiShi-Server/1.0',
          Accept: 'application/json',
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
        timeout: 8000,
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: raw ? JSON.parse(raw) : {} });
          } catch {
            resolve({ status: res.statusCode, data: { raw } });
          }
        });
      },
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('WeChat API timeout'));
    });
    if (payload) req.write(payload);
    req.end();
  });
}

function getWechatPayConfig() {
  const mchId = (process.env.WX_MCH_ID || '').trim();
  const appId = (process.env.WX_APPID || 'wx99f37ecaf0ec0f5b').trim();
  const apiV3Key = (process.env.WX_APIV3_KEY || '').trim();
  const serialNo = (process.env.WX_SERIAL_NO || '').trim();
  const privateKey = (process.env.WX_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  const notifyUrl = (process.env.WX_NOTIFY_URL || '').trim();
  const enabled = Boolean(mchId && appId && apiV3Key && serialNo && privateKey && notifyUrl);
  return { enabled, mchId, appId, apiV3Key, serialNo, privateKey, notifyUrl };
}

function signRsaSha256(message, privateKeyPem) {
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(message);
  sign.end();
  return sign.sign(privateKeyPem, 'base64');
}

function buildV3AuthHeader(method, canonicalUrl, bodyStr, cfg) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonceStr = crypto.randomBytes(16).toString('hex');
  const message = `${method}\n${canonicalUrl}\n${timestamp}\n${nonceStr}\n${bodyStr}\n`;
  const signature = signRsaSha256(message, cfg.privateKey);
  return `WECHATPAY2-SHA256-RSA2048 mchid="${cfg.mchId}",nonce_str="${nonceStr}",signature="${signature}",timestamp="${timestamp}",serial_no="${cfg.serialNo}"`;
}

async function createJsapiPrepay({ orderNo, amountYuan, description, openid }) {
  const cfg = getWechatPayConfig();
  if (!cfg.enabled) {
    return {
      configured: false,
      message: '尚未配置微信支付商户号参数 (WX_MCH_ID / WX_APIV3_KEY / WX_SERIAL_NO / WX_PRIVATE_KEY / WX_NOTIFY_URL)，当前支持余额或到店核销下单',
    };
  }
  const canonicalUrl = '/v3/pay/transactions/jsapi';
  const payload = {
    appid: cfg.appId,
    mchid: cfg.mchId,
    description: description || '咖飞狮现烘精品咖啡点单',
    out_trade_no: orderNo,
    notify_url: cfg.notifyUrl,
    amount: {
      total: Math.max(1, Math.round(Number(amountYuan) * 100)),
      currency: 'CNY',
    },
    payer: { openid },
  };
  const bodyStr = JSON.stringify(payload);
  const auth = buildV3AuthHeader('POST', canonicalUrl, bodyStr, cfg);
  const resp = await requestJson(`https://api.mch.weixin.qq.com${canonicalUrl}`, 'POST', payload, {
    Authorization: auth,
  });
  if (resp.status !== 200 || !resp.data.prepay_id) {
    return {
      configured: true,
      ok: false,
      message: resp.data?.message || '微信支付下单失败',
      detail: resp.data,
    };
  }
  const timeStamp = String(Math.floor(Date.now() / 1000));
  const nonceStr = crypto.randomBytes(16).toString('hex');
  const pkg = `prepay_id=${resp.data.prepay_id}`;
  const paySign = signRsaSha256(`${cfg.appId}\n${timeStamp}\n${nonceStr}\n${pkg}\n`, cfg.privateKey);
  return {
    configured: true,
    ok: true,
    paymentParams: { timeStamp, nonceStr, package: pkg, signType: 'RSA', paySign },
  };
}

function decryptNotifyResource(resource) {
  const cfg = getWechatPayConfig();
  if (!cfg.apiV3Key || !resource?.ciphertext) {
    throw new Error('Missing WX_APIV3_KEY or encrypted resource');
  }
  const key = Buffer.from(cfg.apiV3Key, 'utf8');
  const nonce = Buffer.from(resource.nonce, 'utf8');
  const aad = Buffer.from(resource.associated_data || '', 'utf8');
  const cipherBuf = Buffer.from(resource.ciphertext, 'base64');
  const authTag = cipherBuf.subarray(cipherBuf.length - 16);
  const data = cipherBuf.subarray(0, cipherBuf.length - 16);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce);
  decipher.setAuthTag(authTag);
  decipher.setAAD(aad);
  const decoded = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  return JSON.parse(decoded);
}

async function code2Session(code) {
  const appId = (process.env.WX_APPID || 'wx99f37ecaf0ec0f5b').trim();
  const secret = (process.env.WX_APPSECRET || '').trim();
  if (!secret || !code) {
    return {
      mode: 'demo',
      openid: 'demo-openid-kafeishi',
      configured: false,
    };
  }
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${encodeURIComponent(appId)}&secret=${encodeURIComponent(secret)}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
  const resp = await requestJson(url, 'GET');
  if (resp.data?.openid) {
    return { mode: 'wechat', openid: resp.data.openid, unionid: resp.data.unionid, configured: true };
  }
  return {
    mode: 'demo',
    openid: 'demo-openid-kafeishi',
    configured: true,
    error: resp.data?.errmsg || 'jscode2session failed',
  };
}

module.exports = {
  getWechatPayConfig,
  createJsapiPrepay,
  decryptNotifyResource,
  code2Session,
};
