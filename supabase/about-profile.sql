-- About page profile: headline, portrait, start year, genres, languages, statement,
-- what he is available for, and a YouTube link.
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again: it only adds what is missing. Nothing is deleted.
alter table public.site_settings add column if not exists headline text not null default '';
alter table public.site_settings add column if not exists portrait text not null default '';
alter table public.site_settings add column if not exists started_year text not null default '';
alter table public.site_settings add column if not exists genres text not null default '';
alter table public.site_settings add column if not exists languages text not null default '';
alter table public.site_settings add column if not exists statement text not null default '';
alter table public.site_settings add column if not exists available_for text not null default '';
alter table public.site_settings add column if not exists youtube text not null default '';
