-- Migración: scope_rls_by_daycare (SPEC 33, desvío aprobado)
-- Hasta ahora existía una sola guardería, así que varias policies usaban
-- `true` o `is_staff()` global y no filtraban por tenant. La SPEC 33 introduce
-- el segundo tenant (cuenta demo pública) y destapa la fuga: la sesión demo
-- leía/escribía datos de la guardería real y viceversa (niños, salas,
-- resúmenes del día, perfil médico, notas).
--
-- Corrección: scoping por daycare_id con las helpers existentes
-- (auth_daycare_id, is_staff_of_child) + una nueva is_staff_of_room para las
-- políticas de INSERT (la fila todavía no existe para is_staff_of_child).
-- Los padres conservan el acceso a sus hijos vía is_parent_of_child.
-- Aplicada vía MCP apply_migration con nombre
-- "20261203120000_scope_rls_by_daycare".

-- 1. Helper: staff de la guardería a la que pertenece una sala ---------------

create or replace function public.is_staff_of_room(p_room_id uuid)
returns boolean
language sql
security definer
set search_path to ''
as $$
  select exists (
    select 1
    from public.rooms r
    join public.users u
      on u.daycare_id = r.daycare_id
     and u.id = (select auth.uid())
    where r.id = p_room_id
      and u.role in ('staff', 'admin')
  );
$$;

-- 2. rooms: sólo la propia guardería (o la sala de un hijo del padre) --------

drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms
  for select to authenticated
  using (
    daycare_id = public.auth_daycare_id()
    or exists (
      select 1
      from public.parent_children pc
      join public.children c on c.id = pc.child_id
      where pc.parent_id = (select auth.uid())
        and c.room_id = rooms.id
    )
  );

-- 3. children: staff de su guardería o padre vinculado ----------------------

drop policy if exists children_select on public.children;
create policy children_select on public.children
  for select to authenticated
  using (public.is_staff_of_child(id) or public.is_parent_of_child(id));

drop policy if exists children_insert on public.children;
create policy children_insert on public.children
  for insert to authenticated
  with check (public.is_staff_of_room(room_id));

drop policy if exists children_update on public.children;
create policy children_update on public.children
  for update to authenticated
  using (public.is_staff_of_child(id))
  with check (public.is_staff_of_room(room_id));

-- 4. daily_summaries: staff de la guardería del niño o su padre -------------

drop policy if exists daily_summaries_select_staff_or_parent on public.daily_summaries;
create policy daily_summaries_select_staff_or_parent on public.daily_summaries
  for select to authenticated
  using (public.is_staff_of_child(child_id) or public.is_parent_of_child(child_id));

drop policy if exists daily_summaries_insert_staff on public.daily_summaries;
create policy daily_summaries_insert_staff on public.daily_summaries
  for insert to authenticated
  with check (public.is_staff_of_child(child_id));

drop policy if exists daily_summaries_update_staff on public.daily_summaries;
create policy daily_summaries_update_staff on public.daily_summaries
  for update to authenticated
  using (public.is_staff_of_child(child_id))
  with check (public.is_staff_of_child(child_id));

-- 5. child_profile / child_notes: el branch staff pasa a is_staff_of_child ---

drop policy if exists child_profile_select_staff_or_parent on public.child_profile;
create policy child_profile_select_staff_or_parent on public.child_profile
  for select to authenticated
  using (public.is_staff_of_child(child_id) or public.is_parent_of_child(child_id));

drop policy if exists child_notes_select_staff_or_parent on public.child_notes;
create policy child_notes_select_staff_or_parent on public.child_notes
  for select to authenticated
  using (public.is_staff_of_child(child_id) or public.is_parent_of_child(child_id));

-- 6. posts: el branch staff valida que la sala pertenezca a su guardería -----
-- (sin esto, el staff demo podría crear/editar posts en salas de la guardería
-- real; can_read_post ya scopea los SELECT por la guardería del autor).

drop policy if exists posts_insert_author on public.posts;
create policy posts_insert_author on public.posts
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (
      (is_staff() and (room_id is null or public.is_staff_of_room(room_id)))
      or (
        type <> 'announcement'::public.post_type
        and (
          room_id is null
          or exists (
            select 1
            from public.children c
            join public.parent_children pch on pch.child_id = c.id
            where pch.parent_id = (select auth.uid())
              and c.room_id = posts.room_id
          )
        )
      )
    )
  );

drop policy if exists posts_update_author on public.posts;
create policy posts_update_author on public.posts
  for update to authenticated
  using (
    author_id = (select auth.uid())
    and (is_staff() or type <> 'announcement'::public.post_type)
  )
  with check (
    author_id = (select auth.uid())
    and (
      (is_staff() and (room_id is null or public.is_staff_of_room(room_id)))
      or (
        type <> 'announcement'::public.post_type
        and (
          room_id is null
          or exists (
            select 1
            from public.children c
            join public.parent_children pch on pch.child_id = c.id
            where pch.parent_id = (select auth.uid())
              and c.room_id = posts.room_id
          )
        )
      )
    )
  );
