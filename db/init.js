/**
 * 数据库初始化脚本
 * 在微信开发者工具中，打开云开发控制台 → 数据库 → 手动执行以下操作
 * 或在云函数中调用此脚本
 */

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

// ====== 初始化设备表 ======
const DEVICES = [
  {
    _id: 'wind-oven',
    name: '风炉',
    description: '热风循环烤箱 · 适合烤饼干/泡芙/马卡龙/可颂',
    status: 1,
    sort_order: 1,
    created_at: new Date()
  },
  {
    _id: 'deck-oven',
    name: '平炉',
    description: '传统面火底火 · 适合烤面包/蛋糕/披萨',
    status: 1,
    sort_order: 2,
    created_at: new Date()
  },
  {
    _id: 'ferment-box',
    name: '发酵箱',
    description: '恒温恒湿控制 · 适合面团发酵',
    status: 1,
    sort_order: 3,
    created_at: new Date()
  }
]

// ====== 初始化配置表 ======
const CONFIGS = [
  { key: 'max_duration', value: '2' },
  { key: 'max_daily', value: '2' },
  { key: 'booking_window', value: '7' },
  { key: 'slot_minutes', value: '30' },
  { key: 'start_hour', value: '6' },
  { key: 'end_hour', value: '22' }
]

async function init() {
  console.log('开始初始化数据库...')

  // 初始化设备
  const existingDevices = await db.collection('devices').count()
  if (existingDevices.total === 0) {
    for (const device of DEVICES) {
      await db.collection('devices').add({ data: { ...device, _id: undefined } })
    }
    console.log(`✅ 已创建 ${DEVICES.length} 台设备`)
  } else {
    console.log(`⚠️ devices 表已存在 ${existingDevices.total} 条记录，跳过`)
  }

  // 初始化配置
  for (const cfg of CONFIGS) {
    const existing = await db.collection('configs').where({ key: cfg.key }).count()
    if (existing.total === 0) {
      await db.collection('configs').add({
        data: { ...cfg, updated_by: null, updated_at: new Date() }
      })
    }
  }
  console.log(`✅ 已初始化 ${CONFIGS.length} 项配置`)

  console.log('数据库初始化完成')
}

exports.main = init
