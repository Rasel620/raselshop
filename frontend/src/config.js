// Shop configuration that differs per owner/deployment.
// Real values live in frontend/.env (never committed to GitHub).
// Set VITE_PAYMENT_NUMBER there to the shop's bKash / Rocket / Nagad number.
export const PAYMENT_NUMBER = import.meta.env.VITE_PAYMENT_NUMBER || '01XXXXXXXXX'
