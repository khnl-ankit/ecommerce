// ---------------------------------------------------------
// 1. CURRENCY FORMATTING (NPR)
// ---------------------------------------------------------
const FREE_DELIVERY_THRESHOLD_NPR = 5500;
const DELIVERY_FEE_NPR = 150;

function formatPrice(nprAmount) {
  return `NPR ${Math.round(nprAmount).toLocaleString()}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ---------------------------------------------------------
// 2. HERO CAROUSEL SLIDES DATA
// ---------------------------------------------------------
const HERO_SLIDES = [
  {
    titleHtml: 'Fresh Groceries,<br /><span class="text-[#2E7D32]">Delivered</span> to You',
    subtitle: 'Wide range of fresh products, everyday essentials and more — fast delivery across the UAE.',
    cta: 'SHOP NOW',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85'
  },
  {
    titleHtml: 'Organic Harvest,<br /><span class="text-[#2E7D32]">Picked</span> Every Morning',
    subtitle: 'Crisp seasonal fruits and farm-grown vegetables sourced directly from trusted local growers.',
    cta: 'EXPLORE PRODUCE',
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=85'
  },
  {
    titleHtml: 'Pantry Staples,<br /><span class="text-[#2E7D32]">Stocked</span> &amp; Ready',
    subtitle: 'Premium basmati rice, cold-pressed oils, dairy, and breakfast favorites at everyday low prices.',
    cta: 'SHOP STAPLES',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=85'
  }
];

let activeSlide = 0;

function setHeroSlide(index) {
  activeSlide = index;
  const slide = HERO_SLIDES[index];
  const titleEl = document.getElementById('hero-title');
  const subEl = document.getElementById('hero-subtitle');
  const ctaEl = document.getElementById('hero-cta-text');
  const imgEl = document.getElementById('hero-image');

  titleEl.innerHTML = slide.titleHtml;
  subEl.textContent = slide.subtitle;
  ctaEl.textContent = slide.cta;
  imgEl.src = slide.image;

  [0, 1, 2].forEach((i) => {
    const dot = document.getElementById(`hero-dot-${i}`);
    if (i === index) {
      dot.className = 'w-6 h-2.5 rounded-full bg-[#2E7D32] transition-all duration-300';
    } else {
      dot.className = 'w-2 h-2 rounded-full bg-gray-400/50 hover:bg-gray-500 transition-all duration-300';
    }
  });
}

// ---------------------------------------------------------
// 3. PRODUCT CATALOG DATA (Loaded from API with local fallback)
// ---------------------------------------------------------
let PRODUCTS = [
  {
    id: 1,
    name: 'Cavendish Bananas (1 Kg)',
    category: 'Fresh Fruits',
    priceNPR: 181,
    originalPriceNPR: 215,
    isOffer: true,
    offerLabel: '16% OFF',
    rating: 5,
    reviews: 128,
    badge: 'BEST SELLER',
    isNew: false,
    origin: 'Ecuador / Premium Grade A',
    description: 'Sweet, creamy, potassium-rich Cavendish bananas ripened to perfection for smoothies and snacking.',
    image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 2,
    name: 'Blueberries (125g)',
    category: 'Fresh Fruits',
    priceNPR: 254,
    rating: 5,
    reviews: 96,
    badge: null,
    isNew: true,
    origin: 'Morocco / Air-Flown Fresh',
    description: 'Plump, antioxidant-packed whole blueberries washed and packed in ventilated freshness punnets.',
    image: 'https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 3,
    name: 'Al Ain Fresh Milk 1L',
    category: 'Dairy & Eggs',
    priceNPR: 155,
    rating: 5,
    reviews: 74,
    badge: null,
    isNew: false,
    origin: 'UAE Local Dairy Farm',
    description: '100% pure cow milk fortified with Vitamin D3, delivered chilled straight from local dairy farms.',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 4,
    name: 'Pride Of India Basmati Rice 5kg',
    category: 'Rice & Grains',
    priceNPR: 1203,
    originalPriceNPR: 1450,
    isOffer: true,
    offerLabel: '17% OFF',
    rating: 5,
    reviews: 52,
    badge: null,
    isNew: false,
    origin: 'Himalayan Foothills, India',
    description: 'Extra-long aged aromatic basmati grains that cook fluffy, non-sticky, and fragrant every time.',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 5,
    name: 'Noor Sunflower Oil 1.5L',
    category: 'Cooking Essentials',
    priceNPR: 582,
    originalPriceNPR: 680,
    isOffer: true,
    offerLabel: '14% OFF',
    rating: 5,
    reviews: 68,
    badge: null,
    isNew: false,
    origin: 'UAE Refined & Fortified',
    description: 'Light, cholesterol-free pure sunflower oil rich in Vitamin E for everyday frying and sautéing.',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 6,
    name: 'Quaker Oats 1kg',
    category: 'Rice & Grains',
    priceNPR: 363,
    rating: 5,
    reviews: 41,
    badge: null,
    isNew: false,
    origin: '100% Whole Grain Rolled Oats',
    description: 'Heart-healthy whole grain rolled oats ready in 3 minutes for warm porridge or overnight oats.',
    image: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=500&q=80'
  },
  // Additional 6 items revealed on "VIEW ALL" or Category Filtering
  {
    id: 7,
    name: 'Organic Red Apples (1 Kg)',
    category: 'Fresh Fruits',
    priceNPR: 310,
    originalPriceNPR: 365,
    isOffer: true,
    offerLabel: '15% OFF',
    rating: 5,
    reviews: 83,
    badge: 'BEST SELLER',
    isNew: false,
    origin: 'Organic Orchard Harvest',
    description: 'Crisp, juicy Royal Gala red apples grown without synthetic pesticides.',
    image: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 8,
    name: 'Fresh Vine Tomatoes (500g)',
    category: 'Fresh Vegetables',
    priceNPR: 137,
    rating: 5,
    reviews: 61,
    badge: null,
    isNew: true,
    origin: 'Al Ain Hydroponic Farms',
    description: 'Firm, sun-ripened red vine tomatoes bursting with natural garden flavor.',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 9,
    name: 'Fresh Farm Brown Eggs (12 Pc)',
    category: 'Dairy & Eggs',
    priceNPR: 420,
    rating: 5,
    reviews: 92,
    badge: 'BEST SELLER',
    isNew: false,
    origin: 'Free-Range Local Farms',
    description: 'Grade-A large brown eggs with rich golden yolks from grain-fed hens.',
    image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 10,
    name: 'Fresh Baby Spinach (250g)',
    category: 'Fresh Vegetables',
    priceNPR: 192,
    rating: 5,
    reviews: 47,
    badge: null,
    isNew: true,
    origin: 'Organic Leafy Greens',
    description: 'Triple-washed tender baby spinach leaves ready for salads, smoothies, or sautéing.',
    image: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 11,
    name: '100% Fresh Orange Juice 1L',
    category: 'Beverages',
    priceNPR: 327,
    rating: 5,
    reviews: 59,
    badge: null,
    isNew: true,
    origin: 'Cold-Pressed Valencia Oranges',
    description: 'Not from concentrate, no added sugar—pure squeezed Valencia orange juice.',
    image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=500&q=80'
  },
  {
    id: 12,
    name: 'Raw Wildflower Honey 500g',
    category: 'Cooking Essentials',
    priceNPR: 894,
    rating: 5,
    reviews: 38,
    badge: null,
    isNew: false,
    origin: 'Unfiltered Raw Honey',
    description: 'Pure, raw golden wildflower honey with natural enzymes and floral aroma.',
    image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=500&q=80'
  }
];

// ---------------------------------------------------------
// 4. APPLICATION STATE & BACKEND API HELPERS
// ---------------------------------------------------------
let apiAvailable = false;

let SHOPS = [
  {
    id: 1,
    name: 'Fresh Mart Central',
    address: 'New Baneshwor, Kathmandu',
    description: 'Flagship FATAFAT supermarket for daily farm produce, dairy, and pantry staples.',
    logo: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80',
    isOpen: true
  },
  {
    id: 2,
    name: 'Himalayan Organic Hub',
    address: 'Jhamsikhel, Lalitpur',
    description: 'Certified organic greens, orchard fruits, cold-pressed juices, and raw wildflower honey.',
    logo: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=300&q=80',
    isOpen: true
  }
];

let ZONES = [
  { id: 1, name: 'Kathmandu Core', city: 'Kathmandu', deliveryFeeNPR: 100, freeThresholdNPR: 4000, etaMinutes: 45 },
  { id: 2, name: 'Lalitpur & Patan', city: 'Lalitpur', deliveryFeeNPR: 130, freeThresholdNPR: 5000, etaMinutes: 60 },
  { id: 3, name: 'Bhaktapur Ring', city: 'Bhaktapur', deliveryFeeNPR: 160, freeThresholdNPR: 5500, etaMinutes: 75 }
];

let state = {
  selectedCategory: 'ALL',
  selectedShopId: 'ALL',
  searchQuery: '',
  showAllProducts: false,
  user: null,
  wishlist: new Set([2]),
  // Pre-populated with 2 items so badge matches screenshot ("2")
  cart: [
    { productId: 1, qty: 1 }, // Cavendish Bananas (NPR 181)
    { productId: 2, qty: 1 }  // Blueberries (NPR 254)
  ]
};

async function apiRequest(url, options = {}) {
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

function applyServerSessionState(payload) {
  state.user = payload.user || null;
  if (Array.isArray(payload.cart)) {
    state.cart = payload.cart;
  }
  if (Array.isArray(payload.wishlist)) {
    state.wishlist = new Set(payload.wishlist);
  }
  updateAccountUI();
  updateCartUI();
  renderProducts();
}

async function syncCartItemToBackend(productId, qty) {
  if (!apiAvailable) return;
  try {
    const data = await apiRequest('/api/cart', {
      method: 'PUT',
      body: JSON.stringify({ productId, qty })
    });
    if (Array.isArray(data.cart)) {
      state.cart = data.cart;
    }
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------------------------------------------------
// 5. RENDER SHOPS & PRODUCT GRIDS (CATALOG, OFFERS, NEW ARRIVALS)
// ---------------------------------------------------------
function renderShops() {
  const grid = document.getElementById('shops-grid');
  if (!grid) return;

  grid.innerHTML = SHOPS.map((shop) => {
    const isSelected = String(state.selectedShopId) === String(shop.id);
    const productCount = PRODUCTS.filter((p) => Number(p.shopId || 1) === Number(shop.id)).length;
    return `
      <button onclick="filterByShop(${shop.id})"
        class="text-left bg-white border-2 ${isSelected ? 'border-[#2E7D32] bg-[#EAF4EC]/50' : 'border-gray-200/80 hover:border-[#2E7D32]/50'} rounded-2xl p-4 flex items-center gap-3.5 shadow-card hover:shadow-soft transition-all">
        <img src="${escapeHtml(shop.logo)}" alt="${escapeHtml(shop.name)}"
          onerror="this.src='https://placehold.co/150x150/EAF4EC/2E7D32?text=Shop'"
          class="w-16 h-16 rounded-xl object-cover bg-[#F6F7F6] shrink-0" />
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-[#14381E] truncate">${escapeHtml(shop.name)}</h3>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${shop.isOpen ? 'bg-[#EAF4EC] text-[#2E7D32]' : 'bg-gray-100 text-gray-500'}">
              ${shop.isOpen ? 'OPEN' : 'CLOSED'}
            </span>
          </div>
          <p class="text-[11px] text-gray-500 truncate">${escapeHtml(shop.address)} &bull; ${productCount} items</p>
          <p class="text-[11px] text-gray-600 line-clamp-1">${escapeHtml(shop.description)}</p>
        </div>
      </button>
    `;
  }).join('');
}

function renderProductCard(product, sectionType = 'catalog') {
  const isWished = state.wishlist.has(product.id);
  const cartEntry = state.cart.find((c) => c.productId === product.id);
  const qtyInCart = cartEntry ? cartEntry.qty : 0;

  let badgeHtml = '<span></span>';
  if (sectionType === 'offers' && product.offerLabel) {
    badgeHtml = `<span class="bg-amber-500 text-white text-[9px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded">${product.offerLabel}</span>`;
  } else if (sectionType === 'new') {
    badgeHtml = `<span class="bg-[#EAF4EC] text-[#14381E] text-[9px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded">NEW ARRIVAL</span>`;
  } else if (product.badge) {
    badgeHtml = `<span class="bg-[#2E7D32] text-white text-[9px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded">${product.badge}</span>`;
  } else if (product.isNew) {
    badgeHtml = `<span class="bg-[#EAF4EC] text-[#14381E] text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded">FRESH</span>`;
  }

  const showStrikePrice = sectionType === 'offers' && product.originalPriceNPR;

  return `
    <article class="group bg-white border border-gray-200/80 hover:border-[#2E7D32]/50 rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between shadow-card hover:shadow-soft transition-all duration-200 relative">
      <!-- Top Badge & Wishlist Heart Row -->
      <div class="flex items-center justify-between gap-1 mb-2 min-h-[22px]">
        ${badgeHtml}

        <button onclick="toggleWishlist(${product.id})" aria-label="Save to Wishlist"
          class="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition">
          <svg class="w-4 h-4 ${isWished ? 'fill-red-500 text-red-500' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
          </svg>
        </button>
      </div>

      <!-- Product Image (Click for Quick View) -->
      <div onclick="openQuickView(${product.id})"
        class="cursor-pointer w-full h-32 sm:h-36 rounded-xl bg-[#F9FAF9] overflow-hidden mb-3 flex items-center justify-center p-2">
        <img
          src="${product.image}"
          alt="${product.name}"
          onerror="this.src='https://placehold.co/300x300/F6F7F6/2E7D32?text=Fresh+Item'"
          class="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      <!-- Product Title, Price & Rating -->
      <div class="space-y-1.5 flex-1 flex flex-col justify-between">
        <div>
          <p class="text-[10px] font-semibold text-[#2E7D32] truncate mb-0.5">${escapeHtml(product.shopName || 'Fresh Mart Central')}</p>
          <h3 onclick="openQuickView(${product.id})"
            class="cursor-pointer text-xs sm:text-[13px] font-medium text-[#1A1A1A] hover:text-[#2E7D32] line-clamp-2 leading-snug min-h-[34px]">
            ${escapeHtml(product.name)}
          </h3>
        </div>

        <div>
          <div class="flex items-baseline gap-2 flex-wrap">
            <span class="text-sm sm:text-[15px] font-extrabold text-[#1A1A1A]">
              ${formatPrice(product.priceNPR)}
            </span>
            ${
              showStrikePrice
                ? `<span class="text-[11px] text-gray-400 line-through">${formatPrice(product.originalPriceNPR)}</span>`
                : ''
            }
          </div>

          <!-- 5-Star Green Rating + Review Count -->
          <div class="flex items-center gap-1 mt-1">
            <div class="flex items-center text-[#2E7D32]" aria-label="5 out of 5 stars">
              ${Array(5)
                .fill(0)
                .map(
                  () => `<svg class="w-3 h-3 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`
                )
                .join('')}
            </div>
            <span class="text-[11px] text-[#666666]">(${product.reviews})</span>
          </div>
        </div>

        <!-- Interactive Add to Cart / Quantity Stepper -->
        <div class="pt-2">
          ${
            qtyInCart === 0
              ? `<button onclick="addToCart(${product.id})"
                  class="w-full py-2 px-3 rounded-lg bg-[#EAF4EC] hover:bg-[#2E7D32] text-[#14381E] hover:text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path d="M12 5v14M5 12h14"/>
                  </svg>
                  <span>Add to Cart</span>
                </button>`
              : `<div class="w-full py-1 px-2 rounded-lg bg-[#2E7D32] text-white text-xs font-bold flex items-center justify-between">
                  <button onclick="updateCartQty(${product.id}, -1)" aria-label="Decrease quantity" class="w-6 h-6 rounded hover:bg-white/20 flex items-center justify-center transition">&minus;</button>
                  <span>${qtyInCart} in Cart</span>
                  <button onclick="updateCartQty(${product.id}, 1)" aria-label="Increase quantity" class="w-6 h-6 rounded hover:bg-white/20 flex items-center justify-center transition">+</button>
                </div>`
          }
        </div>
      </div>
    </article>
  `;
}

function renderOffersSection() {
  const offersGrid = document.getElementById('offers-grid');
  if (!offersGrid) return;
  const offerProducts = PRODUCTS.filter((p) => p.isOffer);
  offersGrid.innerHTML = offerProducts.map((p) => renderProductCard(p, 'offers')).join('');
}

function renderNewArrivalsSection() {
  const newGrid = document.getElementById('new-arrivals-grid');
  if (!newGrid) return;
  const newProducts = PRODUCTS.filter((p) => p.isNew);
  newGrid.innerHTML = newProducts.map((p) => renderProductCard(p, 'new')).join('');
}

function renderProducts() {
  const grid = document.getElementById('product-grid');
  const emptyState = document.getElementById('empty-products-state');
  const filterBadge = document.getElementById('active-filter-badge');
  const filterLabel = document.getElementById('active-filter-label');
  const headingEl = document.getElementById('catalog-heading');
  const toggleAllBtn = document.getElementById('toggle-all-btn');

  // Filter products
  let filtered = PRODUCTS.filter((p) => {
    const matchesCat = state.selectedCategory === 'ALL' || p.category === state.selectedCategory;
    const matchesShop =
      state.selectedShopId === 'ALL' || Number(p.shopId || 1) === Number(state.selectedShopId);
    const q = state.searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.shopName || '').toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q);

    return matchesCat && matchesShop && matchesSearch;
  });

  // Update Heading & Filter Badge UI
  if (state.selectedShopId !== 'ALL') {
    const activeShop = SHOPS.find((s) => Number(s.id) === Number(state.selectedShopId));
    headingEl.textContent = (activeShop ? activeShop.name : 'SHOP PRODUCTS').toUpperCase();
    filterBadge.classList.remove('hidden');
    filterBadge.classList.add('inline-flex');
    filterLabel.textContent = `Shop: ${activeShop ? activeShop.name : state.selectedShopId}`;
  } else if (state.selectedCategory !== 'ALL') {
    headingEl.textContent = state.selectedCategory.toUpperCase();
    filterBadge.classList.remove('hidden');
    filterBadge.classList.add('inline-flex');
    filterLabel.textContent = `Category: ${state.selectedCategory}`;
  } else if (state.searchQuery.trim() !== '') {
    headingEl.textContent = `SEARCH RESULTS (${filtered.length})`;
    filterBadge.classList.remove('hidden');
    filterBadge.classList.add('inline-flex');
    filterLabel.textContent = `Search: "${state.searchQuery}"`;
  } else {
    headingEl.textContent = state.showAllProducts ? 'ALL GROCERY PRODUCTS' : 'BEST SELLERS';
    filterBadge.classList.add('hidden');
    filterBadge.classList.remove('inline-flex');
  }

  // Limit to 6 items in default "BEST SELLERS" view (matching reference screenshot)
  const isDefaultUnfiltered =
    state.selectedCategory === 'ALL' && state.selectedShopId === 'ALL' && state.searchQuery.trim() === '';

  const visibleProducts =
    isDefaultUnfiltered && !state.showAllProducts ? filtered.slice(0, 6) : filtered;

  toggleAllBtn.textContent = state.showAllProducts ? 'SHOW TOP 6' : `VIEW ALL (${PRODUCTS.length})`;
  toggleAllBtn.style.display = isDefaultUnfiltered ? 'inline-block' : 'none';

  if (visibleProducts.length === 0) {
    grid.innerHTML = '';
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
    grid.innerHTML = visibleProducts.map((p) => renderProductCard(p, 'catalog')).join('');
  }

  renderOffersSection();
  renderNewArrivalsSection();
}

// ---------------------------------------------------------
// 6. FILTERING, SEARCH & NAVIGATION HANDLERS
// ---------------------------------------------------------
function filterByShop(shopId) {
  state.selectedShopId = shopId;
  renderShops();
  renderProducts();
  if (shopId !== 'ALL') {
    document.getElementById('best-sellers-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function filterByCategory(category) {
  state.selectedCategory = category;
  if (category === 'ALL') {
    state.selectedShopId = 'ALL';
    renderShops();
  }

  // Highlight active category card
  document.querySelectorAll('.category-card').forEach((card) => {
    if (card.dataset.cat === category) {
      card.classList.add('border-[#2E7D32]', 'bg-[#EAF4EC]/80');
      card.classList.remove('border-transparent');
    } else {
      card.classList.remove('border-[#2E7D32]', 'bg-[#EAF4EC]/80');
      card.classList.add('border-transparent');
    }
  });

  renderProducts();
  if (category !== 'ALL') {
    document.getElementById('best-sellers-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function filterByDepartment(dept) {
  if (dept === 'produce') {
    filterByCategory('Fresh Fruits');
    showToast('Showing Fresh Fruits & Produce');
  } else if (dept === 'staples') {
    filterByCategory('Rice & Grains');
    showToast('Showing Pantry Staples & Grains');
  } else {
    filterByCategory(dept);
  }
}

function toggleShowAllProducts() {
  state.showAllProducts = !state.showAllProducts;
  renderProducts();
}

function handleSearch(value) {
  state.searchQuery = value;
  const clearBtn = document.getElementById('clear-search-btn');
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', value.trim() === '');
  }
  renderProducts();
}

function clearSearch() {
  state.searchQuery = '';
  const desktopInput = document.getElementById('header-search-input');
  const mobileInput = document.getElementById('mobile-search-input');
  if (desktopInput) desktopInput.value = '';
  if (mobileInput) mobileInput.value = '';
  const clearBtn = document.getElementById('clear-search-btn');
  if (clearBtn) clearBtn.classList.add('hidden');
  renderProducts();
}

function resetFilters(e) {
  if (e) e.preventDefault();
  state.selectedCategory = 'ALL';
  state.selectedShopId = 'ALL';
  state.searchQuery = '';
  state.showAllProducts = false;
  clearSearch();
  renderShops();
  filterByCategory('ALL');
  setActiveNav('nav-home');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setActiveNav(navId) {
  const ids = ['nav-home', 'nav-categories', 'nav-shop', 'nav-offers', 'nav-new', 'nav-contact'];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === navId) {
      el.className =
        'relative py-2 text-[#2E7D32] after:content-[\'\'] after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2.5px] after:bg-[#2E7D32] after:rounded-full';
    } else {
      el.className = 'py-2 hover:text-[#2E7D32] transition';
    }
  });
}

// ---------------------------------------------------------
// 7. CART & WISHLIST LOGIC
// ---------------------------------------------------------
function addToCart(productId, qty = 1) {
  const existing = state.cart.find((item) => item.productId === productId);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ productId, qty });
  }
  const updatedQty = state.cart.find((item) => item.productId === productId).qty;
  const product = PRODUCTS.find((p) => p.id === productId);
  updateCartUI();
  renderProducts();
  showToast(`Added "${product.name}" to your basket`);
  syncCartItemToBackend(productId, updatedQty);
}

function updateCartQty(productId, delta) {
  const idx = state.cart.findIndex((item) => item.productId === productId);
  if (idx === -1) return;

  const newQty = state.cart[idx].qty + delta;
  if (newQty <= 0) {
    state.cart.splice(idx, 1);
  } else {
    state.cart[idx].qty = newQty;
  }
  updateCartUI();
  renderProducts();
  syncCartItemToBackend(productId, Math.max(0, newQty));
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => item.productId !== productId);
  updateCartUI();
  renderProducts();
  syncCartItemToBackend(productId, 0);
}

async function toggleWishlist(productId) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (state.wishlist.has(productId)) {
    state.wishlist.delete(productId);
    showToast(`Removed from wishlist`);
  } else {
    state.wishlist.add(productId);
    showToast(`Saved "${product.name}" to wishlist`);
  }
  renderProducts();

  if (apiAvailable) {
    try {
      const data = await apiRequest('/api/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId })
      });
      if (Array.isArray(data.wishlist)) {
        state.wishlist = new Set(data.wishlist);
        renderProducts();
      }
    } catch (err) {
      showToast(err.message);
    }
  }
}

function updateCartUI() {
  const totalItems = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotalNPR = state.cart.reduce((sum, item) => {
    const p = PRODUCTS.find((prod) => prod.id === item.productId);
    return sum + (p ? p.priceNPR * item.qty : 0);
  }, 0);

  // Update Header & Top Bar Badges
  document.getElementById('top-cart-badge').textContent = totalItems;
  document.getElementById('header-cart-badge').textContent = totalItems;
  document.getElementById('drawer-item-count').textContent = `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`;

  // Free Delivery Threshold Calculation
  const progressPct = Math.min(100, Math.round((subtotalNPR / FREE_DELIVERY_THRESHOLD_NPR) * 100));
  const remainingNPR = Math.max(0, FREE_DELIVERY_THRESHOLD_NPR - subtotalNPR);
  const isFreeDelivery = subtotalNPR >= FREE_DELIVERY_THRESHOLD_NPR || subtotalNPR === 0;
  const deliveryFeeNPR = isFreeDelivery ? 0 : DELIVERY_FEE_NPR;
  const grandTotalNPR = subtotalNPR + deliveryFeeNPR;

  document.getElementById('free-shipping-bar').style.width = `${progressPct}%`;
  const msgEl = document.getElementById('free-shipping-msg');
  if (subtotalNPR >= FREE_DELIVERY_THRESHOLD_NPR) {
    msgEl.innerHTML = `🎉 You've unlocked <strong class="text-[#2E7D32] font-bold">FREE Same-Day Delivery!</strong>`;
  } else {
    msgEl.innerHTML = `Add <strong class="font-bold">${formatPrice(remainingNPR)}</strong> more for <span class="text-[#2E7D32] font-bold">FREE Same-Day Delivery!</span>`;
  }

  document.getElementById('cart-subtotal').textContent = formatPrice(subtotalNPR);
  document.getElementById('cart-delivery-fee').textContent =
    subtotalNPR === 0 ? formatPrice(0) : isFreeDelivery ? 'FREE' : formatPrice(deliveryFeeNPR);
  document.getElementById('cart-total').textContent = formatPrice(grandTotalNPR);
  document.getElementById('checkout-payable-total').textContent = formatPrice(grandTotalNPR);

  // Render Cart Drawer Items
  const container = document.getElementById('cart-items-container');
  const footer = document.getElementById('cart-footer');

  if (state.cart.length === 0) {
    footer.classList.add('hidden');
    container.innerHTML = `
      <div class="h-full flex flex-col items-center justify-center text-center py-12">
        <div class="w-16 h-16 rounded-full bg-[#F6F7F6] text-gray-400 flex items-center justify-center mb-3">
          <svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>
          </svg>
        </div>
        <p class="font-bold text-gray-800">Your grocery basket is empty</p>
        <p class="text-xs text-gray-500 mt-1 max-w-[220px]">Browse fresh fruits, dairy, and pantry essentials to start your order.</p>
        <button onclick="toggleCartDrawer(false)" class="mt-4 bg-[#2E7D32] text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-lg">
          Start Shopping
        </button>
      </div>
    `;
    return;
  }

  footer.classList.remove('hidden');
  container.innerHTML = state.cart
    .map((item) => {
      const p = PRODUCTS.find((prod) => prod.id === item.productId);
      return `
        <div class="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-2.5 shadow-card">
          <img src="${p.image}" alt="${p.name}"
            onerror="this.src='https://placehold.co/100x100/F6F7F6/2E7D32?text=Item'"
            class="w-16 h-16 rounded-lg object-cover bg-[#F6F7F6] shrink-0" />
          <div class="flex-1 min-w-0">
            <h4 class="text-xs sm:text-sm font-semibold text-[#1A1A1A] truncate">${p.name}</h4>
            <p class="text-xs text-[#666666] mt-0.5">${formatPrice(p.priceNPR)} each</p>
            <div class="flex items-center justify-between mt-2">
              <div class="inline-flex items-center border border-gray-200 rounded-lg overflow-hidden">
                <button onclick="updateCartQty(${p.id}, -1)" class="px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100">&minus;</button>
                <span class="px-2.5 py-1 text-xs font-bold text-[#1A1A1A]">${item.qty}</span>
                <button onclick="updateCartQty(${p.id}, 1)" class="px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100">+</button>
              </div>
              <span class="text-xs sm:text-sm font-extrabold text-[#14381E]">${formatPrice(p.priceNPR * item.qty)}</span>
            </div>
          </div>
          <button onclick="removeFromCart(${p.id})" aria-label="Remove item" class="text-gray-400 hover:text-red-500 p-1">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      `;
    })
    .join('');
}

