const API_BASE = "/api";

function apiFetch(path, options) {
  options = options || {};
  const headers = {
    "Content-Type": "application/json",
  };

  if (window.auth && window.auth.getAuthHeaders) {
    Object.assign(headers, window.auth.getAuthHeaders());
  }
  if (options.headers) {
    Object.assign(headers, options.headers);
  }

  const fetchOptions = {
    headers: headers,
  };

  if (options.method) fetchOptions.method = options.method;
  if (options.body) fetchOptions.body = options.body;

  return fetch(`${API_BASE}${path}`, fetchOptions)
    .then(function (response) {
      return response
        .json()
        .catch(function () {
          return { success: false, message: "Unable to parse server response" };
        })
        .then(function (result) {
          if (response.status === 401) {
            if (window.auth && window.auth.logout) window.auth.logout();
            return {
              success: false,
              message: "Session expired. Please login again.",
            };
          }
          return Object.assign({}, result, { status: response.status });
        });
    })
    .catch(function (error) {
      return { success: false, message: "Network error: " + error.message };
    });
}

const state = {
  fuelTypes: [],
};

window.addEventListener("DOMContentLoaded", function () {
  try {
    initNavigation();
    initForms();
    initPageLoaders();

    if (window.auth && window.auth.isLoggedIn && window.auth.isLoggedIn()) {
      loadCurrentUser().then(function () {
        showPage(window.location.hash.substring(1) || "dashboard");
      });
    } else {
      showPage("login");
    }
  } catch (err) {
    console.error("DOMContentLoaded error:", err);
  }
});

function initNavigation() {
  const links = document.querySelectorAll(".sidebar a");
  links.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      const page = link.getAttribute("data-page");
      if (page) {
        showPage(page);
      }
    });
  });

  const menuToggle = document.querySelector(".menu-toggle");
  const sidebar = document.querySelector(".sidebar");
  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", function () {
      sidebar.classList.toggle("open");
    });
  }
}

function initForms() {
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const email = (document.getElementById("login-email") || {}).value || "";
      const password =
        (document.getElementById("login-password") || {}).value || "";
      if (window.auth && window.auth.login) {
        window.auth
          .login(email.trim(), password.trim())
          .then(function (response) {
            if (response) {
              loadCurrentUser().then(function () {
                showPage("dashboard");
              });
            }
          });
      }
    });
  }

  const registerForm = document.getElementById("register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const full_name =
        (document.getElementById("register-name") || {}).value || "";
      const email =
        (document.getElementById("register-email") || {}).value || "";
      const phone =
        (document.getElementById("register-phone") || {}).value || "";
      const password =
        (document.getElementById("register-password") || {}).value || "";
      if (window.auth && window.auth.register) {
        window.auth
          .register(
            full_name.trim(),
            email.trim(),
            phone.trim(),
            password.trim(),
          )
          .then(function (response) {
            if (response) {
              loadCurrentUser().then(function () {
                showPage("dashboard");
              });
            }
          });
      }
    });
  }

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      if (window.auth && window.auth.logout) {
        window.auth.logout();
      }
    });
  }

  const orderForm = document.getElementById("orderForm");
  if (orderForm) {
    orderForm.addEventListener("submit", handleOrderSubmit);
  }

  const addItemBtn = document.getElementById("addItemBtn");
  if (addItemBtn) {
    addItemBtn.addEventListener("click", addFuelItemRow);
  }

  const trackBtn = document.getElementById("trackBtn");
  if (trackBtn) {
    trackBtn.addEventListener("click", function (event) {
      event.preventDefault();
      loadTrackingResult();
    });
  }

  const assignForm = document.getElementById("assignForm");
  if (assignForm) {
    assignForm.addEventListener("submit", handleAssignDelivery);
  }

  const paymentForm = document.getElementById("paymentForm");
  if (paymentForm) {
    paymentForm.addEventListener("submit", handlePaymentSubmit);
  }

  const customerForm = document.getElementById("customerForm");
  if (customerForm) {
    customerForm.addEventListener("submit", handleCustomerSubmit);
  }

  const fuelForm = document.getElementById("fuelForm");
  if (fuelForm) {
    fuelForm.addEventListener("submit", handleFuelSubmit);
  }
}

