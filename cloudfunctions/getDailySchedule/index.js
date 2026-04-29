const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { deviceId, date } = event

  const configs = await db.collection('configs').get()
  const cfg = {}
  configs.data.forEach(c => { cfg[c.key] = Number(c.value) || c.value })

  const startHour = cfg.start_hour || 6
  const endHour = cfg.end_hour || 22
  const slotMin = cfg.slot_minutes || 30

  const device = await db.collection('devices').doc(deviceId).get()
  if (!device.data) return { slots: [] }

  const bookings = await db.collection('bookings')
    .where({ device_id: deviceId, date, status: 1 })
    .get()

  const bookedMap = {}
  const myBookedSet = new Set()

  bookings.data.forEach(b => {
    for (let t = timeToMin(b.start_time); t < timeToMin(b.end_time); t += slotMin) {
      const slotTime = minToTime(t)
      bookedMap[slotTime] = b._id === OPENID ? 'mine' : b.user_id || 'taken'
    }
    if (b.user_id === OPENID) {
      for (let t = timeToMin(b.start_time); t < timeToMin(b.end_time); t += slotMin) {
        myBookedSet.add(minToTime(t))
      }
    }
  })

  const myBookingsToday = bookings.data.filter(b => b.user_id === OPENID).length

  const slots = []
  const totalMin = (endHour - startHour) * 60
  for (let i = 0; i < totalMin; i += slotMin) {
    const time = minToTime(startHour * 60 + i)
    const status = bookedMap[time]
    let available = device.data.status === 1
    let takenBy = ''
    let isMy = false

    if (status === 'mine') { available = false; isMy = true; takenBy = '我' }
    else if (status === 'taken') { available = false; takenBy = '' }
    else if (device.data.status === 0) { available = false; takenBy = '维护' }

    slots.push({ time, available, takenBy, isMy, maintenance: device.data.status === 0 })
  }

  const usersCache = {}
  for (const b of bookings.data) {
    if (b.user_id && b.user_id !== OPENID) {
      if (!usersCache[b.user_id]) {
        const u = await db.collection('users').doc(b.user_id).get()
        usersCache[b.user_id] = u.data?.nickname || '用户'
      }
    }
  }

  for (const slot of slots) {
    if (slot.takenBy === 'taken') {
      for (const b of bookings.data) {
        const bStart = timeToMin(b.start_time)
        const bEnd = timeToMin(b.end_time)
        const sMin = timeToMin(slot.time)
        if (sMin >= bStart && sMin < bEnd && b.user_id !== OPENID) {
          slot.takenBy = usersCache[b.user_id] || '用户'
          break
        }
      }
    }
  }

  return {
    deviceName: device.data.name,
    slots,
    myBookingsToday
  }
}

function timeToMin(t) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
function minToTime(m) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
