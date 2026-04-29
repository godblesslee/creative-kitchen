const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()

  const admin = await db.collection('users').where({ openid: OPENID, role: 1 }).get()
  if (admin.data.length === 0) return { success: false, message: '无管理员权限' }

  const allowed = ['max_duration', 'max_daily', 'booking_window', 'slot_minutes', 'start_hour', 'end_hour']
  for (const key of allowed) {
    if (event[key] !== undefined) {
      const existing = await db.collection('configs').where({ key }).get()
      if (existing.data.length > 0) {
        await db.collection('configs').doc(existing.data[0]._id).update({
          data: { value: String(event[key]), updated_by: admin.data[0]._id, updated_at: new Date() }
        })
      } else {
        await db.collection('configs').add({
          data: { key, value: String(event[key]), updated_by: admin.data[0]._id, updated_at: new Date() }
        })
      }
    }
  }

  await db.collection('admin_logs').add({
    data: {
      admin_id: admin.data[0]._id,
      action: 'update_config',
      target_id: null,
      detail: JSON.stringify(event),
      created_at: new Date()
    }
  })

  return { success: true }
}
