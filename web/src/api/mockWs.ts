import { mockApiClient } from './mockClient';
import { MOCK_TEMP_RANGE } from './mockData';
import type { Alert, WsClient, WsEventHandler } from './types';

const isoNow = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
const rand = (min: number, max: number) => min + Math.random() * (max - min);

// Mock WebSocket theo mục 4-5 API contract: envelope {event, ts, data},
// reading.new mỗi 2 giây cho 5 sensor, thỉnh thoảng alert.raised / sensor.status.
export class MockWsClient implements WsClient {
  private handlers = new Set<WsEventHandler>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private tick = 0;
  private nextAlertId = 100;

  connect(): void {
    if (this.timer) return;
    this.emitPongSoon();
    this.timer = setInterval(() => this.onTick(), 2000);
  }

  close(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  subscribe(handler: WsEventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  private emit(event: Parameters<WsEventHandler>[0]): void {
    this.handlers.forEach((h) => h(event));
  }

  private emitPongSoon(): void {
    setTimeout(() => this.emit({ event: 'pong', ts: isoNow(), data: {} }), 300);
  }

  private onTick(): void {
    this.tick += 1;
    const sensors = mockApiClient.sensors;
    const sensor = sensors[this.tick % sensors.length];
    if (!sensor || sensor.status !== 'ONLINE') return;

    const range = MOCK_TEMP_RANGE[sensor.id] ?? { min: 0, max: 8 };
    const temperature = +rand(range.min + 1.5, range.max - 1.5).toFixed(1);
    const humidity = +rand(55, 78).toFixed(1);
    const measuredAt = isoNow();

    sensor.latestReading = { temperature, humidity, doorOpen: false, measuredAt };
    sensor.lastSeenAt = measuredAt;

    this.emit({
      event: 'reading.new',
      ts: measuredAt,
      data: { sensorId: sensor.id, temperature, humidity, doorOpen: false, measuredAt },
    });

    // Mỗi ~5 tick: đổi trạng thái một sensor (mock sensor.status).
    if (this.tick % 5 === 0) {
      const target = sensors[(this.tick + 2) % sensors.length];
      target.status = target.status === 'ONLINE' ? 'OFFLINE' : 'ONLINE';
      target.lastSeenAt = isoNow();
      this.emit({
        event: 'sensor.status',
        ts: isoNow(),
        data: { sensorId: target.id, status: target.status, lastSeenAt: target.lastSeenAt },
      });
    }

    // Thỉnh thoảng phát alert.raised và ghi vào store mock để GET /alerts thấy được.
    if (this.tick % 7 === 0) {
      const alert: Alert = {
        id: this.nextAlertId++,
        sensorId: sensor.id,
        type: 'HIGH_TEMP',
        severity: 'WARNING',
        status: 'ACTIVE',
        message: `${sensor.id}: ${temperature}°C vượt ngưỡng tối đa ${sensor.threshold.maxTemp}°C`,
        reason: null,
        value: temperature,
        threshold: sensor.threshold.maxTemp,
        raisedAt: isoNow(),
        acknowledgedAt: null,
        acknowledgedBy: null,
        resolvedAt: null,
      };
      mockApiClient.alerts.unshift(alert);
      sensor.activeAlertCount += 1;
      this.emit({ event: 'alert.raised', ts: isoNow(), data: alert });
    }
  }
}

export const mockWsClient = new MockWsClient();
