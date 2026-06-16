## Estado del proyecto — ClearMechanic Quiz
Última actualización: 2026-06-16 — implementación completa, pendiente migración + deploy

### ✅ Completado

**Setup**
- [x] Configuración inicial del proyecto Next.js 14 + TypeScript + Tailwind + shadcn/ui
- [x] Configuración de Supabase (Auth, Storage, DB) — clients browser/server/admin/middleware
- [x] Esquema de base de datos y migraciones (RLS, triggers, storage)
- [x] Variables de entorno documentadas en `.env.example`

**Autenticación y roles**
- [x] Middleware de autenticación y protección de rutas `/admin/*`
- [x] Login con Google OAuth via Supabase Auth + acceso maestro email/password
- [x] Panel de gestión de usuarios `/admin/users` (Usuario Maestro)
- [x] Asignación y revocación de roles

**Quizzes**
- [x] CRUD completo de quizzes
- [x] Configuración de fecha de inicio y expiración
- [x] Configuración de límite de intentos por participante
- [x] Configuración de categorías/etiquetas
- [x] Generación de link único con share_token
- [x] Duplicar quiz existente

**Preguntas**
- [x] CRUD de preguntas (opción múltiple y verdadero/falso)
- [x] Upload de imágenes a Supabase Storage
- [x] Temporizador configurable por pregunta
- [x] Drag & drop para reordenar preguntas
- [x] Banco de preguntas global con filtros

**Flujo del participante**
- [x] Página pública del quiz con validación de expiración e intentos
- [x] Formulario de registro (nombre, apellido, correo)
- [x] Pantalla de bienvenida del quiz
- [x] Vista de pregunta con temporizador regresivo
- [x] Feedback inmediato al responder
- [x] Cálculo de puntaje (0-1000 por pregunta) — server-side anti-trampa
- [x] Pantalla de resultados finales con leaderboard

**Dashboard**
- [x] Vista general de quizzes con métricas
- [x] Vista por quiz: tabla de participantes y resultados (ordenable)
- [x] Gráfico de respuestas correctas/incorrectas por pregunta
- [x] Leaderboard top 10 por quiz
- [x] Historial y detalle por participante
- [x] Exportar resultados a CSV

**Deploy**
- [x] `README.md` con instrucciones completas de setup y deploy en Vercel
- [x] Build de producción verificado (`npm run build` ✓, `tsc --noEmit` ✓)

### ⏳ Pendiente (requiere acción del usuario)
- [ ] Aplicar migraciones SQL en el proyecto Supabase (SQL Editor) — requiere acceso al dashboard
- [ ] Correr `npm run seed` para crear el Usuario Maestro (tras aplicar migraciones)
- [ ] Configurar Google OAuth en el dashboard de Supabase
- [ ] Deploy final en Vercel y pruebas del flujo completo en producción
