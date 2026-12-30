import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const q=s=>db.exec(s)
const a='11111111-1111-1111-1111-111111111111', b=a.replace(/^1/,'2')
await q(`create schema storage;create table storage.objects(name text,bucket_id text);create table storage.buckets(id text primary key,name text,public boolean,file_size_limit integer,allowed_mime_types text[]);create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${a}'),('${b}');create function auth.uid() returns uuid language sql as $$ select current_setting('test.id')::uuid $$;grant usage on schema auth to authenticated;`)
await q(fs.readFileSync('supabase/migrations/20261230135725_roadmap_profiles.sql','utf8'))
await q(`set role authenticated;set test.id='${a}'`)
await assert.rejects(q("select kad_enroll('student',90,'Test User','ai-digital_ai-expert','junior','ai')"))
await q("select kad_enroll('student',45,'Test User','ai-digital_ai-expert','junior','ai')")
const row=async()=> (await db.query("select * from kad_journeys where state!='closed'")).rows[0]
const id=(await row()).id
await q(`insert into kad_milestones(journey,task) values('${id}','email')`)
await assert.rejects(q(`select kad_transition('${id}','graduate')`))
await q(`set test.id='${b}';select kad_enroll('employee',null,'Test User','ai-digital_ai-expert','junior','ai')`)
assert.equal((await row()).state,'pending')
await assert.rejects(q(`insert into kad_milestones(journey,task) values('${id}','test')`))
assert.equal((await db.query('select * from kad_milestones')).rows.length,0)
await q(`reset role;select kad_transition('${(await row()).id}','employee')`)
await q(`update kad_journeys set started=current_date-45 where id='${id}';set role authenticated;set test.id='${a}'`)
await assert.rejects(q(`insert into kad_milestones(journey,task) values('${id}','late')`))
await q(`reset role;select kad_transition('${id}','graduate');set role authenticated`)
assert.equal((await row()).path,'graduate')
await q(`reset role;select kad_transition('${(await row()).id}','employee');set role authenticated`)
assert.equal((await row()).path,'employee')
assert.equal((await db.query('select * from kad_milestones')).rows.length,1)
console.log('PASS')
