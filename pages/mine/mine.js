const app = getApp()

Page({
  data: {
    bookings: [],
    loading: true
  },

  onShow() {
    this.loadBookings()
  },

  async loadBookings() {
    this.setData({ loading: true })
    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getMyBookings'
      })
      this.setData({ bookings: result.bookings || [] })
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  async onCancelTap(e) {
    const bookingId = e.currentTarget.dataset.id
    const item = this.data.bookings.find(b => b.id === bookingId)
    if (!item) return

    wx.showModal({
      title: '取消预约',
      content: `确定取消 ${item.deviceName} 的 ${item.date} ${item.start_time}-${item.end_time} 预约吗？`,
      success: async (res) => {
        if (!res.confirm) return

        try {
          const { result } = await wx.cloud.callFunction({
            name: 'cancelBooking',
            data: { bookingId }
          })
          if (result.success) {
            wx.showToast({ title: '已取消', icon: 'success' })
            this.loadBookings()
          } else {
            wx.showToast({ title: result.message || '取消失败', icon: 'none' })
          }
        } catch (err) {
          wx.showToast({ title: '网络错误', icon: 'none' })
        }
      }
    })
  },

  canCancel(booking) {
    if (booking.status !== 1) return false
    const now = new Date()
    const bDate = new Date(`${booking.date}T${booking.start_time}`)
    return bDate > now
  }
})
