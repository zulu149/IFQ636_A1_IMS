import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { StoreInit } from 'flowbite-react/store/init';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <StoreInit dark={true} prefix="" version={3} />
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
