const pages = {
  landing: document.getElementById("landingPage"),
  auth: document.getElementById("authPage"),
  app: document.getElementById("appPage")
};

const sections = {
  dashboardSection: document.getElementById("dashboardSection"),
  productsSection: document.getElementById("productsSection"),
  salesSection: document.getElementById("salesSection"),
  reportsSection: document.getElementById("reportsSection")
};

const sectionTitle = document.getElementById("sectionTitle");
const welcomeText = document.getElementById("welcomeText");
const todayDate = document.getElementById("todayDate");
const productsTableBody = document.getElementById("productsTableBody");
const posProductGrid = document.getElementById("posProductGrid");
const cartList = document.getElementById("cartList");
const subtotalAmount = document.getElementById("subtotalAmount");
const totalAmount = document.getElementById("totalAmount");
const salesSummaryBody = document.getElementById("salesSummaryBody");

const dashboardTotalProducts = document.getElementById("dashboardTotalProducts");
const dashboardLowStock = document.getElementById("dashboardLowStock");
const dashboardSalesToday = document.getElementById("dashboardSalesToday");

const reportsSalesToday = document.getElementById("reportsSalesToday");
const reportsTotalProducts = document.getElementById("reportsTotalProducts");
const reportsLowStock = document.getElementById("reportsLowStock");

const productModal = document.getElementById("productModal");
const addProductForm = document.getElementById("addProductForm");
const productSearch = document.getElementById("productSearch");

let loggedInRole = "";
let salesToday = 0;

const products = [
  { id: 1, name: "Silk Blouse", price: 42.5, qty: 14 },
  { id: 2, name: "Denim Jacket", price: 78, qty: 4 },
  { id: 3, name: "Leather Belt", price: 25, qty: 0 },
  { id: 4, name: "Classic Heels", price: 55, qty: 7 },
  { id: 5, name: "Mini Handbag", price: 65, qty: 3 }
];

const cart = [];

function formatCurrency(value) {
  return `$${value.toFixed(2)}`;
}

function getStockStatus(qty) {
  if (qty <= 0) return { label: "Out of Stock", className: "out-stock", rowClass: "out-row" };
  if (qty <= 5) return { label: "Low Stock", className: "low-stock", rowClass: "low-row" };
  return { label: "In Stock", className: "in-stock", rowClass: "" };
}

function showPage(pageKey) {
  Object.values(pages).forEach((page) => page.classList.remove("active"));
  pages[pageKey].classList.add("active");
}

function showSection(sectionId) {
  Object.values(sections).forEach((section) => section.classList.remove("active"));
  sections[sectionId].classList.add("active");

  document.querySelectorAll(".nav-link[data-target]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.target === sectionId);
  });

  const labels = {
    dashboardSection: "Dashboard",
    productsSection: "Products",
    salesSection: "Sales",
    reportsSection: "Reports"
  };

  sectionTitle.textContent = labels[sectionId];
}

function renderProductsTable() {
  productsTableBody.innerHTML = "";

  products.forEach((product) => {
    const stock = getStockStatus(product.qty);
    const row = document.createElement("tr");
    if (stock.rowClass) row.classList.add(stock.rowClass);

    row.innerHTML = `
      <td data-field="name">${product.name}</td>
      <td data-field="price">${formatCurrency(product.price)}</td>
      <td data-field="qty">${product.qty}</td>
      <td><span class="status ${stock.className}">${stock.label}</span></td>
      <td>
        <div class="row-actions">
          <button class="action-btn" data-action="edit" data-id="${product.id}">Edit</button>
          <button class="action-btn" data-action="delete" data-id="${product.id}">Delete</button>
        </div>
      </td>
    `;

    productsTableBody.appendChild(row);
  });

  bindTableActions();
}

function bindTableActions() {
  productsTableBody.querySelectorAll("button[data-action='edit']").forEach((button) => {
    button.addEventListener("click", () => toggleEditRow(Number(button.dataset.id), button));
  });

  productsTableBody.querySelectorAll("button[data-action='delete']").forEach((button) => {
    button.addEventListener("click", () => {
      const id = Number(button.dataset.id);
      const index = products.findIndex((product) => product.id === id);
      if (index > -1) {
        products.splice(index, 1);
        renderAll();
      }
    });
  });
}

function toggleEditRow(productId, button) {
  const row = button.closest("tr");
  const isEditing = button.textContent === "Save";

  const nameCell = row.querySelector("td[data-field='name']");
  const priceCell = row.querySelector("td[data-field='price']");
  const qtyCell = row.querySelector("td[data-field='qty']");

  if (!isEditing) {
    nameCell.contentEditable = "true";
    priceCell.contentEditable = "true";
    qtyCell.contentEditable = "true";
    [nameCell, priceCell, qtyCell].forEach((cell) => cell.classList.add("editing"));
    button.textContent = "Save";
    return;
  }

  const item = products.find((product) => product.id === productId);
  const parsedPrice = Number(priceCell.textContent.replace(/[^\d.]/g, ""));
  const parsedQty = Number(qtyCell.textContent.replace(/[^\d]/g, ""));

  item.name = nameCell.textContent.trim() || item.name;
  item.price = Number.isFinite(parsedPrice) ? parsedPrice : item.price;
  item.qty = Number.isFinite(parsedQty) ? parsedQty : item.qty;

  renderAll();
}

