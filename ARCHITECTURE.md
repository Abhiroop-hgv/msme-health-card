# MSME Health Card — Project Architecture

## Overview

This project follows a **layered architecture** separating concerns between UI, business logic, and data access. This structure makes it easy to swap mock implementations with real backend services later.

```
src/
├── frontend/              # User interface layer
│   ├── components/        # Reusable UI components
│   ├── pages/            # Page containers (route handlers)
│   ├── hooks/            # Custom React hooks (future)
│   ├── App.jsx           # Root router
│   └── main.jsx          # Entry point
├── services/             # Business logic & API integration
│   ├── api/              # Public API layer (data access abstraction)
│   ├── logic/            # Pure business logic (scoring, recommendations, etc)
│   └── mock/             # Mock data fixtures & mock implementations
├── shared/               # Shared code (future)
│   ├── constants/        # Global constants
│   ├── types/            # JSDoc type definitions
│   └── utils/            # Utility functions
├── styles/               # Global CSS
└── index.css
```

---

## Layer Responsibilities

### 1. Frontend (UI Layer)
**Location:** `src/frontend/`

- **Components** (`components/`): Reusable, dumb UI widgets
  - `ScoreRing` — circular progress display
  - `MetricBar` — horizontal progress bar
  - `CredibilityBanner` — status banner
  - `AssistantPanel` — chat widget
  - `TrendChart` — generic recharts wrapper

- **Pages** (`pages/`): Smart containers that own routing & state
  - `Dashboard` — work queue, PAN lookup
  - `HealthCard` — the hero card (scores + metrics)
  - `AnomalyDrilldown` — evidence & forecast charts
  - `DecisionScreen` — human-in-the-loop decision form
  - `ImprovementRoadmap` — borrower roadmap

**Import paths:** components import from `services/api/` and `services/logic/`

---

### 2. Services Layer

#### A. **API Layer** (`services/api/`)
**Responsibility:** Abstract away data sources (mock → real backend)

Currently:
- `dataService.js` — reads mock JSON, exposes `BUSINESSES`, `getBusinessData()`, `findBusinessByPan()`

Future (Phase 6+):
- Replace mock reads with HTTP calls to the Python backend
- Example: `getBusinessData(id)` will call `POST /api/businesses/{id}/analyze` instead of reading JSON

**Key pattern:**
```javascript
// Today (mock):
import lakshmiData from '../mock/lakshmi_garments.json';

// Tomorrow (real backend):
export async function getBusinessData(id) {
  const res = await fetch(`/api/businesses/${id}`);
  return res.json();
}
```

#### B. **Logic Layer** (`services/logic/`)
**Responsibility:** Pure business logic, independent of UI or data source

Modules:
- `scoringService.js` — computes the 6 health metrics & credibility score
- `recommendationService.js` — system recommendation (Approve/Refer/Decline)
- `forecastService.js` — cash-flow forecast (linear-trend stub, replaced by Prophet in Phase 6)
- `roadmapService.js` — borrower improvement actions
- `mlService.js` — anomaly detection (Isolation Forest stub), scorecard weights
- `assistantService.js` — grounded Q&A (rule-based mock, replaced by real LLM in Phase 7)

**Key pattern:**
```javascript
// Pure functions: given data, return insights
export function computeScores(data) {
  // no side effects, no API calls
  return { healthScore, credibilityScore, metrics, anomalies };
}
```

#### C. **Mock Layer** (`services/mock/`)
**Responsibility:** Fixture data & mock implementations

- `lakshmi_garments.json` — healthy business fixture
- `sharma_traders.json` — fraudulent business fixture
- (Future: mock ML responses, mock API retry logic)

---

## Data Flow

```
Dashboard Page
    ↓
  User enters PAN
    ↓
  dataService.findBusinessByPan()  [API layer]
    ↓
  Navigates to /card/:id
    ↓
  HealthCard Page
    ↓
  dataService.getBusinessData(id)  [API layer]
    ↓
  scoringService.computeScores(data)  [Logic layer]
    ↓
  Renders component with scores
    ↓
  User clicks "Evidence & Forecast"
    ↓
  AnomalyDrilldown Page
    ↓
  mlService.scoreAnomalies(data)  [Logic layer + mock]
    ↓
  forecastService.forecastCashFlow(data)  [Logic layer]
    ↓
  Renders charts
```

