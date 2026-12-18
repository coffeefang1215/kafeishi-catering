import type { ApiConfig } from '@/types';

const envApiUrl = typeof process !== 'undefined' && process.env?.TARO_APP_API_URL
  ? String(process.env.TARO_APP_API_URL).replace(/\/+$/, '')
  : 'http://127.0.0.1:3880';

export const APP_CONFIG: ApiConfig = {
  brandName: '咖飞狮',
  brandEn: 'KAFEISHI COFFEE & BISTRO',
  slogan: '现烘精品咖啡 · 智能出单 · 会员尊享',
  useMock: false,
  apiUrl: envApiUrl,
  merchantNo: '10001',
};
