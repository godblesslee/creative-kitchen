const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { deviceId, date, startTime, endTime } = event

  // 1. 检查用户封禁状态
  const user = await db.collection('users').where({ openid: OPENID }).get()
  if (user.data.length === 0) return { success: false, message: '用户不存在' }
  if (user.data[0].ban_status > 0) {
    if (user.data[0].ban_status === 2) return { success: false, message: '您的账户已被永久封禁' }
    if (user.data[0].ban_until && new Date(user.data[0].ban_until) > new Date()) {
      return { success: false, message: `您的账户被封禁至 ${user.data[0].ban_until}` }
    }
  }

  // 2. 检查设备是否可用
  const device = await db.collection('devices').doc(deviceId).get()
  if (!device.data || device.data.status !== 1) return { success: false, message: '设备维护中，无法预约' }

  // 3. 加载配置
  const configs = await db.collection('configs').get()
  const cfg = { max_duration: 2, max_daily: 2 }
  configs.data.forEach(c => { cfg[c.key] = Number(c.value) || c.value })

  // 4. 校验时长
  const dur = (timeToMin(endTime) - timeToMin(startTime)) / 60
  if (dur > cfg.max_duration) return { success: false, message: `单次最长 ${cfg.max_duration} 小时` }
  if (dur <= 0) return { success: false, message: '结束时间必须晚于开始时间' }

  // 5. 校验今日次数
  const todayBookings = await db.collection('bookings')
    .where({ user_id: user.data[0]._id, date, status: 1 })
    .get()
  if (todayBookings.data.length >= cfg.max_daily) {
    return { success: false, message: `今日已达上限 ${cfg.max_daily} 次` }
  }

  // 6. 冲突检测
  const conflicting = await db.collection('bookings')
    .where({ device_id: deviceId, date, status: 1 })
    .get()

  for (const b of conflicting.data) {
    if (hasOverlap(startTime, endTime, b.start_time, b.end_time)) {
      return { success: false, message: '所选时段与已有预约冲突' }
    }
  }

  // 7. 创建预约
  await db.collection('bookings').add({
    data: {
      device_id: deviceId,
      user_id: user.data[0]._id,
      date,
      start_time: startTime,
      end_time: endTime,
      status: 1,
      canceled_by: null,
      created_at: new Date(),
      updated_at: new Date()
    }
  })

  return { success: true, message: '预约成功' }
}

function timeToMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m }
function hasOverlap(s1, e1, s2, e2) { return timeToMin(s1) < timeToMin(e2) && timeToMin(s2) < timeToMin(e1) }
