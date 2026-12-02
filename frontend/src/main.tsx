import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { Gallery } from "./components/Gallery";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {new URLSearchParams(window.location.search).has("gallery") ? <Gallery /> : <App />}
  </React.StrictMode>,
);