function initPageLoaders() {
  window.addEventListener("hashchange", function () {
    const page = window.location.hash.substring(1) || "dashboard";
    if (!window.auth || !window.auth.isLoggedIn || !window.auth.isLoggedIn()) {
      if (page !== "login" && page !== "register") {
        showPage("login");
        return;
      }
    }
    showPage(page);
  });
}

function loadCurrentUser() {
  return apiFetch("/customers/me").then(function (response) {
    if (response.success && response.data) {
      if (window.auth) {
        window.auth.customer = response.data;
        localStorage.setItem("customer", JSON.stringify(response.data));
      }
    }
    return response;
  });
}

function showPage(pageKey) {
  let pageId = pageKey;
  if (!pageId.startsWith("page-")) {
    pageId = "page-" + pageKey;
  }

  const pageElement = document.getElementById(pageId);
  if (!pageElement) {
    console.warn("Page not found: " + pageId);
    return;
  }

  if (!window.auth || !window.auth.isLoggedIn || !window.auth.isLoggedIn()) {
    if (pageId !== "page-login" && pageId !== "page-register") {
      window.location.hash = "login";
      return showPage("login");
    }
  }

  const pages = document.querySelectorAll(".page");
  pages.forEach(function (page) {
    page.style.display = "none";
  });
  pageElement.style.display = "block";

  const links = document.querySelectorAll(".sidebar a");
  links.forEach(function (link) {
    link.classList.remove("active");
  });

  const activeLink = document.querySelector(
    '.sidebar a[data-page="' + pageKey + '"]',
  );
  if (activeLink) {
    activeLink.classList.add("active");
  }

  window.location.hash = pageKey;

  const titles = {
    dashboard: "Dashboard",
    orders: "Orders",
    "new-order": "New Order",
    tracking: "Tracking",
    deliveries: "Deliveries",
    payments: "Payments",
    customers: "Customers",
    "fuel-types": "Fuel Types",
    login: "Login",
    register: "Register",
  };

  const title = titles[pageKey] || "FuelDrop";
  document.title = title;
  const pageTitleEl = document.getElementById("pageTitle");
  if (pageTitleEl) {
    pageTitleEl.textContent = title;
  }

  loadPageData(pageKey);
}

function loadPageData(pageKey) {
  switch (pageKey) {
    case "dashboard":
      loadDashboard();
      break;
    case "orders":
      loadOrders();
      break;
    case "new-order":
      prepareNewOrder();
      break;
    case "tracking":
      loadTrackingTable();
      break;
    case "deliveries":
      loadDeliveryPersons();
      loadDeliveries();
      break;
    case "payments":
      loadPayments();
      loadPaymentMethods();
      break;
    case "customers":
      loadCustomers();
      break;
    case "fuel-types":
      loadFuelTypes();
      break;
  }
}

function loadDashboard() {
  apiFetch("/orders/stats").then(function (statsResponse) {
    if (statsResponse.success && statsResponse.data) {
      const el1 = document.getElementById("statOrders");
      if (el1) el1.textContent = statsResponse.data.total_orders;

      const el2 = document.getElementById("statRevenue");
      if (el2)
        el2.textContent = "₹ " + statsResponse.data.total_revenue.toFixed(2);

      const el3 = document.getElementById("statPending");
      if (el3) el3.textContent = statsResponse.data.pending_orders;

      const el4 = document.getElementById("statDelivered");
      if (el4) el4.textContent = statsResponse.data.delivered_orders;

      const el5 = document.getElementById("statCustomers");
      if (el5) el5.textContent = statsResponse.data.total_customers;
    }
  });

  apiFetch("/orders").then(function (recentResponse) {
    const container = document.getElementById("dashRecentOrders");
    if (!container) return;

    if (!recentResponse.success) {
      container.innerHTML =
        "<div class='error'>" +
        (recentResponse.message || "Unable to load recent orders.") +
        "</div>";
      return;
    }

    const rows = (recentResponse.data || []).slice(0, 5);
    if (!rows.length) {
      container.innerHTML =
        "<div class='empty'>No recent orders available.</div>";
      return;
    }

    let html =
      "<table class='table-full'><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead><tbody>";
    rows.forEach(function (order) {
      const customerName =
        order.customer_id && order.customer_id.full_name
          ? order.customer_id.full_name
          : "-";
      const date = new Date(order.created_at).toLocaleDateString();
      html +=
        "<tr><td>" +
        order.order_id +
        "</td><td>" +
        customerName +
        "</td><td>₹ " +
        order.total_amount.toFixed(2) +
        "</td><td>" +
        order.status +
        "</td><td>" +
        date +
        "</td></tr>";
    });
    html += "</tbody></table>";

    container.innerHTML = html;
  });
}

