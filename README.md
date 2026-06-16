# ClearMechanic Quiz

Aplicación web tipo **Kahoot** en modo autónomo (cada participante responde a su propio
ritmo) para uso interno de ClearMechanic. Next.js 14 (App Router) + Supabase + Tailwind +
shadcn/ui, lista para desplegar en Vercel.

- **Código fuente:** inglés · **Interfaz:** español
- **Login admin:** Google OAuth (usuarios normales) + email/contraseña (solo Usuario Maestro)
- **Participantes:** sin cuenta, solo nombre + apellido + correo

---

## Tabla de contenido

1. [Stack](#stack)
2. [Requisitos previos](#requisitos-previos)
3. [1. Configurar Supabase](#1-configurar-supabase)
4. [2. Configurar Google OAuth](#2-configurar-google-oauth)
5. [3. Variables de entorno](#3-variables-de-entorno)
6. [4. Correr localmente](#4-correr-localmente)
7. [5. Designar al Usuario Maestro](#5-designar-al-usuario-maestro)
8. [6. Desplegar en Vercel](#6-desplegar-en-vercel)
9. [Roles y permisos](#roles-y-permisos)
10. [Estructura del proyecto](#estructura-del-proyecto)

---

## Stack

| Capa            | Tecnología                                  |
| --------------- | ------------------------------------------- |
| Framework       | Next.js 14 (App Router, Server Actions)     |
| Base de datos   | Supabase (PostgreSQL + RLS)                 |
| Auth            | Supabase Auth (Google OAuth + email maestro)|
| Storage         | Supabase Storage (`quiz-images`)            |
| Estilos         | Tailwind CSS + shadcn/ui                    |
| Gráficos        | Recharts                                    |
| Drag & drop     | @hello-pangea/dnd                           |
| Deploy          | Vercel                                      |

---

## Requisitos previos

- Node.js **20+** (probado en 20.15)
- Una cuenta de [Supabase](https://supabase.com)
- Una cuenta de [Vercel](https://vercel.com) (para deploy)
- Credenciales de Google Cloud para OAuth

---

## 1. Configurar Supabase

### 1.1 Crear el proyecto

1. En [app.supabase.com](https://app.supabase.com) crea un nuevo proyecto.
2. Anota la **Project URL** y las **API keys** (Settings → API):
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (¡secreta!)

### 1.2 Correr las migraciones

El esquema, las políticas RLS, los triggers y el bucket de Storage están en
`supabase/migrations/`. Aplícalos en orden:

**Opción A — SQL Editor (recomendada):**

1. Abre **SQL Editor** en el dashboard de Supabase.
2. Copia y ejecuta el contenido de `supabase/migrations/0001_init.sql`.
3. Copia y ejecuta el contenido de `supabase/migrations/0002_storage.sql`.

**Opción B — Supabase CLI:**

```bash
supabase link --project-ref <tu-project-ref>
supabase db push
```

Esto crea las tablas `users`, `quizzes`, `questions`, `options`, `attempts`,
`attempt_answers`, el trigger que copia cada usuario de `auth.users` a `public.users`
con rol `participant`, y el bucket público `quiz-images`.

---

## 2. Configurar Google OAuth

1. En [Google Cloud Console](https://console.cloud.google.com) crea un proyecto y ve a
   **APIs & Services → Credentials → Create credentials → OAuth client ID**.
2. Tipo: **Web application**.
3. **Authorized redirect URIs** — agrega la URL de callback de Supabase:
   ```
   https://<tu-project-ref>.supabase.co/auth/v1/callback
   ```
4. Copia el **Client ID** y **Client Secret**.
5. En Supabase: **Authentication → Providers → Google**, pégalos y habilita el proveedor.
6. En **Authentication → URL Configuration** agrega tus *Redirect URLs*:
   - `http://localhost:3000/auth/callback` (local)
   - `https://<tu-app>.vercel.app/auth/callback` (producción)

> El login de la app es **solo con Google** para usuarios normales. El Usuario Maestro
> usa email + contraseña (ver paso 5).

---

## 3. Variables de entorno

Copia `.env.example` a `.env.local` y completa los valores:

```bash
cp .env.example .env.local
```

| Variable                         | Descripción                                              |
| -------------------------------- | -------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`       | Project URL de Supabase                                  |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | Clave anon pública                                       |
| `SUPABASE_SERVICE_ROLE_KEY`      | Clave service_role (secreta, solo servidor)             |
| `MASTER_USER_EMAIL`              | Correo del Usuario Maestro                               |
| `MASTER_USER_PASSWORD`           | Contraseña del Usuario Maestro                           |
| `NEXT_PUBLIC_SITE_URL`           | URL base (`http://localhost:3000` o la de Vercel)        |

---

## 4. Correr localmente

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

---

## 5. Designar al Usuario Maestro

El Usuario Maestro es la **única** cuenta con email + contraseña. Se crea automáticamente
con el script de seed, que lee `MASTER_USER_EMAIL` y `MASTER_USER_PASSWORD`:

```bash
npm run seed
```

El script:
- Crea (o actualiza) el usuario en Supabase Auth con email confirmado.
- Lo marca con rol `master` en la tabla `public.users`.

Luego inicia sesión en `/login` usando el enlace discreto **"Acceso administrativo"**.
Desde `/admin/users` el maestro puede ascender a otros usuarios a `admin`.

> Corre el seed **después** de aplicar las migraciones (paso 1.2).

---

## 6. Desplegar en Vercel

1. Sube el repositorio a GitHub.
2. En Vercel: **Add New → Project** e importa el repo.
3. En **Environment Variables** agrega todas las del paso 3 (con
   `NEXT_PUBLIC_SITE_URL = https://<tu-app>.vercel.app`).
4. Deploy. Vercel detecta Next.js automáticamente.
5. Después del primer deploy:
   - Agrega `https://<tu-app>.vercel.app/auth/callback` a las Redirect URLs de Supabase
     y a las Authorized redirect URIs de Google.
   - Corre el seed apuntando a producción (localmente con el `.env.local` de prod, o
     creando el maestro manualmente desde Supabase y marcándolo como `master`).

---

## Roles y permisos

| Rol           | Capacidades                                                                 |
| ------------- | --------------------------------------------------------------------------- |
| **master**    | Todo lo de admin + panel `/admin/users` (asignar/revocar roles)             |
| **admin**     | CRUD de quizzes y preguntas, banco, dashboard de resultados, export CSV     |
| **participant** | Responder quizzes vía link público (rol por defecto al registrarse)       |

Las rutas `/admin/*` están protegidas por `middleware.ts`, que verifica sesión y rol.
`/admin/users` es exclusiva del maestro.

La seguridad de datos se apoya en **Row Level Security**: solo admins/master leen y
escriben quizzes/preguntas. El flujo de participantes (anónimo) pasa por **Server Actions**
con la clave `service_role`, que nunca expone qué opción es la correcta al cliente.

---

## Estructura del proyecto

```
src/
├── app/
│   ├── page.tsx                 # Landing
│   ├── login/                   # Login (Google + maestro)
│   ├── auth/callback/           # OAuth callback
│   ├── admin/                   # Panel protegido
│   │   ├── page.tsx             # Resumen + métricas
│   │   ├── quizzes/             # CRUD de quizzes + editor
│   │   ├── bank/                # Banco de preguntas
│   │   ├── results/             # Dashboard de resultados + CSV
│   │   ├── participants/        # Búsqueda e historial
│   │   └── users/               # Gestión de usuarios (maestro)
│   └── q/[token]/               # Experiencia pública del participante
├── actions/                     # Server Actions (mutaciones)
├── components/
│   ├── ui/                      # shadcn/ui
│   ├── admin/                   # Componentes del panel
│   └── play/                    # Componentes del jugador
├── lib/
│   ├── supabase/                # Clients browser/server/admin/middleware
│   ├── auth.ts                  # Helpers de sesión/rol
│   ├── types.ts                 # Tipos del dominio
│   └── utils.ts                 # Utilidades (scoring, formato)
supabase/migrations/             # SQL: esquema, RLS, storage
scripts/seed.ts                  # Crea el Usuario Maestro
```

---

## Sistema de puntaje

Por cada pregunta correcta: `puntos = 1000 × (tiempo_restante / tiempo_límite)`.
Respuesta incorrecta o tiempo agotado: 0. El puntaje total es la suma. El cálculo se hace
**en el servidor** para evitar trampas.
