const request = require('./request')
const { getList } = require('./dataField')

async function loadServices() {
  const pageSize = 200
  const items = []
  for (let page = 1; ; page++) {
    const batch = getList(await request.get('/api/services/list', { page, limit: pageSize }))
    items.push(...batch)
    if (batch.length < pageSize) return items
  }
}
module.exports = { loadServices }
