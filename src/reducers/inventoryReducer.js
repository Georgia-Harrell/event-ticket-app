/*
  Inventory state machine (useReducer)

  State:
  - items: ticket blocks (id, section, available, price)
  - lowStockThreshold: used for "LOW STOCK" warnings in UI

  Actions:
  - addItem: add a new ticket block
  - deleteItem: remove a block by id
  - updateItem: reserve/release tickets (delta negative = reserve, positive = release)

  Cool features:
  - Stock never goes negative (clamped with Math.max(0, ...))
  - Single "adjustStock" action supports multiple flows:
      TicketsPage reserves tickets when added to cart
      CartPage releases tickets when quantity is reduced/removed/cleared
      Refunds restock tickets from a past order
*/

export const initialInventoryState = {
  items: [],
  lowStockThreshold: 3,
};

export function inventoryReducer(state, action) {
  switch (action.type) {    
    case "addItem": {
      const newItem = action.data;

      return {
        ...state,
        items: [...state.items, newItem],
      };
    }

    case "deleteItem": {
      const idToDelete = action.data;

      return {
        ...state,
        items: state.items.filter((item) => item.id !== idToDelete),
      };
    }

    case "updateItem": {
      const updatedItem = action.data;

      return {
        ...state,
        items: state.items.map((item) => item.id === updatedItem.id ? updatedItem : item),
      };
    }

    case "adjustStock": {
      // delta is negative to reserve, positive to release
      const { id, delta } = action.data;

      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== id) return item;

          const nextAvailable = item.available + delta;

          // Clamp at 0 so it never goes negative
          return {
            ...item,
            available: Math.max(0, nextAvailable),
          };
        }),
      };
    }

    default:
      return state;
  }
}