# Panel de ausencias

## Desarrollo
1. Crear un proyecto Supabase de desarrollo y desactivar el registro publico (Authentication).
2. cp .env.example .env.local y completar.
3. npm install && npm run db:migrate && npm run dev
4. Crear usuarios en Authentication > Users. El alias se genera a partir del correo, por ejemplo, sandro@usuario.com se muestra como Sandro. El administrador puede editarlo desde la carpeta del usuario.
5. Para asignar un administrador, ejecutar en el editor SQL.

   ```sql
   update usuarios set rol = 'admin'
   where id = (select id from auth.users where email = 'admin@ejemplo.com');
   ```

## Produccion (solo tras aprobar)
- Trabajar en la rama dev; pasar a main con un pull request aprobado.
- Usar otro proyecto Supabase. Migrar con: ENV_FILE=.env.production npm run db:migrate
- Render > Static Site, rama main, build: npm ci && npm run build, carpeta: out
- Definir en Render las dos variables NEXT_PUBLIC_*. No subir DATABASE_URL.

## Registro de viajes

Desde el panel de usuario, **Registrar viaje** abre el formulario de destino, fechas, motivo y comprobantes. Los archivos JPG, PNG, WebP y PDF admiten hasta 5 MB cada uno. El detalle permite consultar o añadir comprobantes y eliminar el registro con confirmación. Los administradores pueden consultar los registros y sus comprobantes.

La migración `0002_thin_moon_knight.sql` añade el destino y crea el bucket privado `viaticos` con sus políticas de acceso. Ejecuta `npm run db:migrate` contra el proyecto Supabase de desarrollo antes de probar el registro. La conexión de migración debe tener permisos para administrar el esquema de Storage.

## Pendiente
PWA y modo offline.
