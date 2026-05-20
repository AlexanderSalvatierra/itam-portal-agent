# Documentación de Seguridad y Cumplimiento

> **Proyecto:** ITAM Orchestrator — Mittal Steel Americas  
> **Versión:** 1.0  
> **Estándares aplicables:** ISA/IEC 62443, ISO 27001, NIST SP 800-82

---

## 1. Mapeo ISA/IEC 62443 — Zonas Purdue vs Componentes

```mermaid
graph TB
    subgraph "Zona Enterprise (Nivel 4-5)"
        SN[ServiceNow<br/>SaaS Nivel 5]
        XS[Xensam API<br/>SaaS Nivel 5]
        AD[Active Directory<br/>Nivel 4]
    end

    subgraph "Zona DMZ OT-IT (Nivel 3)"
        FW[Firewall L7<br/>Segmentación]
        BE[ITAM Backend<br/>Express :4000]
        PG[(PostgreSQL<br/>Datos ITAM)]
        FE[ITAM Frontend<br/>React :5173]
    end

    subgraph "Zona Manufactura (Nivel 2-3)"
        HIST[Historian Server]
        MES[MES Server]
    end

    subgraph "Zona Control (Nivel 1-2)"
        SCADA[SCADA Master]
        HMI[HMI Stations]
        PLC[PLC / RTU]
    end

    subgraph "Zona Proceso (Nivel 0)"
        IO[Sensores / Actuadores]
    end

    FW -->|HTTPS/TLS 1.3<br/>Solo egress| SN
    FW -->|HTTPS/TLS 1.3| XS
    BE --> FW
    FE --> FW
    PG --> BE
    FW -.->|Data diode<br/>Unidireccional| SCADA
    SCADA --> HMI
    SCADA --> PLC
    PLC --> IO
```

### Tabla de correspondencia

| Nivel Purdue | Zona ISA 62443 | Componente ITAM | Conectividad |
|-------------|----------------|-----------------|--------------|
| Nivel 0 | Proceso Físico | Sensores/Actuadores | Air-gapped |
| Nivel 1 | Control Básico | PLC/RTU | VLAN OT aislada |
| Nivel 2 | Control Supervisor | SCADA/HMI | VLAN OT, data diode a Nivel 3 |
| Nivel 3 | DMZ OT-IT | **ITAM Backend, PostgreSQL** | Egress controlado a Nivel 4/5 |
| Nivel 4 | Negocio | Active Directory | LAN Corporativa |
| Nivel 5 | Enterprise | **ServiceNow, Xensam** | Internet-facing |

### Principio de segmentación

> **Regla de oro:** Ningún equipo de Nivel 0-2 puede ser expuesto a Internet. El orquestador ITAM reside exclusivamente en Nivel 3 (DMZ OT-IT) y solo inicia conexiones salientes hacia Niveles 4 y 5 por puertos estrictamente definidos.

### Validación en código

```typescript
// backend/src/utils/purduePrioritizer.ts
export function canExposeToInternet(level: PurdueLevel): boolean {
  return level === "LEVEL_5"; // Solo Nivel 5 puede tener conectividad a Internet
}

// En CI/CD:
// devices.filter(d => d.purdueLevel < LEVEL_5 && d.canExposeToInternet === true)
//   → debe retornar [] (vacío) o el build falla
```

---

## 2. Matriz de Riesgos

### Riesgos identificados

| ID | Amenaza | Vector | Probabilidad | Impacto | Riesgo | Mitigación |
|----|---------|--------|-------------|---------|--------|------------|
| R01 | Lateral movement desde Nivel 5 a Nivel 3 | API backend expuesta | Media | Crítico | **Alto** | Firewall L7 con egress-only desde Nivel 3; API con JWT |
| R02 | Exfiltración de datos ROT (videos, música) en backup | Backup checklist sin validación | Alta | Bajo | **Medio** | `rotValidator.ts` excluye automáticamente `.mp4`, `.mp3`, `.avi`, `.mkv` |
| R03 | Suplantación de técnico en SOP | Formulario sin auth | Media | Alto | **Alto** | `technicianId` validado; JWT planeado para v2.0 |
| R04 | Modificación no autorizada de firma digital | PDF sin nonce/timestamp criptográfico | Baja | Alto | **Medio** | PDF incluye timestamp y technicianId; hash planeado para v2.0 |
| R05 | Inyección SQL en queries Prisma | Input sin sanitizar | Baja | Crítico | **Medio** | Prisma ORM parametriza queries; Zod validation planeada |
| R06 | Interceptación de tráfico WebSocket | WS sin TLS/wss | Baja | Medio | **Bajo** | Nginx reverse proxy con TLS en producción |
| R07 | Denegación de servicio al backend | Sin rate limiting | Media | Medio | **Medio** | Rate limiter (express-rate-limit) planeado para v2.0 |
| R08 | Fuga de DATABASE_URL en logs | Console.error sin filtrar | Media | Crítico | **Alto** | Sanitización de logs; variable de entorno, no hardcodeada |

