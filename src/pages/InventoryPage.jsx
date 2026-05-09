import { useRef, useState } from "react";

/*
  Admin Inventory Dashboard (CRUD)

  Admin responsibilities:
  - Add ticket blocks (section name, stock available, price)
  - Edit existing blocks (reuses the same form for add vs edit)
  - Delete blocks
  - Show LOW STOCK badge when available <= lowStockThreshold

  Cool features:
  - Single form supports two modes:
    - Add mode (creates a new item with crypto.randomUUID)
    - Edit mode (loads values into inputs, then saves update)
  - Input validation:
    - prevents negative stock and negative pricing
    - trims sections names to avoid blank labels
  - UX:
    - autofocus back to section field after submit (useRef & focus)
    - Cancel button exits edit mode cleanly
*/

export default function InventoryPage({ inventoryState, inventoryDispatch}) {
  const [section, setSection] = useState("");
  const [available, setAvailable] = useState("");
  const [price, setPrice] = useState("");
  const [editingId, setEditingId] = useState(null);
  const sectionInputRef = useRef(null);

  function handleSubmit(event) {
    event.preventDefault();

    // Form submit handles BOTH: add new block or save edits to an existing block.
    const newSection = section.trim();
    const newAvailable = Number(available);
    const newPrice = Number(price);

    if (!newSection) return;
    if (!Number.isFinite(newAvailable) || newAvailable < 0) return;
    if (!Number.isFinite(newPrice) || newPrice < 0) return;

    if (editingId !== null) {
      // Save edit
      inventoryDispatch({
        type: "updateItem",
        data: {
          id: editingId,
          section: newSection,
          available: newAvailable,
          price: newPrice,
        },
      });
    } else {
      // Add new
      inventoryDispatch({
        type: "addItem",
        data: {
          id: crypto.randomUUID(),
          section: newSection,
          available: newAvailable,
          price: newPrice,
        },
      });
    }    

    setSection("");
    setAvailable("");
    setPrice("");
    setEditingId(null);

    sectionInputRef.current?.focus();
  }

  function startEdit(item) {
    setEditingId(item.id);
    setSection(item.section);
    setAvailable(String(item.available));
    setPrice(String(item.price));
  }

  function cancelEdit() {
    setEditingId(null);
    setSection("");
    setAvailable("");
    setPrice("");
  }

  const items = inventoryState.items;
  const lowStockThreshold = inventoryState.lowStockThreshold;

  return (
    <section className="inventory">
      <h2 className="inventory-title">Inventory Dashboard (Admin)</h2>

      <p className="inventory-subtitle">
        Create and manage ticket blocks. Low stock alert appears when available is at or below the threshold.
      </p>

      <form className="tickets-form" onSubmit={handleSubmit}>
        <label className="tickets-field">
          <span className="tickets-label">Sections</span>
          <input
            ref={sectionInputRef}
            className="tickets-input"
            value={section}
            onChange={(event) => setSection(event.target.value)}
            placeholder="Balcony"
          />
        </label>

        <label className="tickets-field">
          <span className="tickets-label">Available</span>
          <input
            className="tickets-input"
            value={available}
            onChange={(event) => setAvailable(event.target.value)}
            type="number"
            min="0"
            step="1"
            placeholder="12"
          />
        </label>

        <label className="tickets-field">
          <span className="tickets-label">Price</span>
          <input
            className="tickets-input"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            type="number"
            min="0"
            step="1"
            placeholder="35"
          />
        </label>

        <div className="tickets-actions">
          <button className="button" type="submit">
            {editingId !== null ? "Save" : "Add"}
          </button>

          {editingId !== null && (
            <button 
              className="button button-ghost" 
              type="button" 
              onClick={cancelEdit}>
                Cancel
            </button>
          )}
        </div>
      </form>

      <ul className="tickets-list">
        {items.map((item) => {
          const isLow = item.available <= lowStockThreshold;

          return (
            <li className="tickets-item" key={item.id}>
              <div className="tickets-itemInfo">
                <div className="tickets-itemTop">
                  <span className="tickets-section">{item.section}</span>

                  {isLow && <span className="badge badge-low">LOW STOCK</span>}
                </div>

                <div className="tickets-meta">
                  <span className="tickets-metaItem">Available: {item.available}</span>
                  <span className="tickets-metaItem">Price: ${item.price}</span>
                </div>
              </div>

              <div className="tickets-itemActions">
                <button 
                  className="button button-ghost"
                  type="button"
                  onClick={() => startEdit(item)}>
                    Edit
                </button>

                <button
                  className="button button-danger"
                  type="button"
                  onClick={() => {
                    if (editingId === item.id) cancelEdit();
                    inventoryDispatch({type: "deleteItem", data: item.id});
                  }}>
                    Delete
                  </button>                  
              </div>
            </li>
          );
        })}
      </ul>

      {items.length === 0 && (
        <p className="tickets-empty">
          No ticket blocks yet. Add one above.
        </p>
      )}
    </section>
  );
}