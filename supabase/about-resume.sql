-- About page résumé: work, education, training, memberships, skills and personal details.
-- Run this once in Supabase → SQL Editor → New query → paste → Run. Safe to run again; nothing is deleted.
alter table public.site_settings add column if not exists current_work text not null default '';
alter table public.site_settings add column if not exists work_history text not null default '';
alter table public.site_settings add column if not exists education text not null default '';
alter table public.site_settings add column if not exists training text not null default '';
alter table public.site_settings add column if not exists memberships text not null default '';
alter table public.site_settings add column if not exists skills text not null default '';
alter table public.site_settings add column if not exists born text not null default '';
alter table public.site_settings add column if not exists hometown text not null default '';
alter table public.site_settings add column if not exists nationality text not null default '';
alter table public.site_settings add column if not exists marital_status text not null default '';
alter table public.site_settings add column if not exists family text not null default '';
alter table public.site_settings add column if not exists hobbies text not null default '';
