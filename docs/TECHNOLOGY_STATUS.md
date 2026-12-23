# BusSaathi technology status

This file distinguishes technologies that are actually used from optional packages and future integrations. Having a package name in `frontend/package.json` does not mean the feature is already built or connected.

## Implemented in the Flask application

- Python, Flask, HTML5, CSS3 and vanilla JavaScript.
- NumPy and scikit-learn RandomForestRegressor using synthetic training data.
- SQLite persistence for activity, demo booking records, trip seat claims and custom routes.
- SVG schematic bus-network display and CSS bus/road animations.
- LocalStorage for saved routes and theme preference.
- Optional Leaflet + OpenStreetMap overview (requires internet access to tile server).
- Optional Chart.js delay visualization (requires its CDN to load).
- PWA manifest and service-worker shell cache.
- Role checks for admin, driver and depot routes; passenger is a demo account role.
- Rule-based local assistant. It is not a generative-AI model.

## Included in the separate React starter

- React, TypeScript, Vite and Tailwind CSS.
- Motion for React animations, GSAP, Lucide icons.
- Leaflet + React Leaflet map, Recharts charts.
- TanStack Query and Axios for API data fetching.
- Socket.IO client dependency for a future real-time connection (no Socket.IO server is configured yet).
- Optional packages listed for Lottie, Rive, Three.js, React Three Fiber and Drei (extension points, not yet used in the starter screen).

## Not integrated / future work

- Next.js, Vue, Angular, Svelte, Bootstrap, Material UI, shadcn/ui and other alternative frontend stacks. Do not mix all frameworks into one app; select one stack.
- FastAPI, Node.js, Express, Django and other alternative backends. The current backend remains Flask.
- PostgreSQL, MySQL, MongoDB, Firebase and Supabase. The current app uses SQLite.
- OpenAI/Gemini/Hugging Face API calls and LangChain. No external AI provider is called.
- Real GPS device/provider feeds, MSRTC integration, vehicle telemetry, road-routing and live traffic APIs.
- Production WebSocket/Socket.IO server, FCM push delivery, SMS, email and WebRTC.
- Auth0, Clerk, OAuth, passkeys, production account registration, password reset, hardened CSRF protection and audited authorization.
- Real ticket issuance, payment gateway integration, refund handling and passenger identity verification.
- Three.js/R3F scenes, Spline scenes, actual Lottie/Rive assets, Blender/After Effects assets.
- Docker, cloud deployment, GitHub Actions CI/CD, Sentry, load testing and production operations.

## Notes

- OpenStreetMap tiles and Leaflet show a map background; the bus markers are interpolated from simulated route progress and approximate town coordinates. They are not live GPS.
- The Random Forest model is trained using generated sample values, not historical MSRTC operational data. Its estimates are for demonstration only.
- Demo credentials are printed to the terminal if the environment variables are missing. Configure secrets before any shared deployment.
- PWA caching covers the shell only. API responses are not cached, and the app is not a complete offline booking system.
