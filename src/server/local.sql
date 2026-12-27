create schema auth;
create schema storage;
create role anon;
create role authenticated;
create role service_role;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now());
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create table storage.objects(bucket_id text,name text);
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
