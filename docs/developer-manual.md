# Manual Técnico del Desarrollador

> **Proyecto:** ITAM Orchestrator — Mittal Steel Americas  
> **Versión:** 1.0  
> **Última actualización:** 2026-05-17

---

## 1. Diagrama de Arquitectura

```mermaid
graph TB
    subgraph "Nivel 5 - Enterprise / DMZ"
        SN[ServiceNow Instance<br/>americas.service-now.com]
    end

    subgraph "Nivel 4 - LAN Corporativa"
        XS[Xensam API<br/>api.xensam.mock/v1]
    end

    subgraph "Nivel 3 - DMZ OT-IT"
        subgraph "Frontend (React + Vite)"
            FE[React SPA<br/>:5173]
        end
        subgraph "Backend (Express + Node.js)"
            API[REST API<br/>:4000]
            WS[WebSocket Server<br/>:4000/ws/sop]
            PDF[PDF Generator<br/>pdfkit/base64]
        end
        subgraph "Persistencia"
            PG[(PostgreSQL 16<br/>:5432)]
            PR[Prisma ORM]
        end
    end

    subgraph "Niveles 0-2 - OT"
        SCADA[SCADA/HMI]
        PLC[PLC/RTU]
        IO[Field I/O]
    end

    FE -->|REST| API
    FE -->|WebSocket| WS
    API -->|Prisma Client| PR
    PR --> PG
    API -->|Mock/HTTPS| XS
    API -->|Import Set API<br/>HTTPS + TLS 1.3| SN
    API -.->|Data diode<br/>(segmentado)| SCADA
    SCADA -.-> PLC
    PLC -.-> IO
```

### Flujos de datos principales

```mermaid
sequenceDiagram
    participant XS as Xensam API
    participant BE as Backend :4000
    participant DB as PostgreSQL
    participant FE as Frontend :5173
    participant WS as WebSocket
    participant SN as ServiceNow

    Note over XS,SN: Flujo 1 — Sincronización de inventario
    XS->>BE: GET devices (mock/v1)
    BE->>BE: purduePrioritizer.ts<br/>assignUrgencyScore()
    BE->>DB: upsert Assets
    BE->>FE: JSON devices[] con urgency_score

    Note over FE,SN: Flujo 2 — Scheduling + Backup
    FE->>BE: POST /scheduling/sessions
    BE->>DB: INSERT SchedulingSession
    FE->>BE: POST /scheduling/backup/scan
    BE->>BE: rotValidator.ts<br/>isRotFile()
    BE-->>FE: items[] marcados ROT

    Note over WS,SN: Flujo 3 — SOP Console
    FE->>BE: POST /sop/esd-confirm
    BE->>DB: INSERT SopSession
    FE->>WS: ws://:4000/ws/sop?sessionId=X
    WS-->>FE: CLONE_PROGRESS (cada 3s)
    FE->>BE: POST /sop/domain-join
    BE-->>FE: DomainJoinResult

    Note over FE,SN: Flujo 4 — Firma + ServiceNow
    FE->>BE: POST /servicenow/sync
    BE->>BE: pdfGenerator.ts<br/>buildPdfPayload()
    BE->>SN: Import Set API<br/>(payload JSON)
    SN-->>BE: {import_set, sys_id}
    BE->>DB: UPDATE Asset → COMPLIANT
    BE-->>FE: SyncResult
```

---

## 2. Modelo de Datos (Prisma)

### Diagrama Entidad-Relación

```mermaid
erDiagram
    Asset ||--o{ SopSession : "has"
    Asset ||--o{ BackupTask : "has"
    Asset ||--o{ ServiceNowRecord : "has"
    Asset }o--|| User : "assigned_to"
    User ||--o{ SchedulingSession : "schedules"
    User ||--o{ BackupTask : "owns"

    Asset {
        string id PK
        string serialNumber UK
        string hostname
        string manufacturer
        string model
        enum purdueLevel "LEVEL_0..5"
        string ramSize
        string ssdModel
        string osVersion
        enum complianceStatus "COMPLIANT/NON_COMPLIANT"
        int urgencyScore
        datetime lastSyncXensam
        datetime createdAt
    }

    User {
        string id PK
        string username UK
        string email
        string displayName
        string department
    }

    SopSession {
        string id PK
        string assetId FK
        string technicianId
        boolean esdConfirmed
        enum currentStep "ESD_CONFIRMATION..DOMAIN_JOIN"
        int cloneProgress
        string cloneStatus
        boolean domainJoined
        boolean bitlockerPinSet
        string[] commandsLog
    }

    BackupTask {
        string id PK
        string assetId FK
        string userId FK
        string scanPath
        string[] foldersApproved
        string[] rotExcluded
    }

    ServiceNowRecord {
        string id PK
        string assetId FK
        string importSetId
        string pdfBase64
        string signatureData
        string syncStatus
    }
```

