import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";
const CSRF_STORAGE_KEY = "clientmirror_csrf_token";

let csrfReady;

async function initializeCsrf() {
  const response = await fetch(`${API_URL}/api/csrf-token`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Unable to initialize secure requests.");
  }

  const data = await response.json();

  if (!data.csrfToken) {
    throw new Error("Unable to initialize secure requests.");
  }

  sessionStorage.setItem(CSRF_STORAGE_KEY, data.csrfToken);
}

csrfReady = initializeCsrf();

const browserFetch = window.fetch.bind(window);

window.fetch = async (input, init = {}) => {
  const method = (init.method || "GET").toUpperCase();

  if (["POST", "PATCH", "PUT", "DELETE"].includes(method)) {
    await csrfReady;

    const token = sessionStorage.getItem(CSRF_STORAGE_KEY);
    const headers = new Headers(init.headers || {});

    headers.set("X-CSRF-Token", token || "");

    return browserFetch(input, {
      ...init,
      headers,
    });
  }

  return browserFetch(input, init);
};

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);