### Mapa de calor

```
Impacto
Crítico  │ R01 ██  R05 ██  R08 ██
Alto     │ R03 ██  R04 ██
Medio    │ R02 ██  R07 ██
Bajo     │ R06 ██
Nulo     │
         └──────────────────────────────
           Baja    Media    Alta
                    Probabilidad

██ = Riesgo residual post-mitigación
```

### Evaluación de riesgo residual

| ID | Riesgo Inherente | Controles | Riesgo Residual |
|----|-----------------|-----------|-----------------|
| R01 | Alto | Firewall L7, JWT | Medio |
| R02 | Medio | `rotValidator.ts` | Bajo |
| R03 | Alto | technicianId (v2: JWT) | Medio |
| R04 | Medio | Timestamp en PDF | Bajo |
| R05 | Medio | Prisma ORM | Bajo |
| R06 | Bajo | TLS vía Nginx | Muy Bajo |
| R07 | Medio | — | Medio |
| R08 | Alto | .env, sin logs de secrets | Bajo |

---

## 3. Procedimiento de Auditoría

### 3.1 Logs disponibles para auditoría

| Fuente | Contenido | Retención | Ubicación |
|--------|-----------|-----------|-----------|
| `SopSession.commandsLog[]` | Comandos ejecutados con timestamp y technicianId | Permanente (BD) | PostgreSQL |
| `ServiceNowRecord` | PDFs firmados, datos de firma, sync status | Permanente (BD) | PostgreSQL |
| `Asset.updatedAt` | Última modificación del asset | Permanente (BD) | PostgreSQL |
| `BackupTask.rotExcluded` | Archivos ROT excluidos en cada backup | Permanente (BD) | PostgreSQL |
| Backend stdout/stderr | Errores no manejados, inicio del servidor | 30 días | `/var/log/itam/` |

### 3.2 Consultas de auditoría

#### Verificar sesiones SOP de un técnico

```sql
SELECT
  id,
  asset_id,
  technician_id,
  esd_confirmed,
  current_step,
  clone_status,
  domain_joined,
  bitlocker_pin_set,
  commands_log,
  created_at
FROM "SopSession"
WHERE technician_id = 'tech-456'
ORDER BY created_at DESC;
```

#### Verificar cambios de compliance de un asset

```sql
SELECT
  serial_number,
  hostname,
  compliance_status,
  urgency_score,
  updated_at
FROM "Asset"
WHERE serial_number = 'SN-DELL-3050-001';
```

#### Auditoría de firmas digitales

```sql
SELECT
  snr.id,
  a.serial_number,
  a.hostname,
  snr.sync_status,
  snr.synced_at,
  LENGTH(snr.pdf_base64) as pdf_size_bytes,
  snr.signature_data IS NOT NULL as has_signature
FROM "ServiceNowRecord" snr
JOIN "Asset" a ON snr.asset_id = a.id
ORDER BY snr.synced_at DESC;
```

#### Archivos ROT excluidos (resumen)

```sql
SELECT
  asset_id,
  user_id,
  scan_path,
  rot_excluded,
  status,
  created_at
FROM "BackupTask"
WHERE rot_excluded IS NOT NULL
  AND array_length(rot_excluded, 1) > 0
ORDER BY created_at DESC;
```

### 3.3 Trazabilidad de cambios en ServiceNow

