import { getAllProducts, getCategories } from "./api/product"
import type { ProductItem } from "./api/type"
import { loginUser, registerUser, saveToken, removeToken, isLoggedIn } from "./api/auth";
import axios from "axios";


const mainProductsContent = document.querySelector("#main-card-products") as HTMLDivElement;
const filterDiv = document.querySelector(".categories-container") as HTMLDivElement;
const searchInput = document.querySelector(".search-box input") as HTMLInputElement;

const loginBtn = document.querySelector(".actions button:last-child") as HTMLButtonElement;
const authModal = document.getElementById("auth-modal") as HTMLDivElement;
const closeModalBtn = document.getElementById("close-modal-btn") as HTMLButtonElement;
const modalTitle = document.getElementById("modal-title") as HTMLHeadingElement;
const tabLogin = document.getElementById("tab-login") as HTMLButtonElement;
const tabRegister = document.getElementById("tab-register") as HTMLButtonElement;
const loginForm = document.getElementById("login-form") as HTMLFormElement;
const registerForm = document.getElementById("register-form") as HTMLFormElement;
const emailInput = document.getElementById("login-email") as HTMLInputElement;
const passwordInput = document.getElementById("login-password") as HTMLInputElement;
const registerName = document.getElementById("register-name") as HTMLInputElement;
const registerEmail = document.getElementById("register-email") as HTMLInputElement;
const registerPassword = document.getElementById("register-password") as HTMLInputElement;
const switchToRegister = document.getElementById("switch-to-register") as HTMLButtonElement;
const switchToLogin = document.getElementById("switch-to-login") as HTMLButtonElement;

const cartSidebar = document.getElementById("cart-sidebar") as HTMLDivElement;
const favSidebar = document.getElementById("fav-sidebar") as HTMLDivElement;
const overlay = document.getElementById("sidebar-overlay") as HTMLDivElement;
const cartCount = document.getElementById("cart-count") as HTMLSpanElement;
const cartTotal = document.getElementById("cart-total") as HTMLSpanElement;
const cartItemsEl = document.getElementById("cart-items") as HTMLDivElement;
const favItemsEl = document.getElementById("fav-items") as HTMLDivElement;
const openCartBtn = document.getElementById("open-cart-btn") as HTMLButtonElement;
const openFavBtn = document.getElementById("open-fav-btn") as HTMLButtonElement;
const closeCartBtn = document.getElementById("close-cart-btn") as HTMLButtonElement;
const closeFavBtn = document.getElementById("close-fav-btn") as HTMLButtonElement;


interface CartItem extends ProductItem { quantity: number }
let cart: CartItem[] = [];
let favourites: ProductItem[] = [];
let activeCategory: string = "all";
let searchQuery: string = "";
let debounceTimer: number;

function openSidebar(sidebar: HTMLDivElement) {
  sidebar.classList.remove("sidebar-hidden");
  overlay.classList.remove("overlay-hidden");
}
function closeSidebar(sidebar: HTMLDivElement) {
  sidebar.classList.add("sidebar-hidden");
  overlay.classList.add("overlay-hidden");
}

openCartBtn.addEventListener("click", () => openSidebar(cartSidebar));
openFavBtn.addEventListener("click", () => openSidebar(favSidebar));
closeCartBtn.addEventListener("click", () => closeSidebar(cartSidebar));
closeFavBtn.addEventListener("click", () => closeSidebar(favSidebar));
overlay.addEventListener("click", () => {
  closeSidebar(cartSidebar);
  closeSidebar(favSidebar);
});

function renderCart() {
  cartItemsEl.innerHTML = "";

  if (cart.length === 0) {
    cartItemsEl.innerHTML = "<p style='color:#64748b;text-align:center;margin-top:20px'>Cart is empty</p>";
    cartCount.textContent = "0";
    cartTotal.textContent = "$0.00";
    return;
  }

  let total = 0;
  cart.forEach(item => {
    total += item.price * item.quantity;
    cartItemsEl.innerHTML += `
      <div class="sidebar-item">
        <img src="${item.imageUrl}" alt="${item.title}">
        <div class="sidebar-item-info">
          <h4>${item.title}</h4>
          <p>${item.category}</p>
          <div class="sidebar-item-controls">
            <button onclick="changeQty('${item.id}', -1)">−</button>
            <span>${item.quantity}</span>
            <button onclick="changeQty('${item.id}', 1)">+</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
          <span class="sidebar-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
          <button class="sidebar-item-delete" onclick="removeFromCart('${item.id}')">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    `;
  });

  cartCount.textContent = String(cart.reduce((sum, i) => sum + i.quantity, 0));
  cartTotal.textContent = `$${total.toFixed(2)}`;
}

