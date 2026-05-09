# Event Ticket App

A multi-page ticket purchasing platform built with **React 19** and **Vite**.

## Features

- Browse available events and select ticket types
- Add tickets to a shopping cart with quantity management
- Real-time inventory tracking — tickets go out of stock as they're purchased
- PIN-protected admin dashboard for managing event inventory
- LocalStorage persistence for both cart and inventory state across sessions

## Tech Stack

**React 19** · **Vite** · **Context API** · **useReducer** · **LocalStorage**

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Project Structure

```
src/
├── components/     # Reusable UI components
├── pages/          # TicketsPage, CartPage, InventoryPage (Admin)
├── context/        # App-wide state via Context + Reducer
└── reducers/       # inventoryReducer logic
```

---

Built for Front-End Development coursework at Troy University.