```mermaid
sequenceDiagram
    participant U as Usuario
    participant FE as Frontend
    participant BE as Backend
    participant DB as PostgreSQL
    participant SN as ServiceNow

    U->>FE: Firma en SignaturePad
    FE->>BE: POST /servicenow/sync
    BE->>BE: pdfGenerator.buildPdfPayload()
    BE->>DB: INSERT ServiceNowRecord
    BE->>SN: Import Set API<br/>{u_asset_ci_state: "In Use - Compliant"}
    SN-->>BE: {import_set, sys_id}
    BE->>DB: UPDATE Asset.complianceStatus = COMPLIANT
    BE-->>FE: SyncResult
    FE-->>U: "Sincronización Exitosa"

    Note over DB,SN: Traza inmutable:
    Note over DB: 1. ServiceNowRecord con pdfBase64 + signatureData
    Note over DB: 2. Asset.complianceStatus cambiado a COMPLIANT
    Note over SN: 3. Import set en ServiceNow con sys_id rastreable
```

---

## 4. Guía de Hardening

### 4.1 Node.js / Express

```bash
# 1. Deshabilitar headers que revelan tecnología
# En index.ts:
app.disable('x-powered-by');

# 2. Helmet (headers de seguridad HTTP)
# npm install helmet
import helmet from "helmet";
app.use(helmet());

# 3. Rate limiting
# npm install express-rate-limit
import rateLimit from "express-rate-limit";
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 min
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", limiter);

# 4. CORS restrictivo en producción
app.use(cors({
  origin: ["https://itam.mittalco.com"],
  methods: ["GET", "POST", "PATCH"],
  credentials: true,
}));

# 5. Validación de payloads con Zod
import { z } from "zod";
const esdSchema = z.object({
  assetId: z.string().min(1),
  technicianId: z.string().min(1),
  confirmed: z.literal(true),
});

# 6. Sanitización de errores (no exponer stack traces)
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);
  res.status(500).json({ error: "Internal server error" });
});

# 7. Timeout de conexiones
server.timeout = 30000; // 30 segundos

# 8. Límite de payload
app.use(express.json({ limit: "5mb" }));
```

### 4.2 PostgreSQL

```sql
-- 1. Usuario de aplicación con privilegios mínimos
CREATE ROLE itam_app WITH LOGIN PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE orquestador_itam TO itam_app;
GRANT USAGE ON SCHEMA public TO itam_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO itam_app;
-- Sin permisos DDL (CREATE, DROP, ALTER)

-- 2. Conexiones encriptadas
-- En DATABASE_URL: ?sslmode=require

-- 3. pgAudit para auditoría de BD
-- postgresql.conf:
-- shared_preload_libraries = 'pgaudit'
-- pgaudit.log = 'write, ddl'

-- 4. Rotación de contraseñas
ALTER ROLE itam_app WITH PASSWORD 'new_secure_password';

-- 5. Conexiones máximas por IP
-- pg_hba.conf:
-- host orquestador_itam itam_app 10.0.3.0/24 scram-sha-256
```

### 4.3 Docker / Contenedores

```yaml
# docker-compose.yml (fragmento de hardening)
services:
  backend:
    security_opt:
      - no-new-privileges:true
    read_only: true
    tmpfs:
      - /tmp
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE

  postgres:
    security_opt:
      - no-new-privileges:true
    volumes:
      - pgdata:/var/lib/postgresql/data:Z
```

### 4.4 Nginx (Reverse Proxy)

```nginx
server {
    listen 443 ssl http2;
    server_name itam.mittalco.com;

    ssl_certificate /etc/nginx/certs/itam.crt;
    ssl_certificate_key /etc/nginx/certs/itam.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security headers
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header X-XSS-Protection "1; mode=block";
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";

    location /api/ {
        proxy_pass http://backend:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Rate limiting
        limit_req zone=api burst=20 nodelay;
    }

    location /ws/ {
        proxy_pass http://backend:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 86400;
    }

    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
    }
}

limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
```

### 4.5 Checklist de Seguridad Pre-Deploy

- [ ] `NODE_ENV=production`
- [ ] `JWT_SECRET` rotado (no default)
- [ ] `DATABASE_URL` con `?sslmode=require`
- [ ] CORS restringido a origen específico
- [ ] Helmet habilitado
- [ ] Rate limiting configurado
- [ ] `x-powered-by` deshabilitado
- [ ] PostgreSQL con usuario de privilegios mínimos
- [ ] TLS 1.3 en Nginx
- [ ] Security headers HTTP configurados
- [ ] No secrets en código fuente (`git diff --cached`)
- [ ] `docker compose config` revisado
- [ ] Health check endpoint responde 200
- [ ] `prisma migrate status` sin migraciones pendientes
