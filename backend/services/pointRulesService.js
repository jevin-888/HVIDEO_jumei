const configService = require('./configService')

const defaults = Object.freeze({ signInPoints: 1, sharePoints: 5, invitePoints: 20, serviceReviewPoints: 10, productReviewPoints: 10, consumeRate: 1, validDays: 365 })

function normalize(input = {}) {
  const rules = {}
  for (const [key, fallback] of Object.entries(defaults)) {
    const raw = input[key] === undefined ? fallback : input[key]
    const value = Number(raw)
    if (raw === null || raw === '' || !Number.isFinite(value) || value < 0 || value > 1000000 || (key !== 'consumeRate' && !Number.isInteger(value))) {
      const err = new Error(`积分规则 ${key} 必须为有效的非负${key === 'consumeRate' ? '数值' : '整数'}`)
      err.status = 400
      throw err
    }
    rules[key] = value
  }
  return rules
}

async function get() {
  return normalize(await configService.get('point_rules') || {})
}

async function save(input) {
  const rules = normalize(input)
  await configService.set('point_rules', rules)
  return rules
}

module.exports = { get, save, normalize, defaults }
