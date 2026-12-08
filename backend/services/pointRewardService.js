const db = require('../db')
const rulesService = require('./pointRulesService')

async function addReward(connection, userId, points, source, description) {
  await connection.query('UPDATE users SET points = COALESCE(points, 0) + ? WHERE _id = ?', [points, userId])
  // 零积分也记录行为，防止规则修改后重复领取。
  await connection.query('INSERT INTO user_point_logs (user_id, type, points, source, description) VALUES (?, 1, ?, ?, ?)', [userId, points, source, description])
}

async function daily(userId, kind) {
  const rules = await rulesService.get()
  const signIn = kind === 'signInPoints'
  const source = signIn ? '每日签到' : '分享活动'
  const connection = await db.pool.getConnection()
  try {
    await connection.beginTransaction()
    const [users] = await connection.query('SELECT _id FROM users WHERE _id = ? FOR UPDATE', [userId])
    if (!users.length) throw new Error('用户不存在')
    const [records] = await connection.query('SELECT _id FROM user_point_logs WHERE user_id = ? AND source = ? AND createTime >= CURRENT_DATE() LIMIT 1', [userId, source])
    if (records.length) {
      await connection.commit()
      return { points: 0, already: true }
    }
    await addReward(connection, userId, rules[kind], source, source + '奖励')
    await connection.commit()
    return { points: rules[kind], already: false }
  } catch (err) {
    await connection.rollback()
    throw err
  } finally { connection.release() }
}

async function invite(userId, code) {
  if (!code || typeof code !== 'string') return { invited: false, points: 0 }
  const rules = await rulesService.get()
  const connection = await db.pool.getConnection()
  try {
    await connection.beginTransaction()
    const [matches] = await connection.query('SELECT _id FROM users WHERE openid = ? OR memberCode = ? LIMIT 1', [code, code])
    const inviterId = matches[0] && matches[0]._id
    if (!inviterId || Number(inviterId) === Number(userId)) {
      await connection.commit()
      return { invited: false, points: 0 }
    }
    const [users] = await connection.query('SELECT * FROM users WHERE _id IN (?, ?) ORDER BY _id FOR UPDATE', [userId, inviterId])
    const invitee = users.find(u => Number(u._id) === Number(userId))
    const inviter = users.find(u => Number(u._id) === Number(inviterId))
    const [history] = await connection.query("SELECT _id FROM user_point_logs WHERE user_id = ? AND source = 'invite' AND description = '被邀请注册奖励' LIMIT 1", [userId])
    if (!invitee || !inviter || invitee.phone || invitee.parent_id || invitee.inviterOpenid || history.length) {
      await connection.commit()
      return { invited: false, points: 0 }
    }
    await connection.query('UPDATE users SET parent_id = ?, inviterOpenid = ? WHERE _id = ?', [inviterId, inviter.openid, userId])
    await addReward(connection, inviterId, rules.invitePoints, 'invite', `邀请好友注册(用户ID: ${userId})`)
    await addReward(connection, userId, rules.invitePoints, 'invite', '被邀请注册奖励')
    await connection.commit()
    return { invited: true, points: rules.invitePoints }
  } catch (err) {
    await connection.rollback()
    throw err
  } finally { connection.release() }
}

module.exports = { daily, invite, addReward }
