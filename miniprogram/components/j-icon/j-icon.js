Component({
  properties: {
    type: {
      type: String,
      value: 'home'
    },
    size: {
      type: String,
      value: 'medium'
    },
    color: {
      type: String,
      value: ''
    },
    spin: {
      type: Boolean,
      value: false
    }
  },

  externalClasses: ['custom-class'],

  computed: {
    style() {
      let style = ''
      if (this.data.color) {
        style += `color: ${this.data.color};`
      }
      if (this.data.spin) {
        style += `animation: spin 1s linear infinite;`
      }
      return style
    }
  }
})
