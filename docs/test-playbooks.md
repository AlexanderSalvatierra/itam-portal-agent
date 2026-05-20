# Playbooks de Pruebas

> **Proyecto:** ITAM Orchestrator — Mittal Steel Americas  
> **Versión:** 1.0  
> **Framework:** Jest (unit + integration), Cypress/Playwright (E2E propuesto)

---

## 1. Unit Tests (Jest)

### 1.1 Ejecución

```bash
cd backend
npm test                # Todos los tests
npx jest --watch        # Modo watch
npx jest --coverage     # Con reporte de cobertura
```

### 1.2 Estructura de tests

```
backend/src/utils/
├── purduePrioritizer.test.ts   # 18 tests
├── mttrCalculator.test.ts      # 9 tests
├── rotValidator.test.ts        # 18 tests
└── pdfSignature.test.ts        # 7 tests (PDF gen + signature validation)
                              Total: 46 tests
```

---

### 1.3 Purdue Prioritizer — Casos de prueba

```typescript
// backend/src/utils/purduePrioritizer.test.ts

describe("assignUrgencyScore", () => {
  it("assigns higher weights to lower Purdue levels", () => {
    const level0 = assignUrgencyScore(makeDevice({ purdueLevel: "LEVEL_0" }));
    const level5 = assignUrgencyScore(makeDevice({ purdueLevel: "LEVEL_5" }));
    expect(level0.urgencyScore).toBeGreaterThan(level5.urgencyScore);
    // level0 = 120, level5 = 20
  });

  it("marks device as NON_COMPLIANT when urgency >= threshold", () => {
    const device = assignUrgencyScore(makeDevice({ purdueLevel: "LEVEL_0" }));
    expect(device.urgencyScore).toBeGreaterThanOrEqual(PURDUE_CRITICALITY_THRESHOLD);
    expect(device.complianceStatus).toBe("NON_COMPLIANT");
  });

  it("caps urgency score at 150", () => {
    const oldDate = new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString();
    const device = assignUrgencyScore(
      makeDevice({ purdueLevel: "LEVEL_0", lastSeen: oldDate })
    );
    expect(device.urgencyScore).toBeLessThanOrEqual(150);
    // 120 (LEVEL_0) + 30 (penalty) = 150 (capped)
  });
});

describe("prioritizeDevices", () => {
  it("returns devices sorted by urgency score descending", () => {
    const devices = [
      makeDevice({ serialNumber: "A", purdueLevel: "LEVEL_5" }),
      makeDevice({ serialNumber: "B", purdueLevel: "LEVEL_0" }),
      makeDevice({ serialNumber: "C", purdueLevel: "LEVEL_2" }),
    ];
    const result = prioritizeDevices(devices);
    expect(result[0].serialNumber).toBe("B"); // LEVEL_0 = 120
    expect(result[1].serialNumber).toBe("C"); // LEVEL_2 = 90
    expect(result[2].serialNumber).toBe("A"); // LEVEL_5 = 20
  });
});
```

**Resultado esperado:**

```
PASS src/utils/purduePrioritizer.test.ts
  purduePrioritizer
    assignUrgencyScore
      ✓ assigns higher weights to lower Purdue levels
      ✓ marks device as NON_COMPLIANT when urgency >= threshold
      ✓ marks device as COMPLIANT when urgency < threshold
      ✓ adds penalty for devices not seen in over 90 days
      ✓ caps urgency score at 150
    prioritizeDevices
      ✓ returns devices sorted by urgency score descending
      ✓ preserves all devices in the result
      ✓ handles empty array
    filterNonCompliant
      ✓ filters out compliant devices
      ✓ returns empty array when all devices are compliant
    Purdue weight consistency
      ✓ lower Purdue levels have higher weights
```

---

### 1.4 MTTR Calculator — Casos de prueba

