# Mobile Evolution: Comparison Report (v1.0 vs v6.0)

| Feature | Primitive (Desktop-First) | Mobile SPA (Next-Gen) |
| :--- | :--- | :--- |
| **Architecture** | Multi-view Section Toggling | Single Page Application (SPA) with Dynamic Injection |
| **Navigation** | Top/Bottom Header/Nav | Thumb-Friendly Fixed Bottom Shelf with FAB |
| **Styling** | Standard Glassmorphism | Glassmorphism 2.0 (High blur + Glow tokens) |
| **Performance** | Section show/hide (Instant) | Smooth 60fps scale and fade transitions |
| **Touch Targets** | Standard (approx 32px) | Optimized for Touch (min 44px) |
| **Data Logic** | Coupled with UI | Modular / Decoupled (Shared Brain) |

## Technical Preservation Notes
- **Source Integrity**: Original files preserved in `original_source/`.
- **Shared Resources**: Both versions utilize `db.js` and `analytics.js` for data and math consistency.
- **View Management**: Mobile version uses a `viewport` injection strategy to reduce DOM footprint.
