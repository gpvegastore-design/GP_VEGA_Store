# GP_VEGA Store v17.5 — configuración segura

## 1. Qué se corrigió

- Se retiró la cuenta propietaria temporal y la contraseña de prueba que estaban dentro del JavaScript.
- El login/registro usa Supabase Auth; ya no crea cuentas locales en `localStorage`.
- El panel depende del campo `profiles.is_admin` consultado desde Supabase.
- Las reglas RLS limitan los perfiles a su propietario o al administrador.
- Los clientes solo pueden leer sus propios pedidos; el administrador puede leerlos todos.
- Se quitó el permiso de insertar pedidos directamente desde el navegador. Una futura Edge Function debe validar el pago y crear la orden en el servidor.
- La lectura pública de ajustes se limita a `rates`, `catalog` y `notice`.

## 2. Crear Supabase

1. Crea un proyecto en https://supabase.com/.
2. Abre **SQL Editor** y ejecuta `supabase/schema.sql`.
3. En **Project Settings → API**, copia el **Project URL** y la clave **anon/public**.
4. Pega esos dos valores en `config.js`.
5. En **Authentication → URL Configuration**, configura el dominio de prueba y luego el dominio definitivo en Site URL y Redirect URLs.
6. En Authentication, decide si exigir confirmación de correo. Para una tienda pública se recomienda mantenerla activada.

> Si ya ejecutaste el esquema anterior de V17 y tienes datos, no ejecutes el nuevo archivo a ciegas. Esta versión es un esquema base para un proyecto nuevo; primero hay que preparar una migración que conserve los datos.

## 3. Dar acceso de propietario

1. Registra la cuenta del propietario desde el formulario de la web.
2. Confirma el correo si Supabase lo exige.
3. En SQL Editor, ejecuta la consulta del final de `supabase/schema.sql`, sustituyendo `TU_CORREO` por el correo exacto de esa cuenta.
4. Cierra sesión y vuelve a entrar. El panel solo debe aparecer para esa cuenta.

No añadas el campo `is_admin` al formulario ni permitas que un usuario lo modifique. La columna no está incluida entre las columnas que puede actualizar un cliente.

## 4. Publicar como preview

La carpeta se puede desplegar como sitio estático en Cloudflare Pages. Incluye `index.html`, `cloud.js`, `config.js`, `_headers` y los recursos que correspondan. Configura primero Supabase y prueba el sitio con HTTPS.

## 5. Pruebas obligatorias

- Cuenta A: puede registrarse, iniciar sesión y ver solo sus propios pedidos.
- Cuenta B: no puede leer los pedidos de A.
- Cuenta cliente: no puede abrir el panel de administración ni modificar settings.
- Cuenta propietaria: puede abrir el panel y guardar tasas/catálogo/aviso.
- Una sesión sin Supabase configurado no debe autenticarse ni realizar acciones privilegiadas.

## 6. Lo que todavía NO está listo para vender

- El botón de compra sigue mostrando instrucciones/preview; no crea una orden real.
- La creación de pedidos debe moverse a una Edge Function/backend.
- El backend debe calcular el precio desde catálogo y tasas del servidor; nunca confiar en el precio enviado por el navegador.
- VG Coin y depósitos siguen sin contabilidad real de servidor.
- El cambio de estado a Completada todavía es una acción administrativa manual; no existe entrega automática.
- No hay conexión con el proveedor de Free Fire, webhooks, verificación de pago ni protección completa contra reintentos duplicados.

No aceptes pagos ni anuncies recargas automáticas hasta completar estas partes y probarlas con transacciones controladas.
