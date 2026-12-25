// Kiểu dữ liệu khớp từng field với API contract (docs/API.md v1.0).
// Không tự thêm field/endpoint ngoài contract.

export type UserRole = 'ADMIN' | 'VIEWER';

export interface User {
  id: number;
  username: string;
  role: UserRole;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: User;
}

export type SensorStatus = 'ONLINE' | 'OFFLINE';

export interface Reading {
  temperature: number;
  humidity: number | null;
  doorOpen: boolean;
  measuredAt: string;
}

export interface Threshold {
  minTemp: number;
  maxTemp: number;
  breachCount: number;
  hysteresis: number;
}

export interface ThresholdDetail extends Threshold {
  sensorId: string;
  updatedAt: string;
}

export interface UpdateThresholdRequest {
  minTemp: number;
  maxTemp: number;
  breachCount: number;
  hysteresis: number;
}

export interface Sensor {
  id: string;
  name: string;
  location: string | null;
  status: SensorStatus;
  enabled: boolean;
  lastSeenAt: string | null;
  latestReading: Reading | null;
  threshold: Threshold;
  activeAlertCount: number;
}

export interface SensorsResponse {
  items: Sensor[];
}

export type ReadingInterval = 'raw' | '1m' | '5m' | '1h';

export interface ReadingPoint {
  ts: string;
  temperature: number;
  minTemp: number;
  maxTemp: number;
  humidity: number | null;
  count: number;
}

export interface ReadingsResponse {
  sensorId: string;
  interval: ReadingInterval;
  from: string;
  to: string;
  points: ReadingPoint[];
}

export interface ReadingsQuery {
  from?: string;
  to?: string;
  interval?: ReadingInterval;
}

export type AlertType = 'HIGH_TEMP' | 'LOW_TEMP' | 'SENSOR_OFFLINE' | 'DATA_ANOMALY';
export type AlertSeverity = 'WARNING' | 'CRITICAL';
export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';

export interface Alert {
  id: number;
  sensorId: string;
  type: AlertType;
  severity: AlertSeverity;
  status: AlertStatus;
  message: string;
  reason: string | null;
  value: number | null;
  threshold: number | null;
  raisedAt: string;
  acknowledgedAt: string | null;
  acknowledgedBy: number | null;
  resolvedAt: string | null;
}

export interface AlertsQuery {
  status?: AlertStatus[];
  type?: AlertType;
  sensorId?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface PaginatedAlerts {
  items: Alert[];
  page: number;
  size: number;
  total: number;
}

export interface DashboardSummary {
  sensorsTotal: number;
  sensorsOnline: number;
  sensorsOffline: number;
  activeAlerts: number;
  criticalAlerts: number;
  updatedAt: string;
}

export interface Health {
  status: string;
  db: string;
  connectedSensors: number;
  uptimeSec: number;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// --- WebSocket (mục 4 API contract) ---

export interface ReadingNewData {
  sensorId: string;
  temperature: number;
  humidity: number | null;
  doorOpen: boolean;
  measuredAt: string;
}

export interface SensorStatusData {
  sensorId: string;
  status: SensorStatus;
  lastSeenAt: string;
}

export type WsServerEvent =
  | { event: 'reading.new'; ts: string; data: ReadingNewData }
  | { event: 'sensor.status'; ts: string; data: SensorStatusData }
  | { event: 'alert.raised'; ts: string; data: Alert }
  | { event: 'alert.updated'; ts: string; data: Alert }
  | { event: 'pong'; ts: string; data: Record<string, never> };

export type WsEventHandler = (event: WsServerEvent) => void;

export interface WsClient {
  connect: () => void;
  close: () => void;
  subscribe: (handler: WsEventHandler) => () => void;
}
