// 运行：node scripts/check-source-hygiene.cjs
// 精确 AST 检查，不把不同权限/不同业务的相似短函数强制合并。
const fs = require('fs'), path = require('path')
const root = path.resolve(__dirname, '..')
const parser = require(path.join(root, 'backend/node_modules/@babel/parser'))
const traverse = require(path.join(root, 'backend/node_modules/@babel/traverse')).default
const files = [], functions = new Map(), failures = []
function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'uploads', 'backups'].includes(item.name)) continue
    const file = path.join(dir, item.name)
    if (item.isDirectory()) walk(file)
    else if (/\.(js|vue)$/.test(file)) files.push(file)
  }
}
for (const dir of ['backend', 'admin/src', 'miniprogram']) walk(path.join(root, dir))
const normalized = node => JSON.stringify(node, (key, value) =>
  ['start', 'end', 'loc', 'extra', 'leadingComments', 'trailingComments', 'innerComments'].includes(key) ? undefined : value)
const globals = new Set([...Object.getOwnPropertyNames(globalThis), 'require', 'module', 'exports', '__dirname', '__filename',
  'wx', 'App', 'Page', 'Component', 'getApp', 'getCurrentPages', 'window', 'document', 'navigator', 'localStorage',
  'sessionStorage', 'alert', 'FileReader', 'Image', 'define', 'defineProps', 'defineEmits', 'defineExpose', 'defineOptions'])
for (const file of files) {
  const full = fs.readFileSync(file, 'utf8')
  const code = file.endsWith('.vue') ? [...full.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n') : full
  const ast = parser.parse(code, { sourceType: 'unambiguous' })
  const location = node => `${path.relative(root, file)}:${node.loc.start.line}`
  const handlers = new Set()
  traverse(ast, {
    ReferencedIdentifier(p) {
      if (!p.scope.hasBinding(p.node.name) && !globals.has(p.node.name)) failures.push(`未定义的标识符 ${location(p.node)} ${p.node.name}`)
    },
    IfStatement(p) {
      if (p.node.alternate && normalized(p.node.consequent) === normalized(p.node.alternate)) failures.push(`相同分支 ${location(p.node)}`)
    },
    Function(p) {
      const body = p.node.body
      if (body.type !== 'BlockStatement' || body.end - body.start < 180) return
      const key = normalized(body), list = functions.get(key) || []
      list.push(location(p.node)); functions.set(key, list)
    },
    ObjectMethod(p) { handlers.add(p.node.key.name) },
    ObjectProperty(p) { handlers.add(p.node.key.name) },
    Program(p) {
      for (const [name, binding] of Object.entries(p.scope.bindings)) {
        if (binding.referenced) continue
        if (file.endsWith('.vue') && new RegExp(`\\b${name}\\b`).test(full.split('<script')[0])) continue
        failures.push(`未使用的顶层声明 ${location(binding.identifier)} ${name}`)
      }
    }
  })
  const template = file.replace(/\.js$/, '.wxml')
  if (file.endsWith('.js') && fs.existsSync(template)) {
    for (const match of fs.readFileSync(template, 'utf8').matchAll(/\b(?:bind|catch):?[a-zA-Z]+\s*=\s*["'](\w+)["']/g)) {
      if (!handlers.has(match[1])) failures.push(`缺少事件处理器 ${path.relative(root, template)} ${match[1]}`)
    }
  }
}
for (const list of functions.values()) if (list.length > 1) failures.push(`重复函数体 ${list.join(', ')}`)
console.log(JSON.stringify({ files: files.length, duplicateBodyMinimumCharacters: 180, failures }, null, 2))
if (failures.length) process.exitCode = 1
