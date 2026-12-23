# Remaining BusSaathi development topics

The following work remains after this update. These are future tasks, not features that should be considered complete.

## Priority 1 – Reliability and core operations

1. Persist and restore a scheduled trip inventory with seat locks and expiry rules.
2. Add automated tests for booking concurrency, authentication, route creation and role permissions.
3. Add CSRF protection, rate limiting, secure session rotation, password reset and account management.
4. Move fleet, route, depot, driver and passenger records into relational database tables with migrations.
5. Add real-time service updates using a Socket.IO/WebSocket server.

## Priority 2 – Real transport data

6. Select an authorized GPS/telematics provider and connect authenticated bus-device feeds.
7. Integrate a road-routing service for road distance and travel-time estimates.
8. Integrate a traffic source and document coverage, cost and usage limits.
9. Obtain an authorized MSRTC/open-data integration if one is available; do not scrape private systems or imply official affiliation.
10. Add GPS freshness, accuracy and offline-device indicators.

## Priority 3 – AI and analytics

11. Connect an LLM provider (Gemini or OpenAI) using environment secrets and server-side calls.
12. Add human review, safety boundaries, audit logs and cost controls for AI-supported dispatch suggestions.
13. Train/evaluate delay models using permissioned historical observations; compare against simple baselines.
14. Add demand, occupancy, route and depot analytics with exportable reports.

## Priority 4 – Passenger and staff services

15. Implement passenger registration and profile management.
16. Complete driver and depot-manager workflows and authorization rules.
17. Add verified schedules, ticketing, cancellations and refunds.
18. Integrate a payment provider only after merchant onboarding and security review.
19. Add SMS, email and push notifications using configured providers.
20. Add localization coverage for Marathi and English across every screen and message.

## Priority 5 – Frontend and operations

21. Gradually migrate the existing UI to the React starter, after confirming feature parity.
22. Add real Lottie/Rive assets and purposeful GSAP/Motion interactions.
23. Add Three.js/React Three Fiber only where 3D helps users; avoid adding decorative weight to operational screens.
24. Add accessible keyboard navigation, screen-reader labels and reduced-motion testing.
25. Add containerization, CI/CD, error monitoring, backups, load testing and production deployment.
