-- VA1-style user management: username, access hierarchy, last login
-- role column stores access_type: user | admin | superadmin

ALTER TABLE users ADD COLUMN username TEXT;
ALTER TABLE users ADD COLUMN last_login_at TEXT;

-- Normalize legacy demo roles → access hierarchy
UPDATE users SET role = 'superadmin'
  WHERE lower(role) IN ('superadmin', 'super admin')
     OR (lower(email) = 'vheragbay@gmail.com' AND lower(role) IN ('admin', 'manager'));

UPDATE users SET role = 'admin'
  WHERE lower(role) IN ('admin', 'manager', 'product owner', 'devops')
    AND lower(role) NOT IN ('superadmin');

UPDATE users SET role = 'user'
  WHERE lower(role) NOT IN ('user', 'admin', 'superadmin');

UPDATE users SET role = lower(role)
  WHERE lower(role) IN ('user', 'admin', 'superadmin');

-- Default usernames from email local-part where missing
UPDATE users
SET username = lower(substr(email, 1, instr(email, '@') - 1))
WHERE username IS NULL OR trim(username) = '';

-- Unique username (allow NULL historically; new users require username)
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users (username);

-- Suspended label alignment: Inactive → Suspended
UPDATE users SET status = 'Suspended' WHERE status = 'Inactive';
