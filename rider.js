// FATAFAT Rider Dashboard Logic

let riderProfile = null;
let riderOrders = [];
let riderMap = null;
let riderMarkers = [];
let riderRouteLine = null;
let riderDirectionsRenderer = null;
let selectedOrderIdOnMap = null;

function initRiderMap() {
  const mapEl = document.getElementById('rider-map');
  if (!mapEl || !window.google || !window.google.maps) return;
  if (!riderMap) {
    riderMap = new google.maps.Map(mapEl, {
      center: { lat: 27.7000, lng: 85.3240 },
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false
    });
    riderDirectionsRenderer = new google.maps.DirectionsRenderer({
      suppressMarkers: true,
      polylineOptions: { strokeColor: '#2E7D32', strokeWeight: 5 }
    });
    riderDirectionsRenderer.setMap(riderMap);
  }
  renderOrdersOnMap();
}

window.initMap = initRiderMap;
window.gm_authFailure = function () {
  const mapEl = document.getElementById('rider-map');
  if (mapEl) {
    mapEl.innerHTML =
      '<div class="p-4 text-center text-xs text-red-700">Google Maps could not authenticate this API key for this domain. Use "Open in Google Maps" above for turn-by-turn navigation.</div>';
  }
};

function clearRiderMapOverlays() {
  riderMarkers.forEach((m) => m.setMap(null));
  riderMarkers = [];
  if (riderRouteLine) {
    riderRouteLine.setMap(null);
    riderRouteLine = null;
  }
  if (riderDirectionsRenderer) {
    riderDirectionsRenderer.setDirections({ routes: [] });
  }
}

function getZoneFallbackCoords(zoneName) {
  const z = (zoneName || '').toLowerCase();
  if (z.includes('lalitpur') || z.includes('patan')) return { lat: 27.6644, lng: 85.3188 };
  if (z.includes('bhaktapur')) return { lat: 27.6710, lng: 85.4298 };
  return { lat: 27.7172, lng: 85.3240 };
}

function resolveDropoffLatLng(order) {
  return new Promise((resolve) => {
    if (order.deliveryLat != null && order.deliveryLng != null) {
      resolve({ lat: Number(order.deliveryLat), lng: Number(order.deliveryLng) });
      return;
    }
    if (window.google && window.google.maps && window.google.maps.Geocoder) {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ address: `${order.address}, ${order.zoneName || 'Kathmandu'}, Nepal` }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          const loc = results[0].geometry.location;
          resolve({ lat: loc.lat(), lng: loc.lng() });
        } else {
          resolve(getZoneFallbackCoords(order.zoneName));
        }
      });
      return;
    }
    resolve(getZoneFallbackCoords(order.zoneName));
  });
}

async function focusOrderOnMap(orderId) {
  selectedOrderIdOnMap = orderId;
  const order = riderOrders.find((o) => o.id === orderId) || riderOrders[0];
  if (!order) return;

  const pickup = { lat: Number(order.shopLat || 27.6889), lng: Number(order.shopLng || 85.3356) };
  const dropoff = await resolveDropoffLatLng(order);

  const gmapsLink = document.getElementById('rider-gmaps-link');
  const infoEl = document.getElementById('rider-map-info');
  if (gmapsLink) {
    gmapsLink.href = `https://www.google.com/maps/dir/?api=1&origin=${pickup.lat},${pickup.lng}&destination=${encodeURIComponent(order.address + ', Nepal')}`;
  }
  if (infoEl) {
    infoEl.textContent = `${order.orderCode}: Pickup at ${order.shopName} → Drop-off at ${order.address}`;
  }

  if (!riderMap || !window.google || !window.google.maps) return;

  clearRiderMapOverlays();
  const pickupMarker = new google.maps.Marker({
    position: pickup,
    map: riderMap,
    title: `Pickup: ${order.shopName}`,
    label: { text: 'P', color: '#FFFFFF', fontWeight: 'bold' }
  });
  const dropMarker = new google.maps.Marker({
    position: dropoff,
    map: riderMap,
    title: `Drop-off: ${order.customerName}`,
    label: { text: 'D', color: '#FFFFFF', fontWeight: 'bold' }
  });
  riderMarkers.push(pickupMarker, dropMarker);

  const bounds = new google.maps.LatLngBounds();
  bounds.extend(pickup);
  bounds.extend(dropoff);
  riderMap.fitBounds(bounds, 60);

  if (window.google.maps.DirectionsService && riderDirectionsRenderer) {
    const svc = new google.maps.DirectionsService();
    svc.route(
      {
        origin: pickup,
        destination: dropoff,
        travelMode: google.maps.TravelMode.DRIVING
      },
      (result, status) => {
        if (status === 'OK' && result) {
          riderDirectionsRenderer.setDirections(result);
          const leg = result.routes[0]?.legs[0];
          if (leg && infoEl) {
            infoEl.textContent = `${order.orderCode}: ${order.shopName} → ${order.address} (${leg.distance?.text || ''}, ~${leg.duration?.text || ''})`;
          }
        } else {
          riderRouteLine = new google.maps.Polyline({
            path: [pickup, dropoff],
            geodesic: true,
            strokeColor: '#2E7D32',
            strokeOpacity: 0.85,
            strokeWeight: 4,
            map: riderMap
          });
        }
      }
    );
  }
}

