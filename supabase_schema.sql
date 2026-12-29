-- HomeSync Hub - Supabase schema (jalankan di Supabase SQL Editor)
-- Aman untuk dijalankan ulang (IF NOT EXISTS). TIDAK ada DROP/TRUNCATE.

-- Extension untuk gen_random_uuid() (umumnya sudah aktif di Supabase)
create extension if not exists pgcrypto;

-- Tabel devices (CRUD /devices)
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  device_name text not null unique,
  location text not null default '',
  mode text not null default 'Auto',
  status text not null default 'active',
  api_key text not null default '',
  created_at timestamptz not null default now()
);

-- Tabel app_settings (threshold global, single row id=1)
create table if not exists public.app_settings (
  id integer primary key default 1,
  threshold numeric not null default 28.0,
  updated_at timestamptz not null default now()
);

-- Seed default threshold (id=1) bila belum ada
insert into public.app_settings (id, threshold)
values (1, 28.0)
on conflict (id) do nothing;

-- Kolom yang dipakai kode untuk telemetry_logs (TIDAK membuat ulang tabel jika sudah ada)
-- create table if not exists public.telemetry_logs (
--   id bigint generated always as identity primary key,
--   device_name text not null,
--   temperature numeric not null,
--   created_at timestamptz not null default now()
-- );

-- Jika tabel telemetry_logs sudah ada tapi kolom belum lengkap, tambahkan aman:
alter table public.telemetry_logs add column if not exists device_name text;
alter table public.telemetry_logs add column if not exists temperature numeric;
alter table public.telemetry_logs add column if not exists action text;
alter table public.telemetry_logs add column if not exists created_at timestamptz default now();

-- Index bantu (opsional)
create index if not exists idx_telemetry_logs_created_at on public.telemetry_logs (created_at desc);
create index if not exists idx_telemetry_logs_device_name on public.telemetry_logs (device_name);

-- Row Level Security: supaya key backend (anon/service_role) tidak kena 'permission denied'.
-- Aman dijalankan ulang. Ganti 'authenticated' juga bila frontend ikut query langsung.
alter table public.devices enable row level security;
alter table public.app_settings enable row level security;
alter table public.telemetry_logs enable row level security;

drop policy if exists devices_full_access on public.devices;
create policy devices_full_access on public.devices for all
  to anon, authenticated, service_role using (true) with check (true);

drop policy if exists app_settings_full_access on public.app_settings;
create policy app_settings_full_access on public.app_settings for all
  to anon, authenticated, service_role using (true) with check (true);

drop policy if exists telemetry_logs_full_access on public.telemetry_logs;
create policy telemetry_logs_full_access on public.telemetry_logs for all
  to anon, authenticated, service_role using (true) with check (true);

grant select, insert, update, delete on public.devices to anon, authenticated, service_role;
grant select, insert, update, delete on public.app_settings to anon, authenticated, service_role;
grant select, insert, update, delete on public.telemetry_logs to anon, authenticated, service_role;

-- Catatan:
-- 1) Backend memakai SUPABASE_KEY (service/anon sesuai konfigurasi proyek). Pastikan RLS/policy sesuai kebutuhan.
-- 2) Endpoint:
--    GET/POST/PATCH/DELETE /devices  -> public.devices
--    GET/PUT /settings               -> public.app_settings (id=1)
--    GET/POST /telemetry             -> public.telemetry_logs
-- 3) POST /telemetry cek device (devices.mode/status), pakai threshold app_settings, simpan action ke telemetry_logs.
-- 4) Untuk uji ESP32 fisik: jalankan backend dengan --host 0.0.0.0 dan pakai IP lokal laptop.