function loadOrders() {
  apiFetch("/orders").then(function (response) {
    const container = document.getElementById("ordersTable");
    if (!container) return;
    if (!response.success) {
      container.innerHTML =
        "<div class='error'>" +
        (response.message || "Unable to load orders.") +
        "</div>";
      return;
    }

    if (!response.data || !response.data.length) {
      container.innerHTML = "<div class='empty'>No orders found.</div>";
      return;
    }

    let html =
      "<table class='table-full'><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead><tbody>";
    response.data.forEach(function (order) {
      const customerName =
        order.customer_id && order.customer_id.full_name
          ? order.customer_id.full_name
          : "-";
      html +=
        "<tr><td>" +
        order.order_id +
        "</td><td>" +
        customerName +
        "</td><td>₹ " +
        order.total_amount.toFixed(2) +
        "</td><td>" +
        order.status +
        "</td><td>" +
        new Date(order.created_at).toLocaleString() +
        "</td></tr>";
    });
    html += "</tbody></table>";
    container.innerHTML = html;
  });
}

function prepareNewOrder() {
  fetchFuelTypes().then(function (fuelTypes) {
    state.fuelTypes = fuelTypes;
    if (!fuelTypes.length) {
      document.getElementById("fuelItemsContainer").innerHTML =
        "<div class='empty'>Please add a fuel type before placing an order.</div>";
      return;
    }
    document.getElementById("fuelItemsContainer").innerHTML = "";
    addFuelItemRow();
  });
}

function fetchFuelTypes() {
  return apiFetch("/fuel").then(function (response) {
    return response.success ? response.data : [];
  });
}

function createFuelItemRow(item = {}) {
  const container = document.getElementById("fuelItemsContainer");
  if (!container) return;

  const row = document.createElement("div");
  row.className = "form-grid item-row";
  row.innerHTML = `
    <div class="form-group">
      <label>Fuel Type</label>
      <select class="fuel-select" required>
        <option value="">Select fuel</option>
        ${state.fuelTypes
          .map(
            (fuel) => `
              <option value="${fuel._id}" ${fuel._id === item.fuel_type_id ? "selected" : ""}>
                ${fuel.name} — ₹${fuel.price_per_unit.toFixed(2)}/${fuel.unit}
              </option>
            `,
          )
          .join("")}
      </select>
    </div>
    <div class="form-group">
      <label>Quantity</label>
      <input type="number" min="0" step="0.01" class="item-quantity" value="${item.quantity ?? 1}" required />
    </div>
    <div class="form-group" style="align-self:flex-end;">
      <button type="button" class="btn btn-secondary remove-item">Remove</button>
    </div>
  `;
  container.appendChild(row);

  row.querySelector(".remove-item")?.addEventListener("click", () => {
    container.removeChild(row);
  });
}

function addFuelItemRow() {
  if (!state.fuelTypes || !state.fuelTypes.length) {
    fetchFuelTypes().then(function (fuelTypes) {
      state.fuelTypes = fuelTypes;
      createFuelItemRow();
    });
  } else {
    createFuelItemRow();
  }
}

function handleOrderSubmit(event) {
  event.preventDefault();
  const orderCustomerId =
    window.auth && window.auth.customer ? window.auth.customer.id : null;
  if (!orderCustomerId) {
    if (window.auth && window.auth.logout) window.auth.logout();
    return;
  }

  const items = Array.from(document.querySelectorAll(".fuel-select"))
    .map(function (select, index) {
      const quantityInput = document.querySelectorAll(".item-quantity")[index];
      return {
        fuel_type_id: select.value,
        quantity: Number(quantityInput ? quantityInput.value : 0) || 0,
      };
    })
    .filter(function (item) {
      return item.fuel_type_id && item.quantity > 0;
    });

  if (!items.length) {
    if (window.auth && window.auth.showToast)
      window.auth.showToast("Add at least one fuel item.", "error");
    return;
  }

  const body = {
    customer_id: orderCustomerId,
    notes: document.getElementById("orderNotes")
      ? document.getElementById("orderNotes").value
      : null,
    items: items,
  };

  apiFetch("/orders", {
    method: "POST",
    body: JSON.stringify(body),
  }).then(function (response) {
    if (response.success) {
      if (window.auth && window.auth.showToast)
        window.auth.showToast("Order created successfully.", "success");
      showPage("orders");
    } else {
      if (window.auth && window.auth.showToast)
        window.auth.showToast(
          response.message || "Unable to create order.",
          "error",
        );
    }
  });
}