### Enums

| Enum | Valores | Uso |
|------|---------|-----|
| `PurdueLevel` | `LEVEL_0` … `LEVEL_5` | Nivel Purdue del dispositivo |
| `ComplianceStatus` | `COMPLIANT`, `NON_COMPLIANT`, `IN_PROGRESS`, `QUARANTINED` | Estado de cumplimiento |
| `SopStep` | `ESD_CONFIRMATION`, `DISASSEMBLY`, `CLONE_PROGRESS`, `DOMAIN_JOIN` | Paso actual del SOP |

### Pesos Purdue

| Nivel | Peso | Descripción |
|-------|------|-------------|
| LEVEL_0 | 120 | Proceso Físico / Field I/O |
| LEVEL_1 | 100 | Control Básico (PLC/RTU) |
| LEVEL_2 | 90 | Control Supervisor (SCADA/HMI) |
| LEVEL_3 | 60 | Manufactura / Historian |
| LEVEL_4 | 40 | Negocio / ERP |
| LEVEL_5 | 20 | Enterprise / Internet DMZ |

**Umbral crítico:** `urgencyScore >= 70` → `NON_COMPLIANT`

---

## 3. Contratos de API

### 3.1 Xensam API (Módulo 1)

#### `GET /api/xensam/devices`

**Response 200:**
```json
{
  "totalCount": 12,
  "devices": [
    {
      "serialNumber": "SN-DELL-3050-001",
      "hostname": "SCADA-PLC01",
      "manufacturer": "Dell",
      "model": "OptiPlex 3050",
      "ramSize": "8GB DDR4",
      "ssdModel": "Samsung 860 EVO 256GB",
      "osVersion": "Windows 10 IoT Enterprise",
      "purdueLevel": "LEVEL_1",
      "lastSeen": "2026-05-17T00:00:00Z",
      "urgencyScore": 120,
      "complianceStatus": "NON_COMPLIANT"
    }
  ]
}
```

#### `GET /api/xensam/devices/non-compliant`

**Response 200:**
```json
{
  "devices": [ /* ... */ ],
  "count": 5,
  "threshold": 70
}
```

#### `GET /api/xensam/devices/:serialNumber`

**Response 200:** Dispositivo único con `urgencyScore`.  
**Response 404:** `{"error": "Device not found"}`

#### `POST /api/xensam/devices/prioritize`

**Request:**
```json
{
  "devices": [
    {
      "serialNumber": "SN-001",
      "purdueLevel": "LEVEL_0",
      "lastSeen": "2026-01-01T00:00:00Z"
    }
  ]
}
```

**Response 200:**
```json
{
  "devices": [ /* ordenados por urgencyScore descendente */ ]
}
```

---

### 3.2 Scheduling API (Módulo 2)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/scheduling/sessions` | Lista todas las sesiones agendadas |
| `GET` | `/scheduling/sessions/:userId` | Sesiones de un usuario |
| `POST` | `/scheduling/sessions` | Agenda nueva sesión |
| `PATCH` | `/scheduling/sessions/:id/status` | Cambia estado de sesión |
| `POST` | `/scheduling/backup/validate` | Valida si un path es ROT |
| `POST` | `/scheduling/backup/scan` | Escanea lista de archivos y marca ROT |
| `POST` | `/scheduling/backup/create-task` | Crea tarea de backup |
| `GET` | `/scheduling/backup/tasks/:userId` | Tareas de backup de un usuario |

#### `POST /scheduling/backup/scan`

**Request:**
```json
{
  "items": [
    {
      "path": "C:\\Users\\jdoe\\Videos\\movie.mp4",
      "name": "movie.mp4",
      "isDirectory": false,
      "size": 5000000,
      "modifiedAt": "2026-05-01T10:00:00Z",
      "isRot": false
    },
    {
      "path": "C:\\Users\\jdoe\\Documents\\report.docx",
      "name": "report.docx",
      "isDirectory": false,
      "size": 245760,
      "modifiedAt": "2026-05-15T14:00:00Z",
      "isRot": false
    }
  ]
}
```

