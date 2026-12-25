import {
  ApiError,
  type AlertsQuery,
  type Alert,
  type DashboardSummary,
  type Health,
  type LoginResponse,
  type PaginatedAlerts,
  type ReadingsQuery,
  type ReadingsResponse,
  type Sensor,
  type SensorsResponse,
  type ThresholdDetail,
  type UpdateThresholdRequest,
  type User,
} from './types';

export interface ApiClient {
  login: (username: string, password: string) => Promise<LoginResponse>;
  me: () => Promise<User>;
  getSensors: () => Promise<SensorsResponse>;
  getSensor: (id: string) => Promise<Sensor>;
  getReadings: (id: string, query?: ReadingsQuery) => Promise<ReadingsResponse>;
  getThreshold: (id: string) => Promise<ThresholdDetail>;
  updateThreshold: (id: string, body: UpdateThresholdRequest) => Promise<ThresholdDetail>;
  getAlerts: (query?: AlertsQuery) => Promise<PaginatedAlerts>;
  getAlert: (id: number) => Promise<Alert>;
  ackAlert: (id: number) => Promise<Alert>;
  getSummary: () => Promise<DashboardSummary>;
  getHealth: () => Promise<Health>;
}

const TOKEN_KEY = 'coldstorage.token';
const USER_KEY = 'coldstorage.user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredSession(login: LoginResponse): void {
  localStorage.setItem(TOKEN_KEY, login.token);
  localStorage.setItem(USER_KEY, JSON.stringify(login.user));
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as User) : null;
}

export function clearStoredSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function parseError(res: Response): Promise<never> {
  let code = 'INTERNAL_ERROR' as const;
  let message = `HTTP ${res.status}`;
  try {
    const body = (await res.json()) as { error?: { code?: string; message?: string } };
    if (body.error?.code) code = body.error.code as typeof code;
    if (body.error?.message) message = body.error.message;
  } catch {
    // Giữ message mặc định khi body không phải JSON lỗi theo contract.
  }
  throw new ApiError(res.status, code, message);
}

export class HttpApiClient implements ApiClient {
  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = getStoredToken();
    const res = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
    if (!res.ok) await parseError(res);
    return (await res.json()) as T;
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    const data = await this.request<LoginResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setStoredSession(data);
    return data;
  }

  me(): Promise<User> {
    return this.request<User>('/api/v1/auth/me');
  }

  getSensors(): Promise<SensorsResponse> {
    return this.request<SensorsResponse>('/api/v1/sensors');
  }

  getSensor(id: string): Promise<Sensor> {
    return this.request<Sensor>(`/api/v1/sensors/${encodeURIComponent(id)}`);
  }

  getReadings(id: string, query: ReadingsQuery = {}): Promise<ReadingsResponse> {
    const params = new URLSearchParams();
    if (query.from) params.set('from', query.from);
    if (query.to) params.set('to', query.to);
    if (query.interval) params.set('interval', query.interval);
    const qs = params.toString();
    return this.request<ReadingsResponse>(
      `/api/v1/sensors/${encodeURIComponent(id)}/readings${qs ? `?${qs}` : ''}`,
    );
  }

  getThreshold(id: string): Promise<ThresholdDetail> {
    return this.request<ThresholdDetail>(`/api/v1/sensors/${encodeURIComponent(id)}/threshold`);
  }

  updateThreshold(id: string, body: UpdateThresholdRequest): Promise<ThresholdDetail> {
    return this.request<ThresholdDetail>(`/api/v1/sensors/${encodeURIComponent(id)}/threshold`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  getAlerts(query: AlertsQuery = {}): Promise<PaginatedAlerts> {
    const params = new URLSearchParams();
    if (query.status?.length) params.set('status', query.status.join(','));
    if (query.type) params.set('type', query.type);
    if (query.sensorId) params.set('sensorId', query.sensorId);
    if (query.from) params.set('from', query.from);
    if (query.to) params.set('to', query.to);
    params.set('page', String(query.page ?? 1));
    params.set('size', String(query.size ?? 50));
    return this.request<PaginatedAlerts>(`/api/v1/alerts?${params.toString()}`);
  }

  getAlert(id: number): Promise<Alert> {
    return this.request<Alert>(`/api/v1/alerts/${id}`);
  }

  ackAlert(id: number): Promise<Alert> {
    return this.request<Alert>(`/api/v1/alerts/${id}/ack`, { method: 'POST' });
  }

  getSummary(): Promise<DashboardSummary> {
    return this.request<DashboardSummary>('/api/v1/dashboard/summary');
  }

  getHealth(): Promise<Health> {
    return this.request<Health>('/api/v1/health');
  }
}