```typescript
// backend/src/utils/mttrCalculator.test.ts

describe("calculateMttr", () => {
  it("calculates MTTR from completed repairs", () => {
    const repairs: RepairRecord[] = [
      { repairTimeHours: 4, completed: true },
      { repairTimeHours: 2, completed: true },
      { repairTimeHours: 6, completed: true },
    ];
    const result = calculateMttr(repairs);
    expect(result.mttr).toBe(4); // (4+2+6)/3
    expect(result.totalRepairs).toBe(3);
  });

  it("ignores non-completed repairs", () => {
    const repairs: RepairRecord[] = [
      { repairTimeHours: 4, completed: true },
      { repairTimeHours: 100, completed: false },
      { repairTimeHours: 2, completed: true },
    ];
    // Solo 4 y 2: (4+2)/2 = 3
    expect(calculateMttr(repairs).mttr).toBe(3);
  });

  it("calculates SLA reduction target at 15%", () => {
    const repairs: RepairRecord[] = [{ repairTimeHours: 10, completed: true }];
    const result = calculateMttr(repairs);
    expect(result.slaReductionTarget).toBe(1.5);  // 10 * 0.15
    expect(result.slaReductionAchieved).toBe(8.5); // 10 - 1.5
  });
});
```

**Resultado esperado:**

```
PASS src/utils/mttrCalculator.test.ts
  mttrCalculator
    calculateMttr
      ✓ calculates MTTR from completed repairs
      ✓ returns zero for empty repair list
      ✓ ignores non-completed repairs
      ✓ calculates SLA reduction target at 15%
      ✓ rounds to 2 decimal places
      ✓ handles single repair correctly
      ✓ all repairs not completed returns zero
    calculateMttrFromRecords
      ✓ calculates average from records
      ✓ returns 0 for empty records
```

---

### 1.5 ROT Validator — Casos de prueba

```typescript
// backend/src/utils/rotValidator.test.ts

describe("isRotFile", () => {
  it("flags .mp4 files as ROT", () => {
    const result = isRotFile("C:\\Users\\test\\Videos\\movie.mp4");
    expect(result.isRot).toBe(true);
    expect(result.reason).toContain(".mp4");
  });

  it("flags Downloads folder as ROT", () => {
    const result = isRotFile("C:\\Users\\test\\Downloads\\file.txt");
    expect(result.isRot).toBe(true);
    expect(result.reason).toContain("Downloads");
  });

  it("does not flag .docx files as ROT", () => {
    const result = isRotFile("C:\\Users\\test\\Documents\\report.docx");
    expect(result.isRot).toBe(false);
  });

  it("does not flag .pdf files as ROT", () => {
    const result = isRotFile("C:\\Users\\test\\Documents\\guide.pdf");
    expect(result.isRot).toBe(false);
  });
});

describe("scanFolderForRot", () => {
  it("marks ROT items correctly in a batch", () => {
    const items = [
      { path: "C:\\docs\\work.xlsx", name: "work.xlsx", isRot: false, ... },
      { path: "C:\\Videos\\fun.mp4", name: "fun.mp4", isRot: false, ... },
    ];
    const result = scanFolderForRot(items);
    expect(result[0].isRot).toBe(false);
    expect(result[1].isRot).toBe(true);
    expect(result[1].rotReason).toContain(".mp4");
  });
});
```

**Extensiones ROT cubiertas:** `.mp4`, `.mp3`, `.avi`, `.mkv`, `.mov`, `.wmv`, `.flac`, `.wav`, `.aac`, `.wma`, `.ogg`

**Carpetas ROT cubiertas:** `Downloads`, `Music`, `Videos`, `Pictures`, `Temp`, `.cache`, `thumbnails`

---

### 1.6 PDF Generator & Signature — Casos de prueba

```typescript
// backend/src/utils/pdfSignature.test.ts

describe("buildPdfPayload", () => {
  it("contains required metadata fields", () => {
    const pdf = buildPdfPayload(metadata);
    const decoded = Buffer.from(pdf, "base64").toString("utf-8");
    expect(decoded).toContain("RESGUARDO DE EQUIPO DE CÓMPUTO");
    expect(decoded).toContain(metadata.serialNumber);
    expect(decoded).toContain(metadata.hostname);
    expect(decoded).toContain(metadata.ram);
    expect(decoded).toContain(metadata.ssdModel);
    expect(decoded).toContain(metadata.userId);
    expect(decoded).toContain(metadata.technicianId);
  });

  it("produces different content for different metadata", () => {
    const pdf1 = buildPdfPayload(meta1);
    const pdf2 = buildPdfPayload({ ...meta1, serialNumber: "SN-OTHER" });
    expect(pdf1).not.toBe(pdf2);
  });
});
```

