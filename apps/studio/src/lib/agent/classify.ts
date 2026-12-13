import { init as initParser, parseWithComments } from '@guanmingchiu/sqlparser-ts'
import type { ConnectionType } from '@/lib/db/types'
import type { QueryKind, WriteCategory } from './types'
import { SAFE_FUNCTIONS, SYSTEM_SCHEMAS } from './safeFunctions'

export interface Classification {
  kind: QueryKind
  categories: WriteCategory[]
  statements: number
  reason: string
}

export type RedisCommandAccess = 'read' | 'write' | 'unknown'

export type RedisLineCheck = (line: string) => RedisCommandAccess

export type ParserDialect = 'postgresql' | 'redshift' | 'mysql' | 'sqlite' | 'mssql' | 'bigquery' | 'generic'

export function parserDialectFor(connectionType: ConnectionType): ParserDialect {
  switch (connectionType) {
    case 'postgresql':
    case 'cockroachdb':
    case 'greengage':
      return 'postgresql'
    case 'redshift':
      return 'redshift'
    case 'mysql':
    case 'mariadb':
    case 'tidb':
    case 'starrocks':
      return 'mysql'
    case 'sqlite':
    case 'bedrock':
      return 'sqlite'
    case 'sqlserver':
      return 'mssql'
    case 'bigquery':
      return 'bigquery'
    default:
      return 'generic'
  }
}

type Node = Record<string, unknown>

interface StatementResult {
  categories: WriteCategory[]
  reason?: string
}

const isNode = (value: unknown): value is Node => !!value && typeof value === 'object' && !Array.isArray(value)

const DML_NODES = ['Insert', 'Update', 'Delete', 'Merge']

const SCHEMA_STATEMENTS = new Set(['RenameTable', 'Comment', 'Drop'])

const SAFE_TABLE_HINTS = new Set(['nolock', 'readuncommitted', 'readcommitted', 'readpast', 'noexpand', 'forceseek', 'forcescan', 'index'])

function statementName(type: string): string {
  return type.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase()
}

function insertResult(node: Node): StatementResult {
  const on = isNode(node.on) ? node.on : null
  const conflict = on && isNode(on.OnConflict) ? on.OnConflict : null
  if (node.replace_into || node.or === 'Replace') return { categories: ['create', 'update'], reason: 'REPLACE statement' }
  if ((conflict && isNode(conflict.action) && 'DoUpdate' in conflict.action) || (on && 'DuplicateKeyUpdate' in on)) {
    return { categories: ['create', 'update'], reason: 'upsert' }
  }
  return { categories: ['create'], reason: 'INSERT statement' }
}

function dmlResult(type: string, node: Node): StatementResult {
  switch (type) {
    case 'Insert':
      return insertResult(node)
    case 'Update':
      return { categories: ['update'], reason: 'UPDATE statement' }
    case 'Delete':
      return { categories: ['delete'], reason: 'DELETE statement' }
    default:
      return { categories: ['create', 'update', 'delete'], reason: 'MERGE statement' }
  }
}

function identifierName(part: unknown): string | null {
  const ident = isNode(part) && isNode(part.Identifier) ? part.Identifier : part
  if (!isNode(ident) || typeof ident.value !== 'string') return null
  return ident.quote_style ? ident.value : ident.value.toLowerCase()
}

function functionName(name: unknown): string | null {
  if (!Array.isArray(name) || !name.length) return null
  const parts = name.map(identifierName)
  if (parts.some((p) => p === null)) return null
  const fn = parts[parts.length - 1]
  const qualifiers = parts.slice(0, -1)
  if (qualifiers.some((q) => !SYSTEM_SCHEMAS.has(q))) return parts.join('.')
  return fn
}

interface Findings {
  writes: StatementResult[]
  functions: Set<string>
  selectInto: boolean
  locks: boolean
  assignments: boolean
}

function hintName(hint: unknown): string | null {
  if (!isNode(hint)) return null
  if (isNode(hint.Identifier)) return identifierName(hint)
  if (isNode(hint.Function)) return functionName(hint.Function.name)
  return null
}

function inspect(root: Node): Findings {
  const findings: Findings = { writes: [], functions: new Set(), selectInto: false, locks: false, assignments: false }
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    if (!isNode(value)) return
    for (const [key, child] of Object.entries(value)) {
      if (DML_NODES.includes(key) && isNode(child)) {
        findings.writes.push(dmlResult(key, child))
      } else if (key === 'Function' && isNode(child)) {
        findings.functions.add(functionName(child.name) ?? '?')
      } else if (key === 'Table' && isNode(child) && child.args) {
        findings.functions.add(functionName(child.name) ?? '?')
      } else if (key === 'Select' && isNode(child) && child.into) {
        findings.selectInto = true
      } else if (key === 'locks' && Array.isArray(child) && child.length) {
        findings.locks = true
      } else if (key === 'with_hints' && Array.isArray(child)) {
        if (child.some((hint) => !SAFE_TABLE_HINTS.has(hintName(hint)))) findings.locks = true
        continue
      } else if (key === 'op' && child === 'Assignment') {
        findings.assignments = true
      }
      visit(child)
    }
  }
  visit(root)
  return findings
}

