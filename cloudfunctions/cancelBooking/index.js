const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { bookingId } = event

  const user = await db.collection('users').where({ openid: OPENID }).get()
  if (user.data.length === 0) return { success: false, message: '用户不存在' }

  const booking = await db.collection('bookings').doc(bookingId).get()
  if (!booking.data) return { success: false, message: '预约不存在' }
  if (booking.data.user_id !== user.data[0]._id) return { success: false, message: '只能取消自己的预约' }
  if (booking.data.status !== 1) return { success: false, message: '该预约已取消' }

  const bDate = new Date(`${booking.data.date}T${booking.data.start_time}`)
  if (bDate <= new Date()) return { success: false, message: '已开始的预约无法取消' }

  await db.collection('bookings').doc(bookingId).update({
    data: { status: 2, updated_at: new Date() }
  })

  return { success: true, message: '已取消' }
}