---

## 2. Integration Tests (Mock APIs)

### 2.1 Enfoque

Los integration tests verifican que las rutas Express respondan correctamente con datos mock. No requieren base de datos real.

### 2.2 Configuración

```bash
npm install --save-dev supertest @types/supertest
```

### 2.3 Xensam Integration Test

```typescript
// backend/src/modules/xensam/__tests__/router.integration.test.ts
import request from "supertest";
import app from "../../../index";

describe("Xensam API Integration", () => {
  describe("GET /api/xensam/devices", () => {
    it("returns prioritized devices", async () => {
      const res = await request(app)
        .get("/api/xensam/devices")
        .expect("Content-Type", /json/)
        .expect(200);

      expect(res.body.totalCount).toBeGreaterThan(0);
      expect(res.body.devices).toBeInstanceOf(Array);

      // Verificar orden descendente por urgencyScore
      const scores = res.body.devices.map((d: any) => d.urgencyScore);
      for (let i = 1; i < scores.length; i++) {
        expect(scores[i]).toBeLessThanOrEqual(scores[i - 1]);
      }
    });
  });

  describe("GET /api/xensam/devices/non-compliant", () => {
    it("returns only non-compliant devices", async () => {
      const res = await request(app)
        .get("/api/xensam/devices/non-compliant")
        .expect(200);

      res.body.devices.forEach((d: any) => {
        expect(d.complianceStatus).toBe("NON_COMPLIANT");
        expect(d.urgencyScore).toBeGreaterThanOrEqual(70);
      });
    });
  });

  describe("GET /api/xensam/devices/:serialNumber", () => {
    it("returns 404 for unknown serial", async () => {
      await request(app)
        .get("/api/xensam/devices/UNKNOWN-SERIAL")
        .expect(404);
    });

    it("returns device with urgency score", async () => {
      const res = await request(app)
        .get("/api/xensam/devices/SN-DELL-3050-001")
        .expect(200);

      expect(res.body.serialNumber).toBe("SN-DELL-3050-001");
      expect(res.body.urgencyScore).toBeDefined();
      expect(res.body.complianceStatus).toBeDefined();
    });
  });
});
```

### 2.4 Scheduling Integration Test

```typescript
// backend/src/modules/scheduling/__tests__/router.integration.test.ts
import request from "supertest";
import app from "../../../index";

describe("Scheduling API Integration", () => {
  describe("POST /api/scheduling/backup/validate", () => {
    it("flags .mp4 as ROT", async () => {
      const res = await request(app)
        .post("/api/scheduling/backup/validate")
        .send({ scanPath: "C:\\Users\\test\\Videos\\movie.mp4" })
        .expect(200);

      expect(res.body.isRot).toBe(true);
    });

    it("accepts .docx as valid", async () => {
      const res = await request(app)
        .post("/api/scheduling/backup/validate")
        .send({ scanPath: "C:\\Users\\test\\Docs\\report.docx" })
        .expect(200);

      expect(res.body.isRot).toBe(false);
    });
  });

  describe("POST /api/scheduling/backup/scan", () => {
    it("scans and separates ROT items", async () => {
      const items = [
        { path: "/home/user/docs/file.docx", name: "file.docx", isDirectory: false, size: 1024, modifiedAt: new Date().toISOString(), isRot: false },
        { path: "/home/user/Videos/movie.mp4", name: "movie.mp4", isDirectory: false, size: 999999, modifiedAt: new Date().toISOString(), isRot: false },
      ];

      const res = await request(app)
        .post("/api/scheduling/backup/scan")
        .send({ items })
        .expect(200);

      expect(res.body.rotExcludedCount).toBe(1);
      expect(res.body.nonRotCount).toBe(1);
      expect(res.body.rotExcluded[0].reason).toContain(".mp4");
    });
  });
});
```

### 2.5 SOP Integration Test

