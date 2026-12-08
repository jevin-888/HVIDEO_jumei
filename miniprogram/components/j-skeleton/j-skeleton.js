Component({
  properties: {
    loading: {
      type: Boolean,
      value: true
    },
    type: {
      type: String,
      value: 'text' // text, avatar, card, list, image, button
    },
    count: {
      type: Number,
      value: 1
    }
  }
})
