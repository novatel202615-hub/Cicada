# Modo directo (sin backend)

La app tiene dos modos, elegibles en **Preferencias (⚙)**:

1. **Directo — solo pego mis API keys (recomendado si no quieres desplegar nada)**
   Mon Cherryl llama a **OpenRouter** (y a ElevenLabs si quieres voz clonada) **directamente desde tu teléfono**, sin ningún servidor de por medio. Solo necesitas:
   - Tu **OpenRouter API key** (para que la IA piense y responda). El modelo por defecto (`meta-llama/llama-3.3-70b-instruct:free`) es **gratis**.
   - Opcional: tu **ElevenLabs API key** + **Voice ID** (para que te responda con una voz clonada en vez de la voz del navegador).

2. **Con backend propio** — el modo original: despliegas el FastAPI del zip en Railway/Render/Fly y pones la URL + `INTERNAL_API_KEY` aquí.

## Cómo activarlo

1. Abre la app en el teléfono (instálala como PWA si quieres).
2. Toca ⚙ (Preferencias).
3. En "Modo de conexión" elige **Directo**.
4. Pega tu OpenRouter API key (y, si quieres voz clonada, tu ElevenLabs key + Voice ID).
5. Guardar. Ya puedes hablarle.

## Importante — seguridad

En modo directo tu clave viaja desde el navegador del teléfono hasta OpenRouter/ElevenLabs en cada mensaje, y queda guardada en el `localStorage` de ese navegador. Eso significa:

- No la compartas instalando la PWA en teléfonos que no sean tuyos.
- Si publicas el frontend en una URL pública, cualquiera que la abra tiene que meter su propia clave (la tuya nunca se sube a ningún sitio tuyo), pero si *alguien accede a tu teléfono* podría ver la clave guardada.
- Para uso 100% personal, en tu propio teléfono, esto es razonable. Si algún día compartes la app con más gente, conviene volver al modo "backend propio", que es el que protege mejor las claves.

## El chat de pareja sigue necesitando un backend

Sincronizar mensajes en tiempo real entre dos teléfonos requiere que alguien los guarde en un sitio que ambos puedan leer — eso es justo lo que hace el backend (SQLite + FastAPI). El modo directo no lo reemplaza; si quieres esa función, despliega el backend como antes (ver `backend/README.md`).

## Dónde conseguir las API keys

### OpenRouter — imprescindible para que la IA responda

- Crea la clave en **https://openrouter.ai/keys**.
- El modelo por defecto, `meta-llama/llama-3.3-70b-instruct:free` (marcado `:free`), **no cuesta nada**, con límites diarios razonables para uso personal.
- Si quieres más calidad y no te importa pagar por uso, puedes cambiar el modelo en Preferencias por, por ejemplo, `anthropic/claude-sonnet-4.6` u `openai/gpt-4o` — cualquier modelo del catálogo de https://openrouter.ai/models funciona, solo pega su identificador exacto (columna "model ID" en esa página).

### ElevenLabs (voz clonada) — opcional

- Crea la clave en **https://elevenlabs.io** (Profile → API Keys).
- Tiene un plan gratuito con minutos limitados al mes; para uso ligero personal suele alcanzar.

### Si prefieres no pagar nada de nada

Puedes dejar el campo de ElevenLabs vacío: la app cae automáticamente a la voz nativa del navegador/teléfono (gratis, sin API key, aunque no es tu voz clonada). Y para la IA, con el modelo `:free` de OpenRouter por defecto, todo el asistente puede funcionar sin gastar un centavo.
