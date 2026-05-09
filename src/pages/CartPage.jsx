import { useCart } from "../context/CartContext";
import { useState } from "react";

/*
  Shopping Cart & Checkout behaviors

  Responsibilities:
  - Display cart items with quantity controls and totals
  - Remove items and clear the cart
  - Persisted cart state is handled by CartContext (localStorage)
  - Purchase flow & order history (bonus feature)
  - Refund flow that restores inventory (bonus feature)

  Cool features:
  - Inventory-aware quantity changes:
    - Increasing quantity RESERVES stock (adjustStock negative)
    - Decreasing quantity RELEASES stock (adjustStock positive)
    - Prevents adding more than currently available
  - Purchase flow:
    - confirmation prompt
    - converts cart -> order history
    - cart clears after purchase (sold items do not restock)
  - Refund flow:
    - restocks inventory based on the order lines
    - removes order from history after refund
  - UI polish:
    - toast messages use role="status" & aria-live="polite" for accessibility
*/

export default function CartPage({inventoryState, inventoryDispatch}) {
  const { cart, cartDispatch, totals } = useCart();
  const [ showPurchaseToast, setShowPurchaseToast] = useState(false);
  const [showRefundToast, setShowRefundToast] = useState(false);

  function handlePurchase() {
    if (cart.items.length === 0) return;

    const ok = window.confirm("Complete purchase?");
    if (!ok) return;

    // Do not release stock (purchase = sold)
    cartDispatch({ type: "purchaseCart" });

    setShowPurchaseToast(true);

    setTimeout(() => {
      setShowPurchaseToast(false);
    }, 2000);
  }

  function handleRemove(item) {
    releaseStock(item.id, item.quantity);
    cartDispatch({ type: "removeFromCart", data: item.id });
  }

  function releaseStock(id, amount) {
    inventoryDispatch({
      type: "adjustStock",
      data: { id, delta: amount },
    });
  }

  function handleRefund(order) {
    const ok = window.confirm("Refund this order?");
    if (!ok) return;

    // Restock inventory based on what was purchased
    order.items.forEach((line) => {
      inventoryDispatch({
        type: "adjustStock",
        data: { id: line.id, delta: line.quantity },
      });
    });
    
    cartDispatch({ type: "refundOrder", data: order.id });
    setShowRefundToast(true);
    setTimeout(() => {
      setShowRefundToast(false)
    }, 2000);
  }

  // This function keeps inventory and cart in sync so stock levels stay accurate
  function handleSetQuantity(item, nextQuantity) {
    const currentQuantity = item.quantity;

    // Clamp at 0 minimum
    const safeNext = Math.max(0, nextQuantity);

    // Find current available stock for this ticket block
    const inventoryItem = inventoryState.items.find((i) => i.id === item.id);
    const availableNow = inventoryItem ? inventoryItem.available : 0;

    // If increasing, only allow up to available stock
    if (safeNext > currentQuantity) {
      const increase = safeNext - currentQuantity;
      
      // Reserve at most what is available
      const reserve = Math.min(increase, availableNow);

      if (reserve <= 0) return;

      inventoryDispatch({
        type: "adjustStock",
        data: { id: item.id, delta: -reserve},
      });

      cartDispatch({
        type: "setQuantity",
        data: { id: item.id, quantity: currentQuantity + reserve },
      });

      return;
    }

    // If decreasing, release stock back
    if (safeNext < currentQuantity) {
      const release = currentQuantity - safeNext;

      inventoryDispatch({
        type: "adjustStock",
        data: { id: item.id, delta: release},
      });
    }

    cartDispatch({
      type: "setQuantity",
      data: { id: item.id, quantity: safeNext },
    });
  }

  function handleClearCart() {
    cart.items.forEach((item) => {
      releaseStock(item.id, item.quantity);
    });

    cartDispatch({ type: "clearCart" });
  }

  return (
    <section className="cart">
      {showPurchaseToast && (
        <div className="purchase-toast" role="status" aria-live="polite">
          Purchase Complete!
        </div>
      )}

      {showRefundToast && (
        <div className="purchase-toast" role="status" aria-live="polite">
          Refund processed.
        </div>
      )}

      <header className="cart-header">
        <h2 className="cart-title">Shopping Cart</h2>

        <div className="cart-totals">
          <span>
            Items: <strong>{totals.itemCount}</strong>
          </span>

          <span>
            Total: <strong>${totals.totalCost}</strong>
          </span>
        </div>
      </header> 

      {cart.items.length === 0 ? (
        <p className="empty-state">Your cart is empty.</p>
      ) : (
        <ul className="cart-list">
          {cart.items.map((item) => (      
            <li key={item.id} className="cart-item">
              <div className="cart-itemInfo">
                <div className="cart-itemTitle">{item.section}</div>
                <div className="cart-itemMeta">
                  <span>
                    Price: <strong>${item.price}</strong>
                  </span>

                  <span>
                    Total: <strong>${item.price * item.quantity}</strong>
                  </span>
                </div>
              </div>

              <div className="cart-itemActions">
                <div className="cart-quantity">
                  <button
                    className="button button-ghost"
                    type="button"
                    onClick={() => handleSetQuantity(item, item.quantity - 1)}
                    aria-label={`Decrease quantity for ${item.section}`}
                  >
                    -
                  </button>

                  <span className="cart-quantityValue" aria-label="Quantity">
                    {item.quantity}
                  </span>

                  <button
                    className="button button-ghost"
                    type="button"
                    onClick={() => handleSetQuantity(item, item.quantity + 1)}
                    aria-label={`Increase quantity for ${item.section}`}
                  >
                    +
                  </button>
                </div>

                <button
                  className="button button-danger"
                  type="button"
                  onClick={() => handleRemove(item)}
                  aria-label={`Remove ${item.section} from cart`}
                >
                  Remove
                </button>
              </div>
            </li>
        ))}
      </ul>
      )}

      {cart.items.length > 0 && (
        <footer className="cart-footer">
          <button
            className="button"
            type="button"
            onClick={handlePurchase}
          >
            Purchase
          </button>

          <button 
            className="button button-danger"
            type="button"
            onClick={handleClearCart}>
            Clear Cart 
          </button>
        </footer>
      )}

      {cart.orders && cart.orders.length > 0 && (
        <section className="orders">
          <h3 className="orders-title">Previous Orders</h3>

          <ul className="orders-list">
            {cart.orders.map((order) => (
              <li className="orders-item" key={order.id}>
                <div className="orders-top">
                  <span className="orders-id">Order: {order.id.slice(0, 8).toUpperCase()}</span>
                  <span className="orders-date">
                    {new Date(order.createdAt).toLocaleString()}
                  </span>
                </div>

                <ul className="orders-lines">
                  {order.items.map((line) => (
                    <li className="orders-line" key={line.id}>
                      <span>{line.section}</span>
                      <span>Qty: {line.quantity}</span>
                      <span className="line-price">${line.price} Each</span>
                    </li>
                  ))}
                </ul>

                <div className="orders-meta">
                  <span>Items: <strong>{order.itemCount}</strong></span>
                  <span>Total: <strong>${order.totalCost}</strong></span>
                </div>

                <button
                  className="button button-danger refund-button"
                  type="button"
                  onClick={() => handleRefund(order)}
                  aria-label={`Refund order ${order.id.slice(0, 8).toUpperCase()}`}
                >
                  Refund
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}   
    </section>
  );
}