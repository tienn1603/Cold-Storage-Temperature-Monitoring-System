import type { ApiClient } from './client';
import { ApiError } from './types';
import {
  initialAlerts,
  initialSensors,
  MOCK_THRESHOLD_UPDATED_AT,
  MOCK_USERS,
  MOCK_TEMP_RANGE,
} from './mockData';
import type {
  Alert,
  AlertsQuery,
  DashboardSummary,
  Health,
  LoginResponse,
  PaginatedAlerts,
  ReadingPoint,
  ReadingsQuery,
  ReadingsResponse,
  Sensor,
  ThresholdDetail,
  UpdateThresholdRequest,
  User,
  ReadingInterval,
} from './types';
import { getStoredUser, setStoredSession } from './client';

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const INTERVAL_MS: Record<Exclude<ReadingInterval, 'raw'>, number> = {
  '1m': 60_000,
  '5m': 300_000,
  '1h': 3_600_000,
};

export class MockApiClient implements ApiClient {
  sensors: Sensor[] = clone(initialSensors);
  alerts: Alert[] = clone(initialAlerts);
  private thresholdUpdatedAt = MOCK_THRESHOLD_UPDATED_AT;

  async login(username: string, password: string): Promise<LoginResponse> {
    await delay();
    const account = Object.values(MOCK_USERS).find((u) => u.username === username);
    if (!account || account.password !== password) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Sai tên đăng nhập hoặc mật khẩu');
    }
    const user: User = { id: account.id, username: account.username, role: account.role };
    const data: LoginResponse = {
      token: `mock-jwt-${user.username}`,
      expiresAt: new Date(Date.now() + 8 * 3600_000).toISOString(),
      user,
    };
    setStoredSession(data);
    return data;
  }

  async me(): Promise<User> {
    await delay();
    const user = getStoredUser();
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Chưa đăng nhập');
    return user;
  }

  async getSensors() {
    await delay();
    return { items: clone(this.sensors) };
  }

  async getSensor(id: string): Promise<Sensor> {
    await delay();
    const s = this.sensors.find((x) => x.id === id);
    if (!s) throw new ApiError(404, 'NOT_FOUND', `Không tìm thấy sensor ${id}`);
    return clone(s);
  }

  async getReadings(id: string, query: ReadingsQuery = {}): Promise<ReadingsResponse> {
    await delay();
    const sensor = await this.getSensor(id);
    const interval = (query.interval ?? 'raw') as ReadingInterval;
    const to = query.to ? new Date(query.to) : new Date();
    const from = query.from ? new Date(query.from) : new Date(to.getTime() - 3600_000);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Khoảng from/to không hợp lệ');
    }
    const stepMs = interval === 'raw' ? 2_000 : INTERVAL_MS[interval];
    const points: ReadingPoint[] = [];
    const range = MOCK_TEMP_RANGE[id] ?? { min: 0, max: 8 };
    const center = (range.min + range.max) / 2;
    if (interval === 'raw') {
      const latest = sensor.latestReading;
      if (latest) {
        points.push({
          ts: latest.measuredAt,
          temperature: latest.temperature,
          minTemp: latest.temperature,
          maxTemp: latest.temperature,
          humidity: latest.humidity,
          count: 1,
        });
      }
    } else {
      for (let t = from.getTime(); t < to.getTime() && points.length <= 2000; t += stepMs) {
        const wave = Math.sin(t / 300_000) * 1.2;
        const temp = center + wave;
        points.push({
          ts: new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z'),
          temperature: +temp.toFixed(2),
          minTemp: +(temp - 0.7).toFixed(2),
          maxTemp: +(temp + 0.7).toFixed(2),
          humidity: +(65 + Math.sin(t / 600_000 + 1) * 8).toFixed(1),
          count: Math.max(1, Math.round(stepMs / 2000)),
        });
      }
    }
    if (points.length > 2000) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Quá 2000 điểm, hãy tăng interval (1m/5m/1h)',
      );
    }
    return {
      sensorId: id,
      interval,
      from: from.toISOString().replace(/\.\d{3}Z$/, 'Z'),
      to: to.toISOString().replace(/\.\d{3}Z$/, 'Z'),
      points,
    };
  }

  async getThreshold(id: string): Promise<ThresholdDetail> {
    const s = await this.getSensor(id);
    return { sensorId: id, ...clone(s.threshold), updatedAt: this.thresholdUpdatedAt };
  }

  async updateThreshold(id: string, body: UpdateThresholdRequest): Promise<ThresholdDetail> {
    await delay();
    const user = getStoredUser();
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Chưa đăng nhập');
    if (user.role !== 'ADMIN') throw new ApiError(403, 'FORBIDDEN', 'Chỉ ADMIN mới sửa được ngưỡng');
    if (!(body.minTemp < body.maxTemp)) throw new ApiError(400, 'VALIDATION_ERROR', 'minTemp phải nhỏ hơn maxTemp');
    if (body.breachCount < 1 || body.breachCount > 10) throw new ApiError(400, 'VALIDATION_ERROR', 'breachCount phải từ 1 đến 10');
    if (body.hysteresis < 0) throw new ApiError(400, 'VALIDATION_ERROR', 'hysteresis phải >= 0');
    const s = this.sensors.find((x) => x.id === id);
    if (!s) throw new ApiError(404, 'NOT_FOUND', `Không tìm thấy sensor ${id}`);
    s.threshold = { ...body };
    this.thresholdUpdatedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return { sensorId: id, ...clone(s.threshold), updatedAt: this.thresholdUpdatedAt };
  }

  async getAlerts(query: AlertsQuery = {}): Promise<PaginatedAlerts> {
    await delay();
    let items = [...this.alerts].sort((a, b) => b.raisedAt.localeCompare(a.raisedAt));
    if (query.status?.length) items = items.filter((a) => query.status!.includes(a.status));
    if (query.type) items = items.filter((a) => a.type === query.type);
    if (query.sensorId) items = items.filter((a) => a.sensorId === query.sensorId);
    if (query.from) items = items.filter((a) => a.raisedAt >= query.from!);
    if (query.to) items = items.filter((a) => a.raisedAt < query.to!);
    const page = query.page ?? 1;
    const size = Math.min(query.size ?? 50, 200);
    const total = items.length;
    return { items: clone(items.slice((page - 1) * size, page * size)), page, size, total };
  }

  async getAlert(id: number): Promise<Alert> {
    await delay();
    const a = this.alerts.find((x) => x.id === id);
    if (!a) throw new ApiError(404, 'NOT_FOUND', `Không tìm thấy cảnh báo ${id}`);
    return clone(a);
  }

  async ackAlert(id: number): Promise<Alert> {
    await delay();
    const user = getStoredUser();
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Chưa đăng nhập');
    if (user.role !== 'ADMIN') throw new ApiError(403, 'FORBIDDEN', 'Chỉ ADMIN mới ack được');
    const a = this.alerts.find((x) => x.id === id);
    if (!a) throw new ApiError(404, 'NOT_FOUND', `Không tìm thấy cảnh báo ${id}`);
    if (a.status === 'RESOLVED' || a.status === 'ACKNOWLEDGED') {
      throw new ApiError(409, 'CONFLICT', 'Cảnh báo không còn ở trạng thái cho phép ack');
    }
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    a.acknowledgedAt = now;
    a.acknowledgedBy = user.id;
    a.status = a.type === 'DATA_ANOMALY' ? 'RESOLVED' : 'ACKNOWLEDGED';
    if (a.status === 'RESOLVED') a.resolvedAt = now;
    return clone(a);
  }

  async getSummary(): Promise<DashboardSummary> {
    await delay();
    const open = this.alerts.filter((a) => a.status !== 'RESOLVED');
    return {
      sensorsTotal: this.sensors.length,
      sensorsOnline: this.sensors.filter((s) => s.status === 'ONLINE').length,
      sensorsOffline: this.sensors.filter((s) => s.status === 'OFFLINE').length,
      activeAlerts: open.length,
      criticalAlerts: open.filter((a) => a.severity === 'CRITICAL').length,
      updatedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    };
  }

  async getHealth(): Promise<Health> {
    await delay();
    return {
      status: 'UP',
      db: 'UP',
      connectedSensors: this.sensors.filter((s) => s.status === 'ONLINE').length,
      uptimeSec: 5230,
    };
  }
}

export const mockApiClient = new MockApiClient();
