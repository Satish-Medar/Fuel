// auth.js - Frontend authentication handling

class Auth {
  constructor() {
    this.token = localStorage.getItem("token");
    this.customer = JSON.parse(localStorage.getItem("customer") || "null");
  }

  register(full_name, email, phone, password) {
    var self = this;
    return fetch("/api/customers/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name, email, phone, password }),
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        if (data.success) {
          self.token = data.token;
          self.customer = data.customer;
          localStorage.setItem("token", self.token);
          localStorage.setItem("customer", JSON.stringify(self.customer));
          self.showToast("Registration successful!", "success");
          return true;
        } else {
          self.showToast(data.message || "Registration failed", "error");
          return false;
        }
      })
      .catch(function (error) {
        self.showToast("Network error", "error");
        return false;
      });
  }

  login(email, password) {
    var self = this;
    return fetch("/api/customers/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        if (data.success) {
          self.token = data.token;
          self.customer = data.customer;
          localStorage.setItem("token", self.token);
          localStorage.setItem("customer", JSON.stringify(self.customer));
          self.showToast("Login successful!", "success");
          return true;
        } else {
          self.showToast(data.message || "Login failed", "error");
          return false;
        }
      })
      .catch(function (error) {
        self.showToast("Network error", "error");
        return false;
      });
  }

  logout() {
    this.token = null;
    this.customer = null;
    localStorage.removeItem("token");
    localStorage.removeItem("customer");
    this.showToast("Logged out", "info");
    window.location.hash = "#login";
  }

  isLoggedIn() {
    return !!this.token && !!this.customer;
  }

  getAuthHeaders() {
    return this.token ? { Authorization: "Bearer " + this.token } : {};
  }

  showToast(message, type) {
    if (!type) type = "info";
    var self = this;
    var toast = document.createElement("div");
    toast.className = "toast " + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(function () {
      toast.classList.add("show");
    }, 10);
    setTimeout(function () {
      toast.classList.remove("show");
      setTimeout(function () {
        document.body.removeChild(toast);
      }, 300);
    }, 3000);
  }
}

var auth = new Auth();
