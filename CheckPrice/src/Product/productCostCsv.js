const columns = ['product_name', 'cost', 'creation']

export function productCostCsv(rows) {
  const lines = rows.map(row => columns.map(key => {
    const value = String(row[key] ?? '')
    return '"' + value.replaceAll('"', '""') + '"'
  }).join(','))
  return '\uFEFF' + [columns.join(','), ...lines].join('\r\n') + '\r\n'
}

export function parseProductCostCsv(text) {
  const source = text.replace(/^\uFEFF/, '')
  const records = []
  let row = []
  // Match one quoted or unquoted cell and its delimiter, including the last cell at EOF.
  const cell = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|\r|$)/y
  while (true) {
    const match = cell.exec(source)
    if (!match) throw new Error('Invalid CSV quoting near row ' + (records.length + 1))
    row.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim())
    if (match[3] !== ',') {
      if (row.length > 1 || row[0]) records.push(row)
      row = []
    }
    if (!match[3]) break
  }
  const [headers = [], ...data] = records
  if (!['product_name', 'cost'].every(key => headers.includes(key)) ||
      headers.some(key => !columns.includes(key)) || new Set(headers).size !== headers.length) {
    throw new Error('Use the CSV template headers: product_name, cost, creation.')
  }
  if (!data.length || data.length > 5000) throw new Error('Import 1 to 5,000 data rows per file.')
  return data.map((values, index) => {
    const field = key => values[headers.indexOf(key)]
    const product_name = field('product_name')
    const cost = Number(field('cost'))
    const creation = field('creation')
    if (values.length !== headers.length || !product_name || product_name.length > 200 ||
        !field('cost') || !Number.isFinite(cost) || cost < 0 || cost > Number.MAX_SAFE_INTEGER) {
      throw new Error('Check the product name and cost in CSV row ' + (index + 2))
    }
    if (creation && !/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(creation))
      throw new Error('Use an ISO creation date in CSV row ' + (index + 2))
    if (creation && !Number.isFinite(Date.parse(creation)))
      throw new Error('Invalid creation date in CSV row ' + (index + 2))
    return creation ? { product_name, cost, creation: new Date(creation).toISOString() } : { product_name, cost }
  })
}
