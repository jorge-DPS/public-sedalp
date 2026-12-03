import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { startPublicApi } from './fixtures/public-api.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.SIMRED_PLAYWRIGHT_MODULE ?? 'playwright')
const origin = process.env.SIMRED_ORIGIN ?? 'http://127.0.0.1:3751'
const baselineOrigin = process.env.SIMRED_BASELINE_ORIGIN
const apiPort = Number(process.env.SIMRED_API_PORT ?? 4751)
const screenshots = process.env.SIMRED_SCREENSHOTS && resolve(process.env.SIMRED_SCREENSHOTS)
const fixture = await startPublicApi(apiPort)
const browser = await chromium.launch({ channel: process.env.SIMRED_BROWSER_CHANNEL })
const context = await browser.newContext({ reducedMotion: 'reduce' })
const errors = []
const blankTile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aVcoAAAAASUVORK5CYII=', 'base64')

await context.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: blankTile }))
const page = await context.newPage()
page.setDefaultTimeout(12_000)
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (message) => {
  const description = message.text()
  const expectedNetworkReport = /^Failed to load resource:.*\b(404|503)\b/i.test(description)
  if ((message.type() === 'error' && !expectedNetworkReport)
    || /hydration|hydrated but contains mismatches|failed to resolve component|uncaught/i.test(description)) {
    errors.push(message.type() + ': ' + description)
  }
})
page.on('response', (response) => {
  const status = response.status()
  const path = new URL(response.url()).pathname
  if (status < 400 || (status === 404 && path === '/simred/municipios/9999')
    || (status === 503 && path === '/api/public/municipality-boundaries')) return
  errors.push('HTTP ' + status + ' ' + path)
})

async function go(path) {
  const response = await page.goto(origin + path)
  assert.equal(response?.status(), 200, path)
  await page.waitForFunction(() => !!document.getElementById('__nuxt')?.__vue_app__)
  return response
}

async function visible(locator) {
  await locator.waitFor({ state: 'visible' })
}

async function noHorizontalOverflow() {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'El documento desborda horizontalmente')
}

async function capture(name, target = page) {
  if (!screenshots) return
  await mkdir(screenshots, { recursive: true })
  await target.evaluate(() => document.fonts.ready)
  await target.screenshot({ path: resolve(screenshots, name + '.png'), animations: 'disabled' })
}

function directoryLink(name) {
  return page.getByRole('complementary', { name: 'Directorio territorial' }).getByRole('link', { name, exact: true })
}

function requested(path, params = {}) {
  return fixture.requests.some((url) =>
    url.pathname === '/api/public/' + path
    && Object.entries(params).every(([key, value]) => url.searchParams.get(key) === value),
  )
}

