const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { deviceId, status, cancelBookings } = event

  const admin = await db.collection('users').where({ openid: OPENID, role: 1 }).get()
  if (admin.data.length === 0) return { success: false, message: '无管理员权限' }

  await db.collection('devices').doc(deviceId).update({ data: { status } })

  if (cancelBookings && status === 0) {
    const bookings = await db.collection('bookings')
      .where({ device_id: deviceId, status: 1 })
      .get()

    const now = new Date().toISOString().split('T')[0]
    for (const b of bookings.data) {
      if (b.date >= now) {
        await db.collection('bookings').doc(b._id).update({
          data: { status: 3, canceled_by: admin.data[0]._id, updated_at: new Date() }
        })
      }
    }
  }

  await db.collection('admin_logs').add({
    data: {
      admin_id: admin.data[0]._id,
      action: 'toggle_maintenance',
      target_id: deviceId,
      detail: JSON.stringify({ status, cancelBookings }),
      created_at: new Date()
    }
  })

  return { success: true }
}
