import { HttpApiClient, type ApiClient } from './client';
import { mockApiClient } from './mockClient';
import { mockWsClient } from './mockWs';
import { realWsClient } from './wsClient';
import type { WsClient } from './types';

// Bật toàn bộ mock (REST + WebSocket) bằng VITE_USE_MOCK=true trong web/.env.local.
// Khi server sẵn sàng: đặt false (hoặc bỏ biến) để dùng HTTP/WebSocket thật qua proxy Vite.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export const api: ApiClient = USE_MOCK ? mockApiClient : new HttpApiClient();
export const ws: WsClient = USE_MOCK ? mockWsClient : realWsClient;

export * from './types';
export * from './client';
