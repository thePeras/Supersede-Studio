import { describe, it, expect } from 'vitest'
import { classifyQuery, classifyRedis, parserDialectFor } from '@/lib/agent/classify'

describe('classifyQuery', () => {
  it.each([
    ['select * from users', 'postgresql'],
    ['SELECT 1; SELECT 2;', 'postgresql'],
    ['show tables', 'mysql'],
    ['explain select * from users', 'postgresql'],
    ['explain analyze select * from users', 'postgresql'],
    ['describe users', 'mysql'],
    ['select * from users where note = \'please delete me\'', 'postgresql'],
    ['-- delete from users\nselect 1', 'postgresql'],
    ['select updated_at, created_by from t', 'postgresql'],
  ] as const)('treats %s as a read', async (sql, type) => {
    expect((await classifyQuery(sql, type)).kind).toBe('read')
  })

  it.each([
    ['insert into users values (1)', 'postgresql'],
    ['update users set name = 1', 'mysql'],
    ['delete from users', 'sqlite'],
    ['drop table users', 'sqlserver'],
    ['create table x (id int)', 'postgresql'],
    ['truncate users', 'postgresql'],
    ['select 1; delete from users', 'postgresql'],
    ['select * into new_table from users', 'postgresql'],
    ['explain analyze delete from users', 'postgresql'],
    ['with gone as (delete from users returning *) select * from gone', 'postgresql'],
    ['select * from users into outfile \'/tmp/x\'', 'mysql'],
    ['vacuum', 'sqlite'],
    ['pragma journal_mode = wal', 'sqlite'],
    ['', 'postgresql'],
    ['   ', 'postgresql'],
  ] as const)('treats %s as a write', async (sql, type) => {
    expect((await classifyQuery(sql, type)).kind).toBe('write')
  })

  it('counts statements', async () => {
    expect((await classifyQuery('select 1; select 2', 'postgresql')).statements).toBe(2)
  })

  it('explains why a query is a write', async () => {
    expect((await classifyQuery('delete from users', 'postgresql')).reason).toMatch(/DELETE/)
  })
})

describe('write categories', () => {
  it.each([
    ['insert into users values (1)', 'postgresql', ['create']],
    ["insert into users (id) values (1) on conflict (id) do update set name = 'x'", 'postgresql', ['create', 'update']],
    ['insert into users (id) values (1) on duplicate key update name = 2', 'mysql', ['create', 'update']],
    ['replace into users values (1)', 'mysql', ['create', 'update']],
    ['update users set name = 1', 'mysql', ['update']],
    ['merge into t using s on t.id = s.id when matched then update set x = 1', 'sqlserver', ['create', 'update', 'delete']],
    ['delete from users', 'sqlite', ['delete']],
    ['truncate users', 'postgresql', ['delete']],
    ['create table x (id int)', 'postgresql', ['schema']],
    ['alter table x add column y int', 'postgresql', ['schema']],
    ['drop table users', 'sqlserver', ['schema']],
    ['create index i on x (id)', 'postgresql', ['schema']],
    ['select * into new_table from users', 'postgresql', ['schema']],
    ['grant select on users to bob', 'postgresql', ['other']],
    ['set default_transaction_read_only = off', 'postgresql', ['other']],
    ['pragma journal_mode = wal', 'sqlite', ['other']],
    ['explain analyze delete from users', 'postgresql', ['delete']],
    ['with gone as (delete from users returning *) select * from gone', 'postgresql', ['delete']],
    ['select * from users into outfile \'/tmp/x\'', 'mysql', ['other']],
    ['', 'postgresql', ['other']],
  ] as const)('%s → %j', async (sql, type, categories) => {
    const result = await classifyQuery(sql, type)
    expect(result.kind).toBe('write')
    expect([...result.categories].sort()).toEqual([...categories].sort())
  })

  it('collects every category in a batch', async () => {
    const result = await classifyQuery("insert into a values (1); delete from b; select 1", 'postgresql')
    expect([...result.categories].sort()).toEqual(['create', 'delete'])
    expect(result.statements).toBe(3)
  })

  it('has no categories for reads', async () => {
    expect((await classifyQuery('select 1', 'postgresql'))).toMatchObject({ kind: 'read', categories: [] })
  })
})

