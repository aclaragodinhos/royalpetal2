/* ============================================================
   ROYAL PETAL – script.js
   ============================================================ */

'use strict';

// PRODUCTS é definido em PRODUCTS.js, carregado antes deste script no HTML

/* -------------------- STATE -------------------- */
const state = {
  cart: [],
  activeFilters: { occasion: 'all', flower: 'all', price: 'all' },
  currentProduct: null,
  currentQty: 1,
  checkoutStep: 1,
  testimonialIndex: 0,
  theme: 'dark',
};

/* -------------------- UTILS -------------------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const formatPrice = (n) => `R$${n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},00`;

function formatCEP(v) {
  return v.replace(/\D/g, '').replace(/(\d{5})(\d{1,3})/, '$1-$2').slice(0, 9);
}

/* -------------------- THEME -------------------- */
function initTheme() {
  const saved = localStorage.getItem('rp-theme') || 'dark';
  applyTheme(saved);
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('rp-theme', theme);
  const icon = $('#theme-icon');
  if (icon) {
    icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }
}

$('#theme-toggle')?.addEventListener('click', () => {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
});

/* -------------------- HEADER SCROLL -------------------- */
window.addEventListener('scroll', () => {
  const header = $('#site-header');
  if (header) header.classList.toggle('scrolled', window.scrollY > 50);
}, { passive: true });

/* -------------------- HAMBURGER / SIDEBAR -------------------- */
const hamburger = $('#hamburger');
const sidebar = $('#sidebar');
const sidebarOverlay = $('#sidebar-overlay');
const sidebarClose = $('#sidebar-close');

function openSidebar() {
  sidebar?.classList.add('active');
  sidebarOverlay?.classList.add('active');
  hamburger?.classList.add('active');
  hamburger?.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

function closeSidebar() {
  sidebar?.classList.remove('active');
  sidebarOverlay?.classList.remove('active');
  hamburger?.classList.remove('active');
  hamburger?.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

hamburger?.addEventListener('click', openSidebar);
sidebarClose?.addEventListener('click', closeSidebar);
sidebarOverlay?.addEventListener('click', closeSidebar);

$$('.sidebar-link').forEach(link => {
  link.addEventListener('click', closeSidebar);
});

/* -------------------- SEARCH -------------------- */
const searchOverlay = $('#search-overlay');

$('#search-btn')?.addEventListener('click', () => {
  searchOverlay?.classList.add('active');
  setTimeout(() => $('#search-input')?.focus(), 100);
});

$('#search-close')?.addEventListener('click', () => {
  searchOverlay?.classList.remove('active');
});

searchOverlay?.addEventListener('click', (e) => {
  if (e.target === searchOverlay) searchOverlay.classList.remove('active');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    searchOverlay?.classList.remove('active');
    closeProductModal();
    closeCheckoutModal();
  }
});

/* -------------------- NAV ACTIVE -------------------- */
const sections = $$('section[id], div[id]');
const navLinks = $$('.nav-link');

const navObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.id;
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
      });
    }
  });
}, { rootMargin: '-40% 0px -40% 0px' });

sections.forEach(s => navObserver.observe(s));

