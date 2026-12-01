# Autopost a LinkedIn

Publica en tu perfil de LinkedIn, gratis y con la API oficial:

1. **YouTube**: cada video o short que subas a `@DavidCevaZam` sale en LinkedIn al día siguiente a las 09:00 (hora de Ecuador), como enlace con miniatura.
2. **Cola**: los videos de `linkedin-queue.json` salen como video nativo el día de su `publishAt`.

Lo corre `.github/workflows/linkedin-autopost.yml` todos los días. Si falla (por ejemplo, el token venció), GitHub te avisa por correo.

> Instagram, TikTok y Facebook no dejan leer tus videos sin una app aprobada por Meta o TikTok. Por eso los videos de Manabit salen desde el MP4 original (la cola), no desde esas redes.

## Configuración (una sola vez, unos 10 minutos)

1. **Página de empresa.** LinkedIn Developers exige asociar la app a una página de empresa. Si Manabit Sistemas no tiene página, créala en LinkedIn → Para negocios → Crear una página de empresa.
2. **App.** Entra a <https://www.linkedin.com/developers/apps/new>, nómbrala (p. ej. "Autopost David") y asóciala a la página de Manabit.
3. **Productos.** En la pestaña *Products* de la app, pide **Share on LinkedIn** y **Sign In with LinkedIn using OpenID Connect**. Ambos son gratis y se aprueban al instante.
4. **Token.** Abre <https://www.linkedin.com/developers/tools/oauth/token-generator>, elige tu app, marca `openid`, `profile` y `w_member_social` y genera el token.
5. **Secret.** En PowerShell, dentro del repo:

   ```powershell
   gh secret set LINKEDIN_ACCESS_TOKEN -R DavidCevallos15/personal_web
   ```

   Pega el token cuando te lo pida. No lo pegues en el chat ni en ningún archivo.
6. **Prueba.** GitHub → Actions → *LinkedIn autopost* → *Run workflow*. Deja `dry_run` marcado y pon en `today` una fecha de la cola (p. ej. `2026-12-09`). Verás el texto que publicaría, sin publicar nada.

## Renovar el token (cada 60 días)

Repite los pasos 4 y 5. Pon un recordatorio en tu calendario 55 días después de generarlo.

## Agregar un video a la cola

1. Sube el MP4 al release `linkedin-media` (está en el repo, es público):

   ```powershell
   gh release upload linkedin-media "C:\ruta\mi-video.mp4" -R DavidCevallos15/personal_web
   ```

2. Agrega una entrada a `linkedin-queue.json`:

   ```json
   {
     "id": "slug-unico",
     "publishAt": "2026-12-23",
     "title": "Título del video",
     "video": "https://github.com/DavidCevallos15/personal_web/releases/download/linkedin-media/mi-video.mp4",
     "text": "Texto de la publicación.\n\n#Hashtag"
   }
   ```

3. Commit a `main` antes de esa fecha. `npm test` valida la cola (fecha, texto y URL).

## Compartir un video que ya está en YouTube

En vez de `video`, usa `link`. Sale como enlace con la miniatura del video (no hace falta subir nada):

```json
{
  "id": "yt-mi-video",
  "publishAt": "2026-12-20",
  "title": "Título del video",
  "link": "https://www.youtube.com/watch?v=ID_DEL_VIDEO",
  "text": "Texto de la publicación.\n\n#Hashtag"
}
```

Para un enlace que no es de YouTube, agrega `"thumb"` con la URL https de una imagen.

Reglas: una entrada por fecha (la cola publica todo lo de ese día), máximo 3000 caracteres y sin rayas largas (—). Si una fecha ya pasó sin publicarse, cámbiala a una futura.