function loadTrackingResult() {
  const orderId = document.getElementById("trackOrderId")
    ? document.getElementById("trackOrderId").value.trim()
    : "";
  if (!orderId) {
    if (window.auth && window.auth.showToast)
      window.auth.showToast("Enter an order ID.", "error");
    return;
  }

  apiFetch("/tracking/" + orderId).then(function (response) {
    const container = document.getElementById("trackingResult");
    if (!container) return;
    if (!response.success) {
      container.innerHTML =
        "<div class='error'>" +
        (response.message || "Tracking not available.") +
        "</div>";
      return;
    }

    const data = response.data;
    container.innerHTML =
      "<div class='track-card'><div class='track-field'><span class='track-label'>Order</span><span class='track-value'>" +
      (data.order_id ? data.order_id.order_id : orderId) +
      "</span></div><div class='track-field'><span class='track-label'>Status</span><span class='track-value'>" +
      data.status +
      "</span></div><div class='track-field'><span class='track-label'>Delivery Person</span><span class='track-value'>" +
      (data.person_id ? data.person_id.full_name : "Unassigned") +
      "</span></div><div class='track-field'><span class='track-label'>Location</span><span class='track-value'>" +
      (data.latitude || "-") +
      ", " +
      (data.longitude || "-") +
      "</span></div><div class='track-field'><span class='track-label'>Scheduled</span><span class='track-value'>" +
      (data.scheduled_at ? new Date(data.scheduled_at).toLocaleString() : "-") +
      "</span></div></div>";
  });
}

function loadTrackingTable() {
  apiFetch("/tracking").then(function (response) {
    const container = document.getElementById("trackingTable");
    if (!container) return;
    if (!response.success) {
      container.innerHTML =
        "<div class='error'>" +
        (response.message || "Unable to load tracking.") +
        "</div>";
      return;
    }

    if (!response.data || !response.data.length) {
      container.innerHTML =
        "<div class='empty'>No active deliveries found.</div>";
      return;
    }

    let html =
      "<table class='table-full'><thead><tr><th>Order</th><th>Status</th><th>Person</th><th>Location</th><th>Scheduled</th></tr></thead><tbody>";
    response.data.forEach(function (delivery) {
      html +=
        "<tr><td>" +
        (delivery.order_id ? delivery.order_id.order_id : "-") +
        "</td><td>" +
        delivery.status +
        "</td><td>" +
        (delivery.delivery_person || "-") +
        "</td><td>" +
        (delivery.latitude || "-") +
        ", " +
        (delivery.longitude || "-") +
        "</td><td>" +
        (delivery.scheduled_at
          ? new Date(delivery.scheduled_at).toLocaleString()
          : "-") +
        "</td></tr>";
    });
    html += "</tbody></table>";
    container.innerHTML = html;
  });
}

function loadDeliveryPersons() {
  apiFetch("/delivery/persons").then(function (response) {
    const select = document.getElementById("assignPerson");
    if (!select) return;
    if (!response.success) {
      select.innerHTML = "<option value=''>Unable to load persons</option>";
      return;
    }

    let html = "<option value=''>Select delivery person</option>";
    (response.data || []).forEach(function (person) {
      html +=
        "<option value='" +
        person._id +
        "'>" +
        person.full_name +
        " (" +
        (person.vehicle_no || "N/A") +
        ")</option>";
    });
    select.innerHTML = html;
  });
}

function loadDeliveries() {
  apiFetch("/delivery").then(function (response) {
    const container = document.getElementById("deliveriesTable");
    if (!container) return;
    if (!response.success) {
      container.innerHTML =
        "<div class='error'>" +
        (response.message || "Unable to load deliveries.") +
        "</div>";
      return;
    }

    if (!response.data || !response.data.length) {
      container.innerHTML = "<div class='empty'>No deliveries found.</div>";
      return;
    }

    let html =
      "<table class='table-full'><thead><tr><th>Delivery</th><th>Order</th><th>Person</th><th>Status</th><th>Fuel Loaded</th></tr></thead><tbody>";
    response.data.forEach(function (delivery) {
      html +=
        "<tr><td>" +
        delivery.delivery_id +
        "</td><td>" +
        (delivery.order_id ? delivery.order_id.order_id : "-") +
        "</td><td>" +
        (delivery.delivery_person || "-") +
        "</td><td>" +
        delivery.status +
        "</td><td>" +
        (delivery.fuel_loaded_litres || "-") +
        "</td></tr>";
    });
    html += "</tbody></table>";
    container.innerHTML = html;
  });
}

