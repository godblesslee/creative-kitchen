const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async () => {
  const today = new Date().toISOString().split('T')[0]
  const now = new Date()

  const expired = await db.collection('bookings')
    .where({
      status: 1,
      date: db.command.lte(today)
    })
    .get()

  let cleaned = 0
  for (const b of expired.data) {
    const bEnd = new Date(`${b.date}T${b.end_time}`)
    if (bEnd < now || b.date < today) {
      await db.collection('bookings').doc(b._id).update({
        data: { status: 2, updated_at: new Date() }
      })
      cleaned++
    }
  }

  return { cleaned }
}
