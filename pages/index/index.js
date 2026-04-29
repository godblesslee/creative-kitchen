const app = getApp()

Page({
  data: {
    selectedDate: '',
    devices: [],
    loading: true
  },

  onLoad() {
    this.setData({ selectedDate: this.formatDate(new Date()) })
    this.loadDevices()
  },

  onShow() {
    if (app.globalData.openid) {
      this.loadDevices()
    }
  },

  formatDate(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  },

  async loadDevices() {
    this.setData({ loading: true })
    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getDevices'
      })
      this.setData({ devices: result.devices || [] })
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onPrevDay() {
    const d = new Date(this.data.selectedDate)
    d.setDate(d.getDate() - 1)
    this.setData({ selectedDate: this.formatDate(d) })
    this.loadDevices()
  },

  onNextDay() {
    const d = new Date(this.data.selectedDate)
    d.setDate(d.getDate() + 1)
    const max = new Date()
    max.setDate(max.getDate() + 6)
    if (d <= max) {
      this.setData({ selectedDate: this.formatDate(d) })
      this.loadDevices()
    }
  },

  onBookTap(e) {
    const deviceId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/book/book?deviceId=${deviceId}&date=${this.data.selectedDate}`
    })
  }
})