function handleAssignDelivery(event) {
  event.preventDefault();
  const order_id = document.getElementById("assignOrderId")
    ? document.getElementById("assignOrderId").value.trim()
    : "";
  const person_id = document.getElementById("assignPerson")
    ? document.getElementById("assignPerson").value
    : "";
  const scheduled_at = document.getElementById("assignScheduled")
    ? document.getElementById("assignScheduled").value
    : "";
  const fuel_loaded_litres = Number(
    document.getElementById("assignFuelLoaded")
      ? document.getElementById("assignFuelLoaded").value
      : 0,
  );

  if (!order_id) {
    if (window.auth && window.auth.showToast)
      window.auth.showToast("Order ID is required.", "error");
    return;
  }

  apiFetch("/delivery", {
    method: "POST",
    body: JSON.stringify({
      order_id: order_id,
      person_id: person_id,
      scheduled_at: scheduled_at,
      fuel_loaded_litres: fuel_loaded_litres,
    }),
  }).then(function (response) {
    if (response.success) {
      if (window.auth && window.auth.showToast)
        window.auth.showToast("Delivery assigned successfully.", "success");
      loadDeliveries();
    } else {
      if (window.auth && window.auth.showToast)
        window.auth.showToast(
          response.message || "Unable to assign delivery.",
          "error",
        );
    }
  });
}

function loadPaymentMethods() {
  apiFetch("/payments/methods").then(function (response) {
    const select = document.getElementById("payMethod");
    if (!select) return;

    if (!response.success) {
      select.innerHTML = "<option value=''>Unable to load methods</option>";
      return;
    }

    let html = "<option value=''>Select method</option>";
    (response.data || []).forEach(function (method) {
      html +=
        "<option value='" +
        method._id +
        "'>" +
        method.method_name +
        "</option>";
    });
    select.innerHTML = html;
  });
}

function loadPayments() {
  apiFetch("/payments").then(function (response) {
    const container = document.getElementById("paymentsTable");
    if (!container) return;

    if (!response.success) {
      container.innerHTML =
        "<div class='error'>" +
        (response.message || "Unable to load payments.") +
        "</div>";
      return;
    }

    if (!response.data || !response.data.length) {
      container.innerHTML =
        "<div class='empty'>No payments recorded yet.</div>";
      return;
    }

    let html =
      "<table class='table-full'><thead><tr><th>Payment</th><th>Order</th><th>Customer</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead><tbody>";
    response.data.forEach(function (payment) {
      html +=
        "<tr><td>" +
        payment.payment_id +
        "</td><td>" +
        (payment.order_id || "-") +
        "</td><td>" +
        (payment.customer_name || "-") +
        "</td><td>₹ " +
        payment.amount.toFixed(2) +
        "</td><td>" +
        (payment.method_name || "-") +
        "</td><td>" +
        payment.status +
        "</td></tr>";
    });
    html += "</tbody></table>";
    container.innerHTML = html;
  });
}

function handlePaymentSubmit(event) {
  event.preventDefault();
  const order_id = document.getElementById("payOrderId")
    ? document.getElementById("payOrderId").value.trim()
    : "";
  const amount = Number(
    document.getElementById("payAmount")
      ? document.getElementById("payAmount").value
      : 0,
  );
  const method_id = document.getElementById("payMethod")
    ? document.getElementById("payMethod").value
    : "";
  const transaction_ref = document.getElementById("payRef")
    ? document.getElementById("payRef").value.trim()
    : "";

  if (!order_id || !amount) {
    if (window.auth && window.auth.showToast)
      window.auth.showToast("Order ID and amount are required.", "error");
    return;
  }

  apiFetch("/payments", {
    method: "POST",
    body: JSON.stringify({
      order_id: order_id,
      amount: amount,
      method_id: method_id,
      transaction_ref: transaction_ref,
    }),
  }).then(function (response) {
    if (response.success) {
      if (window.auth && window.auth.showToast)
        window.auth.showToast("Payment recorded.", "success");
      loadPayments();
    } else {
      if (window.auth && window.auth.showToast)
        window.auth.showToast(
          response.message || "Unable to record payment.",
          "error",
        );
    }
  });
}