/* -------------------- REVEAL ANIMATIONS -------------------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

function addReveal(el, cls = 'reveal', delay = '') {
  el.classList.add(cls);
  if (delay) el.classList.add(delay);
  revealObserver.observe(el);
}

/* -------------------- PRODUCT CARD BUILDER -------------------- */
function createProductCard(product) {
  const card = document.createElement('div');
  card.className = 'product-card reveal';
  card.innerHTML = `
    <div class="product-img-wrap">
      ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
      <button class="product-fav" aria-label="Favoritar" data-id="${product.id}">
        <i class="far fa-heart"></i>
      </button>
      <img
        src="${product.img}"
        alt="${product.name}"
        class="product-img"
        loading="lazy"
      />
    </div>
    <div class="product-info">
      <span class="product-tag">${product.tag}</span>
      <h3 class="product-name">${product.name}</h3>
      <p class="product-desc">${product.description}</p>
      <div class="product-footer">
        <span class="product-price">${formatPrice(product.price)}</span>
        <button class="product-add-btn" aria-label="Ver mais" data-id="${product.id}">
          <i class="fas fa-eye"></i>
        </button>
      </div>
    </div>
  `;

  // Open modal on click
  card.addEventListener('click', (e) => {
    if (!e.target.closest('.product-fav')) {
      openProductModal(product);
    }
  });

  // Fav button
  card.querySelector('.product-fav')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    btn.classList.toggle('active');
    btn.querySelector('i').className = btn.classList.contains('active')
      ? 'fas fa-heart' : 'far fa-heart';
  });

  revealObserver.observe(card);
  return card;
}

/* -------------------- RENDER BEST SELLERS -------------------- */
function renderBestSellers() {
  const grid = $('#bestsellers-grid');
  if (!grid) return;
  PRODUCTS.slice(0, 4).forEach((p, i) => {
    const card = createProductCard(p);
    card.classList.add(`reveal-delay-${i + 1 > 4 ? 4 : i + 1}`);
    grid.appendChild(card);
  });
}

/* -------------------- RENDER SHOP -------------------- */
function getFilteredProducts() {
  const { occasion, flower, price } = state.activeFilters;
  return PRODUCTS.filter(p => {
    if (occasion !== 'all' && p.occasion !== occasion) return false;
    if (flower !== 'all' && p.flower !== flower) return false;
    if (price !== 'all') {
      const [min, max] = price === '300+' ? [300, Infinity] : price.split('-').map(Number);
      if (p.price < min || p.price > (max || Infinity)) return false;
    }
    return true;
  });
}

function renderShop() {
  const grid = $('#shop-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const filtered = getFilteredProducts();
  if (filtered.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:3rem">Nenhum arranjo encontrado com esses filtros 🌸</p>`;
    return;
  }
  filtered.forEach(p => grid.appendChild(createProductCard(p)));
}

/* -------------------- FILTERS -------------------- */
$$('.pill').forEach(pill => {
  pill.addEventListener('click', () => {
    const filter = pill.dataset.filter;
    const value = pill.dataset.value;

    // Update UI
    $$(`[data-filter="${filter}"]`).forEach(p => p.classList.remove('active'));
    pill.classList.add('active');

    // Update state
    state.activeFilters[filter] = value;
    renderShop();
  });
});

$('#load-more')?.addEventListener('click', () => {
  // Demo: just show a message
  const btn = $('#load-more');
  btn.textContent = '✦ Você viu todos os nossos arranjos';
  btn.disabled = true;
  btn.style.opacity = '0.6';
});

/* -------------------- PRODUCT MODAL -------------------- */
const productModalOverlay = $('#product-modal-overlay');

function openProductModal(product) {
  state.currentProduct = product;
  state.currentQty = 1;

  $('#modal-tag').textContent = product.tag;
  $('#modal-title').textContent = product.name;
  $('#modal-description').textContent = product.description;
  $('#modal-price').textContent = formatPrice(product.price);
  $('#qty').value = 1;

  const mainImg = $('#modal-img');
  mainImg.src = product.img;
  mainImg.alt = product.name;

  // Thumbs
  const thumbsEl = $('#modal-thumbs');
  thumbsEl.innerHTML = '';
  product.imgs.forEach((src, i) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = product.name;
    img.className = `modal-thumb${i === 0 ? ' active' : ''}`;
    img.loading = 'lazy';
    img.addEventListener('click', () => {
      mainImg.src = src;
      $$('.modal-thumb').forEach(t => t.classList.remove('active'));
      img.classList.add('active');
    });
    thumbsEl.appendChild(img);
  });

  // Delivery date min = tomorrow
  const dateInput = $('#delivery-date');
  if (dateInput) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.min = tomorrow.toISOString().split('T')[0];
    dateInput.value = '';
  }

  $('#card-message').value = '';
  $('#char-count').textContent = '0/200';

  productModalOverlay?.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeProductModal() {
  productModalOverlay?.classList.remove('active');
  document.body.style.overflow = '';
}

