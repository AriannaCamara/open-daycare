-- Migración: seed_demo_mode (SPEC 33)
-- Crea la guardería demo con su cuenta staff, salas, niños, posts (todos los
-- tipos del enum, 2 anuncios), fotos filas, reacciones, comentarios y resumen
-- del día, para que el botón "Ver demo" de la landing lleve a un panel poblado.
-- UUIDs fijos + on conflict do nothing: el seed es idempotente y se puede
-- restaurar con DELETE + INSERT de las mismas filas (reset documentado en el
-- README). El rol se fuerza a 'staff' después del insert porque handle_new_user
-- (SPEC: harden_user_role_assignment) asigna 'parent' fijo.
-- Aplicada vía MCP apply_migration con nombre "20261202120000_seed_demo_mode".

-- 1. Daycare demo ------------------------------------------------------------

insert into public.daycares (id, name)
values ('d3000000-0000-4000-8000-00000000d300', 'Guardería Demo')
on conflict (id) do nothing;

-- 2. Cuenta staff demo -------------------------------------------------------
-- Patrón de SPEC 01 (create_users): insert en auth.users con el daycare y el
-- nombre en el metadata; el trigger on_auth_user_created crea la fila en
-- public.users (con role='parent') y este UPDATE la sube a 'staff'.
-- confirmed_at es columna generada: no se setea (SQLSTATE 428C9).

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values (
  '00000000-0000-0000-0000-000000000000',
  'd3000000-0000-4000-8000-00000000d301',
  'authenticated',
  'authenticated',
  'demo@opendaycare.dev',
  extensions.crypt('DemoTest123!', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object(
    'daycare_id', 'd3000000-0000-4000-8000-00000000d300',
    'full_name', 'Demo Staff'
  ),
  now(),
  now()
)
on conflict (id) do nothing;

update public.users
set role = 'staff',
    status = 'active'
where id = 'd3000000-0000-4000-8000-00000000d301';

-- GoTrue escanea las columnas token como string no-nulo: NULL rompe TODO
-- login ("Scan error on column confirmation_token"). Mismo fix que SPEC 09
-- (20261021115500_fix_auth_seed_token_nulls); se normaliza a '' acá mismo
-- para no depender de volver a correr esa migración.

update auth.users
set confirmation_token = coalesce(confirmation_token, ''),
    recovery_token = coalesce(recovery_token, ''),
    email_change = coalesce(email_change, ''),
    email_change_token_new = coalesce(email_change_token_new, ''),
    email_change_token_current = coalesce(email_change_token_current, ''),
    phone_change = coalesce(phone_change, ''),
    phone_change_token = coalesce(phone_change_token, ''),
    reauthentication_token = coalesce(reauthentication_token, '')
where id = 'd3000000-0000-4000-8000-00000000d301';

insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
select
  u.id::text,
  u.id,
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false,
    'provider', 'email'
  ),
  'email',
  now(),
  now(),
  now()
from auth.users u
where u.email = 'demo@opendaycare.dev'
on conflict do nothing;

-- 3. Salas demo --------------------------------------------------------------

insert into public.rooms (id, daycare_id, name)
values
  ('d3000000-0000-4000-8000-00000000d310',
   'd3000000-0000-4000-8000-00000000d300', 'Aprendices'),
  ('d3000000-0000-4000-8000-00000000d311',
   'd3000000-0000-4000-8000-00000000d300', 'Exploradores')
on conflict (id) do nothing;

-- 4. Niños demo --------------------------------------------------------------
-- Nombres ficticios; birth_date coherente con una guardería (1–3 años).

