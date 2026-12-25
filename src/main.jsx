import React, { useLayoutEffect } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

// The sky of the opening goes away only when the first screen is already there, with no white page between them.
function Opened({ children }) {
  useLayoutEffect(() => document.documentElement.classList.remove("opening", "day"), []);
  return children;
}

// The first screen waits a moment for the letters of the site (see index.html), so nothing on it jumps when they arrive.
Promise.resolve(window.salonFonts).then(() => {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <Opened><App /></Opened>
    </React.StrictMode>
  );
});

// Makes the site installable as an app (home-screen icon, full screen).
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
