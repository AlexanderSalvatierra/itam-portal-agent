# Guías de Usuario

> **Proyecto:** ITAM Orchestrator — Mittal Steel Americas  
> **Versión:** 1.0

---

## 1. Guía del Técnico SOP

### Objetivo
Ejecutar el procedimiento estandarizado de 4 pasos para la actualización de equipos de cómputo en entorno industrial (Dell OptiPlex 3050 / HP ProBook 450 G8).

### Acceso
Navegar a `http://<servidor>:5173/sop`

---

### Paso 1 — Confirmación ESD (Pulsera Antiestática)

```
┌────────────────────────────────────────────────────────────┐
│  Paso 1: Confirmación de pulsera antiestática (ESD)        │
│                                                            │
│  Technician ID:  [tech-456_______________]                 │
│  Asset ID (SN):  [SN-DELL-3050-001_______]                 │
│                                                            │
│  ☑ Confirmo que llevo puesta la pulsera antiestática       │
│    (ESD) y estoy conectado a tierra                        │
│                                                            │
│  [    Confirmar ESD y Continuar    ]                        │
└────────────────────────────────────────────────────────────┘
```

**Instrucciones:**
1. Ingrese su ID de técnico (asignado por IT).
2. Ingrese el número de serie del equipo (etiqueta en el chasis).
3. Colóquese la pulsera antiestática y conéctela a tierra.
4. Marque el checkbox de confirmación.
5. Presione **"Confirmar ESD y Continuar"**.

> ⚠️ **Importante:** El sistema no permitirá avanzar sin marcar la confirmación ESD. Esto es un requisito de seguridad industrial.

**Resultado esperado:** El panel lateral izquierdo muestra "✓ 1. Confirmación ESD" en verde. El formulario del Paso 2 aparece automáticamente.

---

### Paso 2 — Desarme y Extracción Física

```
┌────────────────────────────────────────────────────────────┐
│  Paso 2: Extracción física y diagramas de desarme          │
│                                                            │
│  Modelo del equipo:                                        │
│  [Dell OptiPlex 3050  ▾]  [Cargar guía]                    │
│                                                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Dell OptiPlex 3050                                   │  │
│  │ Herramientas: Destornillador Phillips #1,             │  │
│  │               Pulsera antiestática (ESD)              │  │
│  │                                                      │  │
│  │ 1. Desconectar todos los cables (power, display,     │  │
│  │    USB, network).                                    │  │
│  │ 2. Retirar los 2 tornillos de mariposa del panel    │  │
│  │    lateral.                                          │  │
│  │ 3. Deslizar el panel lateral hacia atrás y retirar.  │  │
│  │ 4. Desconectar el cable SATA y el cable de poder    │  │
│  │    del SSD.                                          │  │
│  │ 5. Retirar el tornillo del bracket del SSD.          │  │
│  │ 6. Extraer la unidad SSD del bracket.                │  │
│  │ 7. Retirar los clips de la RAM para extraer los     │  │
│  │    módulos.                                          │  │
│  │                                                      │  │
│  │ ┌──────────────────────────────────────────────┐    │  │
│  │ │       [Imagen: diagrama de desarme]          │    │  │
│  │ │       /diagrams/dell-optiplex-3050-          │    │  │
│  │ │       disassembly.png                        │    │  │
│  │ └──────────────────────────────────────────────┘    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                            │
│  [  Completar desarme y continuar  ]                       │
└────────────────────────────────────────────────────────────┘
```

**Instrucciones:**
1. Seleccione el modelo del equipo en el dropdown.
2. Presione **"Cargar guía"** para ver el diagrama y los pasos.
3. Siga los pasos numerados en orden.
4. Tenga las herramientas listas antes de comenzar.
5. Al terminar la extracción física, presione **"Completar desarme y continuar"**.