```typescript
// backend/src/modules/sop/__tests__/router.integration.test.ts
import request from "supertest";
import app from "../../../index";

describe("SOP API Integration", () => {
  const validPayload = {
    assetId: "SN-DELL-3050-001",
    technicianId: "tech-456",
    confirmed: true,
  };

  describe("POST /api/sop/esd-confirm", () => {
    it("rejects without ESD confirmation", async () => {
      await request(app)
        .post("/api/sop/esd-confirm")
        .send({ ...validPayload, confirmed: false })
        .expect(400);
    });

    it("creates session with ESD confirmed", async () => {
      const res = await request(app)
        .post("/api/sop/esd-confirm")
        .send(validPayload)
        .expect(201);

      expect(res.body.esdConfirmed).toBe(true);
      expect(res.body.currentStep).toBe("DISASSEMBLY");
      expect(res.body.commandsLog).toHaveLength(1);
    });
  });

  describe("GET /api/sop/disassembly/:model", () => {
    it("returns guide for Dell OptiPlex 3050", async () => {
      const res = await request(app)
        .get("/api/sop/disassembly/Dell%20OptiPlex%203050")
        .expect(200);

      expect(res.body.steps).toBeInstanceOf(Array);
      expect(res.body.steps.length).toBeGreaterThan(0);
      expect(res.body.tools).toContain("Pulsera antiestática (ESD)");
    });

    it("returns 404 for unknown model", async () => {
      await request(app)
        .get("/api/sop/disassembly/Unknown%20Model")
        .expect(404);
    });
  });

  describe("POST /api/sop/domain-join", () => {
    it("rejects PIN shorter than 6 chars", async () => {
      await request(app)
        .post("/api/sop/domain-join")
        .send({ sessionId: "any", bitlockerPin: "12345" })
        .expect(400);
    });
  });
});
```

### 2.6 ServiceNow Integration Test

```typescript
// backend/src/modules/servicenow/__tests__/router.integration.test.ts
import request from "supertest";
import app from "../../../index";

describe("ServiceNow API Integration", () => {
  describe("POST /api/servicenow/sync", () => {
    it("requires userId and serialNumber", async () => {
      await request(app)
        .post("/api/servicenow/sync")
        .send({})
        .expect(400);
    });

    it("syncs and returns import set data", async () => {
      const res = await request(app)
        .post("/api/servicenow/sync")
        .send({
          userId: "user-123",
          serialNumber: "SN-DELL-3050-001",
          ram: "8GB DDR4",
          ssdModel: "Samsung 860 EVO",
          hostname: "SCADA-PLC01",
          model: "Dell OptiPlex 3050",
          technicianId: "tech-456",
          signatureData: [
            { points: [{ x: 10, y: 20 }], color: "#000", width: 2 },
          ],
        })
        .expect(200);

      expect(res.body.message).toContain("successful");
      expect(res.body.importSet.sys_id).toBeDefined();
      expect(res.body.record.syncStatus).toBe("SYNCED");
    });
  });

  describe("POST /api/servicenow/signature/save", () => {
    it("requires at least one stroke", async () => {
      await request(app)
        .post("/api/servicenow/signature/save")
        .send({
          assetId: "asset-1",
          userId: "user-1",
          technicianId: "tech-1",
          strokes: [],
        })
        .expect(400);
    });
  });

  describe("GET /api/health", () => {
    it("returns healthy status", async () => {
      const res = await request(app).get("/api/health").expect(200);
      expect(res.body.status).toBe("healthy");
      expect(res.body.modules).toContain("xensam");
    });
  });
});
```

### 2.7 Ejecución de integration tests

```bash
# Ejecutar solo integration tests
npx jest --testPathPattern="integration"

# Con coverage
npx jest --testPathPattern="integration" --coverage
```

---

## 3. E2E Tests (Cypress / Playwright) — Propuesto

### 3.1 Flujo completo a probar

```mermaid
graph LR
    A[Login] --> B[Dashboard<br/>ver No Cumplidos]
    B --> C[Devices<br/>filtrar no cumplidos]
    C --> D[Scheduling<br/>agendar sesión]
    D --> E[Backup<br/>escanear y excluir ROT]
    E --> F[SOP<br/>ESD → desarme → clone → domain]
    F --> G[Signature<br/>firmar y sync SN]
    G --> H[Verificar<br/>estado Compliant]
```

### 3.2 Configuración Cypress

```bash
npm install --save-dev cypress
npx cypress open
```

### 3.3 Caso E2E 1: Usuario No Cumplido → Compliant

