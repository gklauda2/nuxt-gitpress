# Montar un blog, paso a paso

De cero a un blog en marcha con su propia administración. English version: [setup.md](setup.md).

Al final tienes:

- un **repositorio** en GitHub que guarda tus textos, imágenes y ajustes,
- un **sitio público**, servido como archivos estáticos,
- una **administración** en `/admin/` de la misma dirección, donde escribes y subes archivos. [Prueba una](https://nuxt-gitpress.vercel.app/admin/) antes de empezar: allí se puede cambiar todo, no se guarda nada.

Los pasos usan GitHub para el repositorio y Vercel para el alojamiento, ambos en su plan gratuito. Lo único que cuesta dinero es un dominio propio, y es opcional. Otros proveedores de alojamiento también sirven, con más trabajo por tu parte: el sitio público son simples archivos estáticos, la administración necesita un proveedor que ejecute Node (consulta el README).

Los nombres de botones y menús aparecen aquí tal como GitHub y Vercel los muestran en inglés.

## El camino corto: con solo pulsar un botón

Sin terminal y sin instalar nada. Tres pasos:

1. **Cuenta de GitHub:** si no tienes ninguna, créala en <https://github.com/signup>. Allí se guardan tus textos e imágenes.
2. **Cuenta de Vercel:** créala en <https://vercel.com/signup> con «Continue with GitHub»; el plan gratuito se llama **Hobby**. Vercel pone tu blog en internet. También ofrece GitLab y Bitbucket, pero la administración solo funciona con GitHub.
3. **Tu blog:** [créalo con este botón](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Escribe un nombre de tu elección en lugar de `my-blog`, porque pasa a formar parte de la dirección, y deja el repositorio **privado**. Luego espera a que el blog esté listo. Los avisos amarillos que salgan por el camino no tienen importancia.

Si Vercel te pregunta qué repositorio quieres importar, es que ha perdido de vista el botón mientras se creaba tu cuenta: vuelve aquí y púlsalo otra vez.

Abre ahora la dirección de tu blog con `/admin/` al final. La administración te guía para crear su acceso a GitHub. Eso se hace una sola vez; después solo tendrás que iniciar sesión.

Conviene saber:

- **La dirección:** si el nombre elegido ya está ocupado, Vercel le añade una palabra. Puedes cambiar la dirección en el proyecto de Vercel, en «Settings» → «Domains», preferiblemente antes de abrir la administración por primera vez. Más adelante, la página de inicio de sesión muestra dónde introducir la nueva dirección en GitHub.
- **Privado:** el repositorio tiene que ser privado. Contiene tus borradores y, en el archivo `github-app.json`, la clave de tu acceso. El blog en sí es visible para todo el mundo de todos modos.
- **Si otra persona ha visto la clave:** abre tu App en GitHub, en «Settings» → «Developer settings» → «GitHub Apps», genera un nuevo client secret y borra el antiguo. Después escribe el nuevo en `github-app.json`. Borrar solo el archivo no basta: la clave antigua se queda en el historial del repositorio.
- **Copia de seguridad:** la administración tiene un botón para ello en «Herramientas». Recibes un archivo ZIP con todos los textos, imágenes y ajustes, sin la clave.
- **Blogs de una organización:** la administración solo crea su acceso en tu cuenta personal. Si el repositorio pertenece a una organización, sigue el camino manual.
- **Escribir entre varias personas:** invita a las demás en el repositorio de GitHub, en «Settings» → «Collaborators». Abren `/admin/` e inician sesión con su propia cuenta de GitHub; no tienen que configurar nada. Si creaste tu blog con la versión 0.9.0, abre antes tu App en GitHub y elige «Danger zone» → «Make public». El repositorio sigue siendo privado.

## El camino manual

Para las partes 2 a 4 tienes que manejarte con un terminal; todo lo que viene después ocurre en el navegador.

## Qué necesitas

| | Para qué |
|---|---|
| Un ordenador con [Node.js](https://nodejs.org) 22.5 o posterior y [Git](https://git-scm.com) | crear el blog y probarlo en local |
| Una dirección de correo electrónico | las dos cuentas |
| Opcional: la exportación de un blog de WordPress | traerte un blog existente (parte 3) |

Comprueba los dos programas en un terminal:

```bash
node --version
git --version
```

## Parte 1: La cuenta de GitHub

1. Abre <https://github.com/signup> y crea una cuenta. El nombre de la cuenta aparece en la dirección de tu repositorio, no en el blog.
2. Confirma la dirección de correo electrónico.
3. Activa la autenticación en dos pasos («Settings» → «Password and authentication»). Quien entre en esta cuenta puede cambiar el blog.

Si varias personas escriben para el blog, cada una necesita una cuenta propia. Se las invita en la parte 6.

## Parte 2: Crear el blog en tu ordenador

1. Crea tu blog. `myblog` es el nombre de la carpeta en la que se coloca; usa letras minúsculas, cifras y guiones:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Esto crea la carpeta `myblog` con todo lo que necesita un blog, rellena con el contenido de ejemplo.

2. Instala el software. Tu blog lo indica como dependencia en su `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Arráncalo:

   ```bash
   npm run dev
   ```

   La administración está en <http://localhost:3200>; `npm run dev:public` muestra en su lugar el blog. Mientras no haya un repositorio configurado, la administración solo muestra el contenido y no guarda. Detén el servidor con Ctrl+C.

4. Hazlo tuyo:

   | Archivo | Qué cambiar |
   |---|---|
   | `content/settings.yml` | título, lema, menú, canales, pie de página. Deja `url` vacío hasta que conozcas la dirección del sitio (parte 6). |
   | `nuxt.config.ts` | `defaultLocale`: el idioma del blog (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | imagen de cabecera e icono; sus rutas están en `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | borra los ejemplos que no quieras |

   El README del software describe cada archivo y cada campo.

## Parte 3 (opcional): Traerte un blog de WordPress

1. En WordPress: «Herramientas» → «Exportar» → «Todo el contenido» → «Descargar el archivo de exportación». Obtienes un archivo XML.
2. En la administración de tu blog nuevo, abre «Herramientas» → «Importar un blog» y elige el archivo. Ves lo que contiene; después inicia la importación.

Del resto se encarga GitHub: recoge las imágenes del blog antiguo, las convierte y lo pone todo de una vez en tu blog nuevo. En un blog pequeño tarda minutos, y en uno con miles de imágenes, horas; mientras tanto puedes cerrar la ventana. Deja el blog antiguo en línea hasta que termine la importación. Si se detiene a medias, «Continuar» sigue donde se quedó.

### Con un comando

También puedes importar en tu propio ordenador, por ejemplo si el blog antiguo ya no está en línea y tienes una copia de sus archivos.

1. Consigue el archivo de exportación como se explica arriba.
2. Copia la carpeta `wp-content/uploads` del servidor del blog antiguo a tu ordenador (por SFTP o con el gestor de archivos de tu proveedor). Si el blog antiguo sigue en línea, puedes prescindir de ella y escribir abajo `--fetch` en lugar de `--uploads ruta/a/uploads`.
3. Elimina las entradas y páginas de ejemplo (`content/posts/*`, `content/pages/*`), salvo que quieras conservarlas.
4. En la carpeta de tu blog, mira primero qué pasaría y después importa:

   ```bash
   npm run import -- ruta/al/export.xml --uploads ruta/a/uploads --dry-run
   npm run import -- ruta/al/export.xml --uploads ruta/a/uploads
   ```

### Qué hace la importación

- Las entradas y las páginas se convierten en archivos Markdown. Una entrada conserva su número, salvo que aquí ya lo tenga otra entrada; su dirección sigue siendo la misma: la importación lee en la exportación cómo formaba sus direcciones el blog antiguo y lo escribe en `content/settings.yml` (`permalinks`). Una dirección que no puede mantener se anota en `content/redirects.yml` y se redirige a la nueva. Si el blog antiguo listaba las categorías o las etiquetas bajo otras palabras que `/category/` y `/tag/`, añade `--category-base <palabra>` o `--tag-base <palabra>` al comando. Los enlaces entre tus entradas, a páginas, categorías y etiquetas se reescriben con las nuevas direcciones.
- Los borradores y las entradas privadas y programadas se convierten en borradores, al igual que las entradas con contraseña. Las entradas fijas se convierten en entradas ancladas.
- Las categorías conservan su árbol (`content/categories.yml`); las etiquetas se toman tal cual.
- Cada archivo de la biblioteca de medios se copia a `public/uploads/<año>/<mes>/`. JPEG, PNG y WebP se convierten a AVIF y reciben versiones más estrechas para pantallas pequeñas, exactamente igual que al subir un archivo en la administración. Con `--keep-originals` los archivos se quedan en su formato y solo reciben las versiones más estrechas.
- Las miniaturas que generó WordPress (`foto-300x200.jpg`) no se importan; las referencias a ellas llevan al original. Si un original ha desaparecido, lo sustituye la miniatura más ancha.
- No se sobrescribe nada de lo que ya existe. Si la ejecución se interrumpe, vuelve a lanzarla: continúa donde se detuvo. Con miles de imágenes la conversión tarda un rato.

### Qué no hace

- Los comentarios, usuarios, menús, widgets y ajustes del tema no se importan. Construye el menú en `content/settings.yml` y la barra lateral en `content/sidebar/`.
- Los shortcodes de plugins (formularios, sliders y similares) se quedan en el texto tal cual. `[caption]` y `[gallery]` se convierten.
- Los reproductores incrustados se convierten en un simple enlace al vídeo.

Después lee `.data/import-report.txt`: enumera los archivos que faltan, los textos con shortcodes sobrantes y todo lo que se ha omitido. Luego arranca el blog (`npm run dev`) y revísalo.

Si el blog antiguo tenía un esquema de direcciones distinto de `/<número>/<slug>/`, los enlaces antiguos desde otros sitios ya no encontrarán las entradas. Las redirecciones para ellos son cosa del proveedor de alojamiento (en Vercel: `redirects` en `vercel.json`).

## Parte 4: Poner el blog en su propio repositorio

La carpeta de tu blog se convierte en un repositorio. Guarda tu contenido y unos pocos archivos pequeños de configuración; el software no forma parte de él, solo se indica en `package.json`.

1. En GitHub: «+» → «New repository». Ponle un nombre, elige **Private** o Public y créalo **sin** README, `.gitignore` ni licencia. Un repositorio privado reserva para ti los borradores y el historial de tus textos.
2. En un terminal, en la carpeta de tu blog:

   ```bash
   git init -b main
   git add .
   git commit -m "Inicio del blog"
   git remote add origin https://github.com/<cuenta>/<repositorio>.git
   git push -u origin main
   ```

   En el primer push, Git te pide que inicies sesión. En GitHub eso es una ventana del navegador o un token de acceso personal, no tu contraseña.

Un repositorio en GitHub debería quedarse por debajo de 1 GB aproximadamente, y un archivo individual por debajo de 100 MB. Un blog con muchos miles de imágenes puede alcanzar ese tamaño; `--keep-originals` lo hace más grande.

## Parte 5: La GitHub App para iniciar sesión

**¿El repositorio es privado y pertenece a tu cuenta personal? Entonces sáltate esta parte.** La administración crea la App por sí sola cuando la abres por primera vez.

La administración identifica a las personas a través de GitHub y guarda con sus permisos. Para eso necesita una GitHub App, creada una sola vez en la cuenta a la que pertenece el repositorio del blog. No hay que copiar ninguna contraseña ni ningún secreto.

1. En GitHub: tu imagen → «Settings» → «Developer settings» → «GitHub Apps» → «New GitHub App».
2. «GitHub App name»: cualquier nombre que esté libre, por ejemplo el nombre de tu blog. «Homepage URL»: cualquier dirección, por ejemplo la de tu repositorio.
3. «Callback URL» / «Redirect URI»: déjalo vacío. Deja activado «Expire user authorization tokens».
4. «Enable Device Flow»: **actívalo**. Permite iniciar sesión introduciendo un código corto en GitHub.
5. «Webhook»: desactiva «Active».
6. «Permissions» → «Repository permissions» → «Contents»: **Read and write**, «Commit statuses»: **Read-only**. Con el segundo, la administración puede avisar de cuándo un cambio está en línea. Nada más.
7. «Where can this GitHub App be installed?»: «Any account». Crea la app.
8. En la página de la app, anota dos cosas: el **Client ID** y el **nombre que aparece en su dirección**, la última parte de `github.com/apps/<nombre>` («Public link»). Ninguno de los dos es secreto.
9. «Install App» → instálala para tu cuenta, «Only select repositories» → el repositorio del blog.

## Parte 6: El blog en Vercel

Un solo proyecto contiene las dos cosas: el sitio público y, en `/admin/`, la administración.

1. Abre <https://vercel.com/signup>, elige el plan **Hobby** y «Continue with GitHub». Permite que Vercel vea el repositorio de tu blog (solo hace falta ese).
2. «Add New…» → «Project» → importa el repositorio del blog.
3. «Project Name»: por ejemplo `myblog`; pasa a formar parte de la dirección. Deja los ajustes de compilación como están: el archivo `vercel.json` de tu blog indica cómo compilar.
4. «Environment Variables»: introduce los dos valores de la parte 5. Si te la has saltado, no introduzcas nada.

   | Variable | Valor |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | el Client ID de la GitHub App |
   | `NUXT_EDITOR_APP_NAME` | el nombre que aparece en la dirección de la GitHub App |

   En qué repositorio está el blog, la compilación lo sabe por Vercel.

5. «Deploy». La compilación instala el software, construye el sitio y la administración y tarda unos minutos; un blog importado grande tarda más.
6. El blog está ahora en `https://<nombre del proyecto>.vercel.app`. Abre `https://<nombre del proyecto>.vercel.app/admin/` y elige «Iniciar sesión con GitHub»: la administración muestra un código, lo introduces en GitHub y la ventana continúa sola. GitHub indica también un lugar del que procede la solicitud, por ejemplo Ashburn: es el del servidor de tu blog, no el tuyo. Entra quien pueda escribir en el repositorio del blog. Introduce solo un código que acabes de solicitar tú, nunca uno que alguien te haya enviado: quien lo solicitó iniciaría sesión con tus permisos.
7. En la administración, «Ajustes»: introduce la dirección del blog y guarda. Las páginas la necesitan para su dirección canónica y para las imágenes que se muestran cuando se comparte un enlace.

Guardar en la administración es un commit, y cada commit que cambia algo visible vuelve a publicar el blog. Un borrador o una imagen subida, por sí solos, no. La propia administración solo se vuelve a compilar cuando cambian el software, el tema o los ajustes.

**Más personas que escriben:** en el repositorio del blog, «Settings» → «Collaborators» → «Add people». Inician sesión con su propia cuenta de GitHub. La variable `NUXT_EDITOR_ALLOWED_USERS` (nombres de cuenta, separados por comas) restringe aún más el acceso.

**Quién puede publicar:** en el plan gratuito, Vercel solo compila un blog de un repositorio privado cuando el cambio viene del propietario del proyecto. Por eso al principio solo puedes publicar tú: las demás personas guardan borradores y tú los pones en línea. En «Ajustes» → «Publicación» tú, y solo tú, puedes permitir que publiquen todas las personas que escriben aquí. Entonces todos los cambios se guardan a tu nombre; en el repositorio sigue constando quién los hizo realmente. Quien pueda escribir en el repositorio también podría cambiar este ajuste directamente en GitHub, así que invita solo a personas de confianza.

**Mantener la sesión:** la clave que sella el inicio de sesión la genera la compilación y se conserva en la caché de compilación de Vercel. Si Vercel vacía esa caché, todos tienen que volver a iniciar sesión una vez. Para evitarlo, asigna a la variable `NUXT_APP_SECRET` una cadena aleatoria de al menos 32 caracteres, por ejemplo la que da `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Si el repositorio del blog es público, defínela en cualquier caso, solo para el entorno «Production»: de lo contrario, el código que se ejecuta en una compilación de vista previa podría leer la clave de la caché. Un valor nuevo cierra la sesión de todos.

### El atajo para la parte 6

Si la CLI de Vercel está instalada y con la sesión iniciada (`npm i -g vercel`, después `vercel login`), una sola orden configura el proyecto. Ejecútala en la carpeta del blog una vez subido a GitHub (parte 4):

```bash
npx gitpress deploy
```

Pregunta por el nombre del proyecto, por un dominio si tienes uno (parte 8) y por las dos cosas de la parte 5. Crea el proyecto, lo conecta con el repositorio y guarda las variables, entre ellas un `NUXT_APP_SECRET` aleatorio. `--dry-run` muestra los pasos y no cambia nada; la orden se puede repetir sin riesgo. El siguiente push compila el blog.

## Parte 7: Comprobar que todo funciona

| Comprobación | Resultado esperado |
|---|---|
| Abrir el sitio público | tus entradas, imagen de cabecera, menú |
| Buscar una palabra de la mitad de una entrada | la entrada aparece |
| Iniciar sesión en `/admin/` | la lista de entradas |
| Crear una entrada como borrador y guardar | un commit en el repositorio; el sitio público no cambia y no se vuelve a compilar |
| Publicarla | Vercel compila; unos minutos después la entrada está en el sitio |
| Subir una imagen en la biblioteca de medios | la imagen aparece allí, como AVIF |
| Buscar en la administración | encuentra entradas publicadas y borradores |

## Parte 8 (opcional): Un dominio propio

1. Registra un dominio en el registrador que prefieras.
2. En el proyecto de Vercel: «Settings» → «Domains» → añade el dominio. Vercel muestra los registros DNS que hay que introducir en el registrador.
3. Cuando el dominio responda, introdúcelo como dirección del blog en los ajustes de la administración.
4. Quita la dirección `.vercel.app` de «Domains» si no quieres que el blog sea accesible por dos direcciones.

La administración se traslada con él: está en `/admin/` de la nueva dirección. Si creó por sí sola su GitHub App, la página de inicio de sesión que hay allí muestra dónde introducir la nueva dirección en GitHub. Si no, en la App no cambia nada.

## Mantenerlo al día

- **Actualizaciones automáticas:** un workflow en GitHub (`.github/workflows/update.yml`) lo comprueba cada día. Una nueva versión del software o un fallo de seguridad corregido se incorporan de inmediato y todo lo demás los lunes, y solo si el blog se puede seguir compilando. Si una actualización falla, lo avisa un issue en el repositorio del blog. En un repositorio público, GitHub desactiva el workflow tras 60 días sin actividad; «Actions» → «Update» → «Enable workflow» lo vuelve a activar.
- **Nueva versión del software:** la administración la detecta. Quien haya iniciado sesión ve un aviso con un botón; el botón sube la versión en el `package.json` de tu blog, y ese commit vuelve a compilar con ella el sitio público y la administración. A mano es `npm install nuxt-gitpress@latest` en la carpeta de tu blog, y después commit y push.
- **Ya no escribes:** en el `package.json` de tu blog, cambia `"build"` a `"gitpress generate"`, y en `vercel.json` añade `"outputDirectory": ".output/public"`. El sitio público sigue funcionando sin la administración y no queda ningún servidor que pueda quedarse anticuado.
- **Trabajar en local:** `git pull` y después `npm install`, para que tu ordenador tenga la versión del software que indica el repositorio. Para iniciar sesión en local, copia `.env.example` a `.env` y rellénalo.
- **Un aspecto propio:** copia la carpeta `node_modules/nuxt-gitpress/themes/twenty-twenty-four` a tu blog como `theme/` e indícalo en `nuxt.config.ts` (el comentario que hay allí explica cómo). En `theme/app/assets/css/main.css`, cambia la línea `@source "../../../../../layers";` por `@source "../../../../node_modules/nuxt-gitpress/layers";`: le dice a la hoja de estilos dónde están los componentes del software. La sección «Creating a theme» del README enumera lo que aporta un tema.

## Cuando algo va mal

| Qué ves | Causa |
|---|---|
| `npm run dev` dice que no se encuentra «gitpress» | no se ha ejecutado `npm install` en la carpeta del blog |
| La administración dice que no hay ningún repositorio configurado, o la compilación se detiene con «No repository to save to» | el proyecto de Vercel no está conectado con el repositorio («Settings» → «Git»), o se compiló antes de estarlo; conéctalo y vuelve a desplegar |
| «Iniciar sesión con GitHub» falla enseguida | «Enable Device Flow» está desactivado en la GitHub App, o `NUXT_OAUTH_GITHUB_CLIENT_ID` falta o es incorrecto. Después de cambiar una variable, vuelve a desplegar |
| El inicio de sesión te pide que permitas el acceso al repositorio | la GitHub App no está instalada para el repositorio del blog, o la cuenta no puede escribir en él |
| Todos tienen que volver a iniciar sesión después de una compilación | Vercel ha vaciado su caché de compilación; consulta «Mantener la sesión» en la parte 6 |
| Las entradas no cargan en la administración después de añadir `trailingSlash` a `vercel.json` | quítalo: también redirige las peticiones que la administración envía a GitHub |
| Una imagen recién subida responde con 404 en el sitio público | se pone en línea con la siguiente compilación, es decir, cuando algo publicado la usa |
| La búsqueda de la administración dice que el índice no está disponible | `url` en `settings.yml` está vacío o es incorrecto, o el sitio público no se ha compilado desde entonces |

## Blogs con dos proyectos

En los blogs montados anteriormente, la administración es un segundo proyecto en Vercel con una dirección propia, y la GitHub App tiene un client secret. Un blog así sigue funcionando tal como está, actualizaciones incluidas. No hay que cambiar nada.