insert into public.children (id, room_id, full_name, birth_date, enrolled_at)
values
  ('d3000000-0000-4000-8000-00000000d320',
   'd3000000-0000-4000-8000-00000000d310',
   'Valentina Ruiz', date '2023-04-12', date '2026-03-02'),
  ('d3000000-0000-4000-8000-00000000d321',
   'd3000000-0000-4000-8000-00000000d310',
   'Mateo Luna', date '2022-11-03', date '2026-03-02'),
  ('d3000000-0000-4000-8000-00000000d322',
   'd3000000-0000-4000-8000-00000000d311',
   'Sofía Herrera', date '2023-08-25', date '2026-03-02'),
  ('d3000000-0000-4000-8000-00000000d323',
   'd3000000-0000-4000-8000-00000000d311',
   'Bautista Vega', date '2024-01-17', date '2026-04-07'),
  ('d3000000-0000-4000-8000-00000000d324',
   'd3000000-0000-4000-8000-00000000d310',
   'Emilia Sosa', date '2023-06-30', date '2026-03-02')
on conflict (id) do nothing;

-- 5. Posts demo --------------------------------------------------------------
-- 8 posts: los 7 tipos del enum + un segundo anuncio. published_at hoy en la
-- zona de la guardería (mismo patrón que add_mood_and_post_read / SPEC 16).

insert into public.posts (id, author_id, room_id, type, body, published_at)
select
  t.post_id,
  'd3000000-0000-4000-8000-00000000d301',
  case when t.room = 'Aprendices'
       then 'd3000000-0000-4000-8000-00000000d310'
       when t.room = 'Exploradores'
       then 'd3000000-0000-4000-8000-00000000d311'
       else null end,
  t.post_type,
  t.body,
  ((current_date::timestamp + t.post_time) at time zone 'America/Argentina/Buenos_Aires')
from (values
  (
    'd3000000-0000-4000-8000-00000000d330'::uuid,
    'announcement'::public.post_type,
    '07:50'::time,
    null::text,
    '¡Bienvenidos a la Guardería Demo! Este es un espacio de prueba: explorá el feed, las salas y los perfiles sin tocar los datos reales.'
  ),
  (
    'd3000000-0000-4000-8000-00000000d331'::uuid,
    'meal'::public.post_type,
    '08:15'::time,
    'Aprendices'::text,
    'Desayunaron fruta y galletitas, todos con buen apetito. Valentina probó la pera por primera vez y le encantó.'
  ),
  (
    'd3000000-0000-4000-8000-00000000d332'::uuid,
    'nap'::public.post_type,
    '08:45'::time,
    'Exploradores'::text,
    'Siesta de la mañana: 45 minutos tranquila para todos. Sofía se durmió cantando.'
  ),
  (
    'd3000000-0000-4000-8000-00000000d333'::uuid,
    'activity'::public.post_type,
    '09:10'::time,
    'Aprendices'::text,
    'Pintamos con témperas: estampamos hojas del jardín. Mateo eligió el azul para todo y mezcló colores sin parar.'
  ),
  (
    'd3000000-0000-4000-8000-00000000d334'::uuid,
    'achievement'::public.post_type,
    '09:40'::time,
    'Exploradores'::text,
    '¡Bautista armó el rompecabezas solo por primera vez! Lo celebramos con todos aplaudiendo.'
  ),
  (
    'd3000000-0000-4000-8000-00000000d335'::uuid,
    'photo'::public.post_type,
    '10:05'::time,
    'Aprendices'::text,
    'Momentos de la mañana en la sala: exploración libre con los bloques de construcción.'
  ),
  (
    'd3000000-0000-4000-8000-00000000d336'::uuid,
    'mood'::public.post_type,
    '10:30'::time,
    'Aprendices'::text,
    'Día de energía alta: todos participaron en el círculo de canciones y pidieron repetir el cuento de la tortuga.'
  ),
  (
    'd3000000-0000-4000-8000-00000000d337'::uuid,
    'announcement'::public.post_type,
    '11:00'::time,
    'Exploradores'::text,
    'El viernes hacemos feria de disfraces en la sala. Traigan la indumentaria en una bolsa con el nombre.'
  )
) as t(post_id, post_type, post_time, room, body)
on conflict (id) do nothing;

-- 6. Niños etiquetados en los posts ------------------------------------------

