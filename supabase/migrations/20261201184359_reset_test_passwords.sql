-- Restablece contraseñas de las cuentas de prueba dev (verificación SPEC 31).
-- Motivo: la rotación de contraseñas de la SPEC 30 dejó al staff sin la
-- contraseña semilla, y el parent de prueba no tenía contraseña documentada.
-- Solo toca usuarios de desarrollo; la cuenta personal no se modifica.

update auth.users
set encrypted_password = extensions.crypt('StaffTest123!', extensions.gen_salt('bf')),
    updated_at = now()
where email = 'staff@opendaycare.dev';

update auth.users
set encrypted_password = extensions.crypt('ParentTest123!', extensions.gen_salt('bf')),
    updated_at = now()
where email = 'daniel@test.com';
