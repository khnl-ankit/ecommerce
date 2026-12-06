// FATAFAT Supplier Dashboard Logic

let supplierShop = null;
let supplierZones = [];
let supplierProducts = [];
let supplierOrders = [];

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

async function supplierApi(url, options = {}) {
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

function fillSupplierDemo(email) {
  document.getElementById('supplier-email').value = email;
  document.getElementById('supplier-passcode').value = 'shop123';
}

function setSupplierView(authenticated) {
  document.getElementById('supplier-login-view').classList.toggle('hidden', authenticated);
  document.getElementById('supplier-dashboard-view').classList.toggle('hidden', !authenticated);
}

async function loadSupplierState() {
  try {
    const data = await supplierApi('/api/supplier/me');
    supplierZones = data.zones || [];
    if (!data.authenticated) {
      setSupplierView(false);
      return;
    }
    setSupplierView(true);
    supplierShop = data.shop;
    supplierProducts = data.products || [];
    supplierOrders = data.orders || [];

    document.getElementById('header-shop-name').textContent = supplierShop.name;
    document.getElementById('header-shop-logo').src = supplierShop.logo;

    const stats = data.stats || {};
    document.getElementById('sup-stat-products').textContent = stats.totalProducts ?? supplierProducts.length;
    document.getElementById('sup-stat-lowstock').textContent = stats.lowStock ?? 0;
    document.getElementById('sup-stat-pending').textContent = stats.pendingOrders ?? 0;
    document.getElementById('sup-stat-sales').textContent = formatNPR(stats.grossSalesNPR ?? 0);

    populateShopProfileForm();
    renderSupplierOrders();
    renderSupplierProducts();
  } catch (err) {
    showToast(err.message);
  }
}

async function handleSupplierLogin(e) {
  e.preventDefault();
  const email = document.getElementById('supplier-email').value.trim();
  const passcode = document.getElementById('supplier-passcode').value;
  try {
    await supplierApi('/api/supplier/login', {
      method: 'POST',
      body: JSON.stringify({ email, passcode })
    });
    await loadSupplierState();
    showToast('Signed in to Shop Dashboard');
  } catch (err) {
    showToast(err.message);
  }
}

async function handleSupplierLogout() {
  await supplierApi('/api/supplier/logout', { method: 'POST' });
  setSupplierView(false);
  showToast('Signed out');
}

function switchSupplierTab(tab) {
  const tabs = {
    orders: ['sup-orders-tab', 'sup-tab-orders-btn'],
    products: ['sup-products-tab', 'sup-tab-products-btn'],
    profile: ['sup-profile-tab', 'sup-tab-profile-btn']
  };
  const activeCls = 'px-4 py-2 text-xs font-bold rounded-lg bg-[#14381E] text-white transition';
  const inactiveCls = 'px-4 py-2 text-xs font-bold rounded-lg text-gray-600 hover:text-[#14381E] transition';

  Object.entries(tabs).forEach(([key, [secId, btnId]]) => {
    const active = key === tab;
    document.getElementById(secId).classList.toggle('hidden', !active);
    document.getElementById(btnId).className = active ? activeCls : inactiveCls;
  });
}

const SHOP_ORDER_STATUSES = [
  'Confirmed - Preparing Fresh Basket',
  'Accepted by Shop',
  'Packing Fresh Items',
  'Ready for Rider Pickup'
];

function renderSupplierOrders() {
  const container = document.getElementById('sup-orders-list');
  if (supplierOrders.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-8 text-center border border-gray-200 text-xs text-gray-500">No incoming orders for this shop yet.</div>`;
    return;
  }

  container.innerHTML = supplierOrders
    .map((order) => {
      const statusOptions = Array.from(new Set([...SHOP_ORDER_STATUSES, order.status]));
      return `
        <div class="bg-white rounded-2xl border border-gray-200/80 p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-sm font-extrabold text-[#14381E]">${escapeHtml(order.orderCode)}</span>
              <p class="text-[11px] text-gray-500">${escapeHtml(new Date(order.createdAt).toLocaleString())}</p>
            </div>
            <select onchange="updateSupplierOrderStatus(${order.id}, this.value)"
              class="bg-[#EAF4EC] text-[#14381E] text-xs font-bold rounded-lg px-3 py-1.5 border border-[#2E7D32]/20">
              ${statusOptions
                .map((st) => `<option value="${escapeHtml(st)}" ${order.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="text-xs text-gray-600">
            <p><strong>Customer:</strong> ${escapeHtml(order.customerName)} &bull; <strong>Zone:</strong> ${escapeHtml(order.zoneName)}</p>
            <p><strong>Drop-off:</strong> ${escapeHtml(order.address)} &bull; <strong>Slot:</strong> ${escapeHtml(order.deliverySlot)}</p>
            ${order.riderName ? `<p><strong>Assigned Rider:</strong> ${escapeHtml(order.riderName)}</p>` : ''}
          </div>
          <div class="border-t border-gray-100 pt-2 space-y-1">
            ${order.items
              .map(
                (i) => `<div class="flex justify-between text-xs"><span>${i.qty} &times; ${escapeHtml(i.name)}</span><span class="font-semibold">${formatNPR(i.unitPriceNPR * i.qty)}</span></div>`
              )
              .join('')}
          </div>
          <div class="border-t border-gray-100 pt-2 flex justify-between text-xs font-extrabold text-[#14381E]">
            <span>Order Subtotal</span>
            <span>${formatNPR(order.subtotalNPR)}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

async function updateSupplierOrderStatus(orderId, status) {
  try {
    await supplierApi(`/api/supplier/orders/${orderId}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    showToast('Order status updated');
    await loadSupplierState();
  } catch (err) {
    showToast(err.message);
  }
}

function renderSupplierProducts() {
  const container = document.getElementById('sup-products-list');
  if (supplierProducts.length === 0) {
    container.innerHTML = `<div class="col-span-full bg-white rounded-2xl p-8 text-center border border-gray-200 text-xs text-gray-500">No products in this shop yet. Click "+ Add Product" to create one.</div>`;
    return;
  }
  container.innerHTML = supplierProducts
    .map(
      (p) => `
      <article class="bg-white rounded-2xl border border-gray-200/80 p-4 flex flex-col justify-between gap-3">
        <div class="flex gap-3">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}"
            onerror="this.src='https://placehold.co/120x120/EAF4EC/2E7D32?text=Pic'"
            class="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#F6F7F6]" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap gap-1">
              <span class="text-[10px] font-bold bg-[#EAF4EC] text-[#2E7D32] px-2 py-0.5 rounded-full">${escapeHtml(p.category)}</span>
              ${p.isOffer && p.offerLabel ? `<span class="text-[10px] font-bold bg-amber-500 text-white px-2 py-0.5 rounded-full">${escapeHtml(p.offerLabel)}</span>` : ''}
            </div>
            <h3 class="text-sm font-bold text-[#1A1A1A] truncate">${escapeHtml(p.name)}</h3>
            <p class="text-sm font-extrabold text-[#14381E]">${formatNPR(p.priceNPR)}</p>
            <p class="text-xs font-semibold ${p.stockQty <= 10 ? 'text-amber-600' : 'text-gray-500'}">Stock: ${p.stockQty} units</p>
          </div>
        </div>
        <div class="flex gap-2 pt-2 border-t border-gray-100">
          <button onclick="openSupplierProductModal(${p.id})"
            class="flex-1 bg-[#EAF4EC] hover:bg-[#2E7D32] text-[#14381E] hover:text-white text-xs font-bold py-2 rounded-lg transition">
            Edit Pic / Price / Stock
          </button>
          <button onclick="deleteSupplierProduct(${p.id})"
            class="px-3 py-2 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold transition">
            Delete
          </button>
        </div>
      </article>
    `
    )
    .join('');
}

function openSupplierProductModal(productId = null) {
  const modal = document.getElementById('sup-product-modal');
  const p = productId ? supplierProducts.find((item) => item.id === productId) : null;
  document.getElementById('sup-modal-title').textContent = p ? `Edit: ${p.name}` : 'Add Shop Product';

  if (p) {
    document.getElementById('sup-edit-id').value = p.id;
    document.getElementById('sup-edit-name').value = p.name;
    document.getElementById('sup-edit-category').value = p.category;
    document.getElementById('sup-edit-image').value = p.image;
    document.getElementById('sup-image-preview').src = p.image;
    document.getElementById('sup-edit-price').value = p.priceNPR;
    document.getElementById('sup-edit-original').value = p.originalPriceNPR || '';
    document.getElementById('sup-edit-stock').value = p.stockQty;
    document.getElementById('sup-edit-offer-label').value = p.offerLabel || '';
    document.getElementById('sup-edit-is-offer').checked = Boolean(p.isOffer);
    document.getElementById('sup-edit-is-new').checked = Boolean(p.isNew);
    document.getElementById('sup-edit-description').value = p.description || '';
  } else {
    document.getElementById('sup-product-form').reset();
    document.getElementById('sup-edit-id').value = '';
    const img = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80';
    document.getElementById('sup-edit-image').value = img;
    document.getElementById('sup-image-preview').src = img;
    document.getElementById('sup-edit-stock').value = 25;
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeSupplierProductModal() {
  const modal = document.getElementById('sup-product-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function uploadSupplierImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const res = await supplierApi('/api/supplier/upload-image', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
      });
      document.getElementById('sup-edit-image').value = res.url;
      document.getElementById('sup-image-preview').src = res.url;
      showToast('Picture uploaded');
    } catch (err) {
      showToast(err.message);
    }
  };
  reader.readAsDataURL(file);
}

async function saveSupplierProduct(e) {
  e.preventDefault();
  const id = document.getElementById('sup-edit-id').value;
  const isOffer = document.getElementById('sup-edit-is-offer').checked;
  const payload = {
    name: document.getElementById('sup-edit-name').value.trim(),
    category: document.getElementById('sup-edit-category').value,
    image: document.getElementById('sup-edit-image').value.trim(),
    priceNPR: Number(document.getElementById('sup-edit-price').value),
    originalPriceNPR: isOffer ? Number(document.getElementById('sup-edit-original').value || 0) : null,
    offerLabel: isOffer ? document.getElementById('sup-edit-offer-label').value.trim() : null,
    isOffer,
    isNew: document.getElementById('sup-edit-is-new').checked,
    stockQty: Number(document.getElementById('sup-edit-stock').value),
    description: document.getElementById('sup-edit-description').value.trim()
  };

  try {
    if (id) {
      await supplierApi(`/api/supplier/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      showToast('Product updated');
    } else {
      await supplierApi('/api/supplier/products', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Product added to shop');
    }
    closeSupplierProductModal();
    await loadSupplierState();
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteSupplierProduct(id) {
  if (!window.confirm('Remove this product from your shop?')) return;
  try {
    await supplierApi(`/api/supplier/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted');
    await loadSupplierState();
  } catch (err) {
    showToast(err.message);
  }
}

function populateShopProfileForm() {
  if (!supplierShop) return;
  const zoneSelect = document.getElementById('shop-zone');
  zoneSelect.innerHTML = supplierZones
    .map((z) => `<option value="${z.id}">${escapeHtml(z.name)}</option>`)
    .join('');

  document.getElementById('shop-name').value = supplierShop.name;
  document.getElementById('shop-owner').value = supplierShop.ownerName;
  document.getElementById('shop-phone').value = supplierShop.phone;
  document.getElementById('shop-zone').value = supplierShop.zoneId || 1;
  document.getElementById('shop-address').value = supplierShop.address;
  document.getElementById('shop-logo').value = supplierShop.logo;
  document.getElementById('shop-description').value = supplierShop.description || '';
  document.getElementById('shop-is-open').checked = Boolean(supplierShop.isOpen);
}

async function saveShopProfile(e) {
  e.preventDefault();
  try {
    await supplierApi('/api/supplier/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: document.getElementById('shop-name').value.trim(),
        ownerName: document.getElementById('shop-owner').value.trim(),
        phone: document.getElementById('shop-phone').value.trim(),
        zoneId: Number(document.getElementById('shop-zone').value),
        address: document.getElementById('shop-address').value.trim(),
        logo: document.getElementById('shop-logo').value.trim(),
        description: document.getElementById('shop-description').value.trim(),
        isOpen: document.getElementById('shop-is-open').checked
      })
    });
    showToast('Shop profile saved');
    await loadSupplierState();
  } catch (err) {
    showToast(err.message);
  }
}

window.addEventListener('DOMContentLoaded', loadSupplierState);