describe('classifyRedis', () => {
  const access = (line: string) => {
    const name = line.split(' ')[0].toLowerCase()
    if (['get', 'hgetall', 'keys'].includes(name)) return 'read' as const
    if (['set', 'hset', 'del', 'flushdb', 'config', 'expire'].includes(name)) return 'write' as const
    return 'unknown' as const
  }

  it('treats known read-only commands as reads', () => {
    expect(classifyRedis('GET a\nHGETALL b', access)).toMatchObject({ kind: 'read', categories: [] })
  })

  it('treats SET-like commands as create and update', () => {
    expect([...classifyRedis('SET a 1', access).categories].sort()).toEqual(['create', 'update'])
    expect([...classifyRedis('EXPIRE a 10', access).categories].sort()).toEqual(['create', 'update'])
  })

  it('treats DEL and FLUSHDB as deletes', () => {
    expect(classifyRedis('DEL a\nFLUSHDB', access).categories).toEqual(['delete'])
  })

  it('treats admin and unknown commands as other', () => {
    expect(classifyRedis('CONFIG SET x 1', access).categories).toEqual(['other'])
    expect(classifyRedis('MYCOMMAND x', access).categories).toEqual(['other'])
  })

  it('ignores comments and blank lines', () => {
    expect(classifyRedis('# comment\n\nGET a', access).kind).toBe('read')
  })

  it('fails closed without a checker', () => {
    expect(classifyRedis('GET a').categories).toEqual(['other'])
  })

  it('routes redis connections to the redis classifier', async () => {
    expect((await classifyQuery('GET a', 'redis', { redisCommandAccess: access })).kind).toBe('read')
  })
})

describe('parserDialectFor', () => {
  it.each([
    ['postgresql', 'postgresql'],
    ['cockroachdb', 'postgresql'],
    ['greengage', 'postgresql'],
    ['redshift', 'redshift'],
    ['mariadb', 'mysql'],
    ['tidb', 'mysql'],
    ['starrocks', 'mysql'],
    ['sqlite', 'sqlite'],
    ['bedrock', 'sqlite'],
    ['sqlserver', 'mssql'],
    ['bigquery', 'bigquery'],
  ] as const)('maps %s to %s', (type, dialect) => {
    expect(parserDialectFor(type)).toBe(dialect)
  })
})

describe('literal bypasses', () => {
  it.each([
    ["with i as (insert into a values (1) returning 1), j as (select '\\'), d as (delete from t returning 1) select 1", 'postgresql', 'delete'],
    ['with j as (select 1 # 2), d as (delete from t returning 1) select 1', 'postgresql', 'delete'],
    ['with j as (select "a\\"), d as (delete from t returning 1) select 1', 'postgresql', 'delete'],
    ['with j as (select a$$b), d as (delete from t returning 1) select 1', 'postgresql', 'delete'],
    ["with j as (select e'\\''), d as (update t set x = 1 returning 1) select 1", 'postgresql', 'update'],
    ['select 1; /* /* */ delete from t', 'mysql', 'delete'],
    ['select 1; /*! delete from t */', 'mysql', 'delete'],
    ['select 1 /*M! , (delete) */', 'mariadb', 'other'],
    ["select 'unterminated", 'postgresql', 'other'],
    ["select set_config('default_transaction_read_only', 'off', false)", 'postgresql', 'other'],
    ["SELECT pg_catalog.SET_CONFIG('default_transaction_read_only', 'off', false)", 'postgresql', 'other'],
    ["select \"set_config\"('default_transaction_read_only', 'off', false)", 'postgresql', 'other'],
    ["select * from (select set_config('x.y', '1', true)) s", 'postgresql', 'other'],
  ] as const)('classifies %s as a write', async (sql, type, category) => {
    const result = await classifyQuery(sql, type)
    expect(result.kind).toBe('write')
    expect(result.categories).toContain(category)
  })

  it.each([
    ["select 'it\\'s' from t", 'mysql'],
    ["select e'it\\'s delete' from t", 'postgresql'],
    ['select $tag$ delete $tag$', 'postgresql'],
    ["select 1 -- delete\n", 'mysql'],
    ['select 1 # delete', 'mysql'],
    ['select `delete` from t', 'mysql'],
    ['select 1 /* /* delete */ */', 'postgresql'],
  ] as const)('keeps %s a read', async (sql, type) => {
    expect((await classifyQuery(sql, type)).kind).toBe('read')
  })
})