$('#modal-close')?.addEventListener('click', closeProductModal);
productModalOverlay?.addEventListener('click', (e) => {
  if (e.target === productModalOverlay) closeProductModal();
});

// Char counter
$('#card-message')?.addEventListener('input', (e) => {
  const len = e.target.value.length;
  $('#char-count').textContent = `${len}/200`;
});

// Qty
$('#qty-minus')?.addEventListener('click', () => {
  const inp = $('#qty');
  if (state.currentQty > 1) { state.currentQty--; inp.value = state.currentQty; }
});

$('#qty-plus')?.addEventListener('click', () => {
  const inp = $('#qty');
  if (state.currentQty < 10) { state.currentQty++; inp.value = state.currentQty; }
});

// Add to cart from modal
$('#add-to-cart-modal')?.addEventListener('click', () => {
  if (!state.currentProduct) return;
  addToCart(state.currentProduct, state.currentQty);
  closeProductModal();
  openCart();
});

/* -------------------- CART -------------------- */
const cartSidebar = $('#cart-sidebar');
const cartOverlay = $('#cart-overlay');

function openCart() {
  cartSidebar?.classList.add('active');
  cartOverlay?.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  cartSidebar?.classList.remove('active');
  cartOverlay?.classList.remove('active');
  document.body.style.overflow = '';
}

$('#cart-btn')?.addEventListener('click', openCart);
$('#cart-close-btn')?.addEventListener('click', closeCart);
cartOverlay?.addEventListener('click', closeCart);
$('#cart-shop-link')?.addEventListener('click', closeCart);

function addToCart(product, qty = 1) {
  const existing = state.cart.find(i => i.id === product.id);
  if (existing) {
    existing.qty = Math.min(existing.qty + qty, 10);
  } else {
    state.cart.push({ ...product, qty });
  }
  renderCart();
  animateCartCount();
}

function removeFromCart(id) {
  state.cart = state.cart.filter(i => i.id !== id);
  renderCart();
}

function animateCartCount() {
  const count = $('#cart-count');
  if (!count) return;
  const total = state.cart.reduce((sum, i) => sum + i.qty, 0);
  count.textContent = total;
  count.classList.toggle('visible', total > 0);
  count.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300 });
}

function renderCart() {
  const list = $('#cart-items-list');
  const empty = $('#cart-empty');
  const footer = $('#cart-footer');
  if (!list) return;

  const isEmpty = state.cart.length === 0;
  if (empty) empty.style.display = isEmpty ? 'block' : 'none';
  if (footer) footer.style.display = isEmpty ? 'none' : 'flex';

  // Remove existing items (keep empty div)
  $$('.cart-item').forEach(el => el.remove());

  state.cart.forEach(item => {
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML = `
      <img src="${item.img}" alt="${item.name}" class="cart-item-img" loading="lazy" />
      <div class="cart-item-details">
        <p class="cart-item-name">${item.name}</p>
        <p class="cart-item-price">${formatPrice(item.price)} × ${item.qty}</p>
      </div>
      <button class="cart-item-remove" aria-label="Remover" data-id="${item.id}">
        <i class="fas fa-times"></i>
      </button>
    `;
    el.querySelector('.cart-item-remove')?.addEventListener('click', () => {
      removeFromCart(item.id);
      animateCartCount();
    });
    list.appendChild(el);
  });

  // Totals
  const subtotal = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  $('#cart-subtotal').textContent = formatPrice(subtotal);
  $('#cart-total').textContent = formatPrice(subtotal);
}

// CEP calc
$('#cep-input')?.addEventListener('input', (e) => {
  e.target.value = formatCEP(e.target.value);
});

