const app = getApp()

Page({
  data: {
    deviceId: '',
    date: '',
    deviceName: '',
    selectedStart: '',
    duration: 1.0,
    minDuration: 0.5,
    maxDuration: 2,
    maxDaily: 2,
    slots: [],
    myBookingsToday: 0,
    canBook: false,
    errorMsg: '',
    submitting: false
  },

  onLoad(options) {
    const { deviceId, date } = options
    this.setData({ deviceId, date })
    this.loadConfig()
    this.loadSchedule()
  },

  async loadConfig() {
    const { result } = await wx.cloud.callFunction({ name: 'getConfig' })
    if (result) {
      this.setData({
        maxDuration: Number(result.max_duration) || 2,
        minDuration: Number(result.min_duration) || 0.5,
        maxDaily: Number(result.max_daily) || 2
      })
    }
  },

  async loadSchedule() {
    wx.showLoading({ title: '加载中' })
    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getDailySchedule',
        data: { deviceId: this.data.deviceId, date: this.data.date }
      })
      this.setData({
        deviceName: result.deviceName,
        slots: result.slots || [],
        myBookingsToday: result.myBookingsToday || 0
      })
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  onSlotTap(e) {
    const time = e.detail.time
    const slot = this.data.slots.find(s => s.time === time)
    if (!slot || !slot.available) return

    this.setData({ selectedStart: time, errorMsg: '' })
    this.validate()
  },

  onDurationChange(e) {
    const duration = Number(e.detail.value)
    this.setData({ duration })
    this.validate()
  },

  validate() {
    const { selectedStart, duration, maxDuration, maxDaily, myBookingsToday, slots } = this.data
    if (!selectedStart) {
      this.setData({ canBook: false, errorMsg: '' })
      return
    }

    if (duration > maxDuration) {
      this.setData({ canBook: false, errorMsg: `单次最长 ${maxDuration} 小时` })
      return
    }

    if (myBookingsToday >= maxDaily) {
      this.setData({ canBook: false, errorMsg: `今日已达上限 ${maxDaily} 次` })
      return
    }

    const startIdx = slots.findIndex(s => s.time === selectedStart)
    const endTime = this.calcEndTime(selectedStart, duration)
    const endIdx = slots.findIndex(s => s.time === endTime)
    if (endIdx === -1) {
      this.setData({ canBook: false, errorMsg: '超出可预约时间范围' })
      return
    }

    for (let i = startIdx; i < endIdx; i++) {
      if (!slots[i].available) {
        this.setData({ canBook: false, errorMsg: '所选时段包含已被预约的时间' })
        return
      }
    }

    this.setData({ canBook: true, errorMsg: '' })
  },

  calcEndTime(start, hours) {
    const [h, m] = start.split(':').map(Number)
    const totalMin = h * 60 + m + hours * 60
    const eh = Math.floor(totalMin / 60)
    const em = totalMin % 60
    return `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`
  },

  async onSubmit() {
    if (!this.data.canBook || this.data.submitting) return

    this.setData({ submitting: true })
    const endTime = this.calcEndTime(this.data.selectedStart, this.data.duration)

    try {
      const { result } = await wx.cloud.callFunction({
        name: 'createBooking',
        data: {
          deviceId: this.data.deviceId,
          date: this.data.date,
          startTime: this.data.selectedStart,
          endTime
        }
      })

      if (result.success) {
        wx.showToast({ title: '预约成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      } else {
        this.setData({ errorMsg: result.message || '预约失败', canBook: false })
      }
    } catch (err) {
      wx.showToast({ title: '网络错误', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  }
})
