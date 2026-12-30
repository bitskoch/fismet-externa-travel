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

## Producción

1. Crear un proyecto Supabase de producción y aplicar las migraciones con `ENV_FILE=.env.production npm run db:migrate` usando una conexión de base de datos de ese proyecto.
2. En Render crear un Blueprint desde este repositorio. `render.yaml` publica el sitio estático desde `main`.
3. Configurar en Render `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` con la URL y clave pública del proyecto de producción.
4. Mantener `DATABASE_URL` y los archivos de entorno privados fuera del repositorio. La conexión de migración se usa únicamente donde se ejecutan las migraciones.

## Registro de viajes

Desde el panel de usuario, **Registrar viaje** abre el formulario de destino, fechas, motivo y comprobantes. Los archivos JPG, PNG, WebP y PDF admiten hasta 5 MB cada uno. El detalle permite consultar o añadir comprobantes y eliminar el registro con confirmación. Los administradores pueden consultar los registros y sus comprobantes.

La migración `0002_thin_moon_knight.sql` añade el destino y crea el bucket privado `viaticos` con sus políticas de acceso. Ejecuta `npm run db:migrate` contra el proyecto Supabase de desarrollo antes de probar el registro. La conexión de migración debe tener permisos para administrar el esquema de Storage.

## Pendiente
PWA y modo offline.
