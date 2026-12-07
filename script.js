const orderForm = document.getElementById("orderForm");
const confirmationCard = document.getElementById("confirmationCard");
const itemSelect = document.getElementById("itemSelect");
const quantityInput = document.getElementById("quantity");
const drinkOptions = document.getElementById("drinkOptions");
const addItemBtn = document.getElementById("addItemBtn");
const cartList = document.getElementById("cartList");
const cartCount = document.getElementById("cartCount");
const liveTotal = document.getElementById("liveTotal");
const pickupDateInput = document.getElementById("pickupDate");
const pickupTimeSelect = document.getElementById("pickupTime");
const slotNotice = document.getElementById("slotNotice");
const themeToggle = document.getElementById("themeToggle");
const newOrderBtn = document.getElementById("newOrderBtn");
const historySection = document.getElementById("historySection");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const toast = document.getElementById("toast");

let cart = [];


function getTodayLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split("T")[0];
}

const today = getTodayLocal();
pickupDateInput.min = today;
pickupDateInput.value = today;


let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}


function applySavedTheme() {
  const savedTheme = localStorage.getItem("kc_theme");
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeToggle.textContent = "Light Mode";
  }
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  themeToggle.textContent = isDark ? "Light Mode" : "Dark Mode";
  localStorage.setItem("kc_theme", isDark ? "dark" : "light");
});


function syncBuilderUI() {
  const selectedOpt = itemSelect.options[itemSelect.selectedIndex];
  const isDrink = selectedOpt.dataset.type === "drink";

  drinkOptions.classList.toggle("disabled", !isDrink);

  document.querySelectorAll(".menu-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.item === selectedOpt.value);
  });
}

document.querySelectorAll(".menu-card").forEach((card) => {
  card.addEventListener("click", () => {
    itemSelect.value = card.dataset.item;
    syncBuilderUI();
    showToast(`Selected ${card.dataset.item}`);
  });
});

itemSelect.addEventListener("change", syncBuilderUI);


function renderCart() {
  cartList.innerHTML = "";

  if (cart.length === 0) {
    cartList.innerHTML = `<li class="empty-cart">No items added yet. Select an item above and click "Add Item to Order".</li>`;
    cartCount.textContent = "0";
    liveTotal.textContent = "₱0";
    return;
  }

  let totalQty = 0;
  let grandTotal = 0;

  cart.forEach((entry, index) => {
    totalQty += entry.qty;
    grandTotal += entry.subtotal;

    const li = document.createElement("li");
    li.className = "cart-item";
    li.innerHTML = `
      <div>
        <strong>${entry.qty}x ${entry.name}</strong>
        ${entry.details ? `<span class="cart-item-meta">${entry.details}</span>` : ""}
      </div>
      <div class="cart-item-right">
        <span>₱${entry.subtotal.toLocaleString()}</span>
        <button type="button" class="remove-btn" data-index="${index}" aria-label="Remove item">×</button>
      </div>
    `;
    cartList.appendChild(li);
  });

  cartCount.textContent = totalQty;
  liveTotal.textContent = `₱${grandTotal.toLocaleString()}`;
  document.getElementById("cartError").textContent = "";
}

addItemBtn.addEventListener("click", () => {
  const selectedOpt = itemSelect.options[itemSelect.selectedIndex];
  const name = selectedOpt.value;
  const basePrice = Number(selectedOpt.dataset.price);
  const isDrink = selectedOpt.dataset.type === "drink";
  const qty = Math.max(1, Number(quantityInput.value) || 1);

  let extra = 0;
  let details = "";

  if (isDrink) {
    const temp = document.querySelector('input[name="temp"]:checked').value;
    const sizeEl = document.querySelector('input[name="size"]:checked');
    extra = Number(sizeEl.dataset.extra || 0);
    details = `${temp} • ${sizeEl.value}`;
  }

  const unitPrice = basePrice + extra;
  const existingIndex = cart.findIndex((i) => i.name === name && i.details === details);

  if (existingIndex > -1) {
    cart[existingIndex].qty += qty;
    cart[existingIndex].subtotal = cart[existingIndex].qty * unitPrice;
  } else {
    cart.push({
      name,
      details,
      qty,
      unitPrice,
      subtotal: qty * unitPrice,
    });
  }

  quantityInput.value = 1;
  renderCart();
  showToast(`Added ${qty}x ${name}`);
});

cartList.addEventListener("click", (e) => {
  if (e.target.classList.contains("remove-btn")) {
    const idx = Number(e.target.dataset.index);
    cart.splice(idx, 1);
    renderCart();
  }
});


function updateAvailableTimeSlots() {
  const selectedDate = pickupDateInput.value;
  const isToday = selectedDate === getTodayLocal();
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  let availableCount = 0;

  Array.from(pickupTimeSelect.options).forEach((opt) => {
    if (!opt.value) return;
    const [hh, mm] = opt.value.split(":").map(Number);
    const slotMinutes = hh * 60 + mm;

    if (isToday && slotMinutes <= currentMinutes) {
      opt.disabled = true;
      opt.textContent = `${opt.dataset.label} (Passed)`;
    } else {
      opt.disabled = false;
      opt.textContent = opt.dataset.label;
      availableCount++;
    }
  });

  if (pickupTimeSelect.selectedOptions[0]?.disabled) {
    pickupTimeSelect.value = "";
  }

  if (isToday && availableCount === 0) {
    slotNotice.textContent = "All pickup slots for today have passed. Please select tomorrow's date.";
    slotNotice.classList.remove("hidden");
  } else {
    slotNotice.classList.add("hidden");
  }
}

