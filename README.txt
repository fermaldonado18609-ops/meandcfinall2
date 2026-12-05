ME & MY LOVE — VERSION CON NUBE (PREPARADA PARA SUPABASE)

La web conserva las pantallas, el diseño rosa/morado y los apartados anteriores.
Ahora incluye una pantalla de acceso y una capa de sincronización compartida.

ANTES DE USAR LA NUBE
Seguí TODOS los pasos de CONFIGURAR-NUBE.txt:
1. Crear el proyecto Supabase.
2. Ejecutar supabase-schema.sql en SQL Editor.
3. Crear un usuario compartido en Authentication > Users.
4. Completar cloud-config.js con Project URL y Publishable/anon key.
5. Abrir con INICIAR-LOCAL.bat o publicar en Vercel.

No funciona como nube hasta completar esos pasos y conectar un proyecto real.
No pegues la service_role key en cloud-config.js. Solo Publishable/anon.

ARCHIVOS
- index.html: estructura y pantallas.
- styles.css: diseño y animaciones.
- app.js: funciones de los apartados.
- cloud-bootstrap.js: login y sincronización con Supabase.
- cloud-config.js: configuración del proyecto (completar).
- cloud-config.example.js: plantilla de configuración.
- supabase-schema.sql: tabla, RLS y bucket privado para fotos.
- CONFIGURAR-NUBE.txt: guía paso a paso.
- INICIAR-LOCAL.bat / servidor-local.ps1: servidor local de Windows.

ACCESO
Fer y Camil usarán el mismo correo y contraseña compartidos. Ambos pueden editar.
El contenido se sincroniza cuando ambos usan la misma cuenta.

IMPORTANTE
La sincronización en vivo necesita internet. Configurá backups en Supabase y exportá
periódicamente los datos y fotos: ningún servicio garantiza conservación eterna.