$('#calc-cep-btn')?.addEventListener('click', () => {
  const cep = $('#cep-input')?.value;
  if (cep.length < 9) { alert('Por favor, insira um CEP válido.'); return; }
  const shipping = Math.random() < 0.5 ? 'Grátis 🎉' : `R$${(Math.random() * 20 + 10).toFixed(0)},00`;
  $('#cart-shipping').textContent = shipping;

  const subtotal = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shippingVal = shipping === 'Grátis 🎉' ? 0 : parseInt(shipping.replace(/\D/g, ''));
  $('#cart-total').textContent = formatPrice(subtotal + shippingVal);
});

/* -------------------- CHECKOUT -------------------- */
const checkoutOverlay = $('#checkout-overlay');

function openCheckoutModal(productName, price) {
  // If opening from subscription page directly
  if (productName && price) {
    state.cart = [{ id: 'sub', name: productName, price, qty: 1, img: 'https://images.unsplash.com/photo-1586348943529-beaae6c28db9?w=100&q=60' }];
    renderCart();
    animateCartCount();
  }
  goToCheckoutStep(1);
  checkoutOverlay?.classList.add('active');
  document.body.style.overflow = 'hidden';
  closeCart();
}

window.openCheckout = openCheckoutModal;

function closeCheckoutModal() {
  checkoutOverlay?.classList.remove('active');
  document.body.style.overflow = '';
}

$('#checkout-modal-close')?.addEventListener('click', closeCheckoutModal);
checkoutOverlay?.addEventListener('click', (e) => {
  if (e.target === checkoutOverlay) closeCheckoutModal();
});

$('#checkout-btn')?.addEventListener('click', () => {
  openCheckoutModal();
});

function goToCheckoutStep(step) {
  state.checkoutStep = step;

  // Update panels
  $$('.checkout-step-panel').forEach(p => p.classList.remove('active'));
  $(`#checkout-step-${step}`)?.classList.add('active');

  // Update step indicators
  $$('.step').forEach(s => {
    const n = parseInt(s.dataset.step);
    s.classList.remove('active', 'done');
    if (n === step) s.classList.add('active');
    else if (n < step) s.classList.add('done');
  });

  // Update order summary on step 3
  if (step === 3) updateOrderSummary();
}

$$('.btn-next').forEach(btn => {
  btn.addEventListener('click', () => {
    goToCheckoutStep(parseInt(btn.dataset.next));
  });
});

$$('.btn-back').forEach(btn => {
  btn.addEventListener('click', () => {
    goToCheckoutStep(parseInt(btn.dataset.prev));
  });
});

function updateOrderSummary() {
  const el = $('#checkout-order-summary');
  const totalEl = $('#checkout-total-display');
  if (!el) return;

  let total = 0;
  el.innerHTML = state.cart.map(item => {
    const lineTotal = item.price * item.qty;
    total += lineTotal;
    return `<div class="order-summary-item"><span>${item.name} ×${item.qty}</span><span>${formatPrice(lineTotal)}</span></div>`;
  }).join('');

  if (totalEl) totalEl.textContent = formatPrice(total);
}

// Payment options
$$('.payment-option').forEach(opt => {
  opt.addEventListener('click', () => {
    $$('.payment-option').forEach(o => o.classList.remove('active'));
    opt.classList.add('active');
  });
});

// CEP autofill checkout
$('#checkout-cep')?.addEventListener('input', (e) => {
  e.target.value = formatCEP(e.target.value);
});

// Delivery date min
const checkoutDate = $('#checkout-date');
if (checkoutDate) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  checkoutDate.min = tomorrow.toISOString().split('T')[0];
}

// Finish order
$('#finish-order-btn')?.addEventListener('click', () => {
  closeCheckoutModal();
  state.cart = [];
  renderCart();
  animateCartCount();
  $('#success-overlay')?.classList.add('active');
});

