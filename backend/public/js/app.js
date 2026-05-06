const navItems = document.querySelectorAll(".nav-item");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("pageTitle");
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");
const toast = document.getElementById("toast");

const pageTitles = {
  dashboard: "Dashboard",
  orders: "Orders",
  "new-order": "New Order",
  tracking: "Tracking",
  deliveries: "Deliveries",
  payments: "Payments",
  customers: "Customers",
  "fuel-types": "Fuel Types",
};

const showToast = (message, type = "info") => {
  toast.textContent = message;
  toast.className = `toast toast-${type}`;
  toast.style.opacity = "1";
  setTimeout(() => {
    toast.style.opacity = "0";
  }, 2500);
};

const setActivePage = (pageKey) => {
  const normalized = pageKey || "dashboard";
  const page = document.getElementById(`page-${normalized}`);
  if (!page) return false;

  pages.forEach((section) => section.classList.remove("active"));
  page.classList.add("active");

  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.page === normalized);
  });

  pageTitle.textContent = pageTitles[normalized] || "Dashboard";
  return true;
};

const navigateTo = (pageKey) => {
  if (!pageKey) pageKey = "dashboard";
  const pageExists = setActivePage(pageKey);
  if (!pageExists) {
    showToast("Page not found, returning to dashboard", "warning");
    window.location.hash = "dashboard";
    return;
  }
  window.location.hash = pageKey;
};

navItems.forEach((item) => {
  item.addEventListener("click", (event) => {
    event.preventDefault();
    navigateTo(item.dataset.page);
  });
});

menuToggle.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
});

window.addEventListener("hashchange", () => {
  const hash = window.location.hash.replace("#", "");
  setActivePage(hash || "dashboard");
});

window.addEventListener("DOMContentLoaded", () => {
  const hash = window.location.hash.replace("#", "");
  if (!setActivePage(hash || "dashboard")) {
    window.location.hash = "dashboard";
    setActivePage("dashboard");
  }

  // Show toast if JS loaded successfully
  showToast("App ready", "success");
});
