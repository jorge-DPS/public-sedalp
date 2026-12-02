import { createServer } from 'node:http'

const regions = [
  { id: 7, name: 'Región de prueba Norte', code: 'R07', color: '#99834d' },
  { id: 8, name: 'Región de prueba Sur', code: 'R08', color: '#53736b' },
]
const provinces = [
  { id: 15, name: 'Provincia de prueba Oeste', code: 'P15', color: '#566f8a' },
  { id: 16, name: 'Provincia de prueba Este', code: 'P16', color: '#946561' },
]
const municipalities = [
  { id: 101, name: 'Municipio de prueba Álamo', region: regions[0], province: provinces[0], color: '#667843' },
  { id: 102, name: 'Municipio de prueba Estrella', region: regions[0], province: provinces[1], color: '#936588' },
  { id: 103, name: 'Municipio de prueba Valle', region: regions[1], province: provinces[0], color: '#8a6d39' },
].map((item) => ({ ...item, official_code: String(item.id), region_id: item.region.id, province_id: item.province.id }))

const institutions = [
  { id: 10, name: 'Gobierno Autónomo Departamental de La Paz', code: 'GADLP', projects_count: 1 },
  { id: 20, name: 'Administradora Boliviana de Carreteras', code: 'ABC', projects_count: 1 },
]
const states = [
  { id: 1, name: 'En ejecución', code: 'in_execution', traffic_light: 'green' },
  { id: 2, name: 'En contratación', code: 'in_procurement', traffic_light: 'amber' },
]
const strategicAxis = { id: 1, name: 'Integración vial y conectividad' }
const interventionType = { id: 1, name: 'Construcción' }
const projects = [
  { id: 39, source_code: 'TEST-01', name: 'Proyecto de prueba compartido', total_cost_bob: '10000000.00', institution: institutions[0], municipalities: municipalities.slice(0, 2), project_status: states[0], strategic_axis: strategicAxis, source_year: 2027 },
  { id: 40, source_code: 'TEST-02', name: 'Proyecto de prueba sin costo informado', total_cost_bob: null, institution: institutions[1], municipalities: municipalities.slice(2), project_status: states[1], intervention_type: interventionType, source_year: 2027 },
].map((project) => ({ ...project, provinces: [...new Set(project.municipalities.map((municipality) => municipality.province))], annual_budget: null }))

const mapLayer = {
  id: 6, name: 'Capa temática de prueba', description: null, kind: 'overlay', category: 'other',
  region: null, published_at: '2026-11-01T12:00:00Z', version: 1, feature_count: 1, geometry_types: ['Polygon'],
}
const publishedBoundaries = ['regions', 'provinces', 'municipalities'].map((level, index) => ({
  ...mapLayer, id: 8 + index, name: 'Límites de prueba (' + level + ')', kind: 'boundary', category: 'boundaries',
}))
const term = { id: 4, municipality_id: 101, start_year: 2026, end_year: 2031, label: 'Gestión 2026–2031', authorities_count: 1 }
const authority = {
  id: 2, municipality_id: 101, municipal_term_id: 4, role: 'mayor', full_name: 'Autoridad de prueba',
  position_title: 'Alcaldesa', is_current: true, term_start: '2026-05-01', term_end: null, has_photo: false, photo_url: null,
}
const councils = [
  { ...authority, id: 3, role: 'council_member', full_name: 'Concejal de prueba de Álamo', position_title: 'Concejal' },
]
const termsByMunicipality = {
  101: { ...term, authorities_count: 2 },
  103: { ...term, id: 5, municipality_id: 103 },
}
const authoritiesByMunicipality = {
  101: [authority, ...councils],
  103: [{ ...authority, id: 4, municipality_id: 103, municipal_term_id: 5, full_name: 'Autoridad de prueba de Valle' }],
}
const poa = { id: 2, municipality_id: 101, fiscal_year: 2027, title: 'POA de prueba', published_documents_count: 2 }
const versions = [
  { id: 6, municipal_poa_id: 2, version_number: 1, document_type: 'initial', is_current: false, documents_count: 1 },
  { id: 7, municipal_poa_id: 2, version_number: 2, document_type: 'reformulated', is_current: true, documents_count: 1 },
].map((item) => ({ ...item, published_at: '2026-11-01T12:00:00Z' }))
const documents = versions.map((item) => ({
  id: item.id + 10, municipal_poa_id: 2, municipal_poa_version_id: item.id, version_number: item.version_number,
  title: item.is_current ? 'Reformulación de prueba' : 'Documento inicial de prueba', document_type: item.document_type,
  is_current: item.is_current, original_filename: 'ejemplo.pdf', mime_type: 'application/pdf',
  file_size_bytes: 24, published_at: item.published_at, received_at: null, document_reference: null,
}))

