const DEFAULTS = {
  max_duration: 2,       // 单次最长小时数
  max_daily: 2,          // 单日最多预约次数
  booking_window: 7,     // 可预约未来天数
  slot_minutes: 30,      // 时段粒度（分钟）
  start_hour: 6,         // 每日最早可预约时间
  end_hour: 22           // 每日最晚可预约时间
}

const DEVICE_LIST = [
  { id: 'wind-oven', name: '风炉', description: '热风循环烤箱 · 适合烤饼干/泡芙/马卡龙/可颂', sort_order: 1 },
  { id: 'deck-oven', name: '平炉', description: '传统面火底火 · 适合烤面包/蛋糕/披萨', sort_order: 2 },
  { id: 'ferment-box', name: '发酵箱', description: '恒温恒湿控制 · 适合面团发酵', sort_order: 3 }
]

const ADMIN_OPENID = '' // 初始管理员 openid，首次部署时设置

module.exports = {
  DEFAULTS,
  DEVICE_LIST,
  ADMIN_OPENID
}
