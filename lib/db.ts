import { neon } from '@neondatabase/serverless';
import { Pool } from 'pg';

type Row = Record<string, any>;
let _sql: any = null;
let ready: Promise<void> | null = null;

// Jadvallar birinchi so'rovda avtomatik yaratiladi
const SCHEMA = [
  `create table if not exists users(
    id serial primary key, name text not null, login text unique not null, pass_hash text not null,
    role text not null default 'manager', active boolean not null default true,
    created_at timestamptz not null default now())`,
  `create table if not exists leads(
    id serial primary key, first_name text not null default '', last_name text not null default '',
    phone text not null default '', city text not null default '', license text not null default '',
    category text not null default 'B', stage text not null default 'new',
    assignee_id int references users(id) on delete set null, source text not null default 'manual',
    utm_source text, utm_medium text, utm_campaign text, utm_content text, utm_term text,
    fbc text, fbp text, client_ip text, user_agent text,
    note text not null default '', lost_reason text, next_action_at timestamptz,
    created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
  `create index if not exists leads_phone on leads(phone)`,
  `create index if not exists leads_stage on leads(stage)`,
  `create table if not exists events(
    id serial primary key, lead_id int not null references leads(id) on delete cascade,
    user_id int references users(id) on delete set null, kind text not null default 'comment',
    text text not null, created_at timestamptz not null default now())`,
  `create index if not exists events_lead on events(lead_id)`,
  `create table if not exists payments(
    id serial primary key, lead_id int not null references leads(id) on delete cascade,
    amount bigint not null, paid_at date not null, method text not null default 'Naqd',
    user_id int references users(id) on delete set null, meta_status text not null default 'pending',
    meta_error text, created_at timestamptz not null default now())`,
  `create index if not exists payments_lead on payments(lead_id)`,
  `create table if not exists courses(
    id serial primary key, name text not null, price bigint not null default 0,
    months int not null default 0, days int not null default 0, active boolean not null default true,
    sort int not null default 0, created_at timestamptz not null default now())`,
  `alter table leads add column if not exists course_id int references courses(id) on delete set null`,
  `alter table leads add column if not exists course_price bigint`,
  `alter table leads add column if not exists study_start date`,
  `alter table leads add column if not exists study_end date`,
  `alter table leads add column if not exists exam_date date`,
  `alter table leads add column if not exists docs_given_at date`,
  `alter table leads add column if not exists bot_token text`,
  // Boshlang'ich kurslar (faqat jadval bo'sh bo'lsa; keyin Sozlamalarda o'zgartiriladi)
  `insert into courses(name,price,months,days,sort)
    select * from (values
      ('B toifa', 5800000::bigint, 2, 20, 1),
      ('B toifa (nazariy + amaliy)', 7000000::bigint, 2, 20, 2),
      ('B toifa (to''liq paket)', 8000000::bigint, 5, 20, 3),
      ('Express: nazariy imtihonga tayyorlov', 1500000::bigint, 0, 12, 4)) v
    where not exists (select 1 from courses)`,
];

export async function q<T = Row>(text: string, params: any[] = []): Promise<T[]> {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL sozlanmagan');
    if (/neon\.tech|vercel-storage/.test(url)) {
      // Neon / Vercel Postgres: HTTP orqali (serverless uchun eng tez)
      _sql = neon(url);
    } else {
      // Boshqa har qanday PostgreSQL (Supabase, Railway, o'z serveringiz)
      const pool = new Pool({ connectionString: url, max: 5, ssl: /sslmode=require|supabase/.test(url) ? { rejectUnauthorized: false } : undefined });
      _sql = async (text: string, params: any[] = []) => (await pool.query(text, params)).rows;
    }
  }
  if (!ready) {
    ready = (async () => { for (const s of SCHEMA) await _sql(s); })().catch(e => { ready = null; throw e; });
  }
  await ready;
  return (await _sql(text, params)) as T[];
}

export async function one<T = Row>(text: string, params: any[] = []): Promise<T | null> {
  return (await q<T>(text, params))[0] ?? null;
}

export async function logEvent(leadId: number, userId: number | null, kind: string, text: string) {
  await q('insert into events(lead_id,user_id,kind,text) values($1,$2,$3,$4)', [leadId, userId, kind, text]);
}
