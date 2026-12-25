import { getStoredToken } from './client';
import type { WsClient, WsEventHandler, WsServerEvent } from './types';

// Client thật: ws://<host>/ws?token=<jwt>, ping mỗi 25s, reconnect backoff 1,2,4,... tối đa 30s.
// Sau khi kết nối lại, thành phần sử dụng cần tự refetch GET /sensors và GET /alerts (xem API contract mục 4).
export class RealWsClient implements WsClient {
  private handlers = new Set<WsEventHandler>();
  private socket: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private backoffMs = 1000;
  private closedByUser = false;

  connect(): void {
    this.closedByUser = false;
    this.openSocket();
  }

  close(): void {
    this.closedByUser = true;
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.socket?.close();
    this.socket = null;
  }

  subscribe(handler: WsEventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  private openSocket(): void {
    const token = getStoredToken() ?? '';
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
    const socket = new WebSocket(url);
    this.socket = socket;

    socket.onopen = () => {
      this.backoffMs = 1000;
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ action: 'ping' }));
      }, 25_000);
    };

    socket.onmessage = (msg) => {
      try {
        const event = JSON.parse(String(msg.data)) as WsServerEvent;
        this.handlers.forEach((h) => h(event));
      } catch {
        // Bỏ qua message không phải JSON theo envelope contract.
      }
    };

    socket.onclose = () => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      if (!this.closedByUser) {
        const wait = this.backoffMs;
        this.backoffMs = Math.min(this.backoffMs * 2, 30_000);
        this.reconnectTimer = setTimeout(() => this.openSocket(), wait);
      }
    };
  }
}

export const realWsClient = new RealWsClient();
