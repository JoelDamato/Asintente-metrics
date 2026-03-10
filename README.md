# Supabase AI Assistant

Asistente conversacional que permite consultar una base de datos Supabase usando lenguaje natural. Utiliza OpenRouter como backend de IA.

## Características

- Endpoint `/chat` para preguntas en lenguaje natural
- Interpreta preguntas y convierte a consultas Supabase automáticamente
- Respuestas naturales en español
- Soporta todas las tablas de tu esquema
- Fácil deploy en Render.com

## Variables de entorno

- `SUPABASE_URL`: URL de tu proyecto Supabase
- `SUPABASE_API_KEY`: API key anónima o de servicio
- `OPENROUTER_API_KEY`: API key de OpenRouter
- `OPENROUTER_MODEL`: Modelo a usar (default: `openrouter/auto`)
- `PORT`: Puerto (default: 3000)

## Instrucciones de deploy en Render

1. Crear un nuevo **Web Service** en Render
2. Conectar tu repositorio (GitHub, GitLab, etc.)
3. Configurar:
   - **Build Command**: `npm install`
   - **Start Command**: `node src/server.js`
4. Agregar Environment Variables (ver arriba)
5. Click en **Create Web Service**

Render construirá automáticamente usando el Dockerfile (o el build command) y desplegará.

## Uso

Una vez desplegado, la API estará en:

```
POST https://tu-servicio.onrender.com/chat
Content-Type: application/json

{
  "message": "¿Cuántos leads vinieron de Instagram la semana pasada?"
}
```

Respuesta:
```json
{
  "question": "¿Cuántos leads vinieron de Instagram la semana pasada?",
  "query": { "table": "leads_raw", "filters": { "origen": "instagram" }, ... },
  "results": [ ... ],
  "answer": "Encontré 42 leads provenientes de Instagram."
}
```

Health check:
```
GET https://tu-servicio.onrender.com/health
```

## Development local

```bash
cp .env.example .env
# Editar .env con tus credenciales
npm install
npm run dev
```

## Notas de seguridad

- No exponer la API key de Supabase con privilegios de admin en producción. Usa una clave anónima con políticas RLS apropiadas.
- Considera agregar autenticación al endpoint `/chat` si es un servicio interno.
- El servicio está diseñado para uso interno; si lo expones públicamente, limita las tablas accesibles.
