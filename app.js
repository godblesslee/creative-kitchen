App({
  onLaunch() {
    wx.cloud.init({ env: 'YOUR_ENV_ID' })
    this.checkLogin()
  },

  async checkLogin() {
    const openid = wx.getStorageSync('openid')
    if (openid) {
      this.globalData.openid = openid
      return
    }
    await this.doLogin()
  },

  async doLogin() {
    const { result } = await wx.cloud.callFunction({ name: 'login' })
    if (result?.openid) {
      wx.setStorageSync('openid', result.openid)
      this.globalData.openid = result.openid
      this.globalData.userInfo = result.userInfo
    }
  },

  globalData: {
    openid: '',
    userInfo: null
  }
})
