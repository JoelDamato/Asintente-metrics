# Instrucciones de Deploy en Render.com

## Pasos

1. **Subir el código a un repositorio Git** (GitHub, GitLab, Bitbucket)
   - Asegúrate de que el proyecto `supabase-ai-assistant` esté en su propio repositorio o en una carpeta que puedas conectar.

2. **Crear un nuevo Web Service en Render**
   - Ve a https://render.com/dashboard
   - Click en **New +** → **Web Service**
   - Conecta tu repositorio
   - Selecciona el proyecto `supabase-ai-assistant`

3. **Configurar el servicio**
   - **Name**: `supabase-ai-assistant` (o el nombre que prefieras)
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node src/server.js`
   - **Plan**: Free (o pago si necesitas más recursos)

4. **Agregar Environment Variables**
   Click en **Add Environment Variable** y agrega:

   ```
   SUPABASE_URL = https://db.hmgduddpvdtatxmxahjt.supabase.co
   SUPABASE_API_KEY = tu_anon_key
   OPENROUTER_API_KEY = tu_api_key_de_openrouter
   OPENROUTER_MODEL = openrouter/auto
   NODE_ENV = production
   PORT = 3000
   ```

   > ⚠️ **Importante**: La `SUPABASE_API_KEY` debe ser una clave **anónima** (anon) con políticas RLS configuradas para solo lectura en las tablas que necesitas. No uses la clave de `postgres` ni la `service_role` en producción.

5. **Crear el servicio**
   - Click en **Create Web Service**
   - Render construirá y desplegará automáticamente (puede tardar unos minutos la primera vez)

6. **Obtener la URL**
   Una vez desplegado, tendrás una URL como:
   ```
   https://supabase-ai-assistant.onrender.com
   ```

7. **Probar**
   ```bash
   curl -X POST https://tu-url.onrender.com/chat \
     -H "Content-Type: application/json" \
     -d '{"message": "¿Cuántos leads hay en total?"}'
   ```

## Configuración de Render alternativa (usando Docker)

Si prefieres usar el Dockerfile (ya incluido):
- En Render, al crear el Web Service, selecciona **Docker** como entorno.
- El Dockerfile ya está en el proyecto, Render lo usará automáticamente.

## Seguridad

- Considera agregar un API_KEY propio para proteger el endpoint `/chat`. Puedes modificar el código para verificar una cabecera `Authorization`.
- Si el servicio es solo para uso interno, puedes restringir el acceso por IP en Render (disponible en planes de pago).

## Monitoreo

- Los logs de la aplicación están disponibles en la pestaña **Logs** del dashboard de Render.
- El endpoint `/health` devuelve `{"status":"ok"}` y puede usarse para health checks.

## Solución de problemas

- **Error de conexión a Supabase**: Verifica que `SUPABASE_URL` y `SUPABASE_API_KEY` sean correctos.
- **Error de OpenRouter**: Verifica que `OPENROUTER_API_KEY` sea válida y tengas créditos.
- **Timeout**: Render free tiene un timeout de 60s. Si tus consultas son pesadas, optimiza o considera un plan de pago.
