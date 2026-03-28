import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./state/AuthContext";
import { PartitionProvider } from "./state/PartitionContext";
import "antd/dist/reset.css";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PartitionProvider>
          <App />
        </PartitionProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
