// FATAFAT Operations Admin Dashboard Logic

let adminProducts = [];
let adminOrders = [];
let adminShops = [];
let adminRiders = [];
let adminZones = [];
let adminFinancials = [];
let adminSettlements = [];
let adminTickets = [];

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

async function adminApi(url, options = {}) {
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
    'bg-[#14381E] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-fade-up pointer-events-auto';
  toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#81C784]"></span><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 2600);
}

// ---------------------------------------------------------
// AUTHENTICATION
// ---------------------------------------------------------
function setAuthenticatedView(authenticated) {
  document.getElementById('admin-login-view').classList.toggle('hidden', authenticated);
  document.getElementById('admin-dashboard-view').classList.toggle('hidden', !authenticated);
}

async function checkAdminSession() {
  try {
    const data = await adminApi('/api/admin/me');
    if (data.authenticated) {
      setAuthenticatedView(true);
      await loadAdminOverview();
    } else {
      setAuthenticatedView(false);
    }
  } catch (err) {
    setAuthenticatedView(false);
    showToast(err.message);
  }
}

async function handleAdminLogin(e) {
  e.preventDefault();
  const passcode = document.getElementById('admin-passcode').value;
  try {
    await adminApi('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode })
    });
    e.target.reset();
    setAuthenticatedView(true);
    await loadAdminOverview();
    showToast('Signed in to FATAFAT Operations');
  } catch (err) {
    showToast(err.message);
  }
}

