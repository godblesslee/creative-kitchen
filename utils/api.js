/**
 * 调用云函数
 * @param {string} name 云函数名
 * @param {object} data 参数
 * @returns {Promise<object>}
 */
function callCloud(name, data = {}) {
  return wx.cloud.callFunction({ name, data })
}

/**
 * 时间格式化
 */
function pad(n) { return String(n).padStart(2, '0') }
function formatDate(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
function formatTime(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}` }

/**
 * 生成时间槽位
 */
function generateSlots(dateStr, startHour = 6, endHour = 22, intervalMin = 30) {
  const slots = []
  const totalMin = (endHour - startHour) * 60
  for (let i = 0; i < totalMin; i += intervalMin) {
    const h = startHour + Math.floor(i / 60)
    const m = i % 60
    slots.push({ time: `${pad(h)}:${pad(m)}`, available: true })
  }
  return slots
}

/**
 * 时间是否有交集
 */
function hasOverlap(s1, e1, s2, e2) {
  return s1 < e2 && s2 < e1
}

module.exports = {
  callCloud,
  pad,
  formatDate,
  formatTime,
  generateSlots,
  hasOverlap
}