// ---- Favourites ----
function renderFavourites() {
  favItemsEl.innerHTML = "";

  if (favourites.length === 0) {
    favItemsEl.innerHTML = "<p style='color:#64748b;text-align:center;margin-top:20px'>No favourites yet</p>";
    return;
  }

  favourites.forEach(item => {
    favItemsEl.innerHTML += `
      <div class="sidebar-item">
        <img src="${item.imageUrl}" alt="${item.title}">
        <div class="sidebar-item-info">
          <h4>${item.title}</h4>
          <p>${item.category}</p>
          <span class="sidebar-item-price">$${item.price}</span>
        </div>
        <button class="sidebar-item-delete" onclick="removeFromFav('${item.id}')">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `;
  });
}

// ---- Global functions for inline onclick ----
(window as any).changeQty = (id: string, delta: number) => {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) cart = cart.filter(i => i.id !== id);
  renderCart();
};

(window as any).removeFromCart = (id: string) => {
  cart = cart.filter(i => i.id !== id);
  renderCart();
};

(window as any).removeFromFav = (id: string) => {
  favourites = favourites.filter(i => i.id !== id);
  renderFavourites();
  // удаляем красный цвет с сердечка
  const btn = document.querySelector(`.btn-icon[data-id="${id}"]`) as HTMLButtonElement;
  if (btn) {
    btn.classList.remove("active");
    btn.querySelector("i")!.className = "fa-regular fa-heart";
  }
};


function showLoad(show: boolean) {
  if (show) {
    mainProductsContent.innerHTML = `<div class="loading show" id="loading">Loading ...</div>`;
  } else {
    const loadingCard = document.getElementById("loading");
    if (loadingCard) loadingCard.classList.remove("show");
  }
}

function renderAllProduct(products: ProductItem[]) {
  mainProductsContent.innerHTML = "";

  if (products.length === 0) {
    mainProductsContent.innerHTML = "<p>No products found</p>";
    return;
  }

  products.forEach(product => {
    const isFav = favourites.some(f => f.id === product.id);
    mainProductsContent.innerHTML += `
      <div class="card-item"
        data-id="${product.id}"
        data-title="${product.title}"
        data-price="${product.price}"
        data-image="${product.imageUrl}"
        data-category="${product.category}">
        <div class="product-image">
          <img class="product-image" src="${product.imageUrl}" alt="${product.title}">
          <div class="four">
            <button class="btn btn-icon ${isFav ? "active" : ""}" data-id="${product.id}">
              <i class="${isFav ? "fa-solid" : "fa-regular"} fa-heart"></i>
            </button>
          </div>
        </div>
        <div class="card-item-content">
          <div class="card-item-main">
            <span class="card-item-category">${product.category}</span>
            <h2 class="card-item-title">${product.title}</h2>
          </div>
          <div class="card-footer">
            <span class="price">${product.price}$</span>
            <button class="btn add-to-cart-btn">
              <i class="fa-solid fa-cart-arrow-down"></i>
              <span>Add to cart</span>
            </button>
          </div>
        </div>
      </div>
    `;
  });
}

function renderFilterBtns(categories: string[]): void {
  if (!filterDiv) return;
  filterDiv.innerHTML =
    `<button class="${activeCategory === "all" ? "category-btn-active" : ""}">All</button>` +
    categories.map(cat => {
      const isActive = activeCategory === cat.toLowerCase();
      return `<button class="${isActive ? "category-btn-active" : ""}">${cat}</button>`;
    }).join("");
  setupFilters();
}

