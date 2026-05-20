# Network Architecture - Segmentación Purdue

## Modelo Purdue Enterprise Reference Architecture (PERA)

### Niveles definidos

| Nivel Purdue | Descripción                          | Conectividad       | Ejemplos                       |
|-------------|--------------------------------------|--------------------|--------------------------------|
| Nivel 0     | Proceso Físico / Field I/O          | Aislado / Air-gapped | Sensores, actuadores, fieldbus |
| Nivel 1     | Control Básico (PLC/RTU)            | Segmentado (VLAN OT) | PLCs, RTUs, DCS               |
| Nivel 2     | Control Supervisor (SCADA/HMI)      | Segmentado (VLAN OT) | SCADA servers, HMI, OPC        |
| Nivel 3     | Manufactura / Historian / MES       | DMZ OT-IT          | Historian, MES, batch          |
| Nivel 4     | Negocio / ERP / IT                  | LAN Corporativa    | ERP, SAP, AD, file servers     |
| Nivel 5     | Enterprise / Internet / DMZ         | Internet-facing    | Web servers, email, VPN        |

### Principios de segmentación

1. **Niveles 0-2 (OT):** Jamás deben exponerse directamente a Internet.  
   - Comunicación unidireccional hacia Nivel 3 mediante data diodes o firewalls L7.  
   - Protocolos industriales: Modbus/TCP, OPC-UA, EtherNet/IP segmentados a VLAN dedicada.

2. **Nivel 3 (DMZ OT-IT):** Zona de convergencia entre OT e IT.  
   - Acceso controlado mediante jump servers y bastion hosts.  
   - El orquestador ITAM se despliega en este nivel para consumir datos de Xensam sin exponer niveles inferiores.

3. **Niveles 4-5 (IT):** Gestión empresarial con conectividad estándar.  
   - ServiceNow (Nivel 5) recibe datos desde el orquestador ITAM en Nivel 3 mediante API con TLS 1.3.

### Diagrama de segmentación

```
[Internet] --- [FW] --- [Nivel 5: Enterprise / DMZ]
                              |
                              | (ServiceNow API, HTTPS/TLS 1.3)
                              |
                        [Nivel 4: LAN Corporativa]
                              |
                              | (REST API interna)
                              |
                        [Nivel 3: DMZ OT-IT]
                        [orquestador-itam backend]
                        [PostgreSQL]
                              |
                     (firewall L7 / data diode)
                              |
                    +---------+---------+
                    |                   |
              [Nivel 2: SCADA]    [Nivel 1: PLC/RTU]
                    |
              [Nivel 0: Field I/O]
```

### Reglas de seguridad aplicadas

- **Egress filtering:** El backend Nivel 3 solo puede iniciar conexiones salientes hacia Nivel 4/5 por los puertos estrictamente necesarios (HTTP 443 para ServiceNow, 5432 para PostgreSQL).
- **Ingress filtering:** Ningún equipo de Nivel 5 puede iniciar conexiones hacia Nivel 3 o inferior.
- **Least privilege:** Las credenciales de ServiceNow usan OAuth 2.0 con scopes limitados (solo Import Set API).
- **Auditoría:** Todos los comandos ejecutados en SOP Console se registran con timestamp y technician ID.
- **Encryption at rest:** PostgreSQL con TDE habilitado. PDFs firmados almacenados en base64.
- **Network segmentation validation:** Checks en CI/CD verifican que dispositivos Nivel 0-2 nunca tengan `canExposeToInternet === true`.