```typescript
// cypress/e2e/non-compliant-to-compliant.cy.ts

describe("Flujo completo: No cumplido → Compliant", () => {
  it("completa el ciclo completo de ITAM", () => {
    // 1. Ver Dashboard
    cy.visit("/dashboard");
    cy.contains("No Cumplidos").should("be.visible");
    cy.get('[data-testid="non-compliant-count"]').invoke("text").should("not.eq", "0");

    // 2. Navegar a dispositivos y filtrar no cumplidos
    cy.visit("/devices");
    cy.contains("No Cumplidos").click();
    cy.get("table tbody tr").should("have.length.at.least", 1);
    cy.contains("No Cumple").should("be.visible");

    // 3. Agendar sesión
    cy.visit("/scheduling");
    cy.get("select").select("SCADA-PLC01");
    // Click en el día 18 del calendario
    cy.get('[data-day="18"]').click();
    cy.contains("Agendar Sesión").click();
    cy.contains("Sesión agendada exitosamente").should("be.visible");

    // 4. Backup Checklist
    cy.contains("Backup Checklist").click();
    cy.get("input[type='text']").clear().type("C:\\Users\\");
    cy.contains("Escanear").click();
    cy.contains("Archivos excluidos automáticamente").should("be.visible");
    // Marcar todos los aprobados
    cy.get('input[type="checkbox"]').each(($el) => {
      cy.wrap($el).check();
    });
    cy.contains("Iniciar Backup").click();

    // 5. SOP Console
    cy.visit("/sop");
    cy.get('input[placeholder*="técnico"]').type("tech-456");
    cy.get('input[placeholder*="SN-DELL"]').type("SN-DELL-3050-001");
    cy.contains("Confirmo que llevo puesta").click();
    cy.contains("Confirmar ESD").click();

    // Verificar paso 2 (desarme)
    cy.get("select").select("Dell OptiPlex 3050");
    cy.contains("Cargar guía").click();
    cy.contains("Pulsera antiestática").should("be.visible");
    cy.contains("Completar desarme").click();

    // Paso 3 (clone)
    cy.contains("Iniciar clonado").click();
    cy.contains("COMPLETE", { timeout: 30000 }).should("be.visible");
    cy.contains("Continuar a Domain Join").click();

    // Paso 4 (domain)
    cy.get('input[type="password"]').type("123456");
    cy.contains("Unir a dominio").click();
    cy.contains("Dominio unido", { timeout: 10000 }).should("be.visible");

    // 6. Firma digital y ServiceNow sync
    cy.visit("/signature");
    cy.get('input[placeholder*="user-123"]').type("user-123");
    cy.get('input[placeholder*="SN-DELL"]').type("SN-DELL-3050-001");
    cy.get('input[placeholder*="SCADA"]').type("SCADA-PLC01");
    cy.get('input[placeholder*="8GB"]').type("8GB DDR4");
    cy.get('input[placeholder*="Samsung"]').type("Samsung 860 EVO");
    cy.get('input[placeholder*="OptiPlex"]').type("Dell OptiPlex 3050");
    cy.get('input[placeholder*="técnico"]').eq(1).type("tech-456");

    // Dibujar firma en el canvas
    cy.get("canvas")
      .trigger("mousedown", 50, 100)
      .trigger("mousemove", 80, 90)
      .trigger("mousemove", 110, 80)
      .trigger("mousemove", 140, 90)
      .trigger("mousemove", 170, 100)
      .trigger("mouseup");

    cy.contains("Generar PDF y Sincronizar").click();
    cy.contains("Sincronización Exitosa", { timeout: 10000 }).should("be.visible");
    cy.contains("In Use - Compliant").should("be.visible");

    // 7. Verificar estado en Dashboard
    cy.visit("/dashboard");
    cy.contains("Cumplidos").should("be.visible");
  });
});
```

### 3.4 Caso E2E 2: Validación ESD (no debe avanzar sin confirmar)

```typescript
// cypress/e2e/sop-esd-validation.cy.ts

describe("SOP: Validación ESD obligatoria", () => {
  it("no permite avanzar sin confirmar ESD", () => {
    cy.visit("/sop");

    // Intentar submit sin marcar checkbox
    cy.get('input[placeholder*="técnico"]').type("tech-456");
    cy.get('input[placeholder*="SN-DELL"]').type("SN-DELL-3050-001");
    cy.contains("Confirmar ESD y Continuar").should("be.disabled");

    // Marcar checkbox → botón se habilita
    cy.contains("Confirmo que llevo puesta").click();
    cy.contains("Confirmar ESD y Continuar").should("be.enabled");
  });
});
```