// ---------------------------------------------------------
// 8. DRAWERS, MODALS & LANGUAGE SWITCHER
// ---------------------------------------------------------
function toggleCartDrawer(open) {
  const backdrop = document.getElementById('cart-backdrop');
  const drawer = document.getElementById('cart-drawer');

  if (open) {
    backdrop.classList.remove('hidden');
    requestAnimationFrame(() => {
      backdrop.classList.remove('opacity-0');
      drawer.classList.remove('translate-x-full');
    });
  } else {
    backdrop.classList.add('opacity-0');
    drawer.classList.add('translate-x-full');
    setTimeout(() => backdrop.classList.add('hidden'), 300);
  }
}

function openQuickView(productId) {
  const p = PRODUCTS.find((item) => item.id === productId);
  if (!p) return;

  const modal = document.getElementById('quickview-modal');
  const content = document.getElementById('quickview-content');

  content.innerHTML = `
    <div class="bg-[#F6F7F6] p-6 flex items-center justify-center">
      <img src="${p.image}" alt="${p.name}"
        onerror="this.src='https://placehold.co/400x400/F6F7F6/2E7D32?text=Fresh+Product'"
        class="w-full max-h-60 object-cover rounded-xl shadow-sm" />
    </div>
    <div class="p-6 flex flex-col justify-between space-y-4">
      <div class="space-y-2">
        <span class="inline-block bg-[#EAF4EC] text-[#2E7D32] text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
          ${p.category}
        </span>
        <h3 class="text-lg font-extrabold text-[#1A1A1A] leading-snug">${p.name}</h3>
        <p class="text-xl font-extrabold text-[#2E7D32]">${formatPrice(p.priceNPR)}</p>
        <p class="text-xs text-[#666666] leading-relaxed pt-1">${p.description}</p>
        <div class="pt-2 text-xs text-gray-500">
          <strong class="text-gray-700">Origin:</strong> ${p.origin}
        </div>
      </div>

      <button onclick="addToCart(${p.id}); closeQuickView();"
        class="w-full bg-[#2E7D32] hover:bg-[#236327] text-white font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition">
        Add to Basket — ${formatPrice(p.priceNPR)}
      </button>
    </div>
  `;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeQuickView() {
  const modal = document.getElementById('quickview-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function populateCheckoutZones() {
  const select = document.getElementById('checkout-zone');
  if (!select || ZONES.length === 0) return;
  const current = select.value;
  select.innerHTML = ZONES.map(
    (z) =>
      `<option value="${z.id}">${escapeHtml(z.name)} (${z.etaMinutes}m &bull; ${formatPrice(z.deliveryFeeNPR)}, free over ${formatPrice(z.freeThresholdNPR)})</option>`
  ).join('');
  if (current && ZONES.some((z) => String(z.id) === String(current))) {
    select.value = current;
  }
}

function updateCheckoutZoneTotal() {
  const select = document.getElementById('checkout-zone');
  const totalEl = document.getElementById('checkout-payable-total');
  if (!select || !totalEl) return;
  const subtotal = state.cart.reduce((sum, item) => {
    const p = PRODUCTS.find((prod) => prod.id === item.productId);
    return sum + (p ? p.priceNPR * item.qty : 0);
  }, 0);
  const zone = ZONES.find((z) => String(z.id) === String(select.value)) || ZONES[0];
  const fee = zone ? (subtotal >= zone.freeThresholdNPR ? 0 : zone.deliveryFeeNPR) : DELIVERY_FEE_NPR;
  totalEl.textContent = formatPrice(subtotal + fee);
}

let checkoutMap = null;
let checkoutMarker = null;
let checkoutAutocomplete = null;
let selectedDeliveryCoords = { lat: 27.6889, lng: 85.3356 };

function initCheckoutMap() {
  const mapEl = document.getElementById('checkout-map');
  const addressInput = document.getElementById('checkout-address');
  if (!mapEl || !window.google || !window.google.maps) return;

  if (!checkoutMap) {
    checkoutMap = new google.maps.Map(mapEl, {
      center: selectedDeliveryCoords,
      zoom: 14,
      mapTypeControl: false,
      streetViewControl: false
    });
    checkoutMarker = new google.maps.Marker({
      position: selectedDeliveryCoords,
      map: checkoutMap,
      draggable: true,
      title: 'Delivery Pin'
    });

    const reverseGeocode = (latLng) => {
      selectedDeliveryCoords = { lat: latLng.lat(), lng: latLng.lng() };
      if (window.google.maps.Geocoder && addressInput) {
        new google.maps.Geocoder().geocode({ location: selectedDeliveryCoords }, (results, status) => {
          if (status === 'OK' && results && results[0]) {
            addressInput.value = results[0].formatted_address;
          }
        });
      }
    };

    checkoutMap.addListener('click', (e) => {
      checkoutMarker.setPosition(e.latLng);
      reverseGeocode(e.latLng);
    });
    checkoutMarker.addListener('dragend', (e) => {
      reverseGeocode(e.latLng);
    });
  }

  if (!checkoutAutocomplete && addressInput && window.google.maps.places) {
    checkoutAutocomplete = new google.maps.places.Autocomplete(addressInput, {
      componentRestrictions: { country: 'np' },
      fields: ['formatted_address', 'geometry', 'name']
    });
    checkoutAutocomplete.addListener('place_changed', () => {
      const place = checkoutAutocomplete.getPlace();
      if (place.geometry && place.geometry.location) {
        const loc = place.geometry.location;
        selectedDeliveryCoords = { lat: loc.lat(), lng: loc.lng() };
        checkoutMap.setCenter(selectedDeliveryCoords);
        checkoutMap.setZoom(15);
        checkoutMarker.setPosition(selectedDeliveryCoords);
      }
      if (place.formatted_address && addressInput) {
        addressInput.value = place.formatted_address;
      }
    });
  }

  google.maps.event.trigger(checkoutMap, 'resize');
  checkoutMap.setCenter(selectedDeliveryCoords);
}

window.initMap = initCheckoutMap;
window.gm_authFailure = function () {
  const mapEl = document.getElementById('checkout-map');
  if (mapEl) {
    mapEl.innerHTML = '<span class="px-3 text-center text-[11px] text-amber-700">Google Maps key blocked for this origin; type your address manually above.</span>';
  }
};

function openCheckoutModal() {
  if (state.cart.length === 0) {
    showToast('Add items to your basket before checking out');
    return;
  }
  toggleCartDrawer(false);
  populateCheckoutZones();
  updateCheckoutZoneTotal();
  if (state.user && state.user.name) {
    const nameInput = document.getElementById('checkout-name');
    if (nameInput) nameInput.value = state.user.name;
  }
  document.getElementById('checkout-form-view').classList.remove('hidden');
  document.getElementById('checkout-success-view').classList.add('hidden');
  const modal = document.getElementById('checkout-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(initCheckoutMap, 60);
}

function closeCheckoutModal() {
  const modal = document.getElementById('checkout-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function submitOrder(e) {
  e.preventDefault();
  const customerName = document.getElementById('checkout-name').value.trim();
  const address = document.getElementById('checkout-address').value.trim();
  const deliverySlot = document.getElementById('checkout-slot').value;
  const paymentMethod = document.getElementById('checkout-payment').value;
  const zoneEl = document.getElementById('checkout-zone');
  const zoneId = zoneEl ? Number(zoneEl.value) : 1;
  const submitBtn = document.getElementById('checkout-submit-btn');

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing Order...';
  }

  try {
    let orderCode = `#FM-${Math.floor(10000 + Math.random() * 89999)}`;
    if (apiAvailable) {
      const data = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          address,
          deliverySlot,
          paymentMethod,
          zoneId,
          deliveryLat: selectedDeliveryCoords.lat,
          deliveryLng: selectedDeliveryCoords.lng
        })
      });
      orderCode = data.order.orderCode;
    }

    document.getElementById('checkout-order-code').textContent = orderCode;
    document.getElementById('checkout-form-view').classList.add('hidden');
    document.getElementById('checkout-success-view').classList.remove('hidden');
    state.cart = [];
    updateCartUI();
    renderProducts();
    showToast(`Order ${orderCode} placed successfully!`);
  } catch (err) {
    showToast(err.message);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Fresh Order';
    }
  }
}

