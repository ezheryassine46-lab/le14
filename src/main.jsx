import MenuAdminView from "./components/MenuAdminView";
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {window.location.pathname.replace(/\/+$/, "").toLowerCase() === "/admin" ? <MenuAdminView /> : <App />}
  </React.StrictMode>
);