function setupFilters(): void {
  const btns = document.querySelectorAll<HTMLButtonElement>(".categories-container button");
  btns.forEach(btn => {
    btn.addEventListener("click", async () => {
      btns.forEach(b => b.classList.remove("category-btn-active"));
      btn.classList.add("category-btn-active");
      const selectedCategory = btn.textContent?.trim() || "All";
      activeCategory = selectedCategory.toLowerCase();
      try {
        showLoad(true);
        const paramCategory = activeCategory === "all" ? undefined : selectedCategory;
        const products = await getAllProducts(undefined, paramCategory);
        renderAllProduct(products);
      } catch (error) {
        console.error("Error filtering products:", error);
      } finally {
        showLoad(false);
      }
    });
  });
}

async function updateProducts() {
  try {
    showLoad(true);
    const paramCategory = activeCategory === "all" ? undefined : activeCategory;
    const paramQuery = searchQuery.trim() === "" ? undefined : searchQuery.toUpperCase();
    const products = await getAllProducts(paramQuery, paramCategory);
    renderAllProduct(products);
  } catch (error) {
    console.error("Ошибка обновления товаров:", error);
  } finally {
    showLoad(false);
  }
}

searchInput.addEventListener("input", (event) => {
  searchQuery = (event.target as HTMLInputElement).value;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => updateProducts(), 400);
});

async function initApp() {
  try {
    showLoad(true);
    const [products, categories] = await Promise.all([getAllProducts(), getCategories()]);
    renderAllProduct(products);
    renderFilterBtns(categories);
  } catch (error) {
    console.error("Initialization error:", error);
  } finally {
    showLoad(false);
  }
}


function showLoginTab() {
  tabLogin.classList.add("active");
  tabRegister.classList.remove("active");
  loginForm.classList.remove("form-hidden");
  registerForm.classList.add("form-hidden");
  modalTitle.textContent = "Welcome back";
}

function showRegisterTab() {
  tabRegister.classList.add("active");
  tabLogin.classList.remove("active");
  registerForm.classList.remove("form-hidden");
  loginForm.classList.add("form-hidden");
  modalTitle.textContent = "Create account";
}

function updateAuthUI() {
  if (isLoggedIn()) {
    loginBtn.innerHTML = `<i class="fa-regular fa-circle-user"></i><span>Profile</span>`;
  } else {
    loginBtn.innerHTML = `<i class="fa-regular fa-circle-user"></i><span>Log in</span>`;
  }
}

loginBtn.addEventListener("click", () => {
  if (isLoggedIn()) { removeToken(); updateAuthUI(); return; }
  authModal.classList.remove("modal-hidden");
  showLoginTab();
});

closeModalBtn.addEventListener("click", () => authModal.classList.add("modal-hidden"));
authModal.addEventListener("click", (e) => { if (e.target === authModal) authModal.classList.add("modal-hidden"); });
tabLogin.addEventListener("click", showLoginTab);
tabRegister.addEventListener("click", showRegisterTab);
switchToRegister.addEventListener("click", showRegisterTab);
switchToLogin.addEventListener("click", showLoginTab);

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = loginForm.querySelector(".submit-login-btn") as HTMLButtonElement;
  submitBtn.disabled = true; submitBtn.innerText = "Loading...";
  try {
    const response = await loginUser(emailInput.value.trim(), passwordInput.value);
    saveToken(response.data.token);
    authModal.classList.add("modal-hidden");
    loginForm.reset();
    updateAuthUI();
  } catch (error) {
    alert(axios.isAxiosError(error) ? error.response?.data?.message || "Неверный Email или Пароль!" : "Ошибка");
  } finally {
    submitBtn.disabled = false; submitBtn.innerText = "Login";
  }
});

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = registerForm.querySelector(".submit-login-btn") as HTMLButtonElement;
  submitBtn.disabled = true; submitBtn.innerText = "Loading...";
  try {
    const response = await registerUser(registerName.value.trim(), registerEmail.value.trim(), registerPassword.value);
    saveToken(response.data.token);
    authModal.classList.add("modal-hidden");
    registerForm.reset();
    updateAuthUI();
  } catch (error) {
    alert(axios.isAxiosError(error) ? error.response?.data?.message || "Ошибка регистрации!" : "Ошибка");
  } finally {
    submitBtn.disabled = false; submitBtn.innerText = "Create account";
  }
});

updateAuthUI();
initApp();