// ---------------------------------------------------------
// ACCOUNT, AUTH & ORDER HISTORY MODALS
// ---------------------------------------------------------
function updateAccountUI() {
  const label = document.getElementById('account-label');
  const authView = document.getElementById('account-auth-view');
  const profileView = document.getElementById('account-profile-view');
  if (!label || !authView || !profileView) return;

  if (state.user) {
    const firstName = state.user.name.split(' ')[0];
    label.textContent = firstName;
    authView.classList.add('hidden');
    profileView.classList.remove('hidden');
    document.getElementById('profile-name').textContent = state.user.name;
    document.getElementById('profile-email').textContent = state.user.email;
    document.getElementById('profile-avatar').textContent = firstName.charAt(0).toUpperCase();
  } else {
    label.textContent = 'Guest';
    authView.classList.remove('hidden');
    profileView.classList.add('hidden');
  }
}

function openAccountModal() {
  updateAccountUI();
  const modal = document.getElementById('account-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAccountModal() {
  const modal = document.getElementById('account-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const loginTab = document.getElementById('auth-tab-login');
  const registerTab = document.getElementById('auth-tab-register');

  const activeCls = 'flex-1 py-2 text-xs font-bold rounded-lg bg-white text-[#14381E] shadow-sm transition';
  const inactiveCls = 'flex-1 py-2 text-xs font-bold rounded-lg text-gray-600 hover:text-[#14381E] transition';

  if (tab === 'register') {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    registerTab.className = activeCls;
    loginTab.className = inactiveCls;
  } else {
    registerForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    loginTab.className = activeCls;
    registerTab.className = inactiveCls;
  }
}

async function handleLogin(e) {
  e.preventDefault();
  if (!apiAvailable) {
    showToast('Start server.py to sign in with the backend');
    return;
  }
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  try {
    const payload = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    e.target.reset();
    applyServerSessionState(payload);
    closeAccountModal();
    showToast(`Welcome back, ${payload.user.name}!`);
  } catch (err) {
    showToast(err.message);
  }
}

async function handleRegister(e) {
  e.preventDefault();
  if (!apiAvailable) {
    showToast('Start server.py to create an account');
    return;
  }
  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  try {
    const payload = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    e.target.reset();
    applyServerSessionState(payload);
    closeAccountModal();
    showToast(`Account created! Welcome, ${payload.user.name}`);
  } catch (err) {
    showToast(err.message);
  }
}

async function handleLogout() {
  if (!apiAvailable) return;
  try {
    const payload = await apiRequest('/api/auth/logout', { method: 'POST' });
    applyServerSessionState(payload);
    closeAccountModal();
    showToast('Signed out');
  } catch (err) {
    showToast(err.message);
  }
}

async function openOrdersModal() {
  const modal = document.getElementById('orders-modal');
  const container = document.getElementById('orders-list-container');
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  if (!apiAvailable) {
    container.innerHTML = `
      <div class="text-center py-8 text-xs text-gray-500">
        Run <code class="bg-gray-100 px-1.5 py-0.5 rounded">python server.py</code> to view saved orders.
      </div>
    `;
    return;
  }

  container.innerHTML = `<p class="text-xs text-gray-500 text-center py-6">Loading orders...</p>`;
  try {
    const data = await apiRequest('/api/orders');
    const orders = data.orders || [];
    if (orders.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 space-y-2">
          <p class="text-sm font-bold text-gray-800">No orders placed yet</p>
          <p class="text-xs text-gray-500">Add groceries to your basket and place an order to see it here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = orders
      .map(
        (order) => `
          <div class="border border-gray-200 rounded-xl p-4 space-y-2.5 bg-[#F9FAF9]">
            <div class="flex items-center justify-between gap-2">
              <div>
                <span class="text-sm font-extrabold text-[#14381E]">${escapeHtml(order.orderCode)}</span>
                <p class="text-[11px] text-gray-500">${escapeHtml(new Date(order.createdAt).toLocaleString())}</p>
              </div>
              <span class="bg-[#EAF4EC] text-[#2E7D32] text-[10px] font-bold px-2.5 py-1 rounded-full">
                ${escapeHtml(order.status)}
              </span>
            </div>
            <div class="text-xs text-gray-600 space-y-0.5">
              <p><strong class="text-gray-800">Shop:</strong> ${escapeHtml(order.shopName || 'Fresh Mart Central')} &bull; <strong class="text-gray-800">Zone:</strong> ${escapeHtml(order.zoneName || 'Kathmandu Core')}</p>
              <p><strong class="text-gray-800">Deliver to:</strong> ${escapeHtml(order.customerName)} — ${escapeHtml(order.address)}</p>
              <p><strong class="text-gray-800">Slot:</strong> ${escapeHtml(order.deliverySlot)} &bull; ${escapeHtml(order.paymentMethod)}</p>
              ${
                order.riderName
                  ? `<p><strong class="text-gray-800">Rider:</strong> ${escapeHtml(order.riderName)} ${order.riderPhone ? `(${escapeHtml(order.riderPhone)})` : ''}</p>`
                  : ''
              }
            </div>
            <div class="border-t border-gray-200 pt-2 space-y-1">
              ${order.items
                .map(
                  (item) => `
                    <div class="flex justify-between text-xs text-gray-700">
                      <span>${item.qty} &times; ${escapeHtml(item.name)}</span>
                      <span class="font-semibold">${formatPrice(item.unitPriceNPR * item.qty)}</span>
                    </div>
                  `
                )
                .join('')}
            </div>
            <div class="border-t border-gray-200 pt-2 flex justify-between text-xs font-extrabold text-[#14381E]">
              <span>Total Paid (incl. delivery)</span>
              <span>${formatPrice(order.totalNPR)}</span>
            </div>
          </div>
        `
      )
      .join('');
  } catch (err) {
    container.innerHTML = `<p class="text-xs text-red-600 text-center py-6">${err.message}</p>`;
  }
}

function closeOrdersModal() {
  const modal = document.getElementById('orders-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// ---------------------------------------------------------
// REQUEST HELP / CUSTOMER SUPPORT MODAL
// ---------------------------------------------------------
async function openHelpModal() {
  const modal = document.getElementById('help-modal');
  if (state.user && state.user.name) {
    const nameEl = document.getElementById('help-name');
    if (nameEl && !nameEl.value) nameEl.value = state.user.name;
  }
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  await loadSupportTickets();
}

function closeHelpModal() {
  const modal = document.getElementById('help-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function loadSupportTickets() {
  const listEl = document.getElementById('help-tickets-list');
  if (!listEl) return;
  if (!apiAvailable) {
    listEl.innerHTML = `<p class="text-xs text-gray-500">Start <code class="bg-gray-100 px-1 py-0.5 rounded">py server.py</code> to submit and track support requests.</p>`;
    return;
  }
  try {
    const data = await apiRequest('/api/support');
    const tickets = data.tickets || [];
    if (tickets.length === 0) {
      listEl.innerHTML = `<p class="text-xs text-gray-500">No help requests yet.</p>`;
      return;
    }
    listEl.innerHTML = tickets
      .map(
        (t) => `
          <div class="border border-gray-200 rounded-xl p-3 bg-white space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-[#14381E]">${escapeHtml(t.ticketCode)} — ${escapeHtml(t.subject)}</span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${t.status === 'Resolved' ? 'bg-[#EAF4EC] text-[#2E7D32]' : 'bg-amber-100 text-amber-800'}">
                ${escapeHtml(t.status)}
              </span>
            </div>
            <p class="text-xs text-gray-600">${escapeHtml(t.message)}</p>
            ${
              t.adminReply
                ? `<div class="bg-[#EAF4EC]/70 rounded-lg p-2 text-xs text-[#14381E]"><strong>FATAFAT Support:</strong> ${escapeHtml(t.adminReply)}</div>`
                : ''
            }
          </div>
        `
      )
      .join('');
  } catch (err) {
    listEl.innerHTML = `<p class="text-xs text-red-600">${escapeHtml(err.message)}</p>`;
  }
}

async function submitSupportTicket(e) {
  e.preventDefault();
  if (!apiAvailable) {
    showToast('Start server.py to send a help request');
    return;
  }
  const customerName = document.getElementById('help-name').value.trim();
  const orderCode = document.getElementById('help-order-code').value.trim();
  const subject = document.getElementById('help-subject').value.trim();
  const message = document.getElementById('help-message').value.trim();
  try {
    const res = await apiRequest('/api/support', {
      method: 'POST',
      body: JSON.stringify({
        customerName,
        email: state.user ? state.user.email : '',
        orderCode,
        subject,
        message
      })
    });
    document.getElementById('help-subject').value = '';
    document.getElementById('help-message').value = '';
    showToast(`Support ticket ${res.ticket.ticketCode} created`);
    await loadSupportTickets();
  } catch (err) {
    showToast(err.message);
  }
}

function setLanguage(lang) {
  const enBtn = document.getElementById('lang-en');
  const neBtn = document.getElementById('lang-ne');
  if (lang === 'NE') {
    document.documentElement.lang = 'ne';
    neBtn.className = 'font-semibold text-white hover:text-[#A5D6A7] transition';
    enBtn.className = 'font-normal text-white/75 hover:text-[#A5D6A7] transition';
    showToast('भाषा: नेपाली (Demo Preview)');
  } else {
    document.documentElement.lang = 'en';
    enBtn.className = 'font-semibold text-white hover:text-[#A5D6A7] transition';
    neBtn.className = 'font-normal text-white/75 hover:text-[#A5D6A7] transition';
    showToast('Language set to English');
  }
}

function toggleMobileMenu() {
  document.getElementById('mobile-nav-drawer').classList.toggle('hidden');
}

function toggleMobileSearch() {
  const bar = document.getElementById('mobile-search-bar');
  bar.classList.toggle('hidden');
  if (!bar.classList.contains('hidden')) {
    document.getElementById('mobile-search-input').focus();
  }
}

async function handleNewsletter(e) {
  e.preventDefault();
  const input = e.target.querySelector('input[type="email"]');
  const email = input ? input.value.trim() : '';

  if (apiAvailable && email) {
    try {
      const data = await apiRequest('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      e.target.reset();
      showToast(
        data.alreadySubscribed
          ? 'You are already subscribed to Fresh Mart deals!'
          : 'Subscribed! Use code FRESH10 at checkout.'
      );
      return;
    } catch (err) {
      showToast(err.message);
      return;
    }
  }

  e.target.reset();
  showToast('Subscribed! Use code FRESH10 at checkout.');
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className =
    'bg-[#14381E] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-fade-up pointer-events-auto';
  toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#81C784]"></span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 2600);
}

// ---------------------------------------------------------
// 9. INITIALIZE STOREFRONT ON LOAD
// ---------------------------------------------------------
async function bootstrapBackend() {
  try {
    const [marketData, stateData] = await Promise.all([
      apiRequest('/api/marketplace'),
      apiRequest('/api/state')
    ]);
    apiAvailable = true;
    if (Array.isArray(marketData.shops) && marketData.shops.length > 0) {
      SHOPS = marketData.shops;
    }
    if (Array.isArray(marketData.zones) && marketData.zones.length > 0) {
      ZONES = marketData.zones;
    }
    if (Array.isArray(marketData.products) && marketData.products.length > 0) {
      PRODUCTS = marketData.products;
    }
    renderShops();
    populateCheckoutZones();
    applyServerSessionState(stateData);
  } catch {
    // Graceful static fallback when opened without server.py
    apiAvailable = false;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('free-delivery-threshold').textContent = formatPrice(FREE_DELIVERY_THRESHOLD_NPR);
  updateAccountUI();
  renderShops();
  populateCheckoutZones();
  renderProducts();
  updateCartUI();
  bootstrapBackend();
});