insert into public.post_children (post_id, child_id)
values
  ('d3000000-0000-4000-8000-00000000d331',
   'd3000000-0000-4000-8000-00000000d320'),
  ('d3000000-0000-4000-8000-00000000d333',
   'd3000000-0000-4000-8000-00000000d321'),
  ('d3000000-0000-4000-8000-00000000d334',
   'd3000000-0000-4000-8000-00000000d323'),
  ('d3000000-0000-4000-8000-00000000d335',
   'd3000000-0000-4000-8000-00000000d320'),
  ('d3000000-0000-4000-8000-00000000d335',
   'd3000000-0000-4000-8000-00000000d321'),
  ('d3000000-0000-4000-8000-00000000d336',
   'd3000000-0000-4000-8000-00000000d324')
on conflict do nothing;

-- 7. Filas de fotos ----------------------------------------------------------
-- url guarda el path en el bucket (la app firma createSignedUrls en cada
-- lectura). Path demo/<post_id>/<n>.jpg: storage.foldername(name)[2] es el
-- post_id, igual que en el patrón {daycare_id}/{post_id}/... de SPEC 16.
-- Los bytes se suben con scripts/upload-demo-photos.mjs (paso 2 del plan).

insert into public.post_photos (id, post_id, url, position)
values
  ('d3000000-0000-4000-8000-00000000d340',
   'd3000000-0000-4000-8000-00000000d335',
   'demo/d3000000-0000-4000-8000-00000000d335/1.jpg', 0),
  ('d3000000-0000-4000-8000-00000000d341',
   'd3000000-0000-4000-8000-00000000d335',
   'demo/d3000000-0000-4000-8000-00000000d335/2.jpg', 1)
on conflict (id) do nothing;

-- 8. Reacciones demo ---------------------------------------------------------
-- type 'love' es el único que usa la UI (SPEC 17).

insert into public.reactions (id, post_id, user_id, type)
values
  ('d3000000-0000-4000-8000-00000000d350',
   'd3000000-0000-4000-8000-00000000d333',
   'd3000000-0000-4000-8000-00000000d301', 'love'),
  ('d3000000-0000-4000-8000-00000000d351',
   'd3000000-0000-4000-8000-00000000d335',
   'd3000000-0000-4000-8000-00000000d301', 'love'),
  ('d3000000-0000-4000-8000-00000000d352',
   'd3000000-0000-4000-8000-00000000d334',
   'd3000000-0000-4000-8000-00000000d301', 'love')
on conflict (id) do nothing;

-- 9. Comentarios demo --------------------------------------------------------
-- Alimentan también la página de Avisos (SPEC 27: unión de engagement).

insert into public.comments (id, post_id, author_id, body)
values
  ('d3000000-0000-4000-8000-00000000d360',
   'd3000000-0000-4000-8000-00000000d333',
   'd3000000-0000-4000-8000-00000000d301',
   'Qué lindo trabajo con las hojas, se los vamos a mostrar a las familias en el resumen.'),
  ('d3000000-0000-4000-8000-00000000d361',
   'd3000000-0000-4000-8000-00000000d334',
   'd3000000-0000-4000-8000-00000000d301',
   'Gran logro, Bautista! Se nota la concentración.')
on conflict (id) do nothing;

-- 10. Resumen del día --------------------------------------------------------
-- current_date (UTC en Supabase) coincide con todayUtcDate() de la app.

insert into public.daily_summaries
  (id, child_id, date, meals_count, sleep_minutes, activities_count, mood, highlight)
values
  ('d3000000-0000-4000-8000-00000000d370',
   'd3000000-0000-4000-8000-00000000d320',
   current_date, 3, 90, 4,
   'Contenta y participativa',
   'Se animó a pintar sola y compartió los colores con sus compañeros.'),
  ('d3000000-0000-4000-8000-00000000d371',
   'd3000000-0000-4000-8000-00000000d323',
   current_date, 3, 75, 4,
   'Muy entusiasmado',
   'Armó el rompecabezas solo y ayudó a los demás a ordenar los bloques.')
on conflict (id) do nothing;
