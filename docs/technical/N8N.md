# Guía de n8n — Automatización de emails en ensō

n8n es la plataforma de automatización self-hosted que ensō utiliza para el envío de emails transaccionales. Se ejecuta como contenedor Docker en el puerto `5678` y actúa como servicio SMTP delegado: el CRM nunca almacena credenciales de correo.

---

## Flujos implementados

| Workflow | Webhook | Disparado por |
|---|---|---|
| Activación de cuenta | `/webhook/send-activation-email` | `ActivationService` al crear usuario local |

---

## 1. Configuración inicial de n8n

### Requisitos

- El proyecto debe estar arrancado con Docker Compose (`make start` o `docker compose up -d`).
- El contenedor `n8n` debe estar levantado y accesible en `http://localhost:5678`.

### Paso 1 — Acceder a n8n

Con el proyecto arrancado, accede a: **http://localhost:5678**

![Pantalla de inicio de n8n](https://github.com/user-attachments/assets/f7630490-d8df-485e-8429-e32e0de8a52b)

### Paso 2 — Crear e importar el workflow

1. Haz clic en **Create Workflow**.
2. En el editor, ve a los tres puntos (···) de la esquina superior derecha.
3. Selecciona **Import File**.

![Import File](https://github.com/user-attachments/assets/ad8cc15e-f57e-4471-874b-97c397fd5c91)

4. Importa el archivo JSON que se encuentra en `n8n/workflows/` dentro del repositorio.

### Paso 3 — Configurar las credenciales SMTP

1. Una vez importado el workflow, haz clic en el nodo **Send Email**.
2. En el panel de configuración, introduce las credenciales SMTP.

![Configuración SMTP](https://github.com/user-attachments/assets/dfa9896e-d32b-41c2-85c6-c8dad03f7bae)

Asegúrate de que la configuración quede como se muestra:

![Credenciales SMTP](https://github.com/user-attachments/assets/8aa1a8b5-a43d-4ac8-83c6-f743bf0d0a25)

> El campo de contraseña debe contener el código de 16 dígitos de la cuenta SMTP (compartido por privado con el equipo).

### Paso 4 — Verificar la variable de entorno

Asegúrate de que el archivo `.env` del CRM tenga la siguiente línea:

```env
N8N_ACTIVATION_WEBHOOK=http://n8n:5678/webhook/send-activation-email
```

> En desarrollo local, el hostname `n8n` resuelve al contenedor Docker. En producción, reemplazar por la URL correcta del servidor n8n.

### Paso 5 — Publicar el workflow

Para que el webhook esté activo, el workflow debe estar **publicado** (no solo guardado):

![Publicar workflow](https://github.com/user-attachments/assets/14b5f7a1-b9c5-43f4-9cf9-1a6bcdc58790)

Haz clic en el botón **Publish** (o **Activate**) en la esquina superior derecha del editor.

---

## 2. Flujo de activación de cuenta (usuario local)

Este flujo se dispara automáticamente cada vez que un administrador crea un usuario local (`source = 'local'`) desde `/admin/users/create`.

### Arquitectura del flujo

```
Admin → POST /admin/users
        │
        ├── Crea EnsoUser { source: 'local', status: 'pending', password: null }
        ├── Crea EnsoRoleAssignation
        └── ActivationService::createActivationFlow($user)
                │
                ├── Genera token aleatorio de 64 chars (único en BD)
                ├── activation_expires_at = now() + 48h
                └── HTTP POST → N8N_ACTIVATION_WEBHOOK
                        │
                        ├── Payload: { email, name, activation_url }
                        └── n8n envía email SMTP: "Activa tu cuenta ENSÔ — [botón activación]"
```

### Activación por parte del usuario

```
Usuario recibe email → GET /activate/{token}
        │
        ├── Valida: token existe + no caducado (activation_expires_at)
        ├── OK → renderiza SetPassword.tsx
        └── KO → renderiza Activation/Error.tsx (token inválido o caducado)

Usuario introduce contraseña → POST /activate/{token}
        ├── Valida: min 8 chars, confirmado
        ├── Guarda password (hash bcrypt)
        ├── Borra activation_token + activation_expires_at
        ├── status = 'active', email_verified_at = now()
        └── Redirect → /login (con mensaje de éxito)
```

### Campos de activación en `enso_users`

| Campo | Tipo | Descripción |
|---|---|---|
| `source` | `'local'` \| `'ad'` | Origen del usuario |
| `status` | `'pending'` \| `'active'` | `'pending'` hasta la activación |
| `password` | string nullable | `null` hasta que el usuario activa la cuenta |
| `activation_token` | string(64) unique nullable | Token de activación de un solo uso |
| `activation_expires_at` | timestamp nullable | Caducidad: 48 horas desde la creación |
| `email_verified_at` | timestamp nullable | Se establece al completar la activación |

### Comportamiento ante fallos

El envío del email **no bloquea la creación del usuario**: si n8n no responde o el webhook falla, el usuario queda creado con `status = 'pending'`. El admin puede:
1. Verificar los logs de n8n en `http://localhost:5678`.
2. Reenviar manualmente el email si es necesario (no hay UI para esto en ensō — requiere acción directa en n8n o en BD).

---

## 3. Flujo de invitación de nuevo usuario (contexto completo)

El concepto de "invitación" en ensō funciona exclusivamente para **usuarios locales** (`source = 'local'`). Los usuarios de Monlau (`source = 'ad'`) se autentican via Microsoft OAuth y no requieren invitación.

### ¿Cuándo se usa?

- Psicólogas externas o consultores que necesitan acceso a ensō pero no tienen cuenta Monlau.
- Usuarios de administración externos al centro.

### Paso a paso desde la perspectiva del admin

1. **Admin accede a** `/admin/users/create`.
2. **Rellena el formulario**: nombre, email, rol, `source = 'local'`.
3. **Envía el formulario** → `POST /admin/users`.
4. **El sistema crea el usuario** con `status = 'pending'` y llama a `ActivationService`.
5. **`ActivationService`** genera el token, calcula la expiración (48h) y hace `POST` al webhook de n8n.
6. **n8n envía el email** de activación al email del nuevo usuario con un botón que lleva a `/activate/{token}`.
7. **El usuario recibe el email** y hace clic en el botón.
8. **El usuario establece su contraseña** en el formulario de `/activate/{token}`.
9. **El usuario queda activado** y puede acceder a ensō con email + contraseña.

### Ejemplo del payload que ensō envía a n8n

```json
{
  "email": "psicologia@externo.com",
  "name": "María García",
  "activation_url": "http://localhost:8000/activate/abcdef1234567890..."
}
```

### Ejemplo de email enviado al usuario

```
Asunto: Activa tu cuenta ENSÔ

Hola María,

El equipo de Monlau te ha invitado a acceder a ensō,
el sistema de orientación educativa.

Para activar tu cuenta y establecer tu contraseña, haz clic en el botón:

[ Activar mi cuenta ]

Este enlace caduca en 48 horas. Si no puedes hacer clic, copia esta URL:
http://localhost:8000/activate/abcdef1234567890...

Si no solicitaste este acceso, puedes ignorar este mensaje.
```

---

## 4. Troubleshooting

| Problema | Solución |
|---|---|
| El usuario no recibe el email | Verificar logs en n8n (tab Executions). Comprobar credenciales SMTP. |
| El token ha caducado | El usuario debe pedir al admin que cree un nuevo usuario o reenvíe manualmente. No hay UI de reenvío en ensō. |
| n8n no está arrancado | `docker compose up -d n8n`. Verificar que el puerto 5678 está disponible. |
| El workflow no está publicado | Activar/publicar el workflow en el editor de n8n (botón Publish). |
| `N8N_ACTIVATION_WEBHOOK` incorrecto | En Docker local, usar `http://n8n:5678/webhook/...`. En producción, usar la URL externa. |
