// 1. Konfigurasi Supabase Proyek Anda
const SUPABASE_URL = "https://hbewxxwuljlvpfvtekth.supabase.co";
const SUPABASE_ANON_KEY = "TEMPEL_ANON_PUBLIC_KEY_PANJANG_ANDA_DI_SINI";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let isRegisterMode = false;
let currentUser = null;

// Data Produk Aksesoris
const products = [
  { id: 1, name: "Jam Tangan Kulit Klasik", category: "Jam Tangan", price: 250000, icon: "⌚" },
  { id: 2, name: "Kacamata Hitam UV400", category: "Kacamata", price: 120000, icon: "🕶️" },
  { id: 3, name: "Kalung Liontin Minimalis", category: "Perhiasan", price: 95000, icon: "📿" },
  { id: 4, name: "Topi Baseball Polos", category: "Topi & Tas", price: 75000, icon: "🧢" },
  { id: 5, name: "Cincin Titanium Silver", category: "Perhiasan", price: 85000, icon: "💍" },
  { id: 6, name: "Tas Selempang Kanvas", category: "Topi & Tas", price: 145000, icon: "👜" },
  { id: 7, name: "Smartwatch Sport Edition", category: "Jam Tangan", price: 450000, icon: "⌚" },
  { id: 8, name: "Kacamata Anti Radiasi", category: "Kacamata", price: 110000, icon: "👓" }
];

let cart = [];

// ================= FITUR AUTENTIKASI SUPABASE =================

async function checkUserSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  updateAuthUI(session?.user || null);

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    updateAuthUI(session?.user || null);
  });
}

function updateAuthUI(user) {
  currentUser = user;
  const authSection = document.getElementById("auth-section");

  if (user) {
    authSection.innerHTML = `
      <div class="user-info">
        <span>👤 ${user.email}</span>
        <button class="logout-btn" onclick="logoutUser()">Keluar</button>
      </div>
    `;
  } else {
    authSection.innerHTML = `
      <button class="auth-btn" onclick="openAuthModal()">Masuk / Daftar</button>
    `;
  }
}

async function handleAuth(e) {
  e.preventDefault();
  const email = document.getElementById("auth-email").value;
  const password = document.getElementById("auth-password").value;
  const msgEl = document.getElementById("auth-message");
  const submitBtn = document.getElementById("auth-submit-btn");

  msgEl.style.color = "#64748b";
  msgEl.textContent = "Memproses...";
  submitBtn.disabled = true;

  if (isRegisterMode) {
    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    if (error) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = error.message;
    } else {
      msgEl.style.color = "#16a34a";
      msgEl.textContent = "Pendaftaran berhasil! Silakan cek email atau langsung masuk.";
      if (data.session) closeAuthModal();
    }
  } else {
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "Email atau password salah!";
    } else {
      closeAuthModal();
    }
  }

  submitBtn.disabled = false;
}

async function logoutUser() {
  await supabaseClient.auth.signOut();
  alert("Anda telah keluar dari akun.");
}

function openAuthModal() {
  document.getElementById("auth-modal").classList.add("open");
  document.getElementById("auth-message").textContent = "";
}

function closeAuthModal() {
  document.getElementById("auth-modal").classList.remove("open");
  document.getElementById("auth-form").reset();
}

function closeAuthOutside(e) {
  if (e.target.id === "auth-modal") closeAuthModal();
}

function toggleAuthMode(e) {
  e.preventDefault();
  isRegisterMode = !isRegisterMode;
  document.getElementById("auth-title").textContent = isRegisterMode ? "Daftar Akun Baru" : "Masuk Akun";
  document.getElementById("auth-submit-btn").textContent = isRegisterMode ? "Daftar" : "Masuk";
  document.getElementById("switch-text").textContent = isRegisterMode ? "Sudah punya akun?" : "Belum punya akun?";
  document.getElementById("switch-link").textContent = isRegisterMode ? "Masuk di sini" : "Daftar sekarang";
  document.getElementById("auth-message").textContent = "";
}

// ================= FITUR PRODUK & KERANJANG =================

function formatRupiah(angka) {
  return "Rp " + angka.toLocaleString("id-ID");
}

function renderProducts(filter = "Semua") {
  const productList = document.getElementById("product-list");
  productList.innerHTML = "";

  const filtered = filter === "Semua" 
    ? products 
    : products.filter(p => p.category === filter);

  filtered.forEach(product => {
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <div class="product-img">${product.icon}</div>
      <div class="product-info">
        <div>
          <div class="product-cat">${product.category}</div>
          <div class="product-title">${product.name}</div>
          <div class="product-price">${formatRupiah(product.price)}</div>
        </div>
        <button class="add-btn" onclick="addToCart(${product.id})">+ Tambah ke Keranjang</button>
      </div>
    `;
    productList.appendChild(card);
  });
}

function filterProducts(category, btn) {
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderProducts(category);
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.qty++;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  updateCartUI();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== id);
  }
  updateCartUI();
}

function updateCartUI() {
  const cartItemsEl = document.getElementById("cart-items");
  const cartCountEl = document.getElementById("cart-count");
  const cartTotalEl = document.getElementById("cart-total");

  cartItemsEl.innerHTML = "";
  let totalQty = 0;
  let totalPrice = 0;

  if (cart.length === 0) {
    cartItemsEl.innerHTML = "<p style='color: #64748b; text-align: center; margin-top: 2rem;'>Keranjang masih kosong.</p>";
  }

  cart.forEach(item => {
    totalQty += item.qty;
    totalPrice += item.price * item.qty;

    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <div>
        <strong>${item.name}</strong><br>
        <small>${formatRupiah(item.price)}</small>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="changeQty(${item.id}, -1)">-</button>
        <span>${item.qty}</span>
        <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
      </div>
    `;
    cartItemsEl.appendChild(div);
  });

  cartCountEl.textContent = totalQty;
  cartTotalEl.textContent = formatRupiah(totalPrice);
}

function toggleCart() {
  document.getElementById("cart-overlay").classList.toggle("open");
}

function closeCartOutside(e) {
  if (e.target.id === "cart-overlay") toggleCart();
}

function checkoutWhatsApp() {
  if (!currentUser) {
    alert("Silakan masuk (login) terlebih dahulu untuk melanjutkan pemesanan!");
    toggleCart();
    openAuthModal();
    return;
  }

  if (cart.length === 0) {
    alert("Keranjang belanja Anda masih kosong!");
    return;
  }

  let message = `Halo AksesorisKu, saya (${currentUser.email}) ingin memesan:\n\n`;
  let total = 0;

  cart.forEach((item, index) => {
    const subtotal = item.price * item.qty;
    total += subtotal;
    message += `${index + 1}. ${item.name} (${item.qty}x) - ${formatRupiah(subtotal)}\n`;
  });

  message += `\n*Total Pembayaran: ${formatRupiah(total)}*`;

  const phoneNumber = "6281234567890";
  const url = `https://wa.me{phoneNumber}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
}

// Inisialisasi Awal
checkUserSession();
renderProducts();
updateCartUI();
