import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { StoreInit } from 'flowbite-react/store/init';
import { ThemeProvider } from 'flowbite-react';
import appTheme from './theme/appThemes';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <StoreInit dark={true} prefix="" version={3} />
    <ThemeProvider theme={appTheme}>
      <AuthProvider>
        <App />
      </AuthProvider>  
    </ThemeProvider>
  </React.StrictMode>
);
