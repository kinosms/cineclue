const providerMap = {
  8:    { id: 8, name: 'Netflix' },
  1796: { id: 8, name: 'Netflix' },
  337:  { id: 337, name: 'Disney Plus' },
  1883: { id: 1883, name: 'TVING' },
  356:  { id: 356, name: 'wavve' },
  97:   { id: 97, name: 'Watcha' }
}

export function normalizeOttProviders(items) {
  if (!Array.isArray(items)) return []

  const result = new Map()

  for (const item of items) {
    const config = providerMap[item.provider_id]
    if (!config) continue

    const normalized = {
      ...item,
      provider_id: config.id,
      provider_name: config.name,
      ...(config.id === 8
        ? { logo_path: '/rK1KljqmbvO9HQa1PBFLILWah72.png' }
        : {})
    }

    if (
      !result.has(config.id) ||
      item.provider_id === config.id
    ) {
      result.set(config.id, normalized)
    }
  }

  return Array.from(result.values())
}