**Modelos disponibles:**
- Dell OptiPlex 3050 (SSD SATA 2.5")
- HP ProBook 450 G8 (SSD M.2 NVMe)

---

### Paso 3 — Clonado de Disco

```
┌────────────────────────────────────────────────────────────┐
│  Paso 3: Progreso de clonado                               │
│                                                            │
│  Progreso                          65%                     │
│  ████████████████████░░░░░░░░░░░░░░░░                      │
│                                                            │
│  Estado: CLONING | Fuente: WebSocket (simulado)            │
│                                                            │
│  [ Iniciar clonado ]                                       │
│                                                            │
│  ┌─ Log de comandos ──────────────────────────────────────┐│
│  │ [10:10:00] Clone iniciado: dd if=/dev/sda of=/dev/sdb  ││
│  │            bs=64K status=progress                       ││
│  │ [WS] ...                                               ││
│  └────────────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────────────┘
```

**Instrucciones:**
1. Presione **"Iniciar clonado"**.
2. La barra de progreso se actualiza automáticamente cada 3 segundos vía WebSocket.
3. Los estados posibles son:
   - **CLONING** (barra azul): clonado en progreso.
   - **VERIFYING** (barra amarilla): verificando integridad.
   - **COMPLETE** (barra verde): exitoso.
   - **FAILED** (barra roja): error — reportar a IT.
4. Cuando aparezca **COMPLETE**, presione **"Continuar a Domain Join"**.

---

### Paso 4 — Join Domain + BitLocker PIN

```
┌────────────────────────────────────────────────────────────┐
│  Paso 4: Join a Americas.mittalco.com + BitLocker PIN      │
│                                                            │
│  Dominio destino: Americas.mittalco.com                    │
│                                                            │
│  BitLocker PIN (mín. 6 caracteres):                        │
│  [**********_______________]                                │
│                                                            │
│  [ Unir a dominio y configurar BitLocker ]                 │
│                                                            │
│  ✓ Unido a Americas.mittalco.com. BitLocker PIN             │
│    configurado exitosamente.                               │
└────────────────────────────────────────────────────────────┘
```

**Instrucciones:**
1. Ingrese un PIN de al menos 6 caracteres para BitLocker.
2. Presione **"Unir a dominio y configurar BitLocker"**.
3. El sistema registra los comandos ejecutados:
   - `Add-Computer -DomainName "Americas.mittalco.com"`
   - `Enable-BitLocker -MountPoint "C:" -Pin $pin -TPMandPinProtector`
   - `manage-bde -protectors -add C: -Pin`
4. Una vez completado, el equipo está listo para la firma digital (Módulo 4).

---

### Panel de Pasos (barra lateral izquierda)

```
┌─────────────────┐
│ Pasos SOP       │
│                 │
│ ✓ 1. ESD        │
│ ✓ 2. Desarme    │
│ ● 3. Clonado    │  ← paso actual (azul)
│ ○ 4. Domain     │
└─────────────────┘
```

---

## 2. Guía del Usuario Final

### Objetivo
Agendar la actualización de su equipo, ejecutar el backup checklist y firmar digitalmente el resguardo.

### 2.1 Consultar estado de su dispositivo

Navegar a `http://<servidor>:5173/dashboard` o `http://<servidor>:5173/devices`.

Si su dispositivo aparece como **"No Cumple"** (badge rojo), debe agendar una sesión de actualización.

### 2.2 Agendar sesión

Navegar a `http://<servidor>:5173/scheduling` → pestaña **"Calendario"**.

```
┌──────────────────────┬─────────────────────────┐
│ Semana del 17/05/2026│ Agendar Sesión           │
│                      │                         │
│ Lu Ma Mi Ju Vi Sa Do │ Usuario:                 │
│ 17 18 19 20 21 22 23 │ [HMI-STATION02 ▾]       │
│ ┌──┐                 │                         │
│ │18│ ← click         │ Fecha:                   │
│ └──┘                 │ lunes 18/05/2026         │
│                      │                         │
│                      │ Duración: [60 min ▾]    │
│                      │ Notas: [_________]       │
│                      │                         │
│                      │ [ Agendar Sesión ]       │
└──────────────────────┴─────────────────────────┘
```

**Instrucciones:**
1. Seleccione su dispositivo del dropdown.
2. Haga clic en el día deseado del calendario.
3. Ajuste la duración (30/60/90/120 minutos).
4. Agregue notas si es necesario.
5. Presione **"Agendar Sesión"**.

### 2.3 Backup Checklist

Navegar a `http://<servidor>:5173/scheduling` → pestaña **"Backup Checklist"**.

```
┌────────────────────────────────────────────────────────────┐
│ Ruta de escaneo local:                                     │
│ [C:\Users\________________]  [Escanear]                    │
├────────────────────────────────────────────────────────────┤
│ Archivos excluidos automáticamente (ROT):                  │
│                                                            │
│ ✗ C:\Users\jdoe\Videos\training.mp4 — Media: .mp4         │
│ ✗ C:\Users\jdoe\Music\playlist.mp3 — Media: .mp3          │
│ ✗ C:\Users\jdoe\Videos\movie.avi — Media: .avi            │
│ ✗ C:\Users\jdoe\Downloads\installer.exe — Folder: Downloads│
│                                                            │
├────────────────────────────────────────────────────────────┤
│ Aprobación manual de carpetas críticas:                    │
│                                                            │
│ ☑ report.docx                          240 KB              │
│ ☑ budget.xlsx                          500 KB              │
│ ☐ projects.zip                         95.4 MB             │
│                                                            │
│ [ Iniciar Backup (2 archivos) ]                             │
└────────────────────────────────────────────────────────────┘
```

**Instrucciones:**
1. Ingrese la ruta base de escaneo (ej. `C:\Users\jdoe`).
2. Presione **"Escanear"**.
3. Revise los archivos excluidos (ROT): videos, música, descargas se excluyen automáticamente.
4. Marque los checkboxes de las carpetas/archivos que desea respaldar.
5. Presione **"Iniciar Backup"**.

> 💡 **Tip:** Archivos `.mp4`, `.mp3`, `.avi`, `.mkv`, `.mov`, `.wmv` y carpetas como `Downloads`, `Music`, `Videos`, `Pictures` se excluyen automáticamente.

### 2.4 Firma Digital

Navegar a `http://<servidor>:5173/signature`.

```
┌──────────────────────────────────────┬────────────────────────────┐
│ Datos del Resguardo                  │ PDF: Resguardo de Equipo   │
│                                      │                            │
│ User ID*: [user-123________]         │ RESGUARDO DE EQUIPO DE     │
│ Serial*:  [SN-DELL-3050-001_]        │ CÓMPUTO                    │
│ Hostname: [SCADA-PLC01______]        │ Mittal Steel Americas      │
│ Modelo:   [Dell OptiPlex 3050]       │                            │
│ RAM:      [8GB DDR4_________]        │ User ID: user-123          │
│ SSD:      [Samsung 860 EVO.._]       │ Serial: SN-DELL-3050-001   │
│ Técnico:  [tech-456_________]        │ ...                        │
│                                      │                            │
│ Firma digital:                       │ Firma digital adjunta en   │
│ ┌──────────────────────────────────┐ │ registro ServiceNow        │
│ │  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │ │                            │
│ │  ░░░░░░░░░░▓▓▓░░░░░░░░░░░░░░░░  │ │                            │
│ │  ░░░░░░░░░▓░░░▓░░░░░░░░░░░░░░░  │ │                            │
│ │  ░░░░░░░░▓░░░░░▓░░░░░░░░░░░░░░  │ │                            │
│ │  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │ │                            │
│ └──────────────────────────────────┘ │                            │
│ Firma capturada (23 puntos)          │                            │
│                                      │                            │
│ [ Generar PDF y Sincronizar ]        │                            │
└──────────────────────────────────────┴────────────────────────────┘
```

**Instrucciones:**
1. Complete los campos requeridos (User ID y Serial Number son obligatorios).
2. Dibuje su firma en el pad usando mouse o touch.
3. Presione **"Limpiar"** si necesita repetir.
4. Presione **"Generar PDF y Sincronizar"**.
5. El sistema generará el PDF "Resguardo de Equipo de Cómputo", lo adjuntará en base64 y actualizará el Asset CI en ServiceNow a estado `In Use - Compliant`.

---

## 3. Guía del Administrador ITAM

### 3.1 Dashboard de métricas

Navegar a `http://<servidor>:5173/dashboard`.

```
┌─────────────────────────────────────────────────────────────┐
│ Dashboard                                                   │
├────────────┬────────────┬──────────────┬────────────────────┤
│ 12         │ 5          │ 3            │ 7                  │
│ Total Disp │ No Cumplid │ Críticos ≥100│ Cumplidos          │
├────────────┴────────────┴──────────────┴────────────────────┤
│ Dispositivos por Nivel Purdue                               │
│ ┌──────┬──────┬──────┬──────┬──────┬──────┐                │
│ │  1   │  2   │  3   │  2   │  2   │  1   │                │
│ │Nivel0│Nivel1│Nivel2│Nivel3│Nivel4│Nivel5│                │
│ └──────┴──────┴──────┴──────┴──────┴──────┘                │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Interpretación del MTTR

El MTTR se calcula como:

$$\text{MTTR} = \frac{\sum T_{repair}}{N}$$

Donde:
- $T_{repair}$ = tiempo de reparación en horas
- $N$ = número de reparaciones completadas

**Métrica objetivo:** Reducción del 15% en cumplimiento de SLA.

Ejemplo: Si el MTTR actual es 4.0 horas, el objetivo es $4.0 \times 0.85 = 3.4$ horas.

### 3.3 Priorización Purdue

Los dispositivos se ordenan por `urgencyScore`:

| Factor | Peso |
|--------|------|
| Purdue Level 0 (Field I/O) | +120 |
| Purdue Level 1 (PLC/RTU) | +100 |
| Purdue Level 2 (SCADA/HMI) | +90 |
| Purdue Level 3 (Historian) | +60 |
| Purdue Level 4 (ERP) | +40 |
| Purdue Level 5 (DMZ) | +20 |
| No visto > 90 días | +30 |
| No visto > 30 días | +15 |
| No visto > 7 días | +5 |

**Score máximo:** 150 (capped).  
**Umbral de no cumplimiento:** $\geq 70$.

### 3.4 Listado de dispositivos

Navegar a `http://<servidor>:5173/devices`.

Filtre por "Todos" o "No Cumplidos" usando los botones superiores.

```
┌──────────┬──────────────┬───────────────┬──────────┬──────────┬─────────┬──────────┬──────────┐
│ Hostname │ Modelo       │ Serial        │ RAM      │ SSD      │ Purdue  │ Urgencia │ Estado   │
├──────────┼──────────────┼───────────────┼──────────┼──────────┼─────────┼──────────┼──────────┤
│SCADA-PLC │OptiPlex 3050 │SN-DELL-3050.. │8GB DDR4  │Samsung.. │Ctrl Bás │   120    │ No Cumple│
│HMI-STAT..│OptiPlex 3050 │SN-DELL-3050.. │16GB DDR4 │Crucial.. │Supervis │    90    │ No Cumple│
│LAPTOP-.. │ProBook 450   │SN-HP-PROBO..  │16GB DDR4 │SK Hynix..│Negocio  │    40    │ Cumple   │
└──────────┴──────────────┴───────────────┴──────────┴──────────┴─────────┴──────────┴──────────┘
```

### 3.5 Monitoreo de sincronizaciones ServiceNow

Navegar a `http://<servidor>:5173/signature` y consultar la sección de resultado tras una sincronización exitosa:

```
┌─────────────────────────────────────────────┐
│ Sincronización Exitosa                      │
│                                             │
│ Import Set:    ISET0001001                  │
│ Staging Table: u_sn_itam_asset_import       │
│ Status:        inserted                     │
│ Sys ID:        sys-1715904000000            │
│ Estado del CI: In Use - Compliant           │
└─────────────────────────────────────────────┘
```
