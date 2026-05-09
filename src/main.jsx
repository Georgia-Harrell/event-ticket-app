import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { CartProvider } from './context/CartContext.jsx'

/*
  App bootstrap
  - Creates the React root and renders <App />
  - Wraps the app in <CartProvider> so cart state is available globally
  - Uses <StrictMode> for dev-time checks (helps catch unsafe patterns early)
*/

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CartProvider>
      <App />
    </CartProvider>
  </StrictMode>
);
