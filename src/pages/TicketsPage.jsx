import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import seatingChart from "../assets/seating-chart.png";

/* 
  Event Ticket Booking (customer view)

  Responsibilities:
  - User selects a ticket "section" (a simplified seating-chart model: Balcony/Floor/etc.)
  - User chooses quantity (cannot exceed current availability)
  - Adds tickets to cart & reserves inventory immediately (prevents overselling)
  - Shows pricing & availability summary and a low-stock warning

  Cool features:
  - Stock reservation:
    - Adding to cart reduces inventory using inventoryDispatch(adjustStock)
    - Reservation happens immediately so other actions reflect updated availability
  - Quantity safety:
    - useEffect keeps the quantity valid if availability changes while selected
    - clamping prevents selecting more than available
  - Accessibility:
    - "Added to cart" modal uses role="dialog", aria-modal, aria-labelledby
    - Overlay click closes, inner click stops propagation
*/

export default function TicketsPage({inventoryState, inventoryDispatch, goToCart}) {
  const { cartDispatch } = useCart();
  const items = inventoryState.items;
  const lowStockThreshold = inventoryState.lowStockThreshold;  
  const [selectedId, setSelectedId] = useState("");
  const [quantity, setQuantity] = useState(1);  
  const selectedItem = items.find((i) => i.id === selectedId) || null;
  const maxQuantity = selectedItem ? selectedItem.available : 0;
  const isLow = selectedItem ? selectedItem.available <= lowStockThreshold : false;
  const [showAddedModal, setShowAddedModal] = useState(false);

  // If inventory changes (or user switches selection), keep quantity valid
  useEffect(() => {
    if (!selectedItem) return;

    if (quantity > maxQuantity) {
      setQuantity(maxQuantity === 0 ? 1 : maxQuantity);
    }
  }, [selectedId, maxQuantity, quantity]);

  function handleAddToCart() {
    if (!selectedItem) return;
    if (maxQuantity <= 0) return;

    const qty = Math.min(quantity, maxQuantity);

    // Cart reducer merges duplicates by id, so repeated addToCart calls become quantity increments
    for (let i = 0; i < qty; i++) {
      cartDispatch({
        type: "addToCart",
        data: {
          id: selectedItem.id,
          section: selectedItem.section,
          price: selectedItem.price,
        },
      });            
    }

    setSelectedId("");
    setQuantity(1);
    setShowAddedModal(true);

    // Reserve stock all at once
    inventoryDispatch({
      type: "adjustStock",
      data: { id: selectedItem.id, delta: -qty},
    });
  }

  return (
    <section className="tickets">
      {showAddedModal && (
        <div 
          className="modal-overlay"
          role="presentation"
          onClick={() => setShowAddedModal(false)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="added-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="added-title" className="modal-title">Added to cart!</h3>
            <p className="modal-text">Want to continue shopping or go to your cart?</p>

            <div className="modal-actions">
              <button 
                className="button button-ghost"
                type="button"
                onClick={() => setShowAddedModal(false)}
              >
                Continue shopping
              </button>

              <button
                className="button"
                type="button"
                onClick={() => {
                  setShowAddedModal(false);
                  goToCart?.();
                }}
              >
                Go to cart
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="tickets-seatingChart">
        <img
          src={seatingChart}
          alt="Event seating chart showing all sections"
          className="tickets-seatingImage"
        />
      </div>

      <h2 className="tickets-title">Event Ticket Booking</h2>

      <p className="tickets-subtitle">
        Select a section and quantity. Price is set by the organizer. Availability updates as tickets are reserved.
      </p>

      {items.length === 0 ? (
        <p className="tickets-empty">
          No ticket sections are available yet. Please check back later.
        </p>
      ) : (
        <div className="tickets-booking">
          <label className="tickets-field">
            <span className="tickets-label">Sections</span>
            <select
              className="tickets-input"
              value={selectedId}
              onChange={(event) => {
                setSelectedId(event.target.value);
                setQuantity(1);
              }}
            >
              <option value="">Select a section...</option>
              {items.map((item) => (
                <option key={item.id} value={item.id} disabled={item.available === 0}>
                  {item.section} ({item.available} available)
                </option>
                ))}
            </select>
          </label>

          <div className="tickets-details">
            <div className="tickets-detailLine">
              <span>Price:</span>
              <strong>{selectedItem ? `$${selectedItem.price}` : "-"}</strong>
            </div>

            <div className="tickets-detailLine">
              <span>Available:</span>
              <strong>{selectedItem ? selectedItem.available : "-"}</strong>
            </div>

            {selectedItem && isLow && (
              <div className="tickets-lowStock">
                Low stock alert!
              </div>
            )}
          </div>

          <label className="tickets-field">
            <span className="tickets-label">Quantity</span>
            <input
              className="tickets-input"
              type="number"
              min="1"
              step="1"
              value={quantity}
              disabled={!selectedItem || maxQuantity === 0}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (!Number.isFinite(next)) return;

                if (selectedItem) {
                  const clamped = Math.max(1, Math.min(next, maxQuantity));
                  setQuantity(clamped);
                }
              }}
            />
          </label>

          <div className="tickets-actions">
            <button
              className="button"
              type="button"
              onClick={handleAddToCart}
              disabled={!selectedItem || maxQuantity === 0}
            >
              Add to Cart
            </button>
          </div>
        </div>
      )}
    </section>
  );
}