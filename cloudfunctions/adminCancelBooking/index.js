const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { bookingId } = event

  const admin = await db.collection('users').where({ openid: OPENID, role: 1 }).get()
  if (admin.data.length === 0) return { success: false, message: '无管理员权限' }

  const booking = await db.collection('bookings').doc(bookingId).get()
  if (!booking.data) return { success: false, message: '预约不存在' }

  await db.collection('bookings').doc(bookingId).update({
    data: { status: 3, canceled_by: admin.data[0]._id, updated_at: new Date() }
  })

  await db.collection('admin_logs').add({
    data: {
      admin_id: admin.data[0]._id,
      action: 'cancel_booking',
      target_id: bookingId,
      detail: JSON.stringify({ deviceId: booking.data.device_id, userId: booking.data.user_id, date: booking.data.date }),
      created_at: new Date()
    }
  })

  return { success: true }
}