try {
  if (baselineOrigin && screenshots) {
    const baseline = await context.newPage()
    for (const width of [1920, 1440, 1280, 768, 390]) {
      await baseline.setViewportSize({ width, height: width === 1440 ? 1000 : 920 })
      await baseline.goto(baselineOrigin + '/')
      await visible(baseline.getByRole('heading', { level: 1 }))
      await capture('antes-inicio-' + width, baseline)
      await baseline.goto(baselineOrigin + '/simred')
      await visible(baseline.locator('.leaflet-overlay-pane path').first())
      await capture('antes-simred-' + width, baseline)
    }
    await baseline.close()
  }

  for (const width of [1920, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 1000 : 920 })
    await go('/')
    await visible(page.getByRole('heading', { level: 1, name: /Servicio Departamental de Autonomías/ }))
    await noHorizontalOverflow()
    await capture('despues-inicio-' + width)

    if (width === 390) {
      const menu = page.getByRole('button', { name: /abrir menú/i })
      await menu.click()
      await visible(page.getByRole('navigation', { name: 'Navegación principal' }))
      await page.keyboard.press('Escape')
      await visible(menu)
      assert(await menu.evaluate((button) => document.activeElement === button))
      await menu.click()
      await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'SIMRED', exact: true }).click()
      await page.waitForURL('**/simred')
    } else if (width === 1440) {
      await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'SIMRED', exact: true }).click()
      await page.waitForURL('**/simred')
    } else {
      await go('/simred')
    }
    await visible(page.getByRole('heading', { level: 1, name: 'Observatorio territorial' }))
    await visible(page.getByRole('link', { name: 'Región de prueba Norte' }))
    await visible(page.locator('.leaflet-overlay-pane path').first())
    const territorialMap = page.getByRole('region', { name: 'Mapa de límites territoriales publicados' })
    assert.equal((await territorialMap.boundingBox())?.height, width === 390 ? 470 : 620)
    await noHorizontalOverflow()
    await capture('despues-simred-' + width)
    if (width === 1440 || width === 390) {
      const institutions = page.getByRole('figure', { name: 'Proyectos por institución', exact: true })
      await visible(institutions.getByText('Administradora Boliviana de Carreteras', { exact: true }))

      const statusBoard = page.getByRole('region', { name: 'Estados y semáforo', exact: true })
      const statusChart = statusBoard.getByRole('figure', { name: 'Proyectos por estado e institución' })
      await visible(statusChart.getByText('GADLP', { exact: true }))
      await visible(statusChart.getByText('ABC', { exact: true }))
      const execution = statusBoard.getByRole('row', { name: /En ejecución/ })
      const procurement = statusBoard.getByRole('row', { name: /En contratación/ })
      await visible(execution.getByRole('rowheader', { name: /Semáforo Verde/ }))
      await visible(procurement.getByRole('rowheader', { name: /Semáforo Ámbar/ }))
      assert.match(await execution.getByRole('cell').nth(0).innerText(), /1 proyecto\s+Bs\s+10\.000\.000,00/)
      assert.match(await procurement.getByRole('cell').nth(1).innerText(), /1 proyecto\s+N\/D/)
      const destinations = page.getByRole('region', { name: 'Dónde se invierte' })
      await visible(destinations.getByRole('heading', { name: 'Ejes estratégicos · GADLP' }))
      await visible(destinations.getByRole('heading', { name: 'Tipos de intervención · ABC' }))
      await visible(destinations.getByText('Integración vial y conectividad', { exact: true }))
      await visible(destinations.getByText('Construcción', { exact: true }))
      assert(requested('investment/distributions', { institution_id: '10' }))
      assert(requested('investment/distributions', { institution_id: '20' }))
      await noHorizontalOverflow()
      await capture('simred-estados-semaforo-' + width, statusBoard)
      await capture('simred-ejes-intervencion-' + width, destinations)
      await visible(page.getByRole('region', { name: 'Comparación por provincias', exact: true }))
      const publishedProjects = page.getByRole('navigation', { name: 'Contenido de inversión' }).getByRole('link', { name: 'Proyectos publicados', exact: true })
      await publishedProjects.click()
      await page.waitForURL('**/simred#proyectos-publicados')
      await visible(page.getByRole('region', { name: 'Listado de proyectos publicados' }))
      const coverage = page.getByRole('figure', { name: 'Disponibilidad del costo' })
      await visible(coverage.getByText('Costo registrado en cero', { exact: true }))
      assert.equal(await coverage.locator('div[aria-hidden="true"] span').count(), 100)
      const scatter = page.getByRole('figure', { name: 'Proyectos y costo por provincia' })
      await scatter.getByRole('combobox', { name: 'Provincia destacada' }).selectOption('16')
      assert.match(await scatter.getByRole('status').innerText(), /Provincia de prueba Este.*1 proyecto/)
      assert.match(await institutions.innerText(), /50\s?%/)
      await page.locator('#inversion').evaluate((section) => section.scrollIntoView({ block: 'start' }))
      await capture('despues-inversion-' + width)
    }
    console.log('Portada y observatorio verificados en ' + width + ' px')
  }

  await page.setViewportSize({ width: 1440, height: 1000 })
  const perspectives = page.getByRole('navigation', { name: 'Perspectiva territorial' })
  await perspectives.getByRole('link', { name: /Provincias/ }).click()
  await page.waitForURL('**/*vista=provincias')
  await visible(directoryLink('Provincia de prueba Oeste'))
  await perspectives.getByRole('link', { name: /Municipios/ }).click()
  await visible(page.getByRole('link', { name: 'Municipio de prueba Estrella' }))
  await visible(page.getByText('La cobertura cartográfica es parcial.', { exact: false }))
  await page.getByRole('searchbox', { name: 'Buscar por nombre' }).fill('alamo')
  await visible(page.getByRole('link', { name: 'Municipio de prueba Álamo' }))
  assert.equal(await page.getByRole('link', { name: 'Municipio de prueba Estrella' }).count(), 0)
  await page.goBack()
  await visible(directoryLink('Provincia de prueba Oeste'))
  await page.reload()
  await page.waitForFunction(() => !!document.getElementById('__nuxt')?.__vue_app__)
  await visible(directoryLink('Provincia de prueba Oeste'))
  assert(page.url().includes('vista=provincias'))

  const sidebar = page.getByRole('navigation', { name: 'Navegación del observatorio' })
  const sidebarNode = await sidebar.elementHandle()
  const initialDocument = await page.evaluate(() => performance.timeOrigin)
  let documentRequests = 0
  const countDocuments = (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame() && request.resourceType() === 'document') documentRequests++
  }
  page.on('request', countDocuments)
  await directoryLink('Provincia de prueba Oeste').click()
  await page.waitForURL('**/simred/provincias/15')
  await visible(page.getByRole('heading', { level: 1, name: 'Provincia de prueba Oeste' }))
  await visible(page.getByRole('link', { name: 'Municipio de prueba Valle' }))
  assert.equal(await page.getByRole('link', { name: 'Municipio de prueba Estrella' }).count(), 0)
  assert(requested('municipalities', { province_id: '15' }))
  await visible(page.locator('.leaflet-overlay-pane path.leaflet-interactive').first())
  await capture('despues-provincia-1440')
  const memberShape = page.locator('.leaflet-overlay-pane path.leaflet-interactive[fill="#667843"]')
  await memberShape.click({ force: true })
  const legend = page.getByRole('region', { name: 'Leyenda del mapa' })
  await visible(legend.getByText(/Municipio seleccionado.*Álamo/))
  await visible(page.locator('.leaflet-overlay-pane path[fill="#1d9a87"]'))
  await legend.getByRole('button', { name: 'Quitar selección' }).click()
  await memberShape.waitFor({ state: 'visible' })
  assert.equal(await legend.getByText(/Municipio seleccionado/).count(), 0)
  await memberShape.click({ force: true })
  const municipalPopup = page.getByRole('link', { name: 'Ver ficha municipal', exact: true })
  assert.match(await municipalPopup.getAttribute('href'), /provincia=15$/)
  await municipalPopup.click()
  await page.waitForURL('**/simred/municipios/101?provincia=15')
  await visible(page.getByRole('heading', { level: 1, name: 'Municipio de prueba Álamo' }))
  const selector = page.getByRole('combobox', { name: 'Cambiar municipio' })
  await selector.locator('option[value="103"]').waitFor({ state: 'attached' })
  assert.deepEqual(await selector.locator('option').evaluateAll((options) => options.map((option) => option.value)), ['101', '103'])
  const mapNode = await page.getByRole('region', { name: 'Mapa de límites territoriales publicados' }).elementHandle()
  const boundaryRequests = () => fixture.requests.filter((url) => url.pathname.endsWith('/municipality-boundaries')).length
  const provincialCatalogRequests = () => fixture.requests.filter((url) => url.pathname.endsWith('/municipalities') && url.searchParams.get('province_id') === '15').length
  const initialBoundaries = boundaryRequests()
  const initialProvincialCatalog = provincialCatalogRequests()

  let releaseProfile
  const delayedProfile = new Promise((resolve) => { releaseProfile = resolve })
  const profileRequest = '**/api/public/municipalities/103'
  await page.route(profileRequest, async (route) => { await delayedProfile; await route.continue() })
  try {
    await selector.selectOption('103')
    await page.waitForURL('**/simred/municipios/103?provincia=15')
    await visible(page.getByRole('heading', { level: 1, name: 'Ficha municipal' }))
    assert.equal(await page.getByText('Autoridad de prueba', { exact: true }).count(), 0)
  } finally {
    releaseProfile()
  }
  await visible(page.getByRole('heading', { level: 1, name: 'Municipio de prueba Valle' }))
  await page.unroute(profileRequest)
  await visible(page.getByText('N/D', { exact: true }).first())
  await visible(page.getByText('Autoridad de prueba de Valle', { exact: true }))
  assert.equal(await page.getByText('Autoridad de prueba', { exact: true }).count(), 0)
  assert(requested('municipalities/103/terms/5/authorities'))
  assert.equal(await page.evaluate((node) => node === document.querySelector('[aria-label="Mapa de límites territoriales publicados"]'), mapNode), true)
  assert.equal(await page.evaluate((node) => node === document.querySelector('[aria-label="Navegación del observatorio"]'), sidebarNode), true)
  assert.equal(boundaryRequests(), initialBoundaries)
  assert.equal(provincialCatalogRequests(), initialProvincialCatalog)
  await page.goBack()
  await visible(page.getByRole('heading', { level: 1, name: 'Municipio de prueba Álamo' }))
  assert(page.url().endsWith('/101?provincia=15'))
  await page.goForward()
  await visible(page.getByRole('heading', { level: 1, name: 'Municipio de prueba Valle' }))
  assert.equal(await page.evaluate(() => performance.timeOrigin), initialDocument)
  assert.equal(documentRequests, 0)
  page.off('request', countDocuments)

  await go('/simred?vista=regiones')
  await visible(page.locator('.leaflet-overlay-pane path').first())
  await page.locator('.leaflet-overlay-pane path').first().click({ force: true })
  await page.waitForURL('**/simred/regiones/7')
  await visible(page.getByRole('link', { name: 'Municipio de prueba Estrella' }))
  assert.equal(await page.getByRole('link', { name: 'Municipio de prueba Valle' }).count(), 0)
  assert(requested('municipalities', { region_id: '7' }))
  await visible(page.getByText(/10[\s.,]*000[\s.,]*000/).first())
  assert.equal(await page.getByText(/20[\s.,]*000[\s.,]*000/).count(), 0)
  await capture('despues-region-1440')
  await page.getByRole('combobox', { name: /institución/i }).first().selectOption('20')
  await page.waitForFunction(() => Array.from(new URLSearchParams(location.search).values()).includes('20'))
  await visible(page.getByText(/no (hay|se encontraron).*(proyectos|registros|datos)/i).first())
  assert(requested('investment/dashboard', { region_id: '7', institution_id: '20' }))
  await page.getByRole('link', { name: 'Municipio de prueba Álamo', exact: true }).click()
  await page.waitForURL('**/simred/municipios/101?region=7')
  await selector.locator('option[value="102"]').waitFor({ state: 'attached' })
  assert.equal(await selector.locator('option[value="103"]').count(), 0)

  const municipality = await go('/simred/municipios/101?provincia=16')
  assert((await municipality.text()).includes('Municipio de prueba Álamo'))
  await visible(page.getByRole('heading', { level: 1, name: 'Municipio de prueba Álamo' }))
  await visible(page.getByRole('region', { name: 'Leyenda del mapa' }).getByText(/Municipio seleccionado.*Álamo/))
  await visible(page.locator('.leaflet-overlay-pane path[fill="#1d9a87"]'))
  await capture('despues-seleccion-mapa-1440', page.getByRole('region', { name: 'Cartografía territorial', exact: true }))
  await visible(page.getByRole('link', { name: 'Provincia de prueba Oeste', exact: true }))
  const mapAndSelector = page.getByRole('region', { name: 'Mapa y selector municipal' })
  await visible(page.locator('dl[aria-label="Ubicación y código oficial"]').getByRole('link', { name: 'Región de prueba Norte', exact: true }))
  await selector.locator('option[value="102"]').waitFor({ state: 'attached' })
  assert.equal(await selector.locator('option[value="103"]').count(), 0)
  assert(!fixture.requests.some((url) => url.pathname.endsWith('/investment/dashboard') && url.searchParams.has('municipality_id') && (url.searchParams.has('province_id') || url.searchParams.has('region_id'))))
  await visible(page.getByText('Proyecto de prueba compartido', { exact: false }).first())
  assert(requested('investment/dashboard', { municipality_id: '101' }))
  await page.evaluate(() => window.scrollTo(0, 0))
  const mapColumn = await mapAndSelector.boundingBox()
  const government = page.getByRole('region', { name: 'Autoridades municipales' })
  await visible(government)
  const authorityColumn = await government.boundingBox()
  assert(mapColumn && authorityColumn && authorityColumn.x > mapColumn.x && Math.abs(authorityColumn.y - mapColumn.y) < 8)
  await capture('despues-municipio-1440')
  const profileSections = page.getByRole('navigation', { name: 'Secciones de la ficha municipal' })
  await visible(profileSections.getByRole('link', { name: 'Ver documentos' }))
  assert.match(await profileSections.getByRole('link', { name: 'Ver documentos' }).getAttribute('href'), /#municipal-poas$/)
  await profileSections.getByRole('link', { name: 'Ver autoridades municipales' }).click()
  await visible(page.getByRole('heading', { name: 'Alcaldía' }))
  await visible(page.getByRole('heading', { name: 'Concejo municipal' }))
  await visible(page.getByText('Autoridad de prueba', { exact: true }))
  await visible(page.getByText('Concejal de prueba de Álamo', { exact: true }))
  assert.equal(await page.getByText('Autoridad de prueba de Valle', { exact: true }).count(), 0)
  await capture('despues-autoridades-1440')
  await page.getByText('2027 · POA de prueba', { exact: true }).click()
  const version = page.getByRole('combobox', { name: 'Versión del POA' })
  await visible(version)
  const reformulated = page.getByRole('link', { name: 'Reformulación de prueba', exact: true })
  await visible(reformulated)
  assert.match(await reformulated.getAttribute('href'), /\/poas\/2\/versions\/7\/documents\/17\/file$/)
  await version.selectOption('6')
  await visible(page.getByRole('link', { name: 'Documento inicial de prueba', exact: true }))
  assert(requested('municipalities/101/terms/4/authorities'))
  assert(requested('municipalities/101/poas/2/versions/6/documents'))
  const projectDocument = await page.evaluate(() => performance.timeOrigin)
  await page.getByRole('link', { name: 'Proyecto de prueba compartido', exact: true }).click()
  await page.waitForURL('**/simred/proyectos/39')
  await visible(page.getByRole('heading', { level: 1, name: 'Proyecto de prueba compartido' }))
  assert.equal(await page.evaluate(() => performance.timeOrigin), projectDocument)

  await go('/simred/municipios/102')
  await visible(page.getByText('Aún no hay autoridades publicadas para este municipio.', { exact: true }))

  await go('/simred/cartografia')
  await visible(page.getByRole('heading', { level: 1, name: 'Capas cartográficas' }))
  await visible(page.getByText('Capa temática de prueba', { exact: true }))
  const thematic = page.getByRole('region', { name: 'Mapa interactivo de las capas publicadas de La Paz' })
  await visible(thematic)
  assert.equal((await thematic.boundingBox())?.height, 750)
  await page.getByRole('checkbox', { name: 'Capa temática de prueba' }).check()
  const thematicLegend = page.getByRole('region', { name: 'Leyenda de capas visibles' })
  await thematicLegend.getByRole('button', { name: 'Encuadrar Capa temática de prueba' }).click()
  await page.waitForFunction(() => Array.from(document.querySelectorAll('button[aria-label]')).some((element) => element.getAttribute('aria-label') === 'Localizar Capa temática de prueba' && !element.disabled))

  fixture.failed.add('municipality-boundaries')
  await go('/simred?vista=municipios')
  await visible(page.getByText('No se pudieron cargar todos los límites.', { exact: false }))
  await visible(page.getByRole('link', { name: 'Municipio de prueba Estrella' }))
  fixture.failed.delete('municipality-boundaries')
  await page.getByRole('button', { name: 'Reintentar mapa' }).click()
  await visible(page.getByText('La cobertura cartográfica es parcial.', { exact: false }))

  await page.setViewportSize({ width: 390, height: 920 })
  await go('/simred/cartografia')
  await visible(thematic)
  assert.equal((await thematic.boundingBox())?.height, 595)
  await page.getByRole('button', { name: 'Capas', exact: true }).click()
  await visible(page.getByRole('checkbox', { name: 'Capa temática de prueba' }))
  await noHorizontalOverflow()

  await go('/simred/municipios/101')
  const mobileMap = await mapAndSelector.boundingBox()
  const mobileAuthority = await page.getByRole('region', { name: 'Autoridades municipales' }).boundingBox()
  assert(mobileMap && mobileAuthority && mobileAuthority.y > mobileMap.y + mobileMap.height - 1)
  await noHorizontalOverflow()
  await capture('despues-municipio-390')
  await page.getByRole('region', { name: 'Autoridades municipales' }).evaluate((section) => section.scrollIntoView({ block: 'center' }))
  await capture('despues-autoridades-390')
  await page.evaluate(() => window.scrollTo(0, 0))
  const mobileNavigation = page.getByRole('button', { name: 'Menú del observatorio' })
  await mobileNavigation.click()
  await visible(sidebar.getByRole('link', { name: 'Metodología' }))
  const methodologyDocument = await page.evaluate(() => performance.timeOrigin)
  await sidebar.getByRole('link', { name: 'Metodología' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.id === 'metodologia')
  await visible(page.getByRole('heading', { name: 'Metodología y fuentes' }))
  assert.equal(await page.evaluate(() => performance.timeOrigin), methodologyDocument)

  const missing = await page.goto(origin + '/simred/municipios/9999')
  assert.equal(missing?.status(), 404)
  await visible(page.getByText('Territorio no encontrado'))
  assert.deepEqual(errors, [])
  console.log('Navegación y Leaflet persistentes, POA, inversión deduplicada, errores previstos y consola verificados')
} finally {
  await browser.close()
  await new Promise((resolve, reject) => fixture.server.close((error) => error ? reject(error) : resolve()))
}
