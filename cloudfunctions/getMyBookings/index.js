const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async () => {
  const { OPENID } = cloud.getWXContext()
  const user = await db.collection('users').where({ openid: OPENID }).get()
  if (user.data.length === 0) return { bookings: [] }

  const bookings = await db.collection('bookings')
    .where({ user_id: user.data[0]._id })
    .orderBy('created_at', 'desc')
    .limit(50)
    .get()

  const devicesCache = {}
  const enriched = await Promise.all(bookings.data.map(async (b) => {
    if (!devicesCache[b.device_id]) {
      const d = await db.collection('devices').doc(b.device_id).get()
      devicesCache[b.device_id] = d.data?.name || '设备'
    }
    const now = new Date()
    const bStart = new Date(`${b.date}T${b.start_time}`)
    const bEnd = new Date(`${b.date}T${b.end_time}`)

    let displayStatus = 'expired'
    let displayStatusText = '已结束'
    if (b.status === 2) { displayStatus = 'canceled'; displayStatusText = '已取消' }
    else if (b.status === 3) { displayStatus = 'canceled'; displayStatusText = '管理员取消' }
    else if (bStart > now) { displayStatus = 'upcoming'; displayStatusText = '即将开始' }
    else if (bEnd > now) { displayStatus = 'active'; displayStatusText = '进行中' }

    return {
      ...b,
      id: b._id,
      deviceName: devicesCache[b.device_id],
      displayStatus,
      displayStatusText
    }
  }))

  return { bookings: enriched }
}