function renderPosProducts() {
  const query = productSearch.value.trim().toLowerCase();
  const visibleProducts = products.filter((product) => product.name.toLowerCase().includes(query));

  posProductGrid.innerHTML = "";

  visibleProducts.forEach((product) => {
    const stock = getStockStatus(product.qty);
    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
      <strong>${product.name}</strong>
      <p>${formatCurrency(product.price)}</p>
      <p><span class="status ${stock.className}">${stock.label}</span></p>
      <button class="btn btn-secondary" data-add-id="${product.id}" ${product.qty <= 0 ? "disabled" : ""}>Add to Cart</button>
    `;

    posProductGrid.appendChild(card);
  });

  posProductGrid.querySelectorAll("button[data-add-id]").forEach((button) => {
    button.addEventListener("click", () => {
      addToCart(Number(button.dataset.addId));
    });
  });
}

function addToCart(productId) {
  const product = products.find((entry) => entry.id === productId);
  if (!product || product.qty <= 0) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    if (existing.qty < product.qty) existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  }

  renderCart();
}

function changeCartQty(productId, delta) {
  const item = cart.find((entry) => entry.id === productId);
  if (!item) return;

  const stock = products.find((entry) => entry.id === productId)?.qty ?? 0;
  const nextQty = item.qty + delta;

  if (nextQty <= 0) {
    removeFromCart(productId);
    return;
  }

  if (nextQty > stock) return;

  item.qty = nextQty;
  renderCart();
}

function removeFromCart(productId) {
  const index = cart.findIndex((item) => item.id === productId);
  if (index > -1) {
    cart.splice(index, 1);
    renderCart();
  }
}

function renderCart() {
  cartList.innerHTML = "";

  if (!cart.length) {
    cartList.innerHTML = '<p class="muted">No items selected.</p>';
  }

  cart.forEach((item) => {
    const itemRow = document.createElement("div");
    itemRow.className = "cart-item";
    itemRow.innerHTML = `
      <div class="cart-row">
        <strong>${item.name}</strong>
        <button class="action-btn" data-remove-id="${item.id}">Remove</button>
      </div>
      <div class="cart-row">
        <div class="qty-controls">
          <button data-qty-id="${item.id}" data-op="minus">-</button>
          <span>${item.qty}</span>
          <button data-qty-id="${item.id}" data-op="plus">+</button>
        </div>
        <strong>${formatCurrency(item.price * item.qty)}</strong>
      </div>
    `;
    cartList.appendChild(itemRow);
  });

  cartList.querySelectorAll("button[data-remove-id]").forEach((button) => {
    button.addEventListener("click", () => removeFromCart(Number(button.dataset.removeId)));
  });

  cartList.querySelectorAll("button[data-qty-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = Number(button.dataset.qtyId);
      const delta = button.dataset.op === "plus" ? 1 : -1;
      changeCartQty(id, delta);
    });
  });

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  subtotalAmount.textContent = formatCurrency(subtotal);
  totalAmount.textContent = formatCurrency(subtotal);
}

function completeSale() {
  if (!cart.length) {
    alert("Cart is empty. Add products before completing a sale.");
    return;
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  cart.forEach((item) => {
    const product = products.find((entry) => entry.id === item.id);
    if (product) {
      product.qty = Math.max(0, product.qty - item.qty);
    }
  });

  salesToday += total;

  const summaryRow = document.createElement("tr");
  summaryRow.innerHTML = `
    <td>${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
    <td>${cart.reduce((sum, item) => sum + item.qty, 0)} item(s)</td>
    <td>${formatCurrency(total)}</td>
  `;
  salesSummaryBody.prepend(summaryRow);

  cart.length = 0;
  alert(`Sale completed successfully. Total: ${formatCurrency(total)}`);
  renderAll();
}

function updateStats() {
  const totalProducts = products.length;
  const lowStockCount = products.filter((product) => product.qty > 0 && product.qty <= 5).length;

  dashboardTotalProducts.textContent = String(totalProducts);
  dashboardLowStock.textContent = String(lowStockCount);
  dashboardSalesToday.textContent = formatCurrency(salesToday);

  reportsSalesToday.textContent = formatCurrency(salesToday);
  reportsTotalProducts.textContent = String(totalProducts);
  reportsLowStock.textContent = String(lowStockCount);
}

function openModal() {
  productModal.classList.add("open");
  productModal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  productModal.classList.remove("open");
  productModal.setAttribute("aria-hidden", "true");
  addProductForm.reset();
}

function addProduct(event) {
  event.preventDefault();

  const name = document.getElementById("newProductName").value.trim();
  const price = Number(document.getElementById("newProductPrice").value);
  const qty = Number(document.getElementById("newProductQty").value);

  if (!name || !Number.isFinite(price) || !Number.isFinite(qty)) return;

  products.push({
    id: Date.now(),
    name,
    price,
    qty
  });

  closeModal();
  renderAll();
}

function renderAll() {
  renderProductsTable();
  renderPosProducts();
  renderCart();
  updateStats();
}

function bindEvents() {
  document.getElementById("goToAuthBtn").addEventListener("click", () => showPage("auth"));
  document.getElementById("heroStartBtn").addEventListener("click", () => showPage("auth"));

  document.getElementById("loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    loggedInRole = document.getElementById("roleSelect").value;
    if (!loggedInRole) return;

    welcomeText.textContent = `Welcome, ${loggedInRole}`;
    showPage("app");
    showSection("dashboardSection");
  });

  document.querySelectorAll(".nav-link[data-target]").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.target));
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    loggedInRole = "";
    document.getElementById("loginForm").reset();
    showPage("auth");
  });

  document.getElementById("openProductModalBtn").addEventListener("click", openModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  addProductForm.addEventListener("submit", addProduct);
  productModal.addEventListener("click", (event) => {
    if (event.target === productModal) closeModal();
  });

  productSearch.addEventListener("input", renderPosProducts);
  document.getElementById("completeSaleBtn").addEventListener("click", completeSale);
}

function initialize() {
  todayDate.textContent = new Date().toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  bindEvents();
  renderAll();
  showPage("landing");
}

initialize();
