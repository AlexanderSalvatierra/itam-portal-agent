# Documentación de Despliegue y Operaciones

> **Proyecto:** ITAM Orchestrator — Mittal Steel Americas  
> **Versión:** 1.0

---

## 1. Requisitos de Infraestructura

### Entorno de desarrollo

| Recurso | Mínimo | Recomendado |
|---------|--------|-------------|
| CPU | 2 vCPU | 4 vCPU |
| RAM | 4 GB | 8 GB |
| Almacenamiento | 20 GB SSD | 50 GB SSD |
| Node.js | 20.x LTS | 22.x LTS |
| PostgreSQL | 16 Alpine | 16 con TDE |
| Contenedores | Podman 5.x o Docker 26.x | — |

### Entorno de producción

| Recurso | Mínimo | Recomendado |
|---------|--------|-------------|
| CPU | 4 vCPU | 8 vCPU |
| RAM | 8 GB | 16 GB |
| Almacenamiento BD | 100 GB SSD (RAID 10) | 500 GB SSD |
| Almacenamiento logs | 50 GB (rotación 30 días) | 200 GB |
| PostgreSQL | 16 con `pgAudit` | 16 con TDE + replicación |
| Nginx | Última estable | Con TLS 1.3 |

### Puertos requeridos

| Puerto | Servicio | Protocolo | Exposición |
|--------|----------|-----------|------------|
| 4000 | Backend API | HTTP/WS | Interna (Nivel 3) |
| 5173 | Frontend Dev | HTTP | Interna |
| 80/443 | Nginx (prod) | HTTP/HTTPS | Nivel 4 → Nivel 3 |
| 5432 | PostgreSQL | TCP | Interna (Nivel 3) |

---

## 2. Variables de Entorno

### Archivo `.env` — Backend

```bash
# Base de datos
DATABASE_URL="postgresql://itam:itam_secret@localhost:5432/orquestador_itam"

# Xensam (mock en desarrollo, real en producción)
XENSAM_API_URL="https://api.xensam.mock/v1"
XENSAM_API_KEY="xensam-api-key-here"

# ServiceNow
SERVICENOW_INSTANCE_URL="https://americas.service-now.mock"
SERVICENOW_IMPORT_SET_ENDPOINT="/api/now/import/sn_itam_asset_import"
SERVICENOW_OAUTH_CLIENT_ID="client-id"
SERVICENOW_OAUTH_CLIENT_SECRET="client-secret"

# JWT (rotar en producción)
JWT_SECRET="dev-secret-change-in-production-production-use-openssl-rand-hex-64"

# Servidor
PORT="4000"
NODE_ENV="development"  # production | development | test

# Logging
LOG_LEVEL="info"         # debug | info | warn | error
LOG_FILE="/var/log/itam/backend.log"
```

### Archivo `.env` — Frontend (Vite)

```bash
VITE_API_BASE_URL="http://backend:4000/api"
VITE_WS_URL="ws://backend:4000"
```

### Generación de secretos en producción

```bash
# JWT Secret
openssl rand -hex 64

# PostgreSQL password
openssl rand -base64 32
```

---

## 3. Docker Compose (Stack Completo)

### `docker-compose.yml`

```yaml
version: "3.9"

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: itam
      POSTGRES_PASSWORD: ${DB_PASSWORD:-itam_secret}
      POSTGRES_DB: orquestador_itam
    ports:
      - "127.0.0.1:5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./backend/prisma/migrations:/docker-entrypoint-initdb.d
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U itam -d orquestador_itam"]
      interval: 5s
      timeout: 3s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "127.0.0.1:4000:4000"
    environment:
      DATABASE_URL: "postgresql://itam:${DB_PASSWORD:-itam_secret}@postgres:5432/orquestador_itam"
      NODE_ENV: ${NODE_ENV:-production}
      JWT_SECRET: ${JWT_SECRET}
      LOG_FILE: "/var/log/itam/backend.log"
    volumes:
      - backend_logs:/var/log/itam
    depends_on:
      postgres:
        condition: service_healthy

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "127.0.0.1:5173:5173"
    environment:
      VITE_API_BASE_URL: "http://backend:4000/api"
      VITE_WS_URL: "ws://backend:4000"
    depends_on:
      - backend

volumes:
  pgdata:
  backend_logs:
```

### Comandos de despliegue

```bash
# Construir y levantar todo
docker compose up -d --build

# Solo base de datos
docker compose up postgres -d

# Ver logs
docker compose logs -f backend

# Detener todo
docker compose down

# Destruir volúmenes (reseteo completo)
docker compose down -v
```

---

## 4. Migraciones de Base de Datos (Prisma)

### Flujo de trabajo con migraciones

```bash
# 1. Editar prisma/schema.prisma

# 2. Generar migración (en desarrollo)
npx prisma migrate dev --name add_audit_fields

# 3. Aplicar en producción
npx prisma migrate deploy

# 4. Regenerar cliente
npx prisma generate
```

### Comandos rápidos

| Comando | Uso |
|---------|-----|
| `npx prisma db push` | Sincroniza schema sin migraciones (desarrollo rápido) |
| `npx prisma migrate dev` | Crea migración + aplica (desarrollo) |
| `npx prisma migrate deploy` | Aplica migraciones pendientes (producción) |
| `npx prisma migrate reset` | Resetea BD (peligroso) |
| `npx prisma studio` | UI web para explorar datos (`:5555`) |
| `npx prisma generate` | Regenera cliente tipado |

### Script de seed (opcional)