pickupDateInput.addEventListener("change", updateAvailableTimeSlots);


function setFieldError(inputEl, errorId, message) {
  const errorEl = document.getElementById(errorId);
  errorEl.textContent = message;
  if (inputEl) {
    inputEl.classList.toggle("invalid", Boolean(message));
  }
}

function isValidContact(value) {
  const cleaned = value.replace(/\s+/g, "");
  const phMobileRegex = /^09\d{9}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return phMobileRegex.test(cleaned) || emailRegex.test(cleaned);
}

function renderHistory() {
  const orders = JSON.parse(localStorage.getItem("kc_orders") || "[]");
  if (orders.length === 0) {
    historySection.classList.add("hidden");
    return;
  }

  historySection.classList.remove("hidden");
  historyList.innerHTML = "";

  orders.slice(0, 5).forEach((ord) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${ord.id}</strong> — ${ord.name}
        <span class="history-sub">${ord.itemsSummary} • ${ord.schedule}</span>
      </div>
      <strong>${ord.total}</strong>
    `;
    historyList.appendChild(li);
  });
}

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem("kc_orders");
  renderHistory();
  showToast("Order history cleared.");
});

orderForm.addEventListener("submit", (e) => {
  e.preventDefault();
  let isValid = true;

  const nameInput = document.getElementById("customerName");
  const contactInput = document.getElementById("contactInfo");
  const name = nameInput.value.trim();
  const contact = contactInput.value.trim();
  const date = pickupDateInput.value;
  const timeOption = pickupTimeSelect.options[pickupTimeSelect.selectedIndex];
  const notes = document.getElementById("notes").value.trim();

  if (cart.length === 0) {
    document.getElementById("cartError").textContent = "Please add at least one item to your order.";
    isValid = false;
  } else {
    document.getElementById("cartError").textContent = "";
  }

  if (name.length < 2) {
    setFieldError(nameInput, "nameError", "Please enter your full name.");
    isValid = false;
  } else {
    setFieldError(nameInput, "nameError", "");
  }

  if (!isValidContact(contact)) {
    setFieldError(contactInput, "contactError", "Enter a valid 11-digit mobile number (09XXXXXXXXX) or email.");
    isValid = false;
  } else {
    setFieldError(contactInput, "contactError", "");
  }

  if (!date || date < getTodayLocal()) {
    setFieldError(pickupDateInput, "dateError", "Please choose today or a future date.");
    isValid = false;
  } else {
    setFieldError(pickupDateInput, "dateError", "");
  }

  if (!pickupTimeSelect.value || timeOption.disabled) {
    setFieldError(pickupTimeSelect, "timeError", "Please select an available pickup time.");
    isValid = false;
  } else {
    setFieldError(pickupTimeSelect, "timeError", "");
  }

  if (!isValid) {
    showToast("Please fix the highlighted fields.");
    return;
  }

  const totalAmount = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const formattedTotal = `₱${totalAmount.toLocaleString()}`;
  const orderId = "KC-" + Math.floor(1000 + Math.random() * 9000);
  const formattedDate = new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const scheduleText = `${formattedDate} at ${timeOption.dataset.label}`;
  const itemsSummary = cart
    .map((i) => `${i.qty}x ${i.name}${i.details ? ` (${i.details})` : ""}`)
    .join(", ");

  document.getElementById("confName").textContent = name;
  document.getElementById("confOrderId").textContent = orderId;
  document.getElementById("confContact").textContent = contact;
  document.getElementById("confItems").textContent = itemsSummary;
  document.getElementById("confSchedule").textContent = scheduleText;
  document.getElementById("confNotes").textContent = notes || "None";
  document.getElementById("confTotal").textContent = formattedTotal;

  const existingOrders = JSON.parse(localStorage.getItem("kc_orders") || "[]");
  existingOrders.unshift({
    id: orderId,
    name,
    itemsSummary,
    schedule: scheduleText,
    total: formattedTotal,
  });
  localStorage.setItem("kc_orders", JSON.stringify(existingOrders));
  renderHistory();

  orderForm.classList.add("hidden");
  confirmationCard.classList.remove("hidden");
  showToast("Pre-order confirmed!");
});

newOrderBtn.addEventListener("click", () => {
  orderForm.reset();
  cart = [];
  renderCart();
  pickupDateInput.value = getTodayLocal();
  syncBuilderUI();
  updateAvailableTimeSlots();
  confirmationCard.classList.add("hidden");
  orderForm.classList.remove("hidden");
});

applySavedTheme();
syncBuilderUI();
updateAvailableTimeSlots();
renderHistory();