$('#success-close-btn')?.addEventListener('click', () => {
  $('#success-overlay')?.classList.remove('active');
  document.body.style.overflow = '';
});

/* -------------------- SUBSCRIPTION TABS -------------------- */
$$('.sub-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    $$('.sub-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    const target = tab.dataset.target;
    $$('.sub-panel').forEach(p => p.classList.remove('active'));
    $(`#${target}`)?.classList.add('active');
  });
});

/* -------------------- TESTIMONIALS CAROUSEL -------------------- */
function initTestimonialsCarousel() {
  const cards = $$('.testimonial-card');
  const dotsContainer = $('#carousel-dots');
  const track = $('#testimonials-track');

  // Only carousel on mobile
  const isMobile = () => window.innerWidth < 768;

  if (!dotsContainer || !track) return;

  // Build dots
  const count = cards.length;
  dotsContainer.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('button');
    dot.className = `carousel-dot${i === 0 ? ' active' : ''}`;
    dot.setAttribute('aria-label', `Depoimento ${i + 1}`);
    dot.addEventListener('click', () => gotoTestimonial(i));
    dotsContainer.appendChild(dot);
  }

  function gotoTestimonial(index) {
    if (!isMobile()) return;
    state.testimonialIndex = index;
    track.style.transform = `translateX(-${index * 100}%)`;
    $$('.carousel-dot').forEach((d, i) => d.classList.toggle('active', i === index));
  }

  $('#prev-testimonial')?.addEventListener('click', () => {
    const next = (state.testimonialIndex - 1 + cards.length) % cards.length;
    gotoTestimonial(next);
  });

  $('#next-testimonial')?.addEventListener('click', () => {
    const next = (state.testimonialIndex + 1) % cards.length;
    gotoTestimonial(next);
  });

  // Touch/swipe support
  let touchStartX = 0;
  track.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    if (!isMobile()) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      const next = diff > 0
        ? (state.testimonialIndex + 1) % cards.length
        : (state.testimonialIndex - 1 + cards.length) % cards.length;
      gotoTestimonial(next);
    }
  }, { passive: true });

  // Auto-advance
  let autoTimer = setInterval(() => {
    if (!isMobile()) return;
    gotoTestimonial((state.testimonialIndex + 1) % cards.length);
  }, 5000);

  track.addEventListener('mouseenter', () => clearInterval(autoTimer));
  track.addEventListener('mouseleave', () => {
    autoTimer = setInterval(() => {
      if (!isMobile()) return;
      gotoTestimonial((state.testimonialIndex + 1) % cards.length);
    }, 5000);
  });
}

/* -------------------- NEWSLETTER -------------------- */
$('#newsletter-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = $('#newsletter-email')?.value;
  if (!email) return;
  const btn = e.target.querySelector('button');
  btn.textContent = '✦ Obrigada por se inscrever!';
  btn.disabled = true;
  $('#newsletter-email').value = '';
});

/* -------------------- CHATBOT -------------------- */
const chatbotFab = $('#chatbot-fab');
const chatbotContainer = $('#chatbot-container');
const chatbotMessages = $('#chatbot-messages');
const chatbotInput = $('#chatbot-input');

const CHATBOT_RESPONSES = {
  romance: {
    quick: '💕 Para o amor, eu recomendo de coração o <strong>Encanto em Rosas</strong> (R$189) ou nossa magnífica <strong>Orquídea Imperial</strong> (R$349). Ambos chegam com embalagem premium e cartão personalizado. Qual deles fala mais com você?',
    suggestIds: [1, 5],
  },
  aniversario: {
    quick: '🎂 Para aniversários, o <strong>Sonho de Peônias</strong> é nossa escolha número 1! Flores grandes, vibrantes e perfumadas que fazem qualquer pessoa se sentir especial. Quer saber mais?',
    suggestIds: [2, 7],
  },
  condolencias: {
    quick: '🕊️ Para momentos delicados, o <strong>Serenidade Branca</strong> é nossa sugestão mais tocante — lírios e flores brancas em uma composição de profundo respeito e amparo. Estimamos seu momento.',
    suggestIds: [4],
  },
  decoracao: {
    quick: '🏡 Para decoração, a <strong>Orquídea Imperial</strong> em vaso de cerâmica é imbatível — dura semanas! Para arranjos trocados regularmente, considere nossa <strong>Assinatura Floral</strong>. Quer conhecer os planos?',
    suggestIds: [5],
  },
};