Crear `prisma/seed.ts`:

```typescript
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  await prisma.user.create({
    data: {
      username: "admin",
      email: "admin@mittalco.com",
      displayName: "ITAM Admin",
      department: "IT",
    },
  });
  console.log("Seed completado");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

Ejecutar: `npx prisma db seed`

---

## 5. Health Checks y Monitoreo

### Endpoint de health

```
GET /api/health
```

**Criterio de éxito:** HTTP 200 + `{"status": "healthy"}`

### Health check de PostgreSQL

```bash
# Desde el host
pg_isready -h localhost -p 5432 -U itam -d orquestador_itam

# Desde dentro del contenedor
podman exec itam-postgres pg_isready -U itam -d orquestador_itam
```

### Docker health check (backend)

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/api/health', r => {process.exit(r.statusCode === 200 ? 0 : 1)})"
```

### Métricas a monitorear (propuesto para v2.0 con Prometheus)

| Métrica | Tipo | Descripción |
|---------|------|-------------|
| `itam_devices_total` | Gauge | Dispositivos totales |
| `itam_devices_non_compliant` | Gauge | Dispositivos no cumplidos |
| `itam_mttr_hours` | Gauge | MTTR actual en horas |
| `itam_sop_sessions_active` | Gauge | Sesiones SOP activas |
| `itam_clone_progress_avg` | Gauge | Progreso promedio de clonado |
| `itam_servicenow_sync_total` | Counter | Sincronizaciones exitosas |
| `itam_ws_connections` | Gauge | Conexiones WebSocket activas |

---

## 6. Runbook de Respaldo y Recuperación

### 6.1 Backup de base de datos

```bash
# Backup completo (recomendado: diario)
pg_dump -h localhost -U itam -d orquestador_itam \
  -F c -f "/backups/itam_$(date +%Y%m%d_%H%M).dump"

# Backup solo schema
pg_dump -h localhost -U itam -d orquestador_itam \
  --schema-only -f "/backups/itam_schema_$(date +%Y%m%d).sql"

# Automatizar con cron
# 0 2 * * * /usr/local/bin/backup-itam.sh
```

### 6.2 Restauración

```bash
# 1. Detener el backend
docker compose stop backend

# 2. Restaurar dump
pg_restore -h localhost -U itam -d orquestador_itam \
  --clean --if-exists "/backups/itam_20260517_0200.dump"

# 3. Verificar integridad
psql -h localhost -U itam -d orquestador_itam \
  -c "SELECT COUNT(*) FROM \"Asset\";"

# 4. Reiniciar backend
docker compose start backend
```

### 6.3 Backup de archivos de firma (PDFs)

Los PDFs se almacenan como base64 en `ServiceNowRecord.pdfBase64`. Para backup off-site:

```sql
-- Exportar PDFs a archivos
COPY (
  SELECT id, asset_id, pdf_base64
  FROM "ServiceNowRecord"
  WHERE pdf_base64 IS NOT NULL
) TO '/backups/signatures_export.csv' CSV HEADER;
```

### 6.4 Logs de auditoría

```bash
# Rotación de logs (logrotate)
# /etc/logrotate.d/itam-backend
/var/log/itam/backend.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 644 itam itam
    postrotate
        docker compose -f /opt/orquestador-itam/docker-compose.yml restart backend
    endscript
}
```

### 6.5 Procedimiento de Disaster Recovery

```mermaid
graph TD
    A[Incidente detectado] --> B{¿BD corrupta?}
    B -->|Sí| C[pg_restore desde último backup]
    B -->|No| D{¿Servidor caído?}
    D -->|Sí| E[Levantar en nodo standby]
    D -->|No| F{¿Error de aplicación?}
    F -->|Sí| G[Rollback de versión]
    C --> H[Verificar integridad]
    E --> H
    G --> H
    H --> I[Ejecutar smoke tests]
    I --> J[Restaurar tráfico]

    style A fill:#e53e3e,color:#fff
    style I fill:#d69e2e,color:#fff
    style J fill:#38a169,color:#fff
```

### RTO / RPO Objetivos

| Escenario | RTO | RPO |
|-----------|-----|-----|
| Caída de backend | 5 min | 0 |
| Caída de PostgreSQL | 15 min | 1 hora |
| Corrupción de BD | 30 min | 24 horas |
| Desastre total | 4 horas | 24 horas |

---

## 7. Scripts de utilidad

### `scripts/migrate-and-seed.sh`

```bash
#!/bin/bash
set -e

echo "=== ITAM Migration & Seed ==="

cd /opt/orquestador-itam/backend

echo "[1/3] Generando Prisma Client..."
npx prisma generate

echo "[2/3] Aplicando migraciones..."
npx prisma migrate deploy

echo "[3/3] Ejecutando seed..."
npx prisma db seed

echo "=== Completado ==="
```

### `scripts/health-check.sh`

```bash
#!/bin/bash

API_URL="${1:-http://localhost:4000}"

echo "Checking $API_URL/api/health..."
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/api/health")

if [ "$STATUS" = "200" ]; then
  echo "✓ Backend healthy"
else
  echo "✗ Backend returned HTTP $STATUS"
  exit 1
fi

echo "Checking PostgreSQL..."
if pg_isready -h localhost -p 5432 -U itam -d orquestador_itam > /dev/null 2>&1; then
  echo "✓ PostgreSQL accepting connections"
else
  echo "✗ PostgreSQL not reachable"
  exit 1
fi

echo "All checks passed."
```