async function handleAdminLogout() {
  try {
    await adminApi('/api/admin/logout', { method: 'POST' });
    setAuthenticatedView(false);
    showToast('Signed out of Admin');
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// OVERVIEW & TABS
// ---------------------------------------------------------
async function loadAdminOverview() {
  try {
    const data = await adminApi('/api/admin/overview');
    adminProducts = data.products || [];
    adminOrders = data.orders || [];
    adminShops = data.shops || [];
    adminRiders = data.riders || [];
    adminZones = data.zones || [];
    adminFinancials = data.financials || [];
    adminSettlements = data.settlements || [];
    adminTickets = data.tickets || [];
    const stats = data.stats || {};

    document.getElementById('stat-products').textContent = stats.totalProducts ?? adminProducts.length;
    document.getElementById('stat-shops').textContent = stats.totalShops ?? adminShops.length;
    document.getElementById('stat-riders').textContent = stats.totalRiders ?? adminRiders.length;
    document.getElementById('stat-orders').textContent = stats.totalOrders ?? adminOrders.length;
    document.getElementById('stat-support').textContent = stats.openTickets ?? 0;
    document.getElementById('stat-revenue').textContent = formatNPR(stats.revenueNPR ?? 0);

    populateRiderZoneDropdown();
    renderAdminProducts();
    renderAdminShops();
    renderAdminOrders();
    renderAdminRiders();
    renderAdminZones();
    renderAdminSettlements();
    renderAdminSupport();
  } catch (err) {
    if (err.message.includes('Admin sign-in required')) {
      setAuthenticatedView(false);
    }
    showToast(err.message);
  }
}

function switchAdminTab(tab) {
  const map = {
    products: ['admin-products-tab', 'tab-products-btn'],
    shops: ['admin-shops-tab', 'tab-shops-btn'],
    orders: ['admin-orders-tab', 'tab-orders-btn'],
    riders: ['admin-riders-tab', 'tab-riders-btn'],
    zones: ['admin-zones-tab', 'tab-zones-btn'],
    settlements: ['admin-settlements-tab', 'tab-settlements-btn'],
    support: ['admin-support-tab', 'tab-support-btn']
  };
  const activeCls = 'px-3.5 py-2 text-xs font-bold rounded-lg bg-[#14381E] text-white transition';
  const inactiveCls = 'px-3.5 py-2 text-xs font-bold rounded-lg text-gray-600 hover:text-[#14381E] transition';

  Object.entries(map).forEach(([key, [secId, btnId]]) => {
    const active = key === tab;
    document.getElementById(secId).classList.toggle('hidden', !active);
    document.getElementById(btnId).className = active ? activeCls : inactiveCls;
  });
}

// ---------------------------------------------------------
// 1. PRODUCTS, PICS & DISCOUNTS
// ---------------------------------------------------------
function computeDiscountPct(price, originalPrice) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round((1 - price / originalPrice) * 100);
}

function renderAdminProducts() {
  const container = document.getElementById('admin-products-list');
  const q = document.getElementById('admin-search').value.trim().toLowerCase();
  const cat = document.getElementById('admin-category-filter').value;
  const special = document.getElementById('admin-special-filter').value;

  const filtered = adminProducts.filter((p) => {
    const matchesQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.shopName || '').toLowerCase().includes(q);
    const matchesCat = cat === 'ALL' || p.category === cat;
    const matchesSpecial =
      special === 'ALL' ||
      (special === 'OFFERS' && p.isOffer) ||
      (special === 'NEW' && p.isNew);
    return matchesQ && matchesCat && matchesSpecial;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl p-10 text-center border border-gray-200">
        <p class="text-sm font-bold text-gray-800">No products match this filter</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((p) => {
      const pct = computeDiscountPct(p.priceNPR, p.originalPriceNPR);
      return `
        <article class="bg-white rounded-2xl border border-gray-200/80 shadow-card p-4 flex flex-col justify-between gap-4">
          <div class="flex gap-3.5 items-start">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}"
              onerror="this.src='https://placehold.co/150x150/EAF4EC/2E7D32?text=No+Pic'"
              class="w-20 h-20 rounded-xl object-cover bg-[#F6F7F6] border border-gray-100 shrink-0" />
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[10px] font-bold uppercase tracking-wider text-[#2E7D32] bg-[#EAF4EC] px-2 py-0.5 rounded-full">
                  ${escapeHtml(p.category)}
                </span>
                ${
                  p.isOffer
                    ? `<span class="text-[10px] font-extrabold uppercase tracking-wider text-white bg-amber-500 px-2 py-0.5 rounded-full">${escapeHtml(p.offerLabel || `${pct}% OFF`)}</span>`
                    : ''
                }
                ${
                  p.isNew
                    ? `<span class="text-[10px] font-bold uppercase tracking-wider text-[#14381E] bg-[#EAF4EC] px-2 py-0.5 rounded-full">NEW</span>`
                    : ''
                }
              </div>
              <h3 class="text-sm font-bold text-[#1A1A1A] leading-snug">${escapeHtml(p.name)}</h3>
              <p class="text-[11px] text-gray-500">${escapeHtml(p.shopName || 'Fresh Mart Central')} &bull; Stock: <strong>${p.stockQty ?? 25}</strong></p>
              <div class="flex items-baseline gap-2">
                <span class="text-base font-extrabold text-[#14381E]">${formatNPR(p.priceNPR)}</span>
                ${
                  p.isOffer && p.originalPriceNPR
                    ? `<span class="text-xs text-gray-400 line-through">${formatNPR(p.originalPriceNPR)}</span>`
                    : ''
                }
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-2 border-t border-gray-100">
            <button onclick="openProductModal(${p.id})"
              class="flex-1 bg-[#EAF4EC] hover:bg-[#2E7D32] text-[#14381E] hover:text-white text-xs font-bold py-2 px-3 rounded-lg transition">
              Edit Pic / Price / Discount
            </button>
            <button onclick="deleteProduct(${p.id})" aria-label="Delete product"
              class="px-3 py-2 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold transition">
              Delete
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

function toggleOfferFields() {
  const isOffer = document.getElementById('edit-is-offer').checked;
  const origInput = document.getElementById('edit-original-price');
  const pctInput = document.getElementById('edit-discount-pct');
  const labelInput = document.getElementById('edit-offer-label');

  origInput.disabled = !isOffer;
  pctInput.disabled = !isOffer;
  labelInput.disabled = !isOffer;

  ['offer-original-wrap', 'offer-percent-wrap', 'offer-label-wrap'].forEach((id) => {
    document.getElementById(id).classList.toggle('opacity-45', !isOffer);
  });

  if (isOffer) {
    const price = Number(document.getElementById('edit-price').value || 0);
    if (!origInput.value && price > 0) {
      origInput.value = Math.round(price * 1.15);
    }
    recalcFromPrice();
  }
}

function recalcFromPrice() {
  const isOffer = document.getElementById('edit-is-offer').checked;
  if (!isOffer) return;

  const price = Number(document.getElementById('edit-price').value || 0);
  const orig = Number(document.getElementById('edit-original-price').value || 0);
  const pctInput = document.getElementById('edit-discount-pct');
  const labelInput = document.getElementById('edit-offer-label');

  if (orig > price && price > 0) {
    const pct = Math.round((1 - price / orig) * 100);
    pctInput.value = pct;
    labelInput.value = `${pct}% OFF`;
  } else {
    pctInput.value = 0;
  }
}

function recalcFromDiscountPct() {
  const isOffer = document.getElementById('edit-is-offer').checked;
  if (!isOffer) return;

  const pct = Math.max(0, Math.min(95, Number(document.getElementById('edit-discount-pct').value || 0)));
  const origInput = document.getElementById('edit-original-price');
  const priceInput = document.getElementById('edit-price');
  const labelInput = document.getElementById('edit-offer-label');

  let orig = Number(origInput.value || 0);
  if (orig <= 0) {
    orig = Number(priceInput.value || 100);
    origInput.value = orig;
  }
  const discounted = Math.max(1, Math.round(orig * (1 - pct / 100)));
  priceInput.value = discounted;
  labelInput.value = pct > 0 ? `${pct}% OFF` : '';
}

function updateImagePreview(url) {
  document.getElementById('edit-image-preview').src =
    url || 'https://placehold.co/200x200/EAF4EC/2E7D32?text=Preview';
}

function openProductModal(productId = null) {
  const modal = document.getElementById('product-editor-modal');
  const titleEl = document.getElementById('editor-modal-title');
  const product = productId ? adminProducts.find((p) => p.id === productId) : null;

  const shopSelect = document.getElementById('edit-shop');
  shopSelect.innerHTML = adminShops
    .map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
    .join('');

  document.getElementById('upload-status-text').textContent = 'PNG, JPG, WEBP or GIF (max 5 MB)';
  document.getElementById('edit-image-file').value = '';

  if (product) {
    titleEl.textContent = `Edit: ${product.name}`;
    document.getElementById('edit-id').value = product.id;
    document.getElementById('edit-name').value = product.name;
    document.getElementById('edit-category').value = product.category;
    document.getElementById('edit-shop').value = product.shopId || 1;
    document.getElementById('edit-image').value = product.image;
    updateImagePreview(product.image);
    document.getElementById('edit-price').value = product.priceNPR;
    document.getElementById('edit-stock').value = product.stockQty ?? 25;
    document.getElementById('edit-is-offer').checked = Boolean(product.isOffer);
    document.getElementById('edit-original-price').value = product.originalPriceNPR || '';
    document.getElementById('edit-offer-label').value = product.offerLabel || '';
    document.getElementById('edit-discount-pct').value = product.isOffer
      ? computeDiscountPct(product.priceNPR, product.originalPriceNPR)
      : '';
    document.getElementById('edit-badge').value = product.badge || '';
    document.getElementById('edit-origin').value = product.origin || '';
    document.getElementById('edit-is-new').checked = Boolean(product.isNew);
    document.getElementById('edit-description').value = product.description || '';
  } else {
    titleEl.textContent = 'Add New Product';
    document.getElementById('product-editor-form').reset();
    document.getElementById('edit-id').value = '';
    const placeholder = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80';
    document.getElementById('edit-image').value = placeholder;
    updateImagePreview(placeholder);
    document.getElementById('edit-price').value = 250;
    document.getElementById('edit-stock').value = 25;
    document.getElementById('edit-is-offer').checked = false;
    document.getElementById('edit-is-new').checked = true;
  }

  toggleOfferFields();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeProductModal() {
  const modal = document.getElementById('product-editor-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('Image must be 5 MB or smaller');
    return;
  }

  const statusEl = document.getElementById('upload-status-text');
  statusEl.textContent = 'Uploading image...';

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const res = await adminApi('/api/admin/upload-image', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
      });
      document.getElementById('edit-image').value = res.url;
      updateImagePreview(res.url);
      statusEl.textContent = `Uploaded: ${res.url}`;
      showToast('Product image uploaded');
    } catch (err) {
      statusEl.textContent = err.message;
      showToast(err.message);
    }
  };
  reader.readAsDataURL(file);
}

async function saveProductForm(e) {
  e.preventDefault();
  const id = document.getElementById('edit-id').value;
  const isOffer = document.getElementById('edit-is-offer').checked;
  const saveBtn = document.getElementById('editor-save-btn');

  const payload = {
    shopId: Number(document.getElementById('edit-shop').value || 1),
    name: document.getElementById('edit-name').value.trim(),
    category: document.getElementById('edit-category').value,
    image: document.getElementById('edit-image').value.trim(),
    priceNPR: Number(document.getElementById('edit-price').value),
    stockQty: Number(document.getElementById('edit-stock').value || 0),
    isOffer,
    originalPriceNPR: isOffer ? Number(document.getElementById('edit-original-price').value || 0) : null,
    offerLabel: isOffer ? document.getElementById('edit-offer-label').value.trim() : null,
    badge: document.getElementById('edit-badge').value || null,
    origin: document.getElementById('edit-origin').value.trim(),
    isNew: document.getElementById('edit-is-new').checked,
    description: document.getElementById('edit-description').value.trim()
  };

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';
  try {
    if (id) {
      await adminApi(`/api/admin/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      showToast('Product updated');
    } else {
      await adminApi('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('New product added');
    }
    closeProductModal();
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Product';
  }
}

async function deleteProduct(productId) {
  const product = adminProducts.find((p) => p.id === productId);
  if (!product) return;
  if (!window.confirm(`Delete "${product.name}" from FATAFAT?`)) return;

  try {
    await adminApi(`/api/admin/products/${productId}`, { method: 'DELETE' });
    showToast(`Deleted "${product.name}"`);
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// 2. SHOPS MANAGEMENT
// ---------------------------------------------------------
function renderAdminShops() {
  const container = document.getElementById('admin-shops-list');
  container.innerHTML = adminShops
    .map(
      (s) => `
      <div class="bg-white rounded-2xl border border-gray-200/80 shadow-card p-5 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <img src="${escapeHtml(s.logo)}" alt="${escapeHtml(s.name)}"
              onerror="this.src='https://placehold.co/100x100/EAF4EC/2E7D32?text=Shop'"
              class="w-12 h-12 rounded-xl object-cover bg-[#F6F7F6]" />
            <div>
              <h4 class="text-sm font-extrabold text-[#14381E]">${escapeHtml(s.name)}</h4>
              <p class="text-xs text-gray-500">${escapeHtml(s.ownerName)} &bull; ${escapeHtml(s.email)}</p>
              <p class="text-[11px] text-gray-500">${escapeHtml(s.address)}</p>
            </div>
          </div>
          <span class="text-[10px] font-bold px-2.5 py-1 rounded-full ${s.status === 'approved' ? 'bg-[#EAF4EC] text-[#2E7D32]' : 'bg-amber-100 text-amber-800'}">
            ${escapeHtml(s.status)}
          </span>
        </div>

        <div class="grid grid-cols-3 gap-2.5 items-end pt-2 border-t border-gray-100">
          <div>
            <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Commission %</label>
            <input id="shop-comm-${s.id}" type="number" step="0.5" min="0" max="50" value="${s.commissionPct}"
              class="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-bold" />
          </div>
          <div>
            <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Status</label>
            <select id="shop-status-${s.id}" class="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold">
              <option value="approved" ${s.status === 'approved' ? 'selected' : ''}>Approved</option>
              <option value="paused" ${s.status === 'paused' ? 'selected' : ''}>Paused</option>
            </select>
          </div>
          <button onclick="saveAdminShop(${s.id})"
            class="bg-[#14381E] hover:bg-[#2E7D32] text-white text-xs font-bold py-2 px-3 rounded-lg transition">
            Save Shop
          </button>
        </div>
      </div>
    `
    )
    .join('');
}

async function createAdminShop(e) {
  e.preventDefault();
  try {
    await adminApi('/api/admin/shops', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('new-shop-name').value.trim(),
        ownerName: document.getElementById('new-shop-owner').value.trim(),
        email: document.getElementById('new-shop-email').value.trim(),
        address: document.getElementById('new-shop-address').value.trim(),
        commissionPct: Number(document.getElementById('new-shop-commission').value || 10),
        zoneId: adminZones[0] ? adminZones[0].id : 1
      })
    });
    e.target.reset();
    showToast('Partner shop added (default passcode: shop123)');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

async function saveAdminShop(shopId) {
  try {
    await adminApi(`/api/admin/shops/${shopId}`, {
      method: 'PUT',
      body: JSON.stringify({
        commissionPct: Number(document.getElementById(`shop-comm-${shopId}`).value),
        status: document.getElementById(`shop-status-${shopId}`).value
      })
    });
    showToast('Shop settings updated');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// 3. ORDERS & DISPATCH
// ---------------------------------------------------------
const ORDER_STATUSES = [
  'Confirmed - Preparing Fresh Basket',
  'Accepted by Shop',
  'Ready for Rider Pickup',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

function renderAdminOrders() {
  const container = document.getElementById('admin-orders-list');
  if (adminOrders.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-10 text-center border border-gray-200 text-sm text-gray-500">No orders yet.</div>`;
    return;
  }

  container.innerHTML = adminOrders
    .map((order) => {
      const statuses = Array.from(new Set([...ORDER_STATUSES, order.status]));
      return `
        <div class="bg-white rounded-2xl border border-gray-200/80 shadow-card p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span class="text-sm font-extrabold text-[#14381E]">${escapeHtml(order.orderCode)}</span>
              <span class="ml-2 text-xs font-semibold text-[#2E7D32]">${escapeHtml(order.shopName)}</span>
              <p class="text-xs text-gray-500">${escapeHtml(new Date(order.createdAt).toLocaleString())}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select onchange="updateAdminOrder(${order.id}, { riderId: this.value })"
                class="bg-[#F6F7F6] text-gray-800 text-xs font-semibold rounded-lg px-2.5 py-1.5 border border-gray-200">
                <option value="">Unassigned Rider</option>
                ${adminRiders
                  .map(
                    (r) => `<option value="${r.id}" ${Number(order.riderId) === Number(r.id) ? 'selected' : ''}>Rider: ${escapeHtml(r.name)}</option>`
                  )
                  .join('')}
              </select>
              <select onchange="updateAdminOrder(${order.id}, { status: this.value })"
                class="bg-[#EAF4EC] text-[#14381E] text-xs font-bold rounded-lg px-3 py-1.5 border border-[#2E7D32]/20">
                ${statuses
                  .map((st) => `<option value="${escapeHtml(st)}" ${order.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="text-xs text-gray-600 grid grid-cols-1 sm:grid-cols-2 gap-1">
            <p><strong>Customer:</strong> ${escapeHtml(order.customerName)} — ${escapeHtml(order.address)} (${escapeHtml(order.zoneName)})</p>
            <p><strong>Payment:</strong> ${escapeHtml(order.paymentMethod)} &bull; <strong>COD Collected:</strong> ${formatNPR(order.codCollectedNPR || 0)}</p>
          </div>

          <div class="border-t border-gray-100 pt-2 flex justify-between text-xs font-extrabold text-[#14381E]">
            <span>${order.items.map((i) => `${i.qty}x ${escapeHtml(i.name)}`).join(', ')}</span>
            <span class="shrink-0 ml-3">${formatNPR(order.totalNPR)}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

async function updateAdminOrder(orderId, patch) {
  try {
    await adminApi(`/api/admin/orders/${orderId}`, {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
    showToast('Order dispatch updated');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// 4. RIDERS MANAGEMENT
// ---------------------------------------------------------
function populateRiderZoneDropdown() {
  const select = document.getElementById('new-rider-zone');
  if (!select) return;
  select.innerHTML = adminZones.map((z) => `<option value="${z.id}">${escapeHtml(z.name)}</option>`).join('');
}

function renderAdminRiders() {
  const container = document.getElementById('admin-riders-list');
  container.innerHTML = adminRiders
    .map(
      (r) => `
      <div class="bg-white rounded-2xl border border-gray-200/80 shadow-card p-4 flex items-center justify-between gap-3">
        <div class="space-y-1">
          <h4 class="text-sm font-extrabold text-[#14381E]">${escapeHtml(r.name)}</h4>
          <p class="text-xs text-gray-600">${escapeHtml(r.phone)} &bull; ${escapeHtml(r.vehicle)}</p>
          <p class="text-[11px] text-gray-500">Zone: ${escapeHtml(r.zoneName || 'All')} &bull; ${r.isAvailable ? 'On Duty' : 'Off Duty'}</p>
        </div>
        <button onclick="toggleAdminRider(${r.id}, '${r.status === 'active' ? 'inactive' : 'active'}')"
          class="px-3 py-1.5 rounded-lg text-xs font-bold ${r.status === 'active' ? 'bg-[#EAF4EC] text-[#2E7D32]' : 'bg-gray-100 text-gray-600'}">
          ${r.status === 'active' ? 'Active' : 'Inactive'}
        </button>
      </div>
    `
    )
    .join('');
}

async function createAdminRider(e) {
  e.preventDefault();
  try {
    await adminApi('/api/admin/riders', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('new-rider-name').value.trim(),
        phone: document.getElementById('new-rider-phone').value.trim(),
        vehicle: document.getElementById('new-rider-vehicle').value.trim(),
        zoneId: Number(document.getElementById('new-rider-zone').value || 1)
      })
    });
    e.target.reset();
    showToast('Rider added (default passcode: rider123)');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

async function toggleAdminRider(riderId, status) {
  try {
    await adminApi(`/api/admin/riders/${riderId}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    showToast('Rider status updated');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// 5. ZONES MANAGEMENT
// ---------------------------------------------------------
function renderAdminZones() {
  const container = document.getElementById('admin-zones-list');
  container.innerHTML = adminZones
    .map(
      (z) => `
      <div class="bg-white rounded-2xl border border-gray-200/80 shadow-card p-4 space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <h4 class="text-sm font-extrabold text-[#14381E]">${escapeHtml(z.name)}</h4>
            <p class="text-xs text-gray-500">${escapeHtml(z.city)} &bull; ETA ${z.etaMinutes} mins</p>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${z.isActive ? 'bg-[#EAF4EC] text-[#2E7D32]' : 'bg-gray-100 text-gray-500'}">
            ${z.isActive ? 'Active' : 'Disabled'}
          </span>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Fee (NPR)</label>
            <input id="zone-fee-${z.id}" type="number" min="0" value="${z.deliveryFeeNPR}"
              class="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-bold" />
          </div>
          <div>
            <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Free Over</label>
            <input id="zone-free-${z.id}" type="number" min="0" value="${z.freeThresholdNPR}"
              class="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-bold" />
          </div>
        </div>
        <div class="flex gap-2">
          <button onclick="saveAdminZone(${z.id}, ${z.isActive})"
            class="flex-1 bg-[#14381E] hover:bg-[#2E7D32] text-white text-xs font-bold py-2 rounded-lg transition">
            Save Pricing
          </button>
          <button onclick="saveAdminZone(${z.id}, ${!z.isActive})"
            class="px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700">
            ${z.isActive ? 'Disable' : 'Enable'}
          </button>
        </div>
      </div>
    `
    )
    .join('');
}

async function createAdminZone(e) {
  e.preventDefault();
  try {
    await adminApi('/api/admin/zones', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('new-zone-name').value.trim(),
        city: document.getElementById('new-zone-city').value.trim(),
        deliveryFeeNPR: Number(document.getElementById('new-zone-fee').value || 150),
        freeThresholdNPR: Number(document.getElementById('new-zone-threshold').value || 5500),
        etaMinutes: Number(document.getElementById('new-zone-eta').value || 60)
      })
    });
    e.target.reset();
    showToast('Delivery zone added');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

async function saveAdminZone(zoneId, isActive) {
  try {
    await adminApi(`/api/admin/zones/${zoneId}`, {
      method: 'PUT',
      body: JSON.stringify({
        deliveryFeeNPR: Number(document.getElementById(`zone-fee-${zoneId}`).value),
        freeThresholdNPR: Number(document.getElementById(`zone-free-${zoneId}`).value),
        isActive
      })
    });
    showToast('Zone updated');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// 6. COMMISSIONS & SETTLEMENTS
// ---------------------------------------------------------
function renderAdminSettlements() {
  const finEl = document.getElementById('admin-financials-list');
  finEl.innerHTML = adminFinancials
    .map(
      (f) => `
      <div class="bg-white rounded-2xl border border-gray-200/80 shadow-card p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <h4 class="text-sm font-extrabold text-[#14381E]">${escapeHtml(f.shopName)}</h4>
            <p class="text-xs text-gray-500">${f.orderCount} orders &bull; Commission Rate: ${f.commissionPct}%</p>
          </div>
          <button onclick="settleShopPayout(${f.shopId})" ${f.pendingGrossNPR <= 0 ? 'disabled' : ''}
            class="px-4 py-2 rounded-lg text-xs font-bold transition ${f.pendingGrossNPR > 0 ? 'bg-[#2E7D32] hover:bg-[#236327] text-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}">
            Settle Payout
          </button>
        </div>
        <div class="grid grid-cols-3 gap-2 text-xs bg-[#F6F7F6] p-3 rounded-xl">
          <div><span class="block text-[10px] text-gray-500">Pending Gross</span><strong>${formatNPR(f.pendingGrossNPR)}</strong></div>
          <div><span class="block text-[10px] text-gray-500">FATAFAT Fee</span><strong class="text-amber-700">${formatNPR(f.commissionDueNPR)}</strong></div>
          <div><span class="block text-[10px] text-gray-500">Net Payout Due</span><strong class="text-[#2E7D32]">${formatNPR(f.netPayoutDueNPR)}</strong></div>
        </div>
      </div>
    `
    )
    .join('');

  const histEl = document.getElementById('admin-settlements-history');
  if (adminSettlements.length === 0) {
    histEl.innerHTML = `<p class="text-xs text-gray-500">No settlements recorded yet.</p>`;
    return;
  }
  histEl.innerHTML = adminSettlements
    .map(
      (st) => `
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs border border-gray-100 rounded-xl p-3 bg-[#F9FAF9]">
        <div>
          <strong class="text-[#14381E]">${escapeHtml(st.shopName)}</strong>
          <span class="text-gray-500 ml-2">${escapeHtml(new Date(st.createdAt).toLocaleString())}</span>
        </div>
        <div class="flex items-center gap-3">
          <span>Gross: ${formatNPR(st.grossNPR)}</span>
          <span class="text-amber-700">Comm: ${formatNPR(st.commissionNPR)}</span>
          <strong class="text-[#2E7D32]">Paid: ${formatNPR(st.netPayoutNPR)}</strong>
        </div>
      </div>
    `
    )
    .join('');
}

async function settleShopPayout(shopId) {
  try {
    await adminApi('/api/admin/settlements', {
      method: 'POST',
      body: JSON.stringify({ shopId, note: 'Settled via FATAFAT Operations' })
    });
    showToast('Shop payout settled');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// 7. CUSTOMER SUPPORT TICKETS
// ---------------------------------------------------------
function renderAdminSupport() {
  const container = document.getElementById('admin-support-list');
  if (adminTickets.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-10 text-center border border-gray-200 text-xs text-gray-500">No customer support tickets yet.</div>`;
    return;
  }

  container.innerHTML = adminTickets
    .map(
      (t) => `
      <div class="bg-white rounded-2xl border border-gray-200/80 shadow-card p-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-sm font-extrabold text-[#14381E]">${escapeHtml(t.ticketCode)} — ${escapeHtml(t.subject)}</span>
            <p class="text-xs text-gray-500">From: ${escapeHtml(t.customerName)} ${t.orderCode ? `&bull; Order ${escapeHtml(t.orderCode)}` : ''}</p>
          </div>
          <span class="text-[10px] font-bold px-2.5 py-1 rounded-full ${t.status === 'Resolved' ? 'bg-[#EAF4EC] text-[#2E7D32]' : 'bg-amber-100 text-amber-800'}">
            ${escapeHtml(t.status)}
          </span>
        </div>
        <p class="text-xs text-gray-700 bg-[#F6F7F6] p-3 rounded-xl">${escapeHtml(t.message)}</p>
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
          <input id="ticket-reply-${t.id}" type="text" value="${escapeHtml(t.adminReply || '')}" placeholder="Write support reply..."
            class="sm:col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-xs" />
          <select id="ticket-status-${t.id}" class="border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold">
            <option value="Open" ${t.status === 'Open' ? 'selected' : ''}>Open</option>
            <option value="In Progress" ${t.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Resolved" ${t.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
          </select>
          <button onclick="saveTicketReply(${t.id})"
            class="bg-[#2E7D32] hover:bg-[#236327] text-white text-xs font-bold py-2 px-4 rounded-lg transition">
            Send Reply
          </button>
        </div>
      </div>
    `
    )
    .join('');
}

async function saveTicketReply(ticketId) {
  try {
    await adminApi(`/api/admin/support/${ticketId}`, {
      method: 'PUT',
      body: JSON.stringify({
        adminReply: document.getElementById(`ticket-reply-${ticketId}`).value.trim(),
        status: document.getElementById(`ticket-status-${ticketId}`).value
      })
    });
    showToast('Support ticket updated');
    await loadAdminOverview();
  } catch (err) {
    showToast(err.message);
  }
}

window.addEventListener('DOMContentLoaded', checkAdminSession);