function loadCustomers() {
  apiFetch("/customers").then(function (response) {
    const container = document.getElementById("customersTable");
    if (!container) return;

    if (!response.success) {
      container.innerHTML =
        "<div class='error'>" +
        (response.message || "Unable to load customers.") +
        "</div>";
      return;
    }

    if (!response.data || !response.data.length) {
      container.innerHTML = "<div class='empty'>No customers found.</div>";
      return;
    }

    let html =
      "<table class='table-full'><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th></tr></thead><tbody>";
    response.data.forEach(function (customer) {
      html +=
        "<tr><td>" +
        customer.full_name +
        "</td><td>" +
        customer.email +
        "</td><td>" +
        (customer.phone || "-") +
        "</td><td>" +
        new Date(customer.created_at).toLocaleDateString() +
        "</td></tr>";
    });
    html += "</tbody></table>";
    container.innerHTML = html;
  });
}

function handleCustomerSubmit(event) {
  event.preventDefault();
  const full_name = document.getElementById("custName")
    ? document.getElementById("custName").value.trim()
    : "";
  const email = document.getElementById("custEmail")
    ? document.getElementById("custEmail").value.trim()
    : "";
  const phone = document.getElementById("custPhone")
    ? document.getElementById("custPhone").value.trim()
    : "";
  const password = document.getElementById("custPassword")
    ? document.getElementById("custPassword").value.trim()
    : "";

  if (!full_name || !email || !password) {
    if (window.auth && window.auth.showToast)
      window.auth.showToast("Name, email, and password are required.", "error");
    return;
  }

  apiFetch("/customers", {
    method: "POST",
    body: JSON.stringify({
      full_name: full_name,
      email: email,
      phone: phone,
      password: password,
    }),
  }).then(function (response) {
    if (response.success) {
      if (window.auth && window.auth.showToast)
        window.auth.showToast("Customer added.", "success");
      loadCustomers();
    } else {
      if (window.auth && window.auth.showToast)
        window.auth.showToast(
          response.message || "Unable to add customer.",
          "error",
        );
    }
  });
}

function loadFuelTypes() {
  apiFetch("/fuel").then(function (response) {
    const container = document.getElementById("fuelCardsGrid");
    if (!container) return;

    if (!response.success) {
      container.innerHTML =
        "<div class='error'>" +
        (response.message || "Unable to load fuel types.") +
        "</div>";
      return;
    }

    state.fuelTypes = response.data;
    if (!response.data || !response.data.length) {
      container.innerHTML = "<div class='empty'>No fuel types defined.</div>";
      return;
    }

    let html = "";
    response.data.forEach(function (fuel) {
      html +=
        "<div class='fuel-card'><h4>" +
        fuel.name +
        "</h4><p>₹ " +
        fuel.price_per_unit.toFixed(2) +
        " / " +
        fuel.unit +
        "</p><p>" +
        (fuel.description || "No description.") +
        "</p></div>";
    });
    container.innerHTML = html;
  });
}

function handleFuelSubmit(event) {
  event.preventDefault();

  const name = document.getElementById("fuelName")
    ? document.getElementById("fuelName").value.trim()
    : "";
  const price_per_unit = Number(
    document.getElementById("fuelPrice")
      ? document.getElementById("fuelPrice").value
      : 0,
  );
  const unit = document.getElementById("fuelUnit")
    ? document.getElementById("fuelUnit").value
    : "";
  const description = document.getElementById("fuelDesc")
    ? document.getElementById("fuelDesc").value.trim()
    : "";

  if (!name || !price_per_unit) {
    if (window.auth && window.auth.showToast)
      window.auth.showToast("Fuel name and price are required.", "error");
    return;
  }

  apiFetch("/fuel", {
    method: "POST",
    body: JSON.stringify({
      name: name,
      price_per_unit: price_per_unit,
      unit: unit,
      description: description,
    }),
  }).then(function (response) {
    if (response.success) {
      if (window.auth && window.auth.showToast)
        window.auth.showToast("Fuel type added.", "success");
      loadFuelTypes();
    } else {
      if (window.auth && window.auth.showToast)
        window.auth.showToast(
          response.message || "Unable to add fuel type.",
          "error",
        );
    }
  });
}