**Response 200:**
```json
{
  "total": 2,
  "nonRotCount": 1,
  "rotExcludedCount": 1,
  "rotExcluded": [
    {
      "path": "C:\\Users\\jdoe\\Videos\\movie.mp4",
      "reason": "Media file excluded: .mp4"
    }
  ],
  "approvedItems": [
    {
      "path": "C:\\Users\\jdoe\\Documents\\report.docx",
      "name": "report.docx",
      "isRot": false
    }
  ]
}
```

---

### 3.3 SOP API (Módulo 3)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/sop/esd-status/:sessionId` | Verifica estado ESD |
| `POST` | `/sop/esd-confirm` | Confirma ESD, crea sesión |
| `GET` | `/sop/disassembly/:model` | Guía de desarme por modelo |
| `POST` | `/sop/disassembly/advance` | Avanza a paso de clonado |
| `GET` | `/sop/clone-status/:sessionId` | Progreso de clonado |
| `POST` | `/sop/clone/start` | Inicia clonado simulado |
| `POST` | `/sop/domain-join` | Join domain + BitLocker PIN |
| `GET` | `/sop/sessions/:sessionId` | Estado completo de sesión |

#### `POST /sop/esd-confirm`

**Request:**
```json
{
  "assetId": "SN-DELL-3050-001",
  "technicianId": "tech-456",
  "confirmed": true
}
```

**Response 201:**
```json
{
  "id": "uuid-...",
  "assetId": "SN-DELL-3050-001",
  "technicianId": "tech-456",
  "esdConfirmed": true,
  "currentStep": "DISASSEMBLY",
  "cloneProgress": 0,
  "cloneStatus": "IDLE",
  "domainJoined": false,
  "bitlockerPinSet": false,
  "commandsLog": [
    "[2026-05-17T...] ESD confirmation: Technician tech-456 confirmed anti-static wristband."
  ]
}
```

**Validación:** `confirmed` debe ser estrictamente `true`. Si no, retorna 400.

#### `GET /sop/disassembly/Dell%20OptiPlex%203050`

**Response 200:**
```json
{
  "model": "Dell OptiPlex 3050",
  "steps": [
    "1. Desconectar todos los cables (power, display, USB, network).",
    "2. Retirar los 2 tornillos de mariposa del panel lateral.",
    "3. Deslizar el panel lateral hacia atrás y retirar.",
    "4. Desconectar el cable SATA y el cable de poder del SSD.",
    "5. Retirar el tornillo del bracket del SSD.",
    "6. Extraer la unidad SSD del bracket.",
    "7. Retirar los clips de la RAM para extraer los módulos."
  ],
  "diagramUrls": ["/diagrams/dell-optiplex-3050-disassembly.png"],
  "tools": ["Destornillador Phillips #1", "Pulsera antiestática (ESD)"]
}
```

#### `POST /sop/domain-join`

**Request:**
```json
{
  "sessionId": "uuid-...",
  "bitlockerPin": "123456"
}
```

**Validación:** `bitlockerPin` mínimo 6 caracteres.

**Response 200:**
```json
{
  "session": { /* ...currentStep: "DOMAIN_JOIN", bitlockerPinSet: true */ },
  "result": {
    "hostname": "pending-asset-hostname",
    "domain": "Americas.mittalco.com",
    "success": true,
    "bitlockerPinSet": true,
    "commandsExecuted": [
      "Add-Computer -DomainName \"Americas.mittalco.com\" -Credential (Get-Credential) -Restart",
      "Enable-BitLocker -MountPoint \"C:\" -Pin $pin -TPMandPinProtector",
      "manage-bde -protectors -add C: -Pin"
    ]
  }
}
```

---

### 3.4 ServiceNow API (Módulo 4)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/servicenow/sync` | Sincroniza Asset CI + PDF firmado |
| `POST` | `/servicenow/signature/save` | Guarda firma digital |
| `GET` | `/servicenow/records` | Lista todos los registros SN |
| `GET` | `/servicenow/records/:assetId` | Registros de un asset |

#### `POST /servicenow/sync`

**Request:**
```json
{
  "userId": "user-123",
  "serialNumber": "SN-DELL-3050-001",
  "ram": "8GB DDR4",
  "ssdModel": "Samsung 860 EVO 256GB",
  "hostname": "SCADA-PLC01",
  "model": "Dell OptiPlex 3050",
  "technicianId": "tech-456",
  "signatureData": [
    {
      "points": [{"x": 10, "y": 20}, {"x": 15, "y": 25}],
      "color": "#000000",
      "width": 2
    }
  ]
}
```

