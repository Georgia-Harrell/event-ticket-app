import { useEffect, useReducer, useState } from 'react';
import './App.css';
import TicketsPage from './pages/TicketsPage';
import CartPage from './pages/CartPage';
import { inventoryReducer, initialInventoryState } from './reducers/inventoryReducer';
import InventoryPage from "./pages/InventoryPage";

/*
  App shell (navigation & global inventory state)
  - Holds the "page router" (Tickets, Shopping Cart, Admin)
  - Manages Inventory state with useReducer
  - Persists inventory to localStorage
  - Gates the Admin dashboard behind a simple PIN prompt

  Cool features:
  - Reducer lazy initialization reads localStorage safely (try/catch & shape checking)
  - Inventory state is shared across pages via props:
      App -> TicketsPage / CartPage / InventoryPage
  - Admin toggle:
      - Non-admins cannot access the dashboard UI
      - Admin button re-routes appropriately once authenticated
*/

const pages = {
  tickets: "tickets",
  cart: "cart",
  inventory: "inventory",
};

const key = "inventoryState";

export default function App() {
  const [activePage, setActivePage] = useState(pages.tickets);
  const [isAdmin, setIsAdmin] = useState(false);

  // Lazy init: load inventory from localStorage once on mount (safe parse & fallback)
  const [inventoryState, inventoryDispatch] = useReducer (
    inventoryReducer,
    initialInventoryState,
    (initial) => {
      try {
        const saved = localStorage.getItem(key);
        if (!saved) return initial;

        const parsed = JSON.parse(saved);

        return {
          ...initial,
          ...parsed,
          items: Array.isArray(parsed?.items) ? parsed.items : initial.items,
        };
      } catch {
        return initial;
      }
    }
  );

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(inventoryState));
  }, [inventoryState]);

  function handleAdminClick() {
    if (isAdmin) {
      setActivePage(pages.inventory);
      return;
    }

    const pin = window.prompt("Enter admin PIN: (For training purposes enter 1234)");
    if (pin === "1234") {
      setIsAdmin(true);
      setActivePage(pages.inventory);
    } else if (pin !== null) {
      window.alert("Incorrect PIN.");
    }
  }

  let page = null;

  if (activePage === pages.tickets) {
    page = (
      <TicketsPage
        inventoryState={inventoryState}
        inventoryDispatch={inventoryDispatch}
        goToCart={() => setActivePage(pages.cart)}
      />
    );
  }

  if (activePage === pages.cart) {
    page = (
      <CartPage 
        inventoryState={inventoryState}
        inventoryDispatch={inventoryDispatch} 
      />
    );
  }

  if (activePage === pages.inventory) {
    page = isAdmin ? (
      <InventoryPage
        inventoryState={inventoryState}
        inventoryDispatch={inventoryDispatch}
      />
    ) : (
      <TicketsPage
        inventoryState={inventoryState}
        inventoryDispatch={inventoryDispatch}
      />
    );
  }

  return (
   <div className="app">
      <header className="app-header">
        <h1 className="app-title">Event Management</h1>

        <nav className="pages" aria-label="App pages">
          <button
            type="button"
            className={`page ${activePage === pages.tickets ? "is-active" : ""}`}
            onClick={() => setActivePage(pages.tickets)}
          >
            Tickets
          </button>

          <button 
            type="button"
            className={`page ${activePage === pages.cart ? "is-active" : ""}`}
            onClick={() => setActivePage(pages.cart)}
          >
            Shopping Cart
          </button>

          <button
            type='button'
            className={`page ${activePage === pages.inventory ? "is-active" : ""}`}
            onClick={handleAdminClick}
          >
            Admin
          </button>
        </nav>
      </header>

      <main className="app-main">{page}</main>
   </div>
  );
}