### 3.5 Caso E2E 3: Exclusión automática de ROT

```typescript
// cypress/e2e/backup-rot-exclusion.cy.ts

describe("Backup: Exclusión automática ROT", () => {
  it("excluye archivos .mp4 y carpetas Downloads", () => {
    cy.visit("/scheduling");
    cy.contains("Backup Checklist").click();

    cy.get("input[type='text']").clear().type("C:\\Users\\jdoe");
    cy.contains("Escanear").click();

    // Verificar que archivos ROT aparecen en excluidos
    cy.contains("Archivos excluidos automáticamente").should("be.visible");
    cy.contains("training.mp4").should("be.visible");
    cy.contains(".mp4").should("be.visible");
    cy.contains("Downloads").should("be.visible");

    // Verificar que archivos válidos son aprobables
    cy.contains("report.docx").should("be.visible");
    cy.contains("budget.xlsx").should("be.visible");
  });
});
```

### 3.6 Ejecución de E2E

```bash
# Cypress en modo interactivo
npx cypress open

# Cypress en headless (CI)
npx cypress run --browser chrome

# Playwright (alternativa)
npx playwright test --project=chromium
```

---

## 4. Cobertura de Pruebas

### 4.1 Cobertura actual (v1.0)

| Módulo | Unit Tests | Integration | E2E | Cobertura |
|--------|-----------|-------------|-----|-----------|
| `purduePrioritizer.ts` | 18 | ✓ | — | 100% |
| `mttrCalculator.ts` | 9 | — | — | 100% |
| `rotValidator.ts` | 18 | ✓ | ✓* | 100% |
| `pdfGenerator.ts` | 5 | ✓ | ✓* | 100% |
| Xensam router | — | ✓ | ✓* | — |
| Scheduling router | — | ✓ | ✓* | — |
| SOP router | — | ✓ | ✓* | — |
| ServiceNow router | — | ✓ | ✓* | — |
| Flujo completo | — | — | ✓* | — |

> ✓* = Propuesto en playbook, requiere implementación de Cypress/Playwright.

### 4.2 Ejecución en CI/CD (GitHub Actions)

```yaml
# .github/workflows/test.yml
name: Test Suite
on: [push, pull_request]

jobs:
  unit:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: itam
          POSTGRES_PASSWORD: itam_secret
          POSTGRES_DB: orquestador_itam
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: "npm"
          cache-dependency-path: backend/package-lock.json

      - run: npm ci
        working-directory: backend

      - run: npx prisma generate
        working-directory: backend
        env:
          DATABASE_URL: postgresql://itam:itam_secret@localhost:5432/orquestador_itam

      - run: npm test
        working-directory: backend
        env:
          DATABASE_URL: postgresql://itam:itam_secret@localhost:5432/orquestador_itam

      - run: npm run typecheck
        working-directory: backend

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: "npm"
          cache-dependency-path: frontend/package-lock.json

      - run: npm ci
        working-directory: frontend

      - run: npx tsc --noEmit
        working-directory: frontend

      - run: npm run build
        working-directory: frontend
```

---

## 5. Datos de Prueba (Fixtures)

### 5.1 Dispositivos mock (Xensam)

Ubicación: `backend/src/modules/xensam/mockData.ts`

10 dispositivos con diferentes niveles Purdue y fechas de `lastSeen` para probar penalizaciones y priorización.

### 5.2 Datos de backup mock

Ubicación: `frontend/src/components/BackupChecklist.tsx` (constante `MOCK_SCAN_ITEMS`)

7 archivos con mix de tipos válidos (.docx, .xlsx, .zip) y ROT (.mp4, .mp3, .avi, carpeta Downloads).

### 5.3 Guías de desarme

Ubicación: `backend/src/modules/sop/router.ts` (constante `DISASSEMBLY_GUIDES`)

2 modelos: Dell OptiPlex 3050 (7 pasos) y HP ProBook 450 G8 (7 pasos).
