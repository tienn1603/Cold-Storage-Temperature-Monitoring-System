# Web Dashboard (FE)

React + Vite + TypeScript (`strict`), thư mục `web/` trong monorepo Cold Storage Temperature Monitoring System.

## Cài đặt & chạy

Yêu cầu: Node.js LTS tối thiểu 20.19 (`node -v` để kiểm tra).

```bash
cd web
npm install
copy .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev                    # http://localhost:5173
```

## Mock mode

Mặc định **mock mode bật** (`VITE_USE_MOCK=true` trong `.env.local`):

- REST mock đúng JSON mẫu trong `docs/API.md` (auth, sensors, readings, threshold, alerts, summary, health) — 5 sensor seed `S-001`…`S-005`, tài khoản demo `admin/admin123` (ADMIN) và `viewer/viewer123` (VIEWER):
  `src/api/mockClient.ts` + `src/api/mockData.ts`.
- WebSocket mock theo envelope `{event, ts, data}`: phát `reading.new` mỗi 2 giây cho 5 sensor, thỉnh thoảng `sensor.status` và `alert.raised`: `src/api/mockWs.ts`.

Khi server thật sẵn sàng: đặt `VITE_USE_MOCK=false` trong `.env.local`, khởi động lại `npm run dev`. Vite proxy `/api` và `/ws` sang `http://localhost:8080` (xem `vite.config.ts`). Client thật: `src/api/client.ts` + `src/api/wsClient.ts` (ping 25s, reconnect backoff 1s→30s).

## Quy ước

- Chỉ gọi API bằng đường dẫn tương đối `/api/v1/...` và `/ws`.
- Router dùng `HashRouter` để server không cần fallback SPA.
- Kiểu dữ liệu ở `src/api/types.ts` khớp từng field với API contract (`docs/API.md`); không tự thêm field/endpoint/event.
- Trước khi mở PR: `npm run build` và `npm run lint` không lỗi. Commit `package-lock.json`; không commit `node_modules/` và `dist/`.
- Build production ra `web/dist`, server phục vụ tĩnh tại `/` (biến `WEB_DIR`).
