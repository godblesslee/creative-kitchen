const app = getApp()

Page({
  data: {
    activeTab: 'bookings',
    isAdmin: false,

    // 预约管理
    bookings: [],
    deviceFilter: '',

    // 用户管理
    users: [],
    showBanModal: false,
    banTargetId: '',
    banTargetName: '',
    banType: 1,
    banDays: 3,

    // 设备管理
    devices: [],

    // 参数配置
    config: {
      max_duration: 2,
      max_daily: 2,
      booking_window: 7,
      slot_minutes: 30
    }
  },

  onShow() {
    this.checkAdmin()
  },

  async checkAdmin() {
    const { result } = await wx.cloud.callFunction({ name: 'getConfig' })
    if (result?.isAdmin) {
      this.setData({ isAdmin: true })
      this.loadData()
    } else {
      wx.showToast({ title: '无管理员权限', icon: 'none' })
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 1500)
    }
  },

  async loadData() {
    this[`load${this.capitalize(this.data.activeTab)}`]()
  },

  capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1) },

  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ activeTab: tab })
    this.loadData()
  },

  // ====== 预约管理 ======
  async loadBookings() {
    const { result } = await wx.cloud.callFunction({
      name: 'adminGetLogs',
      data: { type: 'bookings', deviceFilter: this.data.deviceFilter }
    })
    this.setData({ bookings: result?.bookings || [] })
  },

  async onForceCancel(e) {
    const { id, name, device, date, start, end } = e.currentTarget.dataset
    const res = await new Promise(r => wx.showModal({
      title: '强制取消预约',
      content: `确定取消 ${name} 在 ${device} 的 ${date} ${start}-${end} 预约？`,
      success: r
    }))
    if (!res.confirm) return

    const { result } = await wx.cloud.callFunction({
      name: 'adminCancelBooking',
      data: { bookingId: id }
    })
    if (result?.success) {
      wx.showToast({ title: '已取消', icon: 'success' })
      this.loadBookings()
    }
  },

  // ====== 用户管理 ======
  async loadUsers() {
    const { result } = await wx.cloud.callFunction({
      name: 'adminGetLogs',
      data: { type: 'users' }
    })
    this.setData({ users: result?.users || [] })
  },

  onBanTap(e) {
    const { id, name } = e.currentTarget.dataset
    this.setData({ showBanModal: true, banTargetId: id, banTargetName: name })
  },

  onBanTypeChange(e) {
    this.setData({ banType: Number(e.currentTarget.dataset.type) })
  },

  onBanDaysInput(e) {
    this.setData({ banDays: Number(e.detail.value) || 1 })
  },

  async onBanConfirm() {
    const { result } = await wx.cloud.callFunction({
      name: 'adminBanUser',
      data: {
        userId: this.data.banTargetId,
        banType: this.data.banType,
        banDays: this.data.banDays
      }
    })
    if (result?.success) {
      wx.showToast({ title: '已封禁', icon: 'success' })
      this.setData({ showBanModal: false })
      this.loadUsers()
    }
  },

  closeBanModal() { this.setData({ showBanModal: false }) },

  async onUnbanTap(e) {
    const userId = e.currentTarget.dataset.id
    const { result } = await wx.cloud.callFunction({
      name: 'adminUnbanUser',
      data: { userId }
    })
    if (result?.success) {
      wx.showToast({ title: '已解封', icon: 'success' })
      this.loadUsers()
    }
  },

  // ====== 设备管理 ======
  async loadDevices() {
    const { result } = await wx.cloud.callFunction({ name: 'getDevices' })
    this.setData({ devices: result?.devices || [] })
  },

  async onToggleMaintenance(e) {
    const { id, name, status } = e.currentTarget.dataset
    const action = status === 1 ? '标记维护中' : '恢复可用'
    const res = await new Promise(r => wx.showModal({
      title: action,
      content: `确定将 ${name} ${action}？${status === 1 ? '\n同时取消已预约时段？' : ''}`,
      success: r
    }))
    if (!res.confirm) return

    const { result } = await wx.cloud.callFunction({
      name: 'adminToggleMaintenance',
      data: {
        deviceId: id,
        status: status === 1 ? 0 : 1,
        cancelBookings: status === 1 && res.confirm
      }
    })
    if (result?.success) {
      wx.showToast({ title: '已更新', icon: 'success' })
      this.loadDevices()
    }
  },

  // ====== 参数配置 ======
  onConfigChange(e) {
    const { key } = e.currentTarget.dataset
    const value = e.detail.value
    this.setData({ [`config.${key}`]: value })
  },

  async onSaveConfig() {
    const { result } = await wx.cloud.callFunction({
      name: 'adminUpdateConfig',
      data: this.data.config
    })
    if (result?.success) {
      wx.showToast({ title: '配置已保存', icon: 'success' })
    }
  }
})
