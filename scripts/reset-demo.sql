-- Reset del modo demo (SPEC 33).
-- Borra todas las filas de la guardería demo (UUIDs fijos) en orden de FK
-- para que un visitador ensucie lo que ensucie, el estado vuelva al seed.
-- No toca Storage: los objetos del bucket post-photos quedan huérfanos y se
-- limpian desde el dashboard si hace falta.
--
-- Después de correr este archivo, re-aplicar la migración (es idempotente):
--   supabase/migrations/20261202120000_seed_demo_mode.sql

-- 1. Hijos primero ------------------------------------------------------------

delete from public.daily_summaries
where child_id in (
  select c.id from public.children c
  join public.rooms r on r.id = c.room_id
  where r.daycare_id = 'd3000000-0000-4000-8000-00000000d300'
);

delete from public.invitations
where child_id in (
  select c.id from public.children c
  join public.rooms r on r.id = c.room_id
  where r.daycare_id = 'd3000000-0000-4000-8000-00000000d300'
);

delete from public.parent_children
where child_id in (
  select c.id from public.children c
  join public.rooms r on r.id = c.room_id
  where r.daycare_id = 'd3000000-0000-4000-8000-00000000d300'
);

-- 2. Engagement de posts demo (autor = staff demo) ----------------------------

delete from public.post_photos
where post_id in (select id from public.posts where author_id = 'd3000000-0000-4000-8000-00000000d301');

delete from public.post_children
where post_id in (select id from public.posts where author_id = 'd3000000-0000-4000-8000-00000000d301');

delete from public.reactions
where post_id in (select id from public.posts where author_id = 'd3000000-0000-4000-8000-00000000d301');

delete from public.comments
where post_id in (select id from public.posts where author_id = 'd3000000-0000-4000-8000-00000000d301');

delete from public.child_notes
where child_id in (
  select c.id from public.children c
  join public.rooms r on r.id = c.room_id
  where r.daycare_id = 'd3000000-0000-4000-8000-00000000d300'
);

delete from public.posts
where author_id = 'd3000000-0000-4000-8000-00000000d301';

-- 3. Niños y salas ------------------------------------------------------------

delete from public.children
where room_id in (
  select id from public.rooms
  where daycare_id = 'd3000000-0000-4000-8000-00000000d300'
);

delete from public.rooms
where daycare_id = 'd3000000-0000-4000-8000-00000000d300';

-- 4. Cuenta demo (auth + perfil) y guardería ----------------------------------
-- public.users tiene FK a auth.users con on delete cascade.

delete from auth.identities
where user_id = 'd3000000-0000-4000-8000-00000000d301';

delete from auth.users
where id = 'd3000000-0000-4000-8000-00000000d301';

delete from public.daycares
where id = 'd3000000-0000-4000-8000-00000000d300';
