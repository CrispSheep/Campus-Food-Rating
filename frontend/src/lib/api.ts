function getApiBase(): string {
  // SSR / build time: use env or fallback
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001/api';
  }
  // Client: env var takes priority; otherwise use relative /api (works with Next.js rewrites / WAF)
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  return '/api';
}

function getApiHost(): string {
  return getApiBase().replace(/\/api$/, '');
}

export const API_HOST = typeof window !== 'undefined' ? getApiHost() : '';

async function fetchApi(path: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // GET 请求加时间戳防 CDN 缓存
  let url = `${getApiBase()}${path}`;
  const method = (options.method || 'GET').toUpperCase();
  if (method === 'GET') {
    url += (url.includes('?') ? '&' : '?') + '_t=' + Date.now();
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: '请求失败' }));
    throw new Error(error.error || '请求失败');
  }
  return res.json();
}

export function resolveImageUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${getApiHost()}${url}`;
}

// Areas
export const getAreas = () => fetchApi('/areas');
export const getAreaShops = (id: number) => fetchApi(`/areas/${id}/shops`);
export const createArea = (data: { name: string; building_id?: number | null; description?: string }) =>
  fetchApi('/areas', { method: 'POST', body: JSON.stringify(data) });
export const updateArea = (id: number, data: { name: string; building_id?: number | null; description?: string }) =>
  fetchApi(`/areas/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteArea = (id: number) =>
  fetchApi(`/areas/${id}`, { method: 'DELETE' });

// Buildings
export const getBuildings = () => fetchApi('/buildings');
export const createBuilding = (data: { name: string; description?: string }) =>
  fetchApi('/buildings', { method: 'POST', body: JSON.stringify(data) });
export const updateBuilding = (id: number, data: { name: string; description?: string }) =>
  fetchApi(`/buildings/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteBuilding = (id: number) =>
  fetchApi(`/buildings/${id}`, { method: 'DELETE' });

// Shops
export const getShop = (id: number) => fetchApi(`/shops/${id}`);
export const getShopRatings = (id: number, offset: number) => fetchApi(`/shops/${id}/ratings?offset=${offset}`);
export const submitShop = (data: { name: string; area_id: number; description?: string; image_url?: string }) =>
  fetchApi('/shops', { method: 'POST', body: JSON.stringify(data) });
export const getPendingShops = () => fetchApi('/shops/admin/pending');
export const getAllShops = () => fetchApi('/shops/admin/all');
export const reviewShop = (id: number, status: 'approved' | 'rejected') =>
  fetchApi(`/shops/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
export const adminAddShop = (data: { name: string; area_id: number; description?: string; image_url?: string }) =>
  fetchApi('/shops/admin', { method: 'POST', body: JSON.stringify(data) });
export const adminEditShop = (id: number, data: { name: string; area_id: number; description?: string; image_url?: string }) =>
  fetchApi(`/shops/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteShop = (id: number) =>
  fetchApi(`/shops/${id}`, { method: 'DELETE' });

// Ratings (shop)
export const submitRating = (shopId: number, data: { score: number; comment?: string }) =>
  fetchApi(`/ratings/${shopId}`, { method: 'POST', body: JSON.stringify(data) });

// Dishes
export interface DishInput {
  shop_id: number;
  name: string;
  price?: number;
  flavor?: string;
  description?: string;
  image_url?: string;
}
export const getShopDishes = (shopId: number) => fetchApi(`/dishes/shop/${shopId}`);
export const getDish = (id: number) => fetchApi(`/dishes/${id}`);
export const getDishRatings = (id: number, offset: number) => fetchApi(`/dishes/${id}/ratings?offset=${offset}`);
export const submitDish = (data: DishInput) =>
  fetchApi('/dishes', { method: 'POST', body: JSON.stringify(data) });
export const submitDishRating = (dishId: number, data: { score: number; comment?: string }) =>
  fetchApi(`/dishes/${dishId}/ratings`, { method: 'POST', body: JSON.stringify(data) });
export const getPendingDishes = () => fetchApi('/dishes/admin/pending');
export const reviewDish = (id: number, status: 'approved' | 'rejected') =>
  fetchApi(`/dishes/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
export const adminAddDish = (data: DishInput) =>
  fetchApi('/dishes/admin', { method: 'POST', body: JSON.stringify(data) });
export const deleteDish = (id: number) =>
  fetchApi(`/dishes/${id}`, { method: 'DELETE' });

// Upload
export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const res = await fetch(`${getApiBase()}/upload`, { method: 'POST', body: form });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: '上传失败' }));
    throw new Error(error.error || '上传失败');
  }
  const data = await res.json();
  return data.url;
}

// Auth
export const login = (username: string, password: string) =>
  fetchApi('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
export const changePassword = (oldPassword: string, newPassword: string) =>
  fetchApi('/auth/change-password', { method: 'POST', body: JSON.stringify({ oldPassword, newPassword }) });

// Tip / Donate
export const getTipQrcode = () => fetchApi('/settings/tip');
export const updateTipQrcode = (url: string) =>
  fetchApi('/settings/tip', { method: 'PUT', body: JSON.stringify({ url }) });

// Messages
export const getMessages = () => fetchApi('/messages');
export const postMessage = (nickname: string, content: string) =>
  fetchApi('/messages', { method: 'POST', body: JSON.stringify({ nickname, content }) });
export const togglePinMessage = (id: number) =>
  fetchApi(`/messages/${id}/pin`, { method: 'PUT' });
export const deleteMessage = (id: number) =>
  fetchApi(`/messages/${id}`, { method: 'DELETE' });

// Sensitive words
export const getSensitiveWords = () => fetchApi('/sensitive');
export const addSensitiveWord = (word: string) =>
  fetchApi('/sensitive', { method: 'POST', body: JSON.stringify({ word }) });
export const deleteSensitiveWord = (id: number) =>
  fetchApi(`/sensitive/${id}`, { method: 'DELETE' });
export const scanSensitiveWord = (word: string) =>
  fetchApi('/sensitive/scan', { method: 'POST', body: JSON.stringify({ word }) });

// Comments (admin)
export const getAllComments = (type: 'shop' | 'dish') =>
  fetchApi(`/ratings/admin/all?type=${type}`);
export const deleteComment = (id: number, type: 'shop' | 'dish') =>
  fetchApi(`/ratings/${id}?type=${type}`, { method: 'DELETE' });
