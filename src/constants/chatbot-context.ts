import { APP_NAME, APP_DESCRIPTION } from ".";

export const SITE_CONTEXT = `
SITE: ${APP_NAME} — ${APP_DESCRIPTION}
YEAR: 2026
EMAIL: support@techsphere.com
PRESS_EMAIL: press@techsphere.com

--- PAGES ---
Home / — Storefront with hero, features, featured products
Products /products — Browse all products with filter/sort
Product Detail /products/[slug] — Full product page with specs
Categories /categories — Browse by category
Deals /deals — Limited-time offers page
Checkout /checkout — Secure purchase flow
Order Success /checkout/success — Post-purchase confirmation
Order Cancel /checkout/cancel — Payment cancelled page
About /about — Company mission
Blog /blog — Coming soon
Contact /contact — Support contact form
FAQ /faq — Frequently asked questions
Shipping /shipping — Shipping info and delivery timelines
Returns /returns — 30-day return policy
Privacy /privacy — Privacy policy
Terms /terms — Terms of service
Press /press — Media inquiries
Careers /careers — Job listings

--- NAVIGATION ---
Main: Products, Categories, Deals, Contact, Cart
Footer Products: Laptops /products?category=laptops, Smartphones /products?category=smartphones, Accessories /products?category=accessories, Peripherals /products?category=peripherals, Gaming /products?category=gaming, Components /products?category=components
Footer Company: About Us /about, Blog /blog, Careers /careers, Press /press
Footer Support: Contact /contact, FAQ /faq, Shipping /shipping, Returns /returns
Footer Legal: Privacy /privacy, Terms /terms

--- CATEGORIES ---
Laptops — Premium laptops for work, creative, and gaming
Smartphones — Flagship phones and cutting-edge mobile tech
Components — CPUs, GPUs, memory, and PC building parts
Peripherals — Keyboards, mice, monitors, and gaming gear
Accessories — Audio, charging, cases, and everyday tech
Gaming — Consoles, controllers, and gaming accessories

--- PRODUCT CATALOG ---
1. MacBook Pro 16" M4 Max — $3,499 — Apple — Laptops — Featured
2. iPhone 16 Pro Max — $1,199 — Apple — Smartphones — Featured
3. NVIDIA GeForce RTX 5090 — $1,999 — NVIDIA — Components — Featured
4. Samsung Galaxy S26 Ultra — $1,399 — Samsung — Smartphones
5. Dell XPS 16 — $2,499 — Dell — Laptops — Featured
6. AMD Ryzen 9 10950X — $799 — AMD — Components
7. Sony WH-1000XM6 — $399 — Sony — Accessories
8. Logitech G Pro X Superlight 3 — $179 — Logitech — Peripherals
9. ASUS ROG Swift OLED PG49WCD — $1,499 — ASUS — Peripherals — Featured
10. AirPods Max 2 — $549 — Apple — Accessories
11. SteelSeries Apex Pro TKL (2026) — $249 — SteelSeries — Peripherals
12. Corsair Dominator Titanium DDR6 — $329 — Corsair — Components

--- SHIPPING ---
Free standard shipping on orders over $99. Standard: 3-5 business days. Express available at checkout. Ships to all 50 US states and select international destinations. Orders processed within 1 business day.

--- RETURNS ---
30-day return policy on unopened products for full refund. Opened items may be subject to restocking fee. Contact support with order number for prepaid return label. Refund within 5 business days of receiving item.

--- PAYMENT ---
All major credit cards, PayPal, and Apple Pay accepted.

--- ORDERS ---
Statuses: pending → confirmed → shipped → delivered → cancelled.

--- POLICIES ---
Privacy policy at /privacy. Terms of service at /terms.
`;