**Response 200:**
```json
{
  "message": "ServiceNow sync successful",
  "importSet": {
    "import_set": "ISET0001001",
    "staging_table": "u_sn_itam_asset_import",
    "status": "inserted",
    "sys_id": "sys-1715904000000"
  },
  "record": {
    "id": "uuid-...",
    "syncStatus": "SYNCED"
  }
}
```

**Side effects:**
- `Asset.complianceStatus` → `COMPLIANT`
- PDF base64 generado con `pdfGenerator.ts`
- Registro insertado en `ServiceNowRecord`

---

### 3.5 Health Check

#### `GET /api/health`

**Response 200:**
```json
{
  "status": "healthy",
  "timestamp": "2026-05-17T00:00:00Z",
  "modules": ["xensam", "scheduling", "sop", "servicenow"]
}
```

---

## 4. Autenticación y Autorización (RBAC)

### Roles definidos

| Rol | Permisos | Módulos |
|-----|----------|---------|
| `technician` | Ejecutar SOP, ver guías de desarme, iniciar clonado | sop |
| `user` | Agendar sesión, ejecutar backup checklist, firmar | scheduling, servicenow |
| `admin_itam` | Ver dashboard, métricas MTTR, listar todos los dispositivos, sincronizar ServiceNow | xensam, servicenow |
| `auditor` | Solo lectura: logs, registros ServiceNow, comandos ejecutados | sop (read), servicenow (read) |

### Implementación actual (v1.0)

En la versión 1.0, el sistema usa `technicianId` y `userId` como identificadores pasados en el body/path de cada request. Se recomienda para producción:

```typescript
// Middleware propuesto para v2.0
import jwt from "jsonwebtoken";

interface TokenPayload {
  sub: string;      // user/technician ID
  role: "technician" | "user" | "admin_itam" | "auditor";
  purdueClearance?: number; // nivel máximo Purdue accesible
}

function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Token requerido" });

  const payload = jwt.verify(token, process.env.JWT_SECRET!) as TokenPayload;
  req.user = payload;
  next();
}

function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "No autorizado" });
    }
    next();
  };
}
```

---

## 5. Patrones de Diseño Implementados

| Patrón | Ubicación | Justificación |
|--------|-----------|---------------|
| **Factory** | `purduePrioritizer.ts:assignUrgencyScore()` | Crea `PurduePrioritizedDevice` a partir de `XensamDevice` con lógica de pesos y penalizaciones |
| **Strategy** | `purduePrioritizer.ts:calculateLastSeenPenalty()` | Diferentes penalizaciones según días desde último visto |
| **DTO** | `src/types/index.ts` (interfaces: `XensamDevice`, `CloneProgress`, `ServiceNowImportPayload`) | Contratos tipados entre capas; sin `any` en todo el código |
| **Repository** | `modules/*/router.ts` (uso de PrismaClient como repo implícito) | Las rutas delegan queries al ORM sin lógica de negocio en controladores HTTP |
| **Observer** | `modules/sop/websocket.ts` (WebSocket broadcast) | Los clientes se suscriben a sesiones SOP y reciben notificaciones de progreso |
| **Singleton** | `PrismaClient` (instanciado una vez por módulo) | Conexión única a BD |
| **Builder** | `pdfGenerator.ts` (construcción de contenido PDF) | Ensambla metadata en payload base64 estructurado |

---

## 6. Manejo de Errores y Logging

### Estrategia actual

```typescript
// Backend: try/catch en cada ruta Express
router.get("/devices/:serialNumber", (req, res) => {
  const device = devices.find(d => d.serialNumber === req.params.serialNumber);
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }
  res.json(assignUrgencyScore(device));
});

// Frontend: estado de error por componente
const [error, setError] = useState<string | null>(null);
// ...en catch:
setError(err instanceof Error ? err.message : "Failed to load");
```

### Propuesta de middleware centralizado (v2.0)

```typescript
// backend/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from "express";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
    });
  }

  console.error("[ERROR]", err);
  res.status(500).json({
    error: "INTERNAL_ERROR",
    message: "Error interno del servidor",
  });
}
```

### Códigos de error

