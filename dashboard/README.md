# dashboard

The landing page, the read-only dashboard and the Docs page (Vite, React, Tailwind). It holds no keys. Starting from the ENS root name, it discovers agents and topics and reads everything from Sepolia ENS and the Hedera mirror node. It needs only the three `VITE_` values in the root `.env`.

```
pnpm --filter dashboard dev
pnpm --filter dashboard build
```
