# La despensa de Cony y Benja

Aplicación web para organizar la compra del supermercado en Chile. Permite crear listas privadas, agrupar productos por categoría y llevar la cuenta en pesos chilenos. Desde cada lista se puede abrir la búsqueda de un producto en Jumbo, Líder o Unimarc.

## Un ejemplo de compra

Si agregas tres yogures a $1.200 cada uno e ingresas una oferta de $3.000 por el lote, la lista registra **$3.000 de subtotal y $600 de ahorro**. Si dejas otro producto pendiente de precio, el resumen indica cuánto suman los productos con precio conocido. Los precios los ingresa quien prepara la lista.

## Cómo está construida

| Parte | Qué se puede revisar |
| --- | --- |
| [Cliente web](docs/app.js) | Formularios, ofertas por lote, resumen de compra y búsquedas por supermercado. |
| [API](server/api.js) | Listas privadas por propietario y control de revisiones para detectar ediciones simultáneas. |
| [Esquema SQL](drizzle/0000_despensa.sql) | Cuentas, sesiones, listas y productos en D1 (SQLite). |
| [Prueba de la API](tests/api.test.js) | Aislamiento entre usuarios, precios, conflicto de edición y cierre de sesión. |

La sesión de invitado dura 30 días y mantiene sus propias listas en el servidor. Con una cuenta Google se pueden recuperar las listas de esa cuenta desde otro dispositivo.

## Probar y compilar

Ejecuta estos comandos desde la raíz del repositorio con Node.js 24 o superior.

```sh
npm test
npm run build
```

El [script de compilación](scripts/build.mjs) empaqueta la API y los archivos del cliente en `dist/server/index.js`.

## Publicar el cliente en GitHub Pages
Sube el contenido del proyecto a tu repositorio, incluida la carpeta docs. En Settings → Pages selecciona Deploy from a branch, main y /docs. Guarda y abre el enlace que entrega GitHub. El cliente usa la API pública indicada en docs/config.js. El origen autorizado para Pages es https://nemito27.github.io. Si usas dominio personalizado, configura por separado la URL absoluta de la API y FRONTEND_ORIGIN.

## Activar Google
En Google Cloud Console configura Google Auth Platform, el público de la aplicación y un cliente OAuth de tipo Aplicación web. Agrega como orígenes JavaScript autorizados el origen público del servidor y https://nemito27.github.io (sin ruta del repositorio). En las variables de entorno del servidor configura GOOGLE_CLIENT_ID con el ID público terminado en .apps.googleusercontent.com y despliega la versión. Para cuentas externas, verifica la configuración de audiencia/publicación de Google. Entra en dos navegadores con la misma cuenta y comprueba que ves la misma lista. El servidor verifica la firma, el emisor, la audiencia y la vigencia del token. Usa el identificador estable sub para la cuenta.
- https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
- https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Servidor y datos
El sitio publicado usa el binding DB. La migración inicial está en drizzle/0000_despensa.sql y se aplica antes del despliegue. La API se sirve bajo /api/. Nunca publiques datos de usuarios ni tokens. Al mover el servidor a otro Worker, crea una D1, aplica el SQL, enlázala como DB, configura los orígenes y despliega dist/server/index.js después de npm run build. Para alojar solo el cliente en Pages conserva el backend en línea.
