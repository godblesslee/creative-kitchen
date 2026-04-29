const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async () => {
  const { OPENID } = cloud.getWXContext()
  const today = new Date().toISOString().split('T')[0]

  const devicesRes = await db.collection('devices')
    .orderBy('sort_order', 'asc')
    .get()

  const devices = await Promise.all(devicesRes.data.map(async (device) => {
    const bookings = await db.collection('bookings')
      .where({ device_id: device._id, date: today, status: 1 })
      .get()

    const todayBookings = await Promise.all(bookings.data.map(async (b) => {
      const user = await db.collection('users').doc(b.user_id).get()
      return { ...b, nickname: user.data?.nickname || '未知' }
    }))

    return { ...device, id: device._id, todayBookings }
  }))

  return { devices }
}
