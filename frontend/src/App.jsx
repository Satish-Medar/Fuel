import { useEffect, useMemo, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "/api";

const navItems = [
  ["dashboard", "Command center"],
  ["orders", "Fuel requests"],
  ["new-order", "New request"],
  ["tracking", "Live tracking"],
  ["deliveries", "Dispatch"],
  ["payments", "Payments"],
  ["customers", "Customers"],
  ["fuel", "Fuel catalog"],
];

const statusLabels = {
  pending: "Pending review",
  confirmed: "Confirmed",
  in_transit: "In transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
  assigned: "Assigned",
  en_route: "En route",
  completed: "Completed",
};

const priorityLabels = {
  standard: "Standard",
  urgent: "Emergency",
  scheduled: "Scheduled",
};

const formatMoney = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) =>
  value ? new Date(value).toLocaleString("en-IN") : "Not scheduled";

const shortId = (value) => (value ? String(value).slice(-8).toUpperCase() : "-");

const pickId = (record, namedId) => record?.id || record?.[namedId] || "";

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("customer") || "null");
    } catch {
      return null;
    }
  });
  const [page, setPage] = useState("dashboard");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [fuelTypes, setFuelTypes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [tracking, setTracking] = useState(null);
  const [authMode, setAuthMode] = useState("login");

  const authed = Boolean(token && user);

  const request = async (path, options = {}) => {
    const headers = { "Content-Type": "application/json", ...options.headers };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({
      success: false,
      message: "Server returned an unreadable response.",
    }));

    if (response.status === 401 || response.status === 403) logout();
    if (!response.ok || data.success === false) {
      throw new Error(data.message || "Request failed.");
    }
    return data;
  };

  const notify = (message) => {
    setToast(message);
    window.clearTimeout(window.__fuelToast);
    window.__fuelToast = window.setTimeout(() => setToast(""), 3000);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("customer");
    setToken("");
    setUser(null);
    setPage("dashboard");
  };

  const refresh = async (target = page) => {
    if (!authed && !["dashboard", "fuel"].includes(target)) return;
    setLoading(true);
    try {
      if (target === "dashboard") {
        const [statsRes, ordersRes, fuelRes, deliveryRes] = await Promise.all([
          request("/orders/stats"),
          request("/orders"),
          request("/fuel"),
          request("/delivery"),
        ]);
        setStats(statsRes.data);
        setOrders(ordersRes.data || []);
        setFuelTypes(fuelRes.data || []);
        setDeliveries(deliveryRes.data || []);
      }
      if (target === "orders" || target === "new-order") {
        const [ordersRes, fuelRes] = await Promise.all([
          request("/orders"),
          request("/fuel"),
        ]);
        setOrders(ordersRes.data || []);
        setFuelTypes(fuelRes.data || []);
      }
      if (target === "fuel") {
        const fuelRes = await request("/fuel");
        setFuelTypes(fuelRes.data || []);
      }
      if (target === "customers") {
        const res = await request("/customers");
        setCustomers(res.data || []);
      }
      if (target === "payments") {
        const [paymentsRes, methodsRes, ordersRes] = await Promise.all([
          request("/payments"),
          request("/payments/methods"),
          request("/orders"),
        ]);
        setPayments(paymentsRes.data || []);
        setPaymentMethods(methodsRes.data || []);
        setOrders(ordersRes.data || []);
      }
      if (target === "deliveries" || target === "tracking") {
        const [deliveryRes, personsRes, ordersRes] = await Promise.all([
          request("/delivery"),
          request("/delivery/persons"),
          request("/orders"),
        ]);
        setDeliveries(deliveryRes.data || []);
        setDeliveryPersons(personsRes.data || []);
        setOrders(ordersRes.data || []);
      }
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authed) refresh(page);
  }, [page, authed]);

  useEffect(() => {
    if (!token) return;
    request("/customers/me")
      .then((res) => {
        setUser(res.data);
        localStorage.setItem("customer", JSON.stringify(res.data));
      })
      .catch(() => {});
  }, []);

  const handleAuth = async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    const path =
      authMode === "login" ? "/customers/auth/login" : "/customers/auth/register";

    try {
      const res = await request(path, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      localStorage.setItem("token", res.token);
      localStorage.setItem("customer", JSON.stringify(res.customer));
      setToken(res.token);
      setUser(res.customer);
      setPage("dashboard");
      notify(authMode === "login" ? "Welcome back." : "Account created.");
    } catch (err) {
      notify(err.message);
    }
  };

  const shellTitle = useMemo(
    () => navItems.find(([key]) => key === page)?.[1] || "Command center",
    [page],
  );

  if (!authed) {
    return (
      <main className="auth-screen">
        <section className="auth-panel">
          <div className="auth-hero">
            <div className="auth-logo">
              <span className="brand-mark">F</span>
              <span>FuelDrop</span>
            </div>
            <h1>Fuel. Fast.<br />On demand.</h1>
            <p className="auth-tagline">
              One command center for emergency &amp; scheduled fuel delivery — validate, dispatch, and track in real time.
            </p>
            <div className="feature-tiles">
              <div className="feat-tile">
                <span className="feat-icon">⚡</span>
                <div>
                  <strong>Emergency Dispatch</strong>
                  <small>Priority queue &amp; instant driver assignment</small>
                </div>
              </div>
              <div className="feat-tile">
                <span className="feat-icon">📍</span>
                <div>
                  <strong>Live Tracking</strong>
                  <small>Real-time delivery movement board</small>
                </div>
              </div>
              <div className="feat-tile">
                <span className="feat-icon">💳</span>
                <div>
                  <strong>Payment Control</strong>
                  <small>UPI, card &amp; cash — no overpayment</small>
                </div>
              </div>
              <div className="feat-tile">
                <span className="feat-icon">🔒</span>
                <div>
                  <strong>JWT Secured</strong>
                  <small>Auth-protected routes &amp; validated data</small>
                </div>
              </div>
            </div>
          </div>
          <form className="auth-card" onSubmit={handleAuth}>
            <div className="auth-card-header">
              <h2>Operator Portal</h2>
              <p>Sign in or create your account</p>
            </div>
            <div className="segmented">
              <button
                type="button"
                className={authMode === "login" ? "active" : ""}
                onClick={() => setAuthMode("login")}
              >
                Login
              </button>
              <button
                type="button"
                className={authMode === "register" ? "active" : ""}
                onClick={() => setAuthMode("register")}
              >
                Register
              </button>
            </div>
            {authMode === "register" && (
              <>
                <label>
                  Full name
                  <input name="full_name" required minLength="2" placeholder="Enter your name" />
                </label>
                <label>
                  Mobile number
                  <input name="phone" pattern="[6-9][0-9]{9}" placeholder="Enter your mobile number" />
                </label>
              </>
            )}
            <label>
              Email
              <input name="email" type="email" required placeholder="Enter your email" />
            </label>
            <label>
              Password
              <input name="password" type="password" required minLength="6" placeholder="Enter your password" />
            </label>
            <button className="primary auth-submit" type="submit">
              {authMode === "login" ? "Login to dashboard →" : "Create operator account →"}
            </button>
          </form>
        </section>
        <Toast message={toast} />
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">F</span>
          <div>
            <strong>FuelDrop</strong>
            <small>Urban fuel dispatch</small>
          </div>
        </div>
        <nav>
          {navItems.map(([key, label]) => (
            <button
              key={key}
              className={page === key ? "active" : ""}
              onClick={() => setPage(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Operations desk</p>
            <h1>{shellTitle}</h1>
          </div>
          <div className="user-menu">
            <span>{user?.full_name || user?.email}</span>
            <button onClick={logout}>Logout</button>
          </div>
        </header>

        {loading && <div className="loading-line" />}
        {page === "dashboard" && (
          <Dashboard
            stats={stats}
            orders={orders}
            fuelTypes={fuelTypes}
            deliveries={deliveries}
          />
        )}
        {page === "orders" && <Orders orders={orders} />}
        {page === "new-order" && (
          <NewOrder
            fuelTypes={fuelTypes}
            user={user}
            request={request}
            notify={notify}
            afterSave={() => setPage("orders")}
          />
        )}
        {page === "tracking" && (
          <Tracking
            deliveries={deliveries}
            tracking={tracking}
            setTracking={setTracking}
            request={request}
            notify={notify}
          />
        )}
        {page === "deliveries" && (
          <Deliveries
            deliveries={deliveries}
            deliveryPersons={deliveryPersons}
            orders={orders}
            request={request}
            notify={notify}
            onRefresh={() => refresh("deliveries")}
          />
        )}
        {page === "payments" && (
          <Payments
            payments={payments}
            paymentMethods={paymentMethods}
            orders={orders}
            request={request}
            notify={notify}
            onRefresh={() => refresh("payments")}
          />
        )}
        {page === "customers" && (
          <Customers
            customers={customers}
            request={request}
            notify={notify}
            onRefresh={() => refresh("customers")}
          />
        )}
        {page === "fuel" && (
          <FuelTypes
            fuelTypes={fuelTypes}
            request={request}
            notify={notify}
            onRefresh={() => refresh("fuel")}
          />
        )}
      </main>
      <Toast message={toast} />
    </div>
  );
}

function Dashboard({ stats, orders, fuelTypes, deliveries }) {
  const queue = orders.filter((order) => !["delivered", "cancelled"].includes(order.status));
  const nextUrgent = queue.find((order) => order.priority === "urgent");

  return (
    <section className="stack">
      <div className="overview-band">
        <div>
          <p className="eyebrow">Project concept</p>
          <h2>FuelDrop coordinates on-demand fuel supply for emergency and scheduled requests.</h2>
          <p>
            The system validates customer requests, calculates fuel pricing,
            records payments, assigns available delivery staff, and keeps an
            auditable delivery trail.
          </p>
        </div>
        <div className="workflow-pills">
          <span>Request</span>
          <span>Payment</span>
          <span>Dispatch</span>
          <span>Track</span>
        </div>
      </div>

      <div className="metrics-grid">
        <Metric label="Total requests" value={stats?.total_orders ?? 0} />
        <Metric label="Revenue" value={formatMoney(stats?.total_revenue)} />
        <Metric label="Emergency queue" value={stats?.urgent_orders ?? 0} />
        <Metric label="Active deliveries" value={stats?.active_deliveries ?? 0} />
      </div>

      <div className="split-grid">
        <Panel title="Dispatch queue">
          <OrdersTable orders={queue.slice(0, 6)} compact />
        </Panel>
        <Panel title="Operational checks">
          <div className="check-list">
            <CheckItem label="Validated fuel catalog" value={`${fuelTypes.length} active fuel options`} />
            <CheckItem label="Pending requests" value={`${stats?.pending_orders ?? 0} need confirmation`} />
            <CheckItem label="Delivered requests" value={`${stats?.delivered_orders ?? 0} completed safely`} />
            <CheckItem
              label="Next emergency"
              value={nextUrgent ? `${shortId(pickId(nextUrgent, "order_id"))} ready for review` : "No emergency request waiting"}
            />
          </div>
        </Panel>
      </div>

      <Panel title="Live delivery movement">
        <DeliveryTable deliveries={deliveries.slice(0, 5)} />
      </Panel>
    </section>
  );
}

function Orders({ orders }) {
  return (
    <Panel title="Fuel request register">
      <OrdersTable orders={orders} />
    </Panel>
  );
}

function NewOrder({ fuelTypes, user, request, notify, afterSave }) {
  const [items, setItems] = useState([{ fuel_type_id: "", quantity: 20 }]);
  const [priority, setPriority] = useState("standard");
  const total = items.reduce((sum, item) => {
    const fuel = fuelTypes.find((f) => pickId(f, "fuel_type_id") === item.fuel_type_id);
    return sum + (fuel ? Number(fuel.price_per_unit) * Number(item.quantity || 0) : 0);
  }, 0);

  const updateItem = (index, patch) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const cleanItems = items.filter((item) => item.fuel_type_id && Number(item.quantity) > 0);
    if (!cleanItems.length) return notify("Add at least one valid fuel item.");
    try {
      await request("/orders", {
        method: "POST",
        body: JSON.stringify({
          customer_id: user.id,
          delivery_address: formData.get("delivery_address"),
          contact_phone: formData.get("contact_phone"),
          priority,
          delivery_window: formData.get("delivery_window"),
          notes: formData.get("notes"),
          items: cleanItems,
        }),
      });
      notify("Fuel request created and added to dispatch queue.");
      afterSave();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <Panel title="Create validated fuel request">
      <form className="form-stack" onSubmit={submit}>
        <div className="form-grid-2">
          <label>
            Contact number
            <input name="contact_phone" required pattern="[6-9][0-9]{9}" placeholder="9876543210" />
          </label>
          <label>
            Request priority
            <select value={priority} onChange={(event) => setPriority(event.target.value)}>
              <option value="standard">Standard refill</option>
              <option value="urgent">Emergency roadside fuel</option>
              <option value="scheduled">Scheduled commercial refill</option>
            </select>
          </label>
        </div>
        {priority === "scheduled" && (
          <label>
            Delivery window
            <input name="delivery_window" required placeholder="Tomorrow, 9 AM to 11 AM" />
          </label>
        )}
        <label>
          Delivery address
          <textarea
            name="delivery_address"
            required
            minLength="10"
            placeholder="Full address, landmark, area, and city"
          />
        </label>

        <div className="subsection-title">Fuel requirement</div>
        {items.map((item, index) => (
          <div className="line-form item-line" key={index}>
            <label>
              Fuel
              <select
                value={item.fuel_type_id}
                onChange={(event) => updateItem(index, { fuel_type_id: event.target.value })}
                required
              >
                <option value="">Select fuel</option>
                {fuelTypes.map((fuel) => (
                  <option key={pickId(fuel, "fuel_type_id")} value={pickId(fuel, "fuel_type_id")}>
                    {fuel.name} - {formatMoney(fuel.price_per_unit)} / {fuel.unit}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantity
              <input
                type="number"
                min="1"
                max="5000"
                step="0.5"
                value={item.quantity}
                onChange={(event) => updateItem(index, { quantity: event.target.value })}
              />
            </label>
            <button
              type="button"
              className="quiet"
              onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
              disabled={items.length === 1}
            >
              Remove
            </button>
          </div>
        ))}
        <div className="form-actions">
          <button
            type="button"
            onClick={() => setItems((current) => [...current, { fuel_type_id: "", quantity: 10 }])}
          >
            Add fuel line
          </button>
          <strong>Estimated bill: {formatMoney(total)}</strong>
        </div>
        <label>
          Safety or access notes
          <textarea name="notes" placeholder="Vehicle type, parking access, hazard notes, or special instructions" />
        </label>
        <button className="primary" type="submit">Submit fuel request</button>
      </form>
    </Panel>
  );
}

function Tracking({ deliveries, tracking, setTracking, request, notify }) {
  const search = async (event) => {
    event.preventDefault();
    const orderId = new FormData(event.currentTarget).get("order_id");
    if (!orderId) return;
    try {
      const res = await request(`/tracking/${orderId}`);
      setTracking(res.data);
    } catch (err) {
      setTracking(null);
      notify(err.message);
    }
  };

  return (
    <section className="stack">
      <Panel title="Track an assigned request">
        <form className="inline-form" onSubmit={search}>
          <input name="order_id" placeholder="Paste full order id from Fuel requests" />
          <button className="primary">Track request</button>
        </form>
        {tracking && (
          <div className="tracking-card">
            <strong>{statusLabels[tracking.status] || tracking.status}</strong>
            <span>{tracking.person_id?.full_name || "No delivery person assigned"}</span>
            <span>{tracking.latitude || "No latitude"}, {tracking.longitude || "no longitude"}</span>
          </div>
        )}
      </Panel>
      <Panel title="Current delivery board">
        <DeliveryTable deliveries={deliveries} />
      </Panel>
    </section>
  );
}

function Deliveries({ deliveries, deliveryPersons, orders, request, notify, onRefresh }) {
  const activeOrderIds = new Set(
    deliveries
      .filter((delivery) => ["assigned", "en_route"].includes(delivery.status))
      .map((delivery) => delivery.order_id?.id || delivery.order_id?.order_id),
  );
  const assignableOrders = orders.filter((order) => {
    const id = pickId(order, "order_id");
    return !activeOrderIds.has(id) && !["delivered", "cancelled"].includes(order.status);
  });
  const availablePersons = deliveryPersons.filter((person) => person.is_available !== false);

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      await request("/delivery", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      form.reset();
      notify("Delivery assigned and driver availability updated.");
      onRefresh();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <section className="stack">
      <Panel title="Assign dispatch team">
        <form className="line-form" onSubmit={submit}>
          <label>
            Request
            <select name="order_id" required>
              <option value="">Select request</option>
              {assignableOrders.map((order) => (
                <option key={pickId(order, "order_id")} value={pickId(order, "order_id")}>
                  {shortId(pickId(order, "order_id"))} - {priorityLabels[order.priority] || "Standard"} - {formatMoney(order.total_amount)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Delivery person
            <select name="person_id">
              <option value="">Assign later</option>
              {availablePersons.map((person) => (
                <option key={pickId(person, "person_id")} value={pickId(person, "person_id")}>
                  {person.full_name} ({person.vehicle_no || "vehicle pending"})
                </option>
              ))}
            </select>
          </label>
          <label>
            Loaded litres
            <input name="fuel_loaded_litres" type="number" min="1" step="0.5" />
          </label>
          <label>
            Scheduled
            <input name="scheduled_at" type="datetime-local" />
          </label>
          <button className="primary">Assign</button>
        </form>
      </Panel>
      <Panel title="Dispatch register">
        <DeliveryTable deliveries={deliveries} />
      </Panel>
    </section>
  );
}

function Payments({ payments, paymentMethods, orders, request, notify, onRefresh }) {
  const payableOrders = orders.filter((order) => !["cancelled", "delivered"].includes(order.status));

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      await request("/payments", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      form.reset();
      notify("Payment recorded and request confirmed.");
      onRefresh();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <section className="stack">
      <Panel title="Record customer payment">
        <form className="line-form" onSubmit={submit}>
          <label>
            Request
            <select name="order_id" required>
              <option value="">Select request</option>
              {payableOrders.map((order) => (
                <option key={pickId(order, "order_id")} value={pickId(order, "order_id")}>
                  {shortId(pickId(order, "order_id"))} - {formatMoney(order.total_amount)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Amount
            <input name="amount" type="number" min="1" step="0.01" required />
          </label>
          <label>
            Method
            <select name="method_id">
              <option value="">Select method</option>
              {paymentMethods.map((method) => (
                <option key={pickId(method, "method_id")} value={pickId(method, "method_id")}>
                  {method.method_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reference
            <input name="transaction_ref" placeholder="UPI, card, or receipt reference" />
          </label>
          <button className="primary">Record</button>
        </form>
      </Panel>
      <Panel title="Payment ledger">
        <table>
          <thead><tr><th>Request</th><th>Customer</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.payment_id}>
                <td>{shortId(payment.order_id)}</td>
                <td>{payment.customer_name || "Unknown"}</td>
                <td>{formatMoney(payment.amount)}</td>
                <td>{payment.method_name || "Manual"}</td>
                <td><Status value={payment.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!payments.length && <Empty text="No payments recorded yet." />}
      </Panel>
    </section>
  );
}

function Customers({ customers, request, notify, onRefresh }) {
  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      await request("/customers", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      form.reset();
      notify("Customer profile added.");
      onRefresh();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <section className="stack">
      <Panel title="Add verified customer">
        <form className="line-form" onSubmit={submit}>
          <label>Full name<input name="full_name" required minLength="2" placeholder="Customer name" /></label>
          <label>Email<input name="email" type="email" required placeholder="customer@example.com" /></label>
          <label>Mobile<input name="phone" pattern="[6-9][0-9]{9}" placeholder="9876543210" /></label>
          <label>Password<input name="password" type="password" required minLength="6" /></label>
          <button className="primary">Add</button>
        </form>
      </Panel>
      <Panel title="Customer registry">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Joined</th></tr></thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={pickId(customer, "customer_id")}>
                <td>{customer.full_name}</td>
                <td>{customer.email}</td>
                <td>{customer.phone || "-"}</td>
                <td>{formatDate(customer.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!customers.length && <Empty text="No customers found." />}
      </Panel>
    </section>
  );
}

function FuelTypes({ fuelTypes, request, notify, onRefresh }) {
  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      await request("/fuel", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      form.reset();
      notify("Fuel catalog updated.");
      onRefresh();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <section className="stack">
      <Panel title="Add regulated fuel option">
        <form className="line-form" onSubmit={submit}>
          <label>Name<input name="name" required minLength="2" placeholder="Petrol" /></label>
          <label>Price<input name="price_per_unit" type="number" min="1" step="0.01" required /></label>
          <label>
            Unit
            <select name="unit" defaultValue="litre">
              <option value="litre">Litre</option>
              <option value="kg">Kg</option>
            </select>
          </label>
          <label>Description<input name="description" placeholder="Use case and safety note" /></label>
          <button className="primary">Save</button>
        </form>
      </Panel>
      <div className="card-grid">
        {fuelTypes.map((fuel) => (
          <article className="fuel-card" key={pickId(fuel, "fuel_type_id")}>
            <h3>{fuel.name}</h3>
            <strong>{formatMoney(fuel.price_per_unit)} / {fuel.unit}</strong>
            <p>{fuel.description || "No description added."}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function OrdersTable({ orders, compact = false }) {
  return (
    <>
      <table>
        <thead>
          <tr>
            <th>Request</th>
            <th>Customer</th>
            <th>Fuel</th>
            {!compact && <th>Delivery details</th>}
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={pickId(order, "order_id")}>
              <td>
                <strong>{shortId(pickId(order, "order_id"))}</strong>
                <small>{priorityLabels[order.priority] || "Standard"}</small>
              </td>
              <td>{order.customer_id?.full_name || "Unknown"}</td>
              <td>{order.items?.map((item) => `${item.fuel_name} (${item.quantity} ${item.unit})`).join(", ") || "-"}</td>
              {!compact && (
                <td>
                  <span>{order.delivery_address || "Address not captured"}</span>
                  <small>{order.contact_phone || "No contact number"}</small>
                </td>
              )}
              <td>{formatMoney(order.total_amount)}</td>
              <td><Status value={order.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!orders.length && <Empty text="No fuel requests yet. Create a validated request to begin the workflow." />}
    </>
  );
}

function DeliveryTable({ deliveries }) {
  return (
    <>
      <table>
        <thead><tr><th>Request</th><th>Customer</th><th>Driver</th><th>Status</th><th>Schedule</th></tr></thead>
        <tbody>
          {deliveries.map((delivery) => (
            <tr key={pickId(delivery, "delivery_id")}>
              <td>{shortId(delivery.order_id?.id || delivery.order_id?.order_id)}</td>
              <td>
                <span>{delivery.customer_name || "Unknown"}</span>
                <small>{delivery.customer_phone || "No phone"}</small>
              </td>
              <td>
                <span>{delivery.delivery_person || "Unassigned"}</span>
                <small>{delivery.vehicle_no || "Vehicle pending"}</small>
              </td>
              <td><Status value={delivery.status} /></td>
              <td>{formatDate(delivery.scheduled_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!deliveries.length && <Empty text="No dispatch records yet." />}
    </>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CheckItem({ label, value }) {
  return (
    <div className="check-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Status({ value }) {
  return <span className={`status status-${value}`}>{statusLabels[value] || value}</span>;
}

function Empty({ text }) {
  return <div className="empty">{text}</div>;
}

function Toast({ message }) {
  return message ? <div className="toast">{message}</div> : null;
}

export default App;
