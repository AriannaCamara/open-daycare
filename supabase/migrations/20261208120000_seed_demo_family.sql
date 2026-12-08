-- Migración: seed_demo_family (SPEC 41)
-- Cuenta familia demo para los tests E2E (e2e/family-feed.spec.ts): hasta
-- ahora solo existía la cuenta staff (SPEC 33). Sin esta cuenta y su vínculo
-- parent_children no se puede probar el flujo central "staff publica → familia
-- ve", porque la RLS del feed familia exige el vínculo con el niño.
-- Mismo patrón idempotente que 20261202120000_seed_demo_mode (SPEC 33):
-- UUID fijo + on conflict do nothing + normalización de tokens de auth.users.
-- El trigger handle_new_user crea la fila en public.users con role='parent'
-- (el rol ya no lo decide el cliente: SPEC harden_user_role_assignment) y
-- daycare_id sal del metadata, igual que la seed staff.
-- Aplicada vía MCP apply_migration con nombre "20261208120000_seed_demo_family".

-- 1. Cuenta familia demo ------------------------------------------------------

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
  'd3000000-0000-4000-8000-00000000d302',
  'authenticated',
  'authenticated',
  'familia@opendaycare.dev',
  extensions.crypt('FamiliaTest123!', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object(
    'daycare_id', 'd3000000-0000-4000-8000-00000000d300',
    'full_name', 'Familia Ruiz'
  ),
  now(),
  now()
)
on conflict (id) do nothing;

-- El perfil en public.users (role='parent', status='active' por default) lo
-- crea el trigger on_auth_user_created. Solo se refuerza el estado por si la
-- fila existiera de una corrida anterior.

update public.users
set status = 'active'
where id = 'd3000000-0000-4000-8000-00000000d302';

-- GoTrue escanea las columnas token como string no-nulo: NULL rompe TODO
-- login ("Scan error on column confirmation_token"). Mismo fix que SPEC 09
-- (20261021115500_fix_auth_seed_token_nulls) y que la seed staff.

update auth.users
set confirmation_token = coalesce(confirmation_token, ''),
    recovery_token = coalesce(recovery_token, ''),
    email_change = coalesce(email_change, ''),
    email_change_token_new = coalesce(email_change_token_new, ''),
    email_change_token_current = coalesce(email_change_token_current, ''),
    phone_change = coalesce(phone_change, ''),
    phone_change_token = coalesce(phone_change_token, ''),
    reauthentication_token = coalesce(reauthentication_token, '')
where id = 'd3000000-0000-4000-8000-00000000d302';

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
where u.email = 'familia@opendaycare.dev'
on conflict do nothing;

-- 2. Vínculo con Valentina Ruiz ------------------------------------------------
-- Sin esta fila la RLS del feed familia no le muestra ningún post. Valentina
-- (d320) es la niña de los posts etiquetados del seed demo.

insert into public.parent_children (parent_id, child_id, relationship)
values (
  'd3000000-0000-4000-8000-00000000d302',
  'd3000000-0000-4000-8000-00000000d320',
  'guardian'
)
on conflict (parent_id, child_id) do nothing;
