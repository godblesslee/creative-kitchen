const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async () => {
  const { OPENID } = cloud.getWXContext()

  const configs = await db.collection('configs').get()
  const cfg = {}
  configs.data.forEach(c => { cfg[c.key] = c.value })

  let isAdmin = false
  if (OPENID) {
    const user = await db.collection('users').where({ openid: OPENID }).get()
    isAdmin = user.data[0]?.role === 1
  }

  return { ...cfg, isAdmin }
}