| HTTP | Código | Significado |
|------|--------|-------------|
| 400 | `VALIDATION_ERROR` | Payload inválido o campos requeridos faltantes |
| 400 | `BITLOCKER_PIN_TOO_SHORT` | PIN menor a 6 caracteres |
| 400 | `ESD_NOT_CONFIRMED` | Checkbox ESD no marcado |
| 404 | `DEVICE_NOT_FOUND` | Serial number no existe |
| 404 | `SESSION_NOT_FOUND` | Sesión SOP inexistente |
| 404 | `GUIDE_NOT_FOUND` | No hay guía para ese modelo |
| 500 | `INTERNAL_ERROR` | Error no manejado |

### Logging de comandos SOP

Cada acción del técnico queda registrada en `SopSession.commandsLog[]`:

```json
[
  "[2026-05-17T10:00:00Z] ESD confirmation: Technician tech-456 confirmed anti-static wristband.",
  "[2026-05-17T10:05:00Z] Disassembly completed for model: Dell OptiPlex 3050.",
  "[2026-05-17T10:10:00Z] Clone iniciado: dd if=/dev/sda of=/dev/sdb bs=64K status=progress",
  "[2026-05-17T10:30:00Z] Executed: Add-Computer -DomainName \"Americas.mittalco.com\" -Credential (Get-Credential) -Restart",
  "[2026-05-17T10:30:01Z] Executed: Enable-BitLocker -MountPoint \"C:\" -Pin $pin -TPMandPinProtector",
  "[2026-05-17T10:30:02Z] Executed: manage-bde -protectors -add C: -Pin"
]
```

---

## 7. Estrategia WebSocket — SOP Clone Progress

### Arquitectura

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant WS as WebSocket Server<br/>:4000/ws/sop
    participant DB as PostgreSQL
    participant SIM as Clone Simulator<br/>(setInterval 3s)

    FE->>WS: ws://host/ws/sop?sessionId=UUID
    WS-->>FE: {type:"LOG_UPDATE", msg:"connected"}

    FE->>WS: {type:"start_clone", sessionId}
    WS->>DB: UPDATE cloneStatus="CLONING"
    DB-->>WS: OK

    loop Cada 3 segundos
        SIM->>DB: UPDATE cloneProgress += 5
        DB-->>SIM: OK
        WS-->>FE: {type:"CLONE_PROGRESS", progress: 15, status:"CLONING"}
    end

    SIM->>DB: progress >= 100 → status="VERIFYING"
    WS-->>FE: {type:"CLONE_PROGRESS", progress: 100, status:"VERIFYING"}

    SIM->>DB: (tras 5s) → status="COMPLETE"
    WS-->>FE: {type:"CLONE_PROGRESS", progress: 100, status:"COMPLETE"}
```

### Formato de mensajes WebSocket

```typescript
interface WebSocketMessage {
  type: "CLONE_PROGRESS" | "LOG_UPDATE" | "ERROR" | "STEP_CHANGE";
  sessionId: string;
  payload: Record<string, unknown>;
  timestamp: string;
}
```

### Estados de clonado

| Estado | Significado | UI |
|--------|-------------|-----|
| `IDLE` | No iniciado | Botón "Iniciar clonado" habilitado |
| `CLONING` | En progreso (incrementa 5% cada 3s) | Barra azul animada |
| `VERIFYING` | Verificando integridad | Barra amarilla |
| `COMPLETE` | Terminado exitosamente | Barra verde, botón "Continuar a Domain Join" |
| `FAILED` | Error en clonado | Barra roja |

### Reconexión automática

```typescript
// frontend/src/hooks/useWebSocket.ts
ws.onclose = () => {
  console.log("[WS] Disconnected, reconnecting in 5s...");
  setTimeout(connect, 5000);
};
```

---

## Referencia rápida de archivos

| Archivo | Responsabilidad |
|---------|----------------|
| `src/index.ts` | Entry point Express + WebSocket |
| `src/types/index.ts` | Interfaces y DTOs (0 `any`) |
| `utils/purduePrioritizer.ts` | Algoritmo de priorización Purdue |
| `utils/mttrCalculator.ts` | Cálculo MTTR y SLA reduction |
| `utils/rotValidator.ts` | Detección de archivos ROT |
| `utils/pdfGenerator.ts` | Generación de PDF base64 |
| `modules/xensam/router.ts` | API de inventario |
| `modules/scheduling/router.ts` | API de agendamiento y backup |
| `modules/sop/router.ts` | API de SOP (ESD, desarme, clone, domain) |
| `modules/sop/websocket.ts` | WebSocket server + simulador de clonado |
| `modules/servicenow/router.ts` | API de ServiceNow sync + firma |
| `prisma/schema.prisma` | Modelo de datos (6 entidades, 3 enums) |
