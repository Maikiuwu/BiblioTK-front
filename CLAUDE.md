# BiblioTK-front — Landing pública, login, registro y catálogo

Parte del sistema BiblioTK (ver `../CLAUDE.md`). Reemplaza la parte pública de `FrontBiblioTK` (sin autenticar): landing, login, registro y un catálogo de ejemplo. React 19 + React Router 7 + Vite 8 + Tailwind CSS 4.

- **Arranque:** `npm run dev` → http://localhost:5172
- **Docker:** `Dockerfile` compila con Vite y produce un artefacto `/dist` en `scratch`, sin servidor propio; el único nginx es el gateway de `../InfraBiblioTK`. Las `VITE_*` quedan fijas al compilar: por defecto, detrás del gateway de `../InfraBiblioTK` (rutas relativas, un solo origen) y con la subruta `/`. `VITE_BASE` es esa subruta (`base` de Vite y `basename` del router; en desarrollo, `/`).
- **Tipografías/íconos:** igual que el resto de los fronts — Fontsource (Bricolage Grotesque + Geist, importadas en `globals.css`) y `@phosphor-icons/react` con `IconContext` (de `@phosphor-icons/react/dist/lib/context`) fijado en `src/main.jsx`. Un import por ícono (`@phosphor-icons/react/ArrowRight`); ESLint prohíbe el paquete entero.
- **Librería de interfaz:** `bibliotk-ui` `^0.4.0` **de npm** (repo `UiBiblioTK`), con JS y CSS ya compilados. `ErrorBoundary` y `CoverImage` vienen de ahí; solo `PublicFooter` vive en `src/app/components/`. `vite.config.js` mantiene el `resolve.dedupe` de React/router/íconos.
- **CSS:** `src/app/styles/globals.css`, enlazado con `<link>` en `index.html` (no se importa desde `main.jsx`): fuentes + `bibliotk-ui/styles.css` + solo `theme` y `utilities` de Tailwind. Ver `../UiBiblioTK/CLAUDE.md`.
- **`main.jsx`** envuelve `<App />` en `ErrorBoundary` (de la librería), afuera del `BrowserRouter`.
- **Carga:** Landing y Login van en el paquete inicial; Catálogo y Registro (con Zod) se cargan con `React.lazy` y se precargan cuando el navegador queda libre.

## Estructura

```
src/
  main.jsx
  app/
    pages/
      App.jsx        # Rutas ("/", "/catalogo", "/login", "/register"), redirect a la app de la cuenta tras loguearse
      Landing.jsx     # "/" — hero y CTAs a login/registro/catálogo
      Catalogo.jsx    # "/catalogo" — lista pública de materiales, o "en construcción" si no hay datos
      Login.jsx
      Register.jsx
    components/
      PublicNav.jsx     # Nav compartido entre Landing y Catalogo (única pieza que usan ambas páginas)
      PublicFooter.jsx  # Pie de las páginas públicas
    dto/              # loginUser, registerUser
    utils/userValidation.js  # Validación compartida con BiblioTK-front-user (Perfil)
    styles/globals.css
  service/
    LoginService.js     # loginUser, getCurrentSession, logoutUser → :3001
    RegisterService.js  # registerUser → :3000
    CatalogoService.js  # listCatalogo → :3003 (MaterialesBiblioTK, lectura pública)
    NotificacionesService.js  # qrMovilUrl, obtenerUrlMovil → :3006 (NotificacionesBiblioTK)
```

## QR "Notificaciones" (`Landing.jsx`)

`NotificacionesBanner` muestra el QR que genera `NotificacionesBiblioTK` (`GET /NotificacionesBiblioTK/movil/qr.svg`) y la misma dirección en texto (`GET /movil`) para abrir la app del celular `BiblioTK-notificaciones` (puerto 5177, con la IP del computador en la red local). Si el servicio no responde, la tarjeta no aparece. `VITE_NOTIFICACIONES_URL`: por defecto `http://localhost:3006`; vacía = mismo origen (detrás del gateway).

## Redirección entre apps (`App.jsx`)

Cada rol vive en una app/puerto separado (`usuario` → BiblioTK-front-user, 5173; `admin` → BiblioTK-front-admin, 5174; `superadmin` → BiblioTK-front-superadmin, 5175), pero **este front no conoce el rol**: el mapa rol → app vive en `InicioSesionBiblioTK/src/config/apps.js` (variables `APP_*_URL` de su `.env`).

Tras un login exitoso, `handleLoginSuccess(destino)` usa el `destino` que devuelve `POST /Login` (`{ message, destino }`) y hace `window.location.assign(destino)`; solo si no viene lo pide a `GET /Sesion` (sin caché). Devuelve `true` cuando ya está redirigiendo: `Login` y `Register` dejan el botón en "cargando" hasta que cambie la página. La sesión real la valida cada backend contra la cookie `token_acceso` (httpOnly y opaca: no lleva ni el correo ni el rol).

### Mensajes tras un redirect entre apps (`?motivo=`)

Las otras 3 apps no pueden pasar estado de React cuando redirigen acá con `window.location.replace` (sesión vencida, cuenta de otra app, cuenta borrada): en vez de eso agregan `?motivo=X` a la URL de destino (`/login?motivo=sesion_expirada`, por ejemplo). `AppContent` lee `useSearchParams()` una vez al montar y usa `MOTIVO_MENSAJES` para mostrar el mensaje correspondiente en `Login` (`sessionMessage`). Motivos usados hoy: `sesion_expirada`, `sin_permiso`, `cuenta_eliminada`.

## Catálogo (`Catalogo.jsx`)

Pública, sin sesión: llama a `GET /MaterialesBiblioTK/Materiales` (público en el backend). Si el servicio no responde o no hay materiales cargados, muestra una pantalla "en construcción" en vez de un error o una página en blanco. Con datos, muestra una grilla de tarjetas de solo lectura con la portada de cada material (`CoverImage` de la librería: primero la copia remota/Cloudinary, si falla la local) — no hay edición ni préstamos acá: pedir un préstamo es de `BiblioTK-front-user`, editar es de `BiblioTK-front-admin`.

## Registro (`Register.jsx`)

La validación de campos vive en `utils/userValidation.js` (compartida con la edición de perfil) más la contraseña, propia de este formulario. Los errores que devuelve el backend (formato inválido, correo/cédula/usuario duplicado) llegan con `{ campo, message }` — `RegisterService.js` los expone como `error.field`/`error.message` y `Register.jsx` los muestra en el campo correspondiente, no en un banner genérico.

## Pendientes conocidos

- El catálogo real (con su propio dominio/puerto 5146, según el diagrama original) todavía no existe como servicio aparte: por ahora esta página cumple ese rol leyendo directo de `MaterialesBiblioTK`.
- `README.md` sigue siendo la plantilla por defecto de Vite.
