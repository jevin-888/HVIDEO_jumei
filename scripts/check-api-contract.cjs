// 运行：node scripts/check-api-contract.cjs [--write]
// 使用 backend 开发依赖中的 Babel 解析器；不连接数据库或线上服务。
const fs = require('fs')
const path = require('path')
const root = path.resolve(__dirname, '..')
const parser = require(path.join(root, 'backend/node_modules/@babel/parser'))
const traverse = require(path.join(root, 'backend/node_modules/@babel/traverse')).default
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
function parse(code) { return parser.parse(code, { sourceType: 'unambiguous' }) }
function files(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(entry => {
    if (['node_modules', 'dist', 'uploads'].includes(entry.name)) return []
    const file = `${dir}/${entry.name}`
    return entry.isDirectory() ? files(file) : /\.(js|vue)$/.test(file) ? [file] : []
  })
}

const routes = [], calls = [], failures = []
const mounts = [...read('backend/app.js').matchAll(/app\.use\('([^']+)', require\('\.\/routes\/([^']+)'\)\)/g)]
for (const [, prefix, module] of mounts) {
  const file = `backend/routes/${module}.js`
  const ast = parse(read(file))
  const guards = []
  traverse(ast, { CallExpression(p) {
    const n = p.node
    if (n.callee.object?.name !== 'router') return
    const method = n.callee.property.name
    if (method === 'use') { guards.push(...n.arguments.filter(a => a.type === 'Identifier').map(a => a.name)); return }
    if (!['get', 'post', 'put', 'delete', 'patch'].includes(method)) return
    if (n.arguments[0].type !== 'StringLiteral') throw Error(`动态路由未登记：${file}`)
    const url = (prefix + n.arguments[0].value).replace(/\/$/, '')
    const routeGuards = [...guards, ...n.arguments.slice(1).filter(a => a.type === 'Identifier').map(a => a.name)]
    const source = read(file).slice(n.start, n.end)
    routes.push({ method: method.toUpperCase(), url, file, line: n.loc.start.line,
      auth: routeGuards.includes('requireAdmin') ? '管理员' : routeGuards.includes('requireRepairman') ? '维修员' : routeGuards.includes('requireVerifier') ? '核销员' : routeGuards.includes('requireGivePointsAuth') ? '积分管理员/核销员' : routeGuards.includes('authenticate') ? '用户' : '公开',
      response: /pagination\(/.test(source) ? '分页对象' : /res\.type\('image/.test(source) ? '图片' : '业务数据', callers: [] })
  } })
}
const routeKeys = new Set()
for (const r of routes) {
  const key = `${r.method} ${r.url}`
  if (routeKeys.has(key)) failures.push(`重复路由：${key}`)
  routeKeys.add(key)
}

// 对动态 ID、三元 URL、局部变量及分支赋值展开，所有本地调用必须有唯一路由。
function values(n, scope, seen = new Set()) {
  if (!n) return []
  if (n.type === 'StringLiteral') return [n.value]
  if (n.type === 'TemplateLiteral') {
    let out = ['']
    for (let i = 0; i < n.quasis.length; i++) {
      out = out.map(s => s + n.quasis[i].value.cooked)
      if (i < n.expressions.length) {
        const parts = values(n.expressions[i], scope, seen)
        out = out.flatMap(s => (parts.length ? parts : ['__param__']).map(v => s + v))
      }
    }
    return out
  }
  if (n.type === 'ConditionalExpression') return [...values(n.consequent, scope, seen), ...values(n.alternate, scope, seen)]
  if (n.type === 'BinaryExpression' && n.operator === '+') {
    const left = values(n.left, scope, seen), right = values(n.right, scope, seen)
    return (left.length ? left : ['__param__']).flatMap(a => (right.length ? right : ['__param__']).map(b => a + b))
  }
  if (n.type === 'Identifier' && !seen.has(n.name)) {
    const next = new Set(seen).add(n.name), b = scope.getBinding(n.name)
    if (!b) return []
    const result = values(b.path.node.init, b.path.scope, next)
    for (const assignment of b.constantViolations) {
      if (assignment.node.type === 'AssignmentExpression') result.push(...values(assignment.node.right, assignment.scope, next))
    }
    return result
  }
  return []
}
function addCall(method, urls, file, line) {
  for (let url of new Set(urls)) {
    const apiStart = url.indexOf('/api/')
    if (apiStart >= 0) url = url.slice(apiStart)
    else if (file.startsWith('admin/') && url.startsWith('/')) url = '/api' + url
    else continue
    url = url.split('?')[0].replace(/\/$/, '')
    calls.push({ method: method.toUpperCase(), url, file, line })
  }
}
for (const file of [...files('admin/src'), ...files('miniprogram')]) {
  let source = read(file)
  if (file.endsWith('.vue')) source = source.replace(/^[\s\S]*?<script[^>]*>/, m => '\n'.repeat(m.split('\n').length - 1)).split('</script>')[0]
  const ast = parse(source)
  traverse(ast, { CallExpression(p) {
    const n = p.node, callee = n.callee, method = callee.property?.name
    if (['get', 'post', 'put', 'delete', 'del'].includes(method) && ['api', 'request'].includes(callee.object?.name)) {
      addCall(method === 'del' ? 'delete' : method, values(n.arguments[0], p.scope), file, n.loc.start.line)
    } else if (callee.name === 'repairmanRequest') {
      for (const verb of values(n.arguments[0], p.scope)) addCall(verb, values(n.arguments[1], p.scope), file, n.loc.start.line)
    } else if (['get', 'post', 'put', 'del'].includes(callee.name)) {
      addCall(callee.name === 'del' ? 'delete' : callee.name, values(n.arguments[0], p.scope), file, n.loc.start.line)
    } else if (['request', 'uploadFile'].includes(method) || callee.name === 'request') {
      const obj = n.arguments[0]
      if (obj?.type !== 'ObjectExpression') return
      const prop = key => obj.properties.find(x => x.key?.name === key)?.value
      const verbs = method === 'uploadFile' ? ['POST'] : values(prop('method'), p.scope)
      for (const verb of verbs.length ? verbs : ['GET']) addCall(verb, values(prop('url'), p.scope), file, n.loc.start.line)
    }
  } })
}
for (const call of calls) {
  const matches = routes.filter(r => r.method === call.method && new RegExp('^' + r.url.replace(/:[^/]+/g, '[^/]+') + '$').test(call.url))
  // Express 按注册顺序匹配；静态路径优先于同级 /:id，检查有效静态命中。
  const exact = matches.find(r => r.url === call.url)
  const resolved = exact ? [exact] : matches
  if (resolved.length !== 1) failures.push(`${call.file}:${call.line} ${call.method} ${call.url} -> ${resolved.length} 个接口`)
  else resolved[0].callers.push(`${call.file}:${call.line}`)
}
// 静态全量检查不替代行为测试；保证 API 目录可以随代码重复生成。
if (process.argv.includes('--write')) {
  const lines = ['# 居美 API 调用清单', '', '由 `node scripts/check-api-contract.cjs --write` 从后端注册路由和前端调用生成。', '',
    '| 方法 | 路径 | 权限 | 响应 data | 调用位置 |', '| --- | --- | --- | --- | --- |']
  for (const r of routes) lines.push(`| ${r.method} | ${r.url} | ${r.auth} | ${r.response} | ${[...new Set(r.callers)].join('<br>') || '无静态前端调用（见规范说明中的保留接口）'} |`)
  fs.writeFileSync(path.join(root, 'docs/API调用清单.md'), lines.join('\n') + '\n')
}
console.log(JSON.stringify({ routes: routes.length, calls: calls.length, failures, uncalled: routes.filter(r => !r.callers.length).map(r => `${r.method} ${r.url}`) }, null, 2))
if (failures.length) process.exitCode = 1
