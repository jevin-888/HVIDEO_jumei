function userInfo(user) {
  return {
    _id: user._id,
    openid: user.openid,
    nickName: user.nickname || '微信用户',
    avatarUrl: user.avatarUrl ? (user.avatarUrl.startsWith('http') ? user.avatarUrl : `https://mjm.jumei2023.com${user.avatarUrl}`) : '',
    phone: user.phone,
    memberCode: user.memberCode,
    isVerifier: !!user.isVerifier,
    isPointsAdmin: !!user.isPointsAdmin
  }
}
module.exports = userInfo