function executedResult(type: string, node: Node): StatementResult {
  const findings = inspect(node)
  const categories = new Set<WriteCategory>()
  const reasons: string[] = []
  const add = (result: StatementResult) => {
    result.categories.forEach((c) => categories.add(c))
    if (result.reason) reasons.push(result.reason)
  }
  if (DML_NODES.includes(type)) add(dmlResult(type, node))
  if (type === 'Query' && findings.writes.length) reasons.push('data-modifying CTE')
  findings.writes.forEach((w) => add({ categories: w.categories }))
  if (findings.selectInto) add({ categories: ['schema'], reason: 'SELECT INTO' })
  if (findings.locks) add({ categories: ['other'], reason: 'row locks' })
  if (findings.assignments) add({ categories: ['other'], reason: 'variable assignment' })
  const unknown = Array.from(findings.functions).filter((f) => !SAFE_FUNCTIONS.has(f))
  if (unknown.length) add({ categories: ['other'], reason: `calls ${unknown.map((f) => `${f}()`).join(', ')}, which may write` })
  return { categories: Array.from(categories), reason: Array.from(new Set(reasons)).join(', ') || undefined }
}

function categorizeStatement(statement: unknown): StatementResult {
  if (!isNode(statement)) return { categories: ['other'], reason: 'unrecognised statement' }
  const [type] = Object.keys(statement)
  const node = isNode(statement[type]) ? statement[type] as Node : {}

  if (type.startsWith('Show') || type === 'ExplainTable') return { categories: [] }
  if (type === 'Explain') {
    const options = Array.isArray(node.options) ? node.options : []
    const analyze = node.analyze || options.some((o) => isNode(o) && /^analy[sz]e$/.test(identifierName(o.name) ?? ''))
    if (!analyze) return { categories: [] }
    const inner = categorizeStatement(node.statement)
    return inner.categories.length ? { categories: inner.categories, reason: `EXPLAIN ANALYZE executes the statement (${inner.reason})` } : inner
  }
  if (type === 'Query' || DML_NODES.includes(type)) return executedResult(type, node)
  if (type === 'Truncate') return { categories: ['delete'], reason: 'TRUNCATE statement' }
  if (/^(Create|Alter|Drop)/.test(type) || SCHEMA_STATEMENTS.has(type)) {
    return { categories: ['schema'], reason: `${statementName(type)} statement` }
  }
  return { categories: ['other'], reason: `${statementName(type)} statement` }
}

function result(categories: Set<WriteCategory>, statements: number, reason: string): Classification {
  const list = Array.from(categories)
  return { kind: list.length ? 'write' : 'read', categories: list, statements, reason }
}

interface ParsedComment {
  content?: string
}

export function classifySql(sql: string, dialect: ParserDialect): Classification {
  if (!sql || !sql.trim()) {
    return result(new Set(['other']), 0, 'empty query')
  }
  let statements: unknown[]
  let comments: ParsedComment[]
  try {
    const parsed = parseWithComments(sql, dialect) as unknown as { statements: unknown[], comments: ParsedComment[] }
    statements = parsed.statements ?? []
    comments = parsed.comments ?? []
  } catch {
    return result(new Set(['other']), 0, 'query could not be parsed')
  }
  if (!statements.length) {
    return result(new Set(['other']), 0, 'no statements found')
  }
  if (dialect === 'mysql' && comments.some((c) => /^M?!/.test(c.content ?? ''))) {
    return result(new Set(['other']), statements.length, 'executable comment')
  }
  const categories = new Set<WriteCategory>()
  const reasons: string[] = []
  for (const statement of statements) {
    const statementResult = categorizeStatement(statement)
    statementResult.categories.forEach((c) => categories.add(c))
    if (statementResult.categories.length && statementResult.reason) reasons.push(statementResult.reason)
  }
  return result(categories, statements.length, reasons.length ? Array.from(new Set(reasons)).join(', ') : 'read-only statements')
}

const REDIS_DELETE_COMMANDS = new Set([
  'del', 'unlink', 'flushdb', 'flushall', 'hdel', 'srem', 'zrem', 'zremrangebyscore', 'zremrangebyrank', 'zremrangebylex',
  'lrem', 'ltrim', 'lpop', 'rpop', 'spop', 'zpopmin', 'zpopmax', 'bzpopmin', 'bzpopmax', 'blpop', 'brpop', 'getdel',
  'xdel', 'xtrim',
])

const REDIS_OTHER_COMMANDS = new Set([
  'config', 'eval', 'evalsha', 'evalsha_ro', 'eval_ro', 'fcall', 'function', 'script', 'module', 'acl', 'debug',
  'shutdown', 'save', 'bgsave', 'bgrewriteaof', 'replicaof', 'slaveof', 'cluster', 'failover', 'migrate', 'restore',
  'swapdb', 'move', 'select', 'client', 'multi', 'exec',
])

export function classifyRedis(commands: string, checkLine?: RedisLineCheck): Classification {
  const lines = (commands ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
  if (!lines.length) {
    return result(new Set(['other']), 0, 'empty command')
  }
  const categories = new Set<WriteCategory>()
  const reasons: string[] = []
  for (const line of lines) {
    const name = line.split(/\s+/)[0].toLowerCase()
    const access = checkLine ? checkLine(line) : 'unknown'
    if (access === 'read') continue
    if (access === 'unknown' || REDIS_OTHER_COMMANDS.has(name)) {
      categories.add('other')
    } else if (REDIS_DELETE_COMMANDS.has(name)) {
      categories.add('delete')
    } else {
      categories.add('create')
      categories.add('update')
    }
    reasons.push(`${name.toUpperCase()} command`)
  }
  return result(categories, lines.length, reasons.length ? Array.from(new Set(reasons)).join(', ') : 'read-only commands')
}

export async function classifyQuery(
  text: string,
  connectionType: ConnectionType,
  options: { redisCommandAccess?: RedisLineCheck } = {}
): Promise<Classification> {
  if (connectionType === 'redis') {
    return classifyRedis(text, options.redisCommandAccess)
  }
  await initParser()
  return classifySql(text, parserDialectFor(connectionType))
}