function paginate(items, query) {
  const page = Number(query.get('page') || 1)
  const perPage = Number(query.get('per_page') || 15)
  const last = Math.max(1, Math.ceil(items.length / perPage))
  const data = items.slice((page - 1) * perPage, page * perPage)
  return { data, links: { first: null, last: null, prev: null, next: null },
    meta: { current_page: page, last_page: last, per_page: perPage, total: items.length, from: data.length ? (page - 1) * perPage + 1 : null, to: data.length ? (page - 1) * perPage + data.length : null } }
}

function geoJson(items, key) {
  return {
    type: 'FeatureCollection',
    features: items.map((row, index) => {
      const x = -69 + index * 1.2
      const y = -16 + index * 0.15
      return {
        id: index + 300,
        type: 'Feature',
        properties: { name: row.name, color: row.color, region_id: row.region_id, province_id: row.province_id, province_name: row.province?.name, region_name: row.region?.name, layer_id: { region_id: 8, province_id: 9, municipality_id: 10 }[key], [key]: row.id },
        geometry: { type: 'Polygon', coordinates: [[[x, y], [x + 0.95, y], [x + 0.96, y + 1], [x, y + 0.92], [x, y]]] },
      }
    }),
  }
}

function metrics(items) {
  const costs = items.map((project) => project.total_cost_bob).filter((cost) => cost !== null)
  return {
    project_count: items.length,
    has_registered_data: !!items.length,
    total_cost: {
      known_amount_bob: costs.length ? costs.reduce((total, cost) => total + Number(cost), 0).toFixed(2) : null,
      reported_positive_count: costs.length,
      reported_zero_count: 0,
      unknown_count: items.length - costs.length,
    },
    annual_budget: null,
    conditions: { new_count: 0, continuing_count: 0, unknown_count: items.length },
  }
}

function inTerritory(item, params) {
  return ['region_id', 'province_id', 'municipality_id'].every((key) => {
    const id = params.get(key)
    return !id || (key === 'municipality_id' ? item.id : item[key]) === Number(id)
  })
}

