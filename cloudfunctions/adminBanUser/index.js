const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { userId, banType, banDays } = event

  const admin = await db.collection('users').where({ openid: OPENID, role: 1 }).get()
  if (admin.data.length === 0) return { success: false, message: '无管理员权限' }

  const target = await db.collection('users').doc(userId).get()
  if (!target.data) return { success: false, message: '用户不存在' }
  if (target.data.role === 1) return { success: false, message: '不能封禁管理员' }

  const updateData = { ban_status: banType }
  if (banType === 1) {
    const until = new Date()
    until.setDate(until.getDate() + (banDays || 3))
    updateData.ban_until = until
  } else {
    updateData.ban_until = null
  }

  await db.collection('users').doc(userId).update({ data: updateData })

  await db.collection('admin_logs').add({
    data: {
      admin_id: admin.data[0]._id,
      action: 'ban_user',
      target_id: userId,
      detail: JSON.stringify({ banType, banDays }),
      created_at: new Date()
    }
  })

  return { success: true }
}
