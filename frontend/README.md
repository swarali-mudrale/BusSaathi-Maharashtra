# React + TypeScript frontend starter

This is an optional modernization starter. The original Flask + HTML/CSS/JavaScript app remains the default interface at port 5000.

## Start

1. Start the Flask backend from the project root: `python app.py`.
2. In another terminal: `cd frontend`.
3. Install dependencies: `npm install`.
4. Start the frontend: `npm run dev`.
5. Open the Vite URL printed by the terminal (normally `http://localhost:5173`).

Vite proxies `/api` requests to `http://127.0.0.1:5000`.

## Stack in this starter

- React + TypeScript + Vite
- Tailwind CSS
- Motion for React and GSAP
- Leaflet + React Leaflet
- Recharts
- Lucide icons
- TanStack Query + Axios

The package manifest also includes optional extension libraries for Rive, Lottie, Three.js and React Three Fiber. Those are not yet used by the starter screen. Add them only when you build a real feature that needs them.

This is not yet a production build and does not replace the main Flask templates. Migrate one screen at a time and verify role permissions, accessibility and feature parity before switching the default interface.
