const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async () => {
  const now = new Date()
  const users = await db.collection('users')
    .where({ ban_status: 1, ban_until: db.command.lt(now) })
    .get()

  for (const u of users.data) {
    await db.collection('users').doc(u._id).update({
      data: { ban_status: 0, ban_until: null }
    })
  }

  return { unbaned: users.data.length }
}