function route(path, query, origin) {
  const currentProjects = projects.filter((project) =>
    (!query.has('institution_id') || project.institution.id === Number(query.get('institution_id')))
    && project.municipalities.some((item) => inTerritory(item, query)),
  )
  const investmentMeta = {
    coverage: 'available_published_records', currency: 'BOB', fiscal_year: null, source_year: null, region_date: null,
    territorial_totals_are_additive: false,
    territorial_amounts: 'Cada territorio muestra el costo completo de sus proyectos. Los subtotales pueden superponerse.',
  }
  const geo = {
    'region-boundaries': [regions, 'region_id'],
    'province-boundaries': [provinces, 'province_id'],
    'municipality-boundaries': [[municipalities[0], municipalities[2]], 'municipality_id'],
  }
  if (Object.hasOwn(geo, path)) return geoJson(...geo[path])
  if (path === 'regions') return paginate(regions, query)
  if (path === 'provinces') return paginate(provinces, query)
  if (path === 'municipalities') return paginate(municipalities.filter((item) => inTerritory(item, query)), query)
  if (path === 'map-layers') return paginate(query.get('category') === 'boundaries' ? publishedBoundaries : [...publishedBoundaries, mapLayer], query)
  if (path === 'map-layers/6/geojson') return geoJson([mapLayer], 'layer_id')
  const boundary = path.match(/^map-layers\/([89]|10)\/geojson$/)
  if (boundary) return geoJson(...Object.values(geo)[Number(boundary[1]) - 8])
  if (path === 'news') return paginate([], query)

  if (path === 'investment/institutions') return paginate(institutions, query)
  if (path === 'investment/projects') return paginate(currentProjects, query)
  if (path === 'investment/dashboard') return { data: metrics(currentProjects), meta: investmentMeta }
  if (path === 'investment/distributions') {
    const by = (items, getId) => items.map((category) => ({ category, metrics: metrics(currentProjects.filter((project) => getId(project) === category.id)) }))
      .filter((item) => item.metrics.has_registered_data)
    return {
      data: {
        institutions: by(institutions, (project) => project.institution.id),
        project_statuses: by(states, (project) => project.project_status.id),
        strategic_axes: by([strategicAxis], (project) => project.strategic_axis?.id),
        intervention_types: by([interventionType], (project) => project.intervention_type?.id),
        sectors: [],
      },
      meta: investmentMeta,
    }
  }
  if (path === 'investment/territories/provinces') {
    const rows = provinces.map((territory) => ({ territory, metrics: metrics(currentProjects.filter((project) => project.provinces.some((item) => item.id === territory.id))) }))
    return { ...paginate(rows, query), unassigned: metrics([]), meta: { ...paginate(rows, query).meta, ...investmentMeta } }
  }
  if (path.startsWith('investment/projects/')) {
    const project = currentProjects.find((item) => item.id === Number(path.split('/').at(-1)))
    return project && { data: project }
  }
  const [, municipalityId, resource, id, nested, nestedId, leaf] = path.split('/')
  if (!path.startsWith('municipalities/')) return undefined
  const municipality = municipalities.find((item) => item.id === Number(municipalityId))
  if (!municipality) return undefined
  if (!resource) return { data: municipality }
  const available = municipality.id === 101
  const publishedTerm = termsByMunicipality[municipality.id]
  const publishedAuthorities = authoritiesByMunicipality[municipality.id] ?? []
  if (resource === 'terms' && !id) return paginate(publishedTerm ? [publishedTerm] : [], query)
  if (resource === 'terms' && Number(id) !== publishedTerm?.id) return undefined
  if (resource === 'terms' && nested === 'authorities') return paginate(publishedAuthorities, query)
  if (resource === 'terms' && id) return { data: { ...publishedTerm, authorities: publishedAuthorities } }
  if (resource === 'authorities') return paginate(publishedAuthorities, query)
  if (resource !== 'poas') return undefined
  if (!id) return paginate(available ? [poa] : [], query)
  if (!nested) return { data: poa }
  if (nested === 'versions' && !nestedId) return paginate(versions, query)
  const published = documents.filter((item) => nested === 'documents' || item.municipal_poa_version_id === Number(nestedId))
    .map((item) => ({ ...item, download_url: origin + '/api/public/municipalities/101/poas/2/documents/' + item.id + '/file' }))
  if (leaf === 'documents' || nested === 'documents') return paginate(published, query)
  if (nested === 'versions' && nestedId) return { data: { ...versions.find((item) => item.id === Number(nestedId)), documents: published } }
}

export async function startPublicApi(port) {
  const requests = []
  const failed = new Set()
  const origin = 'http://127.0.0.1:' + port
  const server = createServer((request, response) => {
    const url = new URL(request.url, origin)
    const path = url.pathname.replace(/^\/api\/public\//, '')
    requests.push(url)
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Accept', 'Content-Type': 'application/json' }
    const result = !failed.has(path) && route(path, url.searchParams, origin)
    response.writeHead(failed.has(path) ? 503 : result ? 200 : 404, headers)
    response.end(JSON.stringify(result || { message: 'Respuesta de prueba no disponible' }))
  })
  await new Promise((resolve, reject) => server.listen(port, '127.0.0.1', resolve).on('error', reject))
  return { server, requests, failed }
}
