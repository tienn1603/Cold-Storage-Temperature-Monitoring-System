import type { Alert, Sensor, Threshold } from './types';

// Dữ liệu seed khớp V2__seed_demo_data.sql (5 sensor) và JSON mẫu trong docs/API.md.
export const MOCK_USERS = {
  admin: { id: 1, username: 'admin', role: 'ADMIN' as const, password: 'admin123' },
  viewer: { id: 2, username: 'viewer', role: 'VIEWER' as const, password: 'viewer123' },
};

const coldThreshold: Threshold = { minTemp: -25.0, maxTemp: -15.0, breachCount: 2, hysteresis: 0.5 };
const coolThreshold: Threshold = { minTemp: 0.0, maxTemp: 8.0, breachCount: 2, hysteresis: 0.5 };

export const MOCK_THRESHOLD_UPDATED_AT = '2026-12-21T08:00:00Z';

export const initialSensors: Sensor[] = [
  {
    id: 'S-001',
    name: 'Kho đông A - Cảm biến 1',
    location: 'Kho đông A, góc trái',
    status: 'ONLINE',
    enabled: true,
    lastSeenAt: '2026-12-21T08:30:02Z',
    latestReading: { temperature: -18.4, humidity: 62.5, doorOpen: false, measuredAt: '2026-12-21T08:30:00Z' },
    threshold: { ...coldThreshold },
    activeAlertCount: 0,
  },
  {
    id: 'S-002',
    name: 'Kho đông A - Cảm biến 2',
    location: 'Kho đông A, góc phải',
    status: 'ONLINE',
    enabled: true,
    lastSeenAt: '2026-12-21T08:30:02Z',
    latestReading: { temperature: -19.1, humidity: 64.0, doorOpen: false, measuredAt: '2026-12-21T08:30:00Z' },
    threshold: { ...coldThreshold },
    activeAlertCount: 0,
  },
  {
    id: 'S-003',
    name: 'Kho đông B - Cảm biến 1',
    location: 'Kho đông B, cửa ra vào',
    status: 'ONLINE',
    enabled: true,
    lastSeenAt: '2026-12-21T08:30:01Z',
    latestReading: { temperature: -17.8, humidity: 60.2, doorOpen: true, measuredAt: '2026-12-21T08:30:00Z' },
    threshold: { ...coldThreshold },
    activeAlertCount: 0,
  },
  {
    id: 'S-004',
    name: 'Kho mát - Cảm biến 1',
    location: 'Kho mát, giữa kho',
    status: 'OFFLINE',
    enabled: true,
    lastSeenAt: '2026-12-21T08:12:40Z',
    latestReading: { temperature: 4.1, humidity: 70.2, doorOpen: false, measuredAt: '2026-12-21T08:12:38Z' },
    threshold: { ...coolThreshold },
    activeAlertCount: 1,
  },
  {
    id: 'S-005',
    name: 'Kho mát - Cảm biến 2',
    location: 'Kho mát, gần cửa',
    status: 'ONLINE',
    enabled: true,
    lastSeenAt: '2026-12-21T08:30:02Z',
    latestReading: { temperature: 5.6, humidity: 68.4, doorOpen: false, measuredAt: '2026-12-21T08:30:00Z' },
    threshold: { ...coolThreshold },
    activeAlertCount: 1,
  },
];

export const initialAlerts: Alert[] = [
  {
    id: 12,
    sensorId: 'S-001',
    type: 'HIGH_TEMP',
    severity: 'WARNING',
    status: 'ACTIVE',
    message: 'S-001: -12.5°C vượt ngưỡng tối đa -15.0°C',
    reason: null,
    value: -12.5,
    threshold: -15.0,
    raisedAt: '2026-12-21T08:29:58Z',
    acknowledgedAt: null,
    acknowledgedBy: null,
    resolvedAt: null,
  },
  {
    id: 13,
    sensorId: 'S-004',
    type: 'SENSOR_OFFLINE',
    severity: 'CRITICAL',
    status: 'ACTIVE',
    message: 'S-004: mất kết nối (quá 30 giây không có tín hiệu)',
    reason: null,
    value: null,
    threshold: null,
    raisedAt: '2026-12-21T08:13:10Z',
    acknowledgedAt: null,
    acknowledgedBy: null,
    resolvedAt: null,
  },
];

// Dải nhiệt thực tế theo gợi ý mock ở mục 5 API contract.
export const MOCK_TEMP_RANGE: Record<string, { min: number; max: number }> = {
  'S-001': { min: -25, max: -15 },
  'S-002': { min: -25, max: -15 },
  'S-003': { min: -25, max: -15 },
  'S-004': { min: 0, max: 8 },
  'S-005': { min: 0, max: 8 },
};
