const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { type } = event

  const admin = await db.collection('users').where({ openid: OPENID, role: 1 }).get()
  if (admin.data.length === 0) return { success: false, message: '无管理员权限' }

  if (type === 'bookings') {
    const bookings = await db.collection('bookings')
      .orderBy('created_at', 'desc')
      .limit(100)
      .get()

    const enriched = await Promise.all(bookings.data.map(async (b) => {
      const [device, user] = await Promise.all([
        db.collection('devices').doc(b.device_id).get(),
        db.collection('users').doc(b.user_id).get()
      ])
      const statusMap = { 1: '预约中', 2: '已取消', 3: '管理员取消' }
      return { ...b, id: b._id, deviceName: device.data?.name || '未知', nickname: user.data?.nickname || '未知', statusText: statusMap[b.status] || '未知' }
    }))

    return { bookings: enriched }
  }

  if (type === 'users') {
    const users = await db.collection('users').orderBy('created_at', 'asc').get()
    return { users: users.data.map(u => ({ ...u, id: u._id })) }
  }

  return { bookings: [], users: [] }
}
