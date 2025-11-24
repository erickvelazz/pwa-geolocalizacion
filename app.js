const $ = (id) => document.getElementById(id)
const opts = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
let watchId = null
let lastPosition = null

function formatTs(d) { return new Date(d).toLocaleString() }

function updateSecureBadge() {
  const secure = window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  const badge = $('secureBadge')
  badge.textContent = secure ? 'Contexto: seguro' : 'Contexto: no seguro'
  badge.className = 'badge ' + (secure ? 'status-ok' : 'status-warn')
}

function updatePermissionStatusText(text) { $('permStatus').textContent = text }

function updatePermissionStatus() {
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'geolocation' }).then((status) => {
      updatePermissionStatusText(status.state)
      status.onchange = () => updatePermissionStatusText(status.state)
    }).catch(() => updatePermissionStatusText('desconocido'))
  } else {
    updatePermissionStatusText('desconocido')
  }
}

function setMessage(text, kind) {
  const el = $('msg')
  el.textContent = text
  el.className = 'value ' + (kind || '')
}

function setTracking(active) { $('trackStatus').textContent = active ? 'Activo' : 'Detenido' }

function updatePosition(pos) {
  lastPosition = pos
  const { latitude, longitude, accuracy } = pos.coords
  $('lat').textContent = String(latitude)
  $('lon').textContent = String(longitude)
  $('acc').textContent = String(accuracy)
  $('ts').textContent = formatTs(pos.timestamp || Date.now())
  const url = `https://www.google.com/maps?q=${latitude},${longitude}`
  const link = $('mapsLink')
  link.href = url
  setMessage('Ubicación actualizada', 'status-ok')
}

function mapError(err) {
  if (!err) return 'Error desconocido'
  if (typeof err.code === 'number') {
    if (err.code === 1) return 'Permiso denegado'
    if (err.code === 2) return 'Ubicación no disponible'
    if (err.code === 3) return 'Tiempo de espera excedido'
  }
  return String(err.message || 'Error de geolocalización')
}

function onError(err) {
  const msg = mapError(err)
  setMessage(msg, 'status-bad')
  if (err && err.code === 1) updatePermissionStatusText('denegado')
}

function getOnce() {
  if (!('geolocation' in navigator)) { setMessage('Geolocalización no soportada', 'status-bad'); return }
  setMessage('Obteniendo ubicación…', 'status-warn')
  navigator.geolocation.getCurrentPosition(updatePosition, onError, opts)
}

function startWatch() {
  if (!('geolocation' in navigator)) { setMessage('Geolocalización no soportada', 'status-bad'); return }
  if (watchId !== null) { setMessage('Seguimiento ya activo', 'status-warn'); return }
  setMessage('Iniciando seguimiento…', 'status-warn')
  watchId = navigator.geolocation.watchPosition((pos) => { updatePosition(pos) }, (err) => { onError(err) }, opts)
  setTracking(true)
}

function stopWatch() {
  if (watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; setTracking(false); setMessage('Seguimiento detenido', 'status-warn') }
}

function registerSW() {
  const allowed = ('serviceWorker' in navigator) && (window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  if (!allowed) return
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}

function init() {
  updateSecureBadge()
  updatePermissionStatus()
  registerSW()
  $('btnGet').addEventListener('click', () => { getOnce(); startWatch() })
  $('btnStop').addEventListener('click', () => { stopWatch() })
}

document.addEventListener('DOMContentLoaded', init)