---

## Import Patterns

### Pages importing services

```javascript
// ✅ Correct
import { getBusinessData } from '../../services/api/dataService';
import { computeScores } from '../../services/logic/scoringService';

// ✅ Or with barrel exports:
import { getBusinessData } from '../../services/api';
import { computeScores } from '../../services/logic';
```

### Pages importing components

```javascript
// ✅ Correct (relative, same level)
import { AssistantPanel } from '../components';
// or
import AssistantPanel from '../components/AssistantPanel';
```

### Components importing services

```javascript
// ✅ Correct
import { askAssistant } from '../../services/logic/assistantService';
```

---

## Adding New Features

### Example: Add a new metric to the Health Score

1. **Add logic** → `services/logic/scoringService.js`
   - New calculation function

2. **Page uses it** → `frontend/pages/HealthCard.jsx`
   - Import `computeScores` (already does)
   - No changes needed; it auto-includes the new metric

### Example: Swap mock data for real API

1. **Update API layer** → `services/api/dataService.js`
   ```javascript
   // Replace JSON import with HTTP call
   export async function getBusinessData(id) {
     const res = await fetch(`${API_BASE}/businesses/${id}/analyze`);
     return res.json();
   }
   ```

2. **Pages work unchanged**
   - They already call `getBusinessData()`
   - No import changes needed

---

## Future Reorganization

As the project scales:

```
src/
├── frontend/
│   ├── components/
│   ├── pages/
│   ├── hooks/           ← custom useScore(), useForecast()
│   ├── context/         ← global state (officer, business session)
│   ├── App.jsx
│   └── main.jsx
├── services/
│   ├── api/
│   │   ├── auth.js      ← login, token refresh
│   │   ├── businesses.js
│   │   └── index.js
│   ├── logic/           ← unchanged
│   └── mock/            ← unchanged
├── shared/
│   ├── constants/       ← API URLs, thresholds
│   ├── types/           ← Business, DecisionResult, etc
│   └── utils/           ← formatCurrency, calcScore, etc
└── styles/
```

---

## For Backend Integration (Phase 6)

The **Python service** will replace these:
- `services/logic/mlService.js` → call `POST /api/ml/anomalies` + `POST /api/ml/forecast`
- `services/logic/forecastService.js` → call `POST /api/forecast/prophet`

The **Python service will NOT replace**:
- `services/logic/scoringService.js` — stays in frontend (fast, deterministic)
- `services/logic/recommendationService.js` — stays in frontend (rule-based)
- `services/api/dataService.js` — will call the backend but wrapper stays

---

## Debugging

### "Module not found" error?
1. Check import path relative to **your file's location**, not the project root
2. Barrel exports in `index.js` make imports cleaner
3. Use VS Code's "Go to Definition" to verify paths

### Adding a new service file?
1. Create it in `services/logic/` (if business logic) or `services/api/` (if data access)
2. Add an export to the barrel `index.js` in that folder
3. Update `ARCHITECTURE.md` if it's a major module

### Swapping mock for real backend?
1. Only change `services/api/dataService.js`
2. Other layers unchanged
3. Test that pages still render

---

## Deployment

- `npm run build` → `dist/` folder (static files only, no backend needed for demo)
- All mocks are self-contained; no backend required to run Phase 1–5
- Netlify/Vercel drag-and-drop the `dist/` folder

---

## Summary

| Layer | Purpose | Location | Imports From |
|-------|---------|----------|--------------|
| **Frontend (UI)** | React components & pages | `frontend/` | `services/` |
| **API Layer** | Data abstraction (mock → backend) | `services/api/` | `services/mock/` |
| **Logic Layer** | Pure business functions | `services/logic/` | Nothing (pure) |
| **Mock Layer** | Test fixtures | `services/mock/` | — |

This structure **scales easily** and **keeps concerns separated** — swap implementations without breaking UI.
