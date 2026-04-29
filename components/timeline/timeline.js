Component({
  properties: {
    slots: { type: Array, value: [] },
    selectedStart: { type: String, value: '' }
  },

  methods: {
    onSlotTap(e) {
      const time = e.currentTarget.dataset.time
      this.triggerEvent('slottap', { time })
    }
  }
})
