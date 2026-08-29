# Real-Time Network Incident Replay & Handover-Impact Visualizer

## Problem
Multi-orbit connectivity can experience congestion and weather-related link degradation.
A handover may preserve connectivity, but it may also fail to improve QoS or create repeated
route switching. This prototype replays incidents and evaluates handover outcomes.

## Scope and Boundary
This is an observability prototype. It does not select routes or control a network.
All metrics and handovers are synthetic/preconfigured.

> This project does not decide which network route to use. It replays preconfigured
> handover events and measures their quality-of-service impact. It is an observability
> and incident-analysis prototype, not a replacement for a production routing system.

## Features
- Congestion and weather-fade incident replay
- Live GEO/LEO latency, packet loss, and jitter monitoring
- Before/after handover QoS evaluation
- Route-flapping detection
- Real-time dashboard through Socket.IO
- In-memory state only

## Architecture

```
                    ┌─────────────────────────┐
                    │ React Dashboard          │
                    │ - Live metric charts     │
                    │ - Link status cards      │
                    │ - Handover event log     │
                    │ - Flapping alert         │
                    └────────────▲────────────┘
                                 │ Socket.IO
                                 │
┌────────────────┐        ┌──────┴─────────────────┐
│ Scenario Config│───────▶│ Node.js + Express       │
│ CONGESTION     │        │                          │
│ WEATHER_FADE   │        │  Replay Controller       │
└────────────────┘        │  Metric Simulator       │
                          │  Handover Analyzer      │
                          │  Flapping Detector      │
                          └──────┬──────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ In-Memory State          │
                    │ Map/arrays               │
                    │ links                    │
                    │ session                  │
                    │ metric history           │
                    │ handover events          │
                    │ flapping alerts          │
                    └─────────────────────────┘
```

**Data flow:**

```
Scenario starts
→ backend generates a metric sample each second
→ metrics are stored in memory
→ backend emits `metrics:update`
→ simulated handover event occurs
→ analyzer captures before/after windows
→ analyzer calculates QoS delta
→ flapping detector evaluates recent handovers
→ backend emits `handover:completed` and/or `flapping:detected`
→ React updates charts and log
```

## QoS Method
Latency and packet loss are normalized to a 0–1 penalty range before combining, so raw
milliseconds and percentages are never added directly:

- `normalizeLatency = clamp(latencyMs / 1500)` — ceiling set to 1500ms (not 1200ms) to
  avoid early saturation and preserve a meaningful gap between degraded GEO (~900ms)
  and severely degraded GEO (~1100–1200ms).
- `normalizePacketLoss = clamp(packetLossPercent / 20)`
- `penalty = 0.7 * latencyPenalty + 0.3 * packetLossPenalty` — the 0.7/0.3 split weights
  latency more heavily since the simulated session is a video call; this is an
  illustrative simulation policy, not a universal network standard.

The analyzer compares the average of the 5 samples immediately before a handover against
the average of the 5 samples immediately after, computes an improvement percentage, and
classifies the result: `> +5% = IMPROVED`, `< -5% = WORSENED`, otherwise `NEUTRAL`.

## Flapping Policy
A session is flagged as flapping when, within the latest **60 seconds**:
1. It has at least **3 handovers**, and
2. The average improvement across those handovers is **≤ 5%**, or
3. The route reverses direction (e.g. `GEO → LEO → GEO`, detected as "ping-pong").

These are explicit simulation defaults, chosen to make short-term churn visible while
ignoring a single ordinary handover. In production, thresholds would be tuned against
historical handover data and actual QoS recovery per switch.

## Run Locally

### Backend
```bash
cd server
npm install
npm run dev      # http://localhost:5000
```

### Frontend
```bash
cd client
npm install
npm run dev       # http://localhost:5173
```

Open `http://localhost:5173`, then click **Start Congestion** or **Start Weather Fade**.

## Tests
```bash
cd server
npm test
```
15 Jest tests covering QoS scoring, handover classification, and flapping detection
(including edge cases: zero-before-score divide-by-zero, ping-pong detection, and
below-threshold handover counts).

## Limitations
- Synthetic data — no real satellite telemetry or routing APIs
- No persistence — state resets on server restart
- Thresholds (60s window, 3 handovers, 5% neutral zone) are illustrative simulation
  defaults, not production-tuned values
- No real routing decision/control — handovers are scripted, not selected by this system

## Interview Explanation
> I studied Viasat's multi-orbit connectivity direction and found that routing itself is
> already handled by mature systems such as NetAgility and Automated PACE. I therefore
> avoided building a competing routing engine. Instead, I built an observability
> prototype that replays link-degradation incidents and evaluates the outcome of a
> handover. It measures latency, packet loss, and jitter before and after the switch,
> then classifies whether service improved. It also detects route flapping — repeated
> GEO–LEO switching that does not deliver meaningful QoS improvement. All data is
> synthetic and state is in memory because I intentionally scoped it as a focused
> real-time simulation MVP.
