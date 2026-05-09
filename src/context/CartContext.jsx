import { createContext, useContext, useEffect, useMemo, useReducer } from "react";

/*
  Global Shopping Cart state (useContext & useReducer)

  Context:
  - TicketsPage & CartPage both need access to cart actions and totals
  - Context avoids prop-drilling and keeps cart logic centralized

  State stored:
  - items: current cart lines (id, section, price, quantity)
  - orders: purchase history (timestamped snapshots of items)

  Persistence:
  - Saves cart & orders to localStorage on every state change
  - Loads on startup with safeParseCart() to avoid crashes from bad/old data

  Cool features:
  - Data sanitization in safeParseCart:
    - verifies arrays exist
    - normalizes types (String/Number)
    - strips invalid items instead of crashing the app
  - Order history:
    - purchaseCart converts the live cart into a timestamped order
    - orders remain after refresh (localStorage)
  - Derived totals with useMemo:
    - itemCount & totalCost are computed efficiently from state.items
*/

const CartContext = createContext(null);
const key = "ticketCart";

const initialCartState = {
  items: [],
  orders: [],
};

function cartReducer(state, action) {
  switch (action.type) {
    case "addToCart": {
      const itemToAdd = action.data;
      const existing = state.items.find((i) => i.id === itemToAdd.id);
      
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.id === itemToAdd.id ? { ...i, quantity: i.quantity + 1 } : i
          ),
        };
      }

      return {
        ...state,
        items: [...state.items, { ...itemToAdd, quantity: 1}],
      };
    }

    case "setQuantity": {
      const { id, quantity } = action.data;

      // If quantity is 0, remove it
      if (quantity <= 0) {
        return {
          ...state,
          items: state.items.filter((i) => i.id !== id),
        };
      }

      return {
        ...state,
        items: state.items.map((i) =>
          i.id === id ? { ...i, quantity } : i
        ),
      };
    }

    case "removeFromCart": {
      const idToRemove = action.data;
      return {
        ...state,
        items: state.items.filter((i) => i.id !== idToRemove),
      };
    }

    case "purchaseCart": {
      // If cart is empty, do nothing
      if (state.items.length === 0) return state;

      const order = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        items: state.items,
        itemCount: state.items.reduce((sum, i) => sum + i.quantity, 0),
        totalCost: state.items.reduce((sum, i) => sum + i.quantity * i.price, 0),
      };

      return {
        ...state,
        items: [],
        orders: [order, ...(state.orders || [])],
      };
    }

    case "refundOrder": {
      const orderId = action.data;
      return {
        ...state,
        orders: state.orders.filter((o) => o.id !== orderId),
      };
    }

    case "clearCart": {
      return initialCartState;
    }

    case "loadCart": {
      return action.data;
    }

    default:
      return state;
  }
}

function safeParseCart(json) {
  try {
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.items)) return initialCartState;

    // Clean cart items
    const cleanItems = parsed.items
      .filter((i) => i && i.id && typeof i.quantity === "number")
      .map((i) => ({
        id: String(i.id),
        section: String(i.section ?? ""),
        price: Number(i.price ?? 0),
        quantity: Number(i.quantity ?? 1),
      }));

    // Clean previous orders
    const cleanOrders = Array.isArray(parsed.orders)
      ? parsed.orders
        .filter((o) => o && o.id && Array.isArray(o.items))
        .map((o) => ({
          id: String(o.id),
          createdAt: Number(o.createdAt ?? Date.now()),
          items: o.items
            .filter((i) => i && i.id && typeof i.quantity === "number")
            .map((i) => ({
              id: String(i.id),
              section: String(i.section ?? ""),
              price: Number(i.price ?? 0),
              quantity: Number(i.quantity ?? 1),
            })),
          itemCount: Number(o.itemCount ?? 0),
          totalCost: Number(o.totalCost ?? 0),
        })) 
      : [];

      return {
        items: cleanItems,
        orders: cleanOrders,
      };
  } catch {
    return initialCartState;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(
    cartReducer, 
    initialCartState,
    (initial) => {
      const saved = localStorage.getItem(key);
      return saved ? safeParseCart(saved) : initial;
    }
  );

  // Save to localStorage whenever cart changes
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [state]);

  const totals = useMemo(() => {
    const itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
    const totalCost = state.items.reduce((sum, i) => sum + i.quantity * i.price, 0);

    return { itemCount, totalCost };
  }, [state.items]);

  const value = useMemo(() => {
    return { cart: state, cartDispatch: dispatch, totals };
  }, [state, totals]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}

