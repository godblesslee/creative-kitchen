const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { userId } = event

  const admin = await db.collection('users').where({ openid: OPENID, role: 1 }).get()
  if (admin.data.length === 0) return { success: false, message: '无管理员权限' }

  await db.collection('users').doc(userId).update({
    data: { ban_status: 0, ban_until: null }
  })

  await db.collection('admin_logs').add({
    data: {
      admin_id: admin.data[0]._id,
      action: 'unban_user',
      target_id: userId,
      detail: '{}',
      created_at: new Date()
    }
  })

  return { success: true }
}
