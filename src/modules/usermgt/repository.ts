/**
 * @module usermgt/repository
 * D1 SQL repository for managed users (exportable).
 */

import {
  canAssignAccessType,
  canDeleteUser,
  canManageTargetUser,
  canManageUsers,
  normalizeAccessType,
  normalizeStatus
} from './access';
import type { UsermgtDb } from './db-adapter';
import { hashPassword } from './password';
import type {
  ManagedUser,
  ManagedUserRow,
  SessionActor,
  UserCreateInput,
  UserListFilters,
  UserListResult,
  UserMutationResult,
  UserStatsResult,
  UserUpdateInput
} from './types';

const USER_PUBLIC =
  'id, username, first_name, last_name, email, phone, status, role, last_login_at, created_at, updated_at';

const SORTABLE = new Set([
  'id',
  'username',
  'first_name',
  'last_name',
  'email',
  'phone',
  'status',
  'role',
  'last_login_at',
  'created_at',
  'updated_at',
  'name'
]);

function nowIso() {
  return new Date().toISOString();
}

function parseList(value?: string | string[]): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  return String(value)
    .split(/[.,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseSort(sort?: string): { column: string; dir: 'ASC' | 'DESC' } | null {
  if (!sort) return null;
  try {
    const items = JSON.parse(sort) as { id: string; desc: boolean }[];
    if (!items?.length) return null;
    const { id, desc } = items[0];
    if (!SORTABLE.has(id)) return null;
    return { column: id, dir: desc ? 'DESC' : 'ASC' };
  } catch {
    return null;
  }
}

export function toPublicUser(row: ManagedUserRow | ManagedUser): ManagedUser {
  return {
    id: row.id,
    username: row.username || '',
    first_name: row.first_name,
    last_name: row.last_name,
    email: row.email,
    phone: row.phone || '',
    status: normalizeStatus(row.status),
    role: normalizeAccessType(row.role),
    last_login_at: row.last_login_at ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export class UserRepository {
  constructor(private readonly db: UsermgtDb) {}

  async list(opts: UserListFilters): Promise<UserListResult> {
    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.max(1, Math.min(100, opts.limit ?? 10));
    const offset = (page - 1) * limit;
    const roles = parseList(opts.roles).map((r) => normalizeAccessType(r));
    const statuses = parseList(opts.status).map((s) => normalizeStatus(s));
    const search = opts.search?.trim();

    const where: string[] = [];
    const params: (string | number)[] = [];

    if (roles.length) {
      where.push(`lower(role) IN (${roles.map(() => '?').join(', ')})`);
      params.push(...roles);
    }
    if (statuses.length) {
      where.push(`status IN (${statuses.map(() => '?').join(', ')})`);
      params.push(...statuses);
    }
    if (search) {
      where.push(
        `(first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR IFNULL(username,'') LIKE ?)`
      );
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const sort = parseSort(opts.sort);
    let orderSql = 'ORDER BY id DESC';
    if (sort) {
      orderSql =
        sort.column === 'name'
          ? `ORDER BY first_name ${sort.dir}, last_name ${sort.dir}`
          : `ORDER BY ${sort.column} ${sort.dir}`;
    }

    const countRow = await this.db.get<{ n: number }>(
      `SELECT COUNT(*) as n FROM users ${whereSql}`,
      params
    );
    const total = Number(countRow?.n ?? 0);
    const rows = await this.db.all<ManagedUser>(
      `SELECT ${USER_PUBLIC} FROM users ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      success: true,
      time: nowIso(),
      message: 'Users fetched',
      total_users: total,
      offset,
      limit,
      users: rows.map(toPublicUser)
    };
  }

  async getById(id: number): Promise<ManagedUser | null> {
    const row = await this.db.get<ManagedUser>(`SELECT ${USER_PUBLIC} FROM users WHERE id = ?`, [
      id
    ]);
    return row ? toPublicUser(row) : null;
  }

  async getByEmailWithSecret(email: string): Promise<ManagedUserRow | null> {
    return this.db.get<ManagedUserRow>(
      `SELECT ${USER_PUBLIC}, password_hash FROM users WHERE lower(email) = lower(?)`,
      [email.trim()]
    );
  }

  async create(data: UserCreateInput, actor: SessionActor): Promise<UserMutationResult> {
    if (!canManageUsers(actor.role)) {
      return { success: false, message: 'Forbidden' };
    }
    const access = normalizeAccessType(data.role);
    if (!canAssignAccessType(actor.role, access)) {
      return { success: false, message: `You cannot assign access type: ${access}` };
    }

    const ts = nowIso();
    const username = data.username.trim().toLowerCase();
    const email = data.email.trim().toLowerCase();
    const status = normalizeStatus(data.status || 'Active');

    try {
      const result = await this.db.run(
        `INSERT INTO users
          (username, first_name, last_name, email, phone, status, role, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          username,
          data.first_name,
          data.last_name,
          email,
          data.phone || '',
          status,
          access,
          hashPassword(data.password),
          ts,
          ts
        ]
      );
      const user = await this.getById(result.lastInsertRowid);
      return { success: true, message: 'User created successfully', user };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('UNIQUE') || message.includes('unique')) {
        if (message.toLowerCase().includes('username')) {
          return { success: false, message: `Username already exists: ${username}` };
        }
        return { success: false, message: `Email already exists: ${email}` };
      }
      throw err;
    }
  }

  async update(
    id: number,
    data: UserUpdateInput,
    actor: SessionActor
  ): Promise<UserMutationResult> {
    const existing = await this.getById(id);
    if (!existing) return { success: false, message: `User with ID ${id} not found` };

    const isSelf = actor.id === id;
    if (!isSelf && !canManageTargetUser(actor, existing)) {
      return { success: false, message: 'Forbidden' };
    }

    const access = normalizeAccessType(data.role);
    if (!isSelf && !canAssignAccessType(actor.role, access)) {
      return { success: false, message: `You cannot assign access type: ${access}` };
    }
    if (isSelf && access !== normalizeAccessType(existing.role)) {
      return { success: false, message: 'You cannot change your own access type' };
    }

    const ts = nowIso();
    const username = data.username.trim().toLowerCase();
    const email = data.email.trim().toLowerCase();
    const status = isSelf ? normalizeStatus(existing.status) : normalizeStatus(data.status);

    try {
      await this.db.run(
        `UPDATE users
         SET username = ?, first_name = ?, last_name = ?, email = ?, phone = ?, status = ?, role = ?, updated_at = ?
         WHERE id = ?`,
        [
          username,
          data.first_name,
          data.last_name,
          email,
          data.phone || '',
          status,
          isSelf ? normalizeAccessType(existing.role) : access,
          ts,
          id
        ]
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('UNIQUE') || message.includes('unique')) {
        return { success: false, message: 'Email or username already in use' };
      }
      throw err;
    }

    if (data.password) {
      await this.db.run(`UPDATE users SET password_hash = ? WHERE id = ?`, [
        hashPassword(data.password),
        id
      ]);
    }

    return {
      success: true,
      message: 'User updated successfully',
      user: await this.getById(id)
    };
  }

  async setSuspended(
    id: number,
    suspended: boolean,
    actor: SessionActor
  ): Promise<UserMutationResult> {
    const existing = await this.getById(id);
    if (!existing) return { success: false, message: `User with ID ${id} not found` };
    if (!canManageTargetUser(actor, existing)) {
      return { success: false, message: 'Forbidden' };
    }
    const ts = nowIso();
    const status = suspended ? 'Suspended' : 'Active';
    await this.db.run(`UPDATE users SET status = ?, updated_at = ? WHERE id = ?`, [status, ts, id]);
    return {
      success: true,
      message: suspended ? 'User suspended' : 'Suspension removed',
      user: await this.getById(id)
    };
  }

  async remove(id: number, actor: SessionActor): Promise<UserMutationResult> {
    const existing = await this.getById(id);
    if (!existing) return { success: false, message: `User with ID ${id} not found` };
    if (!canDeleteUser(actor, existing)) {
      return { success: false, message: 'Forbidden' };
    }
    const result = await this.db.run(`DELETE FROM users WHERE id = ?`, [id]);
    if (!result.changes) {
      return { success: false, message: `User with ID ${id} not found` };
    }
    return { success: true, message: 'User deleted successfully', user: null };
  }

  async touchLastLogin(id: number): Promise<void> {
    const ts = nowIso();
    await this.db.run(`UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?`, [
      ts,
      ts,
      id
    ]);
  }

  /** Aggregated dashboard counts (single SQL pass). */
  async stats(): Promise<UserStatsResult> {
    const row = await this.db.get<{
      total: number;
      active: number;
      suspended: number;
      invited: number;
      admins: number;
      users: number;
    }>(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active,
         SUM(CASE WHEN status = 'Suspended' OR status = 'Inactive' THEN 1 ELSE 0 END) AS suspended,
         SUM(CASE WHEN status = 'Invited' THEN 1 ELSE 0 END) AS invited,
         SUM(CASE WHEN lower(role) IN ('admin','superadmin') THEN 1 ELSE 0 END) AS admins,
         SUM(CASE WHEN lower(role) = 'user' OR role IS NULL OR role = '' THEN 1 ELSE 0 END) AS users
       FROM users`
    );

    return {
      success: true,
      total: Number(row?.total ?? 0),
      active: Number(row?.active ?? 0),
      suspended: Number(row?.suspended ?? 0),
      invited: Number(row?.invited ?? 0),
      admins: Number(row?.admins ?? 0),
      users: Number(row?.users ?? 0)
    };
  }
}