function renderOrdersOnMap() {
  if (!riderOrders.length) return;
  const target =
    riderOrders.find((o) => o.id === selectedOrderIdOnMap) ||
    riderOrders.find((o) => o.status !== 'Delivered' && o.status !== 'Cancelled') ||
    riderOrders[0];
  if (target) {
    focusOrderOnMap(target.id);
  }
}

function formatNPR(amount) {
  return `NPR ${Math.round(amount).toLocaleString()}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function riderApi(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className =
    'bg-[#14381E] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 pointer-events-auto';
  toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#81C784]"></span><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

function fillRiderDemo(phone) {
  document.getElementById('rider-phone').value = phone;
  document.getElementById('rider-passcode').value = 'rider123';
}

function setRiderView(authenticated) {
  document.getElementById('rider-login-view').classList.toggle('hidden', authenticated);
  document.getElementById('rider-dashboard-view').classList.toggle('hidden', !authenticated);
}

async function loadRiderState() {
  try {
    const data = await riderApi('/api/rider/me');
    if (!data.authenticated) {
      setRiderView(false);
      return;
    }
    setRiderView(true);
    riderProfile = data.rider;
    riderOrders = data.orders || [];

    document.getElementById('rider-header-name').textContent = riderProfile.name;
    document.getElementById('rider-header-meta').textContent =
      `${riderProfile.vehicle} • Zone: ${riderProfile.zoneName || 'All Zones'}`;
    document.getElementById('rider-available-toggle').checked = Boolean(riderProfile.isAvailable);

    const stats = data.stats || {};
    document.getElementById('rider-stat-assigned').textContent = stats.assignedCount ?? riderOrders.length;
    document.getElementById('rider-stat-active').textContent = stats.activeCount ?? 0;
    document.getElementById('rider-stat-delivered').textContent = stats.deliveredCount ?? 0;
    document.getElementById('rider-stat-cod').textContent = formatNPR(stats.codCollectedNPR ?? 0);

    renderRiderOrders();
    initRiderMap();
  } catch (err) {
    showToast(err.message);
  }
}

async function handleRiderLogin(e) {
  e.preventDefault();
  const phone = document.getElementById('rider-phone').value.trim();
  const passcode = document.getElementById('rider-passcode').value;
  try {
    await riderApi('/api/rider/login', {
      method: 'POST',
      body: JSON.stringify({ phone, passcode })
    });
    await loadRiderState();
    showToast('Signed in to Rider Portal');
  } catch (err) {
    showToast(err.message);
  }
}

async function handleRiderLogout() {
  await riderApi('/api/rider/logout', { method: 'POST' });
  setRiderView(false);
  showToast('Signed out');
}

async function toggleRiderAvailability(isAvailable) {
  try {
    await riderApi('/api/rider/availability', {
      method: 'PUT',
      body: JSON.stringify({ isAvailable })
    });
    showToast(isAvailable ? 'Marked On Duty' : 'Marked Off Duty');
  } catch (err) {
    showToast(err.message);
  }
}

const RIDER_STATUSES = [
  'Confirmed - Preparing Fresh Basket',
  'Ready for Rider Pickup',
  'Picked Up by Rider',
  'Out for Delivery',
  'Delivered'
];

function renderRiderOrders() {
  const container = document.getElementById('rider-orders-list');
  if (riderOrders.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl p-10 text-center border border-gray-200">
        <p class="text-sm font-bold text-gray-800">No deliveries assigned yet</p>
        <p class="text-xs text-gray-500 mt-1">New customer orders in your zone will appear here automatically.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = riderOrders
    .map((order) => {
      const statuses = Array.from(new Set([...RIDER_STATUSES, order.status]));
      const expectedCod = order.codExpectedNPR || 0;
      return `
        <article class="bg-white rounded-2xl border border-gray-200/80 p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-base font-extrabold text-[#14381E]">${escapeHtml(order.orderCode)}</span>
              <span class="ml-2 text-xs font-semibold text-gray-500">${escapeHtml(order.deliverySlot)}</span>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" onclick="focusOrderOnMap(${order.id}); document.getElementById('rider-map').scrollIntoView({ behavior: 'smooth', block: 'center' });"
                class="text-[11px] font-bold bg-[#EAF4EC] hover:bg-[#2E7D32] text-[#14381E] hover:text-white px-2.5 py-1 rounded-full transition">
                Show Route on Map
              </button>
              <span class="text-[11px] font-bold px-3 py-1 rounded-full ${order.status === 'Delivered' ? 'bg-[#EAF4EC] text-[#2E7D32]' : 'bg-amber-100 text-amber-800'}">
                ${escapeHtml(order.status)}
              </span>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div class="bg-[#F6F7F6] rounded-xl p-3.5 space-y-1">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-[#2E7D32]">Pickup Shop</p>
              <p class="font-bold text-gray-900">${escapeHtml(order.shopName)}</p>
              <p class="text-gray-600">${escapeHtml(order.shopAddress)}</p>
              ${order.shopPhone ? `<p class="text-gray-500">Tel: ${escapeHtml(order.shopPhone)}</p>` : ''}
            </div>

            <div class="bg-[#EAF4EC]/60 rounded-xl p-3.5 space-y-1">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-[#14381E]">Drop-off Customer</p>
              <p class="font-bold text-gray-900">${escapeHtml(order.customerName)}</p>
              <p class="text-gray-700">${escapeHtml(order.address)} (${escapeHtml(order.zoneName)})</p>
              <p class="text-gray-600">Payment: <strong>${escapeHtml(order.paymentMethod)}</strong> &bull; Total: <strong>${formatNPR(order.totalNPR)}</strong></p>
            </div>
          </div>

          <div class="text-xs text-gray-600 border-t border-gray-100 pt-2.5">
            <strong>Items:</strong> ${order.items.map((i) => `${i.qty}x ${escapeHtml(i.name)}`).join(', ')}
          </div>

          <form onsubmit="saveRiderDeliveryUpdate(event, ${order.id})" class="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end border-t border-gray-100 pt-3">
            <div>
              <label class="block text-[11px] font-bold text-gray-700 mb-1">Delivery Status</label>
              <select id="rider-status-${order.id}" class="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-xs font-semibold">
                ${statuses
                  .map((s) => `<option value="${escapeHtml(s)}" ${order.status === s ? 'selected' : ''}>${escapeHtml(s)}</option>`)
                  .join('')}
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-gray-700 mb-1">COD Collected (Expected ${formatNPR(expectedCod)})</label>
              <input id="rider-cod-${order.id}" type="number" min="0" value="${order.codCollectedNPR || expectedCod}"
                class="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-xs font-bold" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-gray-700 mb-1">Delivery Note</label>
              <input id="rider-note-${order.id}" type="text" value="${escapeHtml(order.deliveryNote || '')}" placeholder="Left at gate / paid cash"
                class="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-xs" />
            </div>
            <button type="submit"
              class="bg-[#2E7D32] hover:bg-[#236327] text-white text-xs font-bold uppercase tracking-wider py-2.5 px-4 rounded-lg transition">
              Record Update
            </button>
          </form>
        </article>
      `;
    })
    .join('');
}

async function saveRiderDeliveryUpdate(e, orderId) {
  e.preventDefault();
  const status = document.getElementById(`rider-status-${orderId}`).value;
  const codCollectedNPR = Number(document.getElementById(`rider-cod-${orderId}`).value || 0);
  const deliveryNote = document.getElementById(`rider-note-${orderId}`).value.trim();

  try {
    await riderApi(`/api/rider/orders/${orderId}`, {
      method: 'PUT',
      body: JSON.stringify({ status, codCollectedNPR, deliveryNote })
    });
    showToast('Delivery & COD recorded');
    await loadRiderState();
  } catch (err) {
    showToast(err.message);
  }
}

window.addEventListener('DOMContentLoaded', loadRiderState);
