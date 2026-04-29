const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const users = db.collection('users')

  let user = await users.where({ openid: OPENID }).get()
  if (user.data.length === 0) {
    const newUser = {
      openid: OPENID,
      nickname: '',
      avatar: '',
      role: 0,
      ban_status: 0,
      ban_until: null,
      created_at: new Date()
    }
    await users.add({ data: newUser })
    return { openid: OPENID, userInfo: { ...newUser, isNew: true } }
  }

  return { openid: OPENID, userInfo: user.data[0] }
}
