# Ejemplos de uso de la API

## 1. Consulta simple

```bash
curl -X POST https://tu-servicio.onrender.com/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Muéstrame los últimos 5 leads de Instagram"
  }'
```

## 2. Agregación

```bash
curl -X POST https://tu-servicio.onrender.com/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "¿Cuántos leads hay en total?"
  }'
```

## 3. Filtrar por fecha

```bash
curl -X POST https://tu-servicio.onrender.com/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "¿Cuántos comprobantes se crearon en marzo 2025?"
  }'
```

## 4. Respuesta estructurada

```bash
curl -X POST https://tu-servicio.onrender.com/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Dame los clientes de CSM que tienen acceso activo"
  }'
```

## Notas

- Las fechas deben estar en formato ISO (YYYY-MM-DD) para que el modelo las genere correctamente.
- Si el modelo no determina la tabla correcta, puedes ser más específico: "en la tabla leads_raw, muéstrame..."
- Los resultados están limitados a 10 registros por defecto (se puede aumentar con `limit` en la consulta).
