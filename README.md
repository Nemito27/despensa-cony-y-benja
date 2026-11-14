# La despensa de Cony y Benja
Aplicación web en español de Chile para crear varias listas privadas, organizar productos por sección, calcular ofertas por lote y buscar cada producto en Jumbo, Lider y Unimarc. La vista de invitado guarda datos en el servidor y conserva su sesión en el navegador durante 30 días. Una cuenta Google permite recuperar las listas de esa cuenta desde otro dispositivo. Las listas de invitado pertenecen a su sesión independiente.

## Proyecto
- docs/ contiene el cliente HTML, JavaScript, CSS y el logo original.
- server/ implementa la API, las sesiones, la validación Google y la autorización por propietario.
- drizzle/ crea las tablas accounts, sessions, lists e items en D1 (SQLite). Cada producto usa revisión para detectar ediciones simultáneas.
- scripts/build.mjs empaqueta el Worker junto con el cliente. Node 24 o superior. Ejecuta npm test y npm run build.

## Publicar el cliente en GitHub Pages
Sube el contenido del proyecto a tu repositorio, incluida la carpeta docs. En Settings → Pages selecciona Deploy from a branch, main y /docs. Guarda y abre el enlace que entrega GitHub. El cliente usa la API pública indicada en docs/config.js. El origen autorizado para Pages es https://nemito27.github.io. Si usas dominio personalizado, configura por separado la URL absoluta de la API y FRONTEND_ORIGIN.

## Activar Google
En Google Cloud Console configura Google Auth Platform, el público de la aplicación y un cliente OAuth de tipo Aplicación web. Agrega como orígenes JavaScript autorizados el origen público del servidor y https://nemito27.github.io (sin ruta del repositorio). En las variables de entorno del servidor configura GOOGLE_CLIENT_ID con el ID público terminado en .apps.googleusercontent.com y despliega la versión. Para cuentas externas, verifica la configuración de audiencia/publicación de Google. Entra en dos navegadores con la misma cuenta y comprueba que ves la misma lista. El servidor verifica la firma, el emisor, la audiencia y la vigencia del token. Usa el identificador estable sub para la cuenta.
- https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
- https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Servidor y datos
El sitio publicado usa el binding DB. La migración inicial está en drizzle/0000_despensa.sql y se aplica antes del despliegue. La API se sirve bajo /api/. Nunca publiques datos de usuarios ni tokens. Al mover el servidor a otro Worker, crea una D1, aplica el SQL, enlázala como DB, configura los orígenes y despliega dist/server/index.js después de npm run build. Para alojar solo el cliente en Pages conserva el backend en línea.