describe('hidden writes', () => {
  it.each([
    ['select my_func_that_deletes()', 'postgresql'],
    ["select nextval('s')", 'postgresql'],
    ["select setval('s', 1)", 'postgresql'],
    ['select pg_terminate_backend(123)', 'postgresql'],
    ['select lo_unlink(1)', 'postgresql'],
    ["select dblink_exec('x', 'delete from t')", 'postgresql'],
    ['select * from users where id = audit.log_and_delete(id)', 'postgresql'],
    ["select * from my_tvf(1)", 'postgresql'],
    ["select * from generate_series(1, 3) g, lateral wipe(g) x", 'postgresql'],
    ["select \"COUNT\"(*) from t", 'postgresql'],
    ["select get_lock('x', 10)", 'mysql'],
    ["select load_file('/etc/passwd')", 'mysql'],
    ['select dbo.side_effect(1)', 'sqlserver'],
    ["select * from openrowset('a', 'b', 'c')", 'sqlserver'],
    ['select my_udf(x) from `p.d.t`', 'bigquery'],
    ["select load_extension('x')", 'sqlite'],
    ['select pg_terminate_backend(pid) from stv_sessions', 'redshift'],
    ['select a from t for update', 'postgresql'],
  ] as const)('treats %s as other', async (sql, type) => {
    const result = await classifyQuery(sql, type)
    expect(result.kind).toBe('write')
    expect(result.categories).toEqual(['other'])
  })

  it('names the unknown function in the reason', async () => {
    expect((await classifyQuery('select purge_all()', 'postgresql')).reason).toMatch(/purge_all\(\)/)
  })

  it.each([
    ['set default_transaction_read_only = off', 'postgresql'],
    ['set session characteristics as transaction read write', 'postgresql'],
    ['set session transaction read write', 'mysql'],
    ['start transaction read write', 'mysql'],
    ['select 1; set default_transaction_read_only = off', 'postgresql'],
  ] as const)('treats read-only switches like %s as other', async (sql, type) => {
    expect((await classifyQuery(sql, type)).categories).toContain('other')
  })

  it.each([
    ['explain delete from users', 'postgresql'],
    ["select count(*), max(a), coalesce(b, 'x'), date_trunc('day', ts), now() from t group by 1", 'postgresql'],
    ["select j->>'a', arr[1], x::int, pg_size_pretty(pg_total_relation_size('t')) from t", 'postgresql'],
    ['select * from generate_series(1, 3)', 'postgresql'],
    ["select * from t, jsonb_array_elements(t.data) e", 'postgresql'],
    ['select pg_catalog.format_type(atttypid, atttypmod) from pg_attribute', 'postgresql'],
    ['select current_date, current_user', 'postgresql'],
    ['select row_number() over (partition by a order by b) from t', 'postgresql'],
    ["select group_concat(a), ifnull(b, 0), date_format(c, '%Y') from t", 'mysql'],
    ['select top 10 [a], isnull(b, 0), getdate() from dbo.t with (nolock)', 'sqlserver'],
    ["select * from `p.d.t` where _partitiontime > timestamp('2020-01-01') and safe.parse_date('%Y', y) is not null", 'bigquery'],
    ["select strftime('%Y', ts), json_extract(j, '$.a') from t", 'sqlite'],
    ["select * from pragma_table_info('t')", 'sqlite'],
    ['values (1), (2)', 'postgresql'],
  ] as const)('keeps %s a read', async (sql, type) => {
    expect((await classifyQuery(sql, type)).kind).toBe('read')
  })
})

describe('statement types', () => {
  it.each([
    ['rename table a to b', 'mysql', ['schema']],
    ['comment on table t is \'x\'', 'postgresql', ['schema']],
    ['insert or replace into t values (1)', 'sqlite', ['create', 'update']],
    ["insert into t values (1) on conflict do nothing", 'postgresql', ['create']],
    ['exec sp_who', 'sqlserver', ['other']],
    ['call do_stuff()', 'postgresql', ['other']],
    ['copy t to stdout', 'postgresql', ['other']],
    ['merge d.t T using d.s S on T.id = S.id when matched then delete', 'bigquery', ['create', 'update', 'delete']],
    ['select * into new_t from t', 'sqlserver', ['schema']],
    ['insert into t with d as (delete from s returning *) select * from d', 'postgresql', ['create', 'delete']],
    ['create table x as select * from t', 'postgresql', ['schema']],
  ] as const)('%s → %j', async (sql, type, categories) => {
    const result = await classifyQuery(sql, type)
    expect([...result.categories].sort()).toEqual([...categories].sort())
  })

  it('fails closed on SQL the parser does not understand', async () => {
    expect(await classifyQuery('do $$ begin delete from t; end $$', 'postgresql')).toMatchObject({ kind: 'write', categories: ['other'] })
  })

  it('fails closed on comment-only input', async () => {
    expect((await classifyQuery('/* nothing */', 'postgresql')).categories).toEqual(['other'])
  })
})
