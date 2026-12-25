import { useEffect, useState } from 'react';
import { api, ws, USE_MOCK } from '../api';
import type { DashboardSummary, Sensor, WsServerEvent } from '../api/types';

export default function SetupCheckPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [events, setEvents] = useState<WsServerEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [s, list] = await Promise.all([api.getSummary(), api.getSensors()]);
        if (!cancelled) {
          setSummary(s);
          setSensors(list.items);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Lỗi không xác định');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    const unsubscribe = ws.subscribe((event) => {
      setEvents((prev) => [event, ...prev].slice(0, 8));
      if (event.event === 'reading.new') {
        setSensors((prev) =>
          prev.map((sensor) =>
            sensor.id === event.data.sensorId
              ? {
                  ...sensor,
                  latestReading: {
                    temperature: event.data.temperature,
                    humidity: event.data.humidity,
                    doorOpen: event.data.doorOpen,
                    measuredAt: event.data.measuredAt,
                  },
                  lastSeenAt: event.ts,
                }
              : sensor,
          ),
        );
      }
    });
    ws.connect();
    return () => {
      cancelled = true;
      unsubscribe();
      ws.close();
    };
  }, []);

  if (loading) return <p>Đang tải dữ liệu mock…</p>;
  if (error) return <p role="alert">Lỗi: {error}</p>;

  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Cold Storage Dashboard — Setup check</h1>
      <p>
        Chế độ: <strong>{USE_MOCK ? 'MOCK (VITE_USE_MOCK=true)' : 'API thật qua proxy 8080'}</strong>
      </p>
      {summary && (
        <p>
          Tổng sensor: {summary.sensorsTotal} · Online: {summary.sensorsOnline} · Offline:{' '}
          {summary.sensorsOffline} · Cảnh báo mở: {summary.activeAlerts} · Critical:{' '}
          {summary.criticalAlerts}
        </p>
      )}
      <h2>Sensors</h2>
      <ul>
        {sensors.map((s) => (
          <li key={s.id}>
            {s.id} — {s.name} ({s.status}) · Nhiệt độ:{' '}
            {s.latestReading ? `${s.latestReading.temperature}°C` : 'chưa có'} · Ngưỡng{' '}
            {s.threshold.minTemp}…{s.threshold.maxTemp}°C · Cảnh báo mở: {s.activeAlertCount}
          </li>
        ))}
      </ul>
      <h2>Sự kiện WebSocket gần nhất</h2>
      {events.length === 0 ? (
        <p>Chưa có sự kiện (mock phát reading.new mỗi 2 giây).</p>
      ) : (
        <ul>
          {events.map((e, i) => (
            <li key={`${e.ts}-${i}`}>
              {e.ts} — {e.event}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