const FALLBACK_RESPONSES = [
  'Que lindo! Me conta mais sobre a ocasião e eu encontro o arranjo perfeito para você. 🌸',
  'Adorei! Você prefere flores mais romanticas como rosas e peônias, ou algo mais fresco e colorido?',
  'Seria um presente para alguém especial? Com prazer ajudo a escolher! 💐',
  'Posso sugerir nosso quiz de flores — me diz: a pessoa que vai receber prefere tons quentes ou frios?',
];

function addChatMessage(text, from = 'bot') {
  const div = document.createElement('div');
  div.className = `chat-msg ${from}`;
  div.innerHTML = `<div class="chat-bubble">${text}</div>`;
  chatbotMessages.appendChild(div);
  chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

function handleChatbotInput(text) {
  if (!text.trim()) return;
  addChatMessage(text, 'user');

  const lower = text.toLowerCase();
  let response = null;

  // Check quick replies
  for (const [key, data] of Object.entries(CHATBOT_RESPONSES)) {
    if (lower.includes(key) || lower.includes(key.slice(0, 5))) {
      response = data.quick;
      break;
    }
  }

  if (!response) {
    response = FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
  }

  setTimeout(() => addChatMessage(response, 'bot'), 600);
}

$$('.quick-reply').forEach(btn => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.reply;
    addChatMessage(btn.textContent, 'user');
    const data = CHATBOT_RESPONSES[key];
    if (data) {
      setTimeout(() => addChatMessage(data.quick, 'bot'), 600);
    }
    // Hide quick replies after first use
    $('#chatbot-quick-replies').style.display = 'none';
  });
});

$('#chatbot-send')?.addEventListener('click', () => {
  const val = chatbotInput.value.trim();
  handleChatbotInput(val);
  chatbotInput.value = '';
});

chatbotInput?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const val = chatbotInput.value.trim();
    handleChatbotInput(val);
    chatbotInput.value = '';
  }
});

// Toggle chatbot
chatbotFab?.addEventListener('click', () => {
  chatbotFab.classList.add('hidden');
  chatbotContainer?.classList.add('active');
});

$('#chatbot-toggle')?.addEventListener('click', () => {
  chatbotContainer?.classList.remove('active');
  chatbotFab?.classList.remove('hidden');
});

/* -------------------- REVEAL OBSERVER APPLY -------------------- */
function applyRevealToPage() {
  $$('.section-header').forEach((el, i) => addReveal(el, 'reveal'));
  $$('.feature-card').forEach((el, i) => addReveal(el, 'reveal', `reveal-delay-${(i % 4) + 1}`));
  $$('.blog-card').forEach(el => addReveal(el, 'reveal'));
  $$('.plan-card').forEach((el, i) => addReveal(el, 'reveal', `reveal-delay-${(i % 3) + 1}`));
  $$('.testimonial-card').forEach(el => addReveal(el, 'reveal'));
  $$('.about-content').forEach(el => addReveal(el, 'reveal-right'));
  $$('.about-images').forEach(el => addReveal(el, 'reveal-left'));
  $$('.stat').forEach((el, i) => addReveal(el, 'reveal', `reveal-delay-${(i % 3) + 1}`));
}

/* -------------------- INIT -------------------- */
function init() {
  initTheme();
  renderBestSellers();
  renderShop();
  initTestimonialsCarousel();
  applyRevealToPage();
}

document.addEventListener('DOMContentLoaded', init);
