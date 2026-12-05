import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // One .env for the whole repo; Vite only exposes the VITE_ variables to the browser.
  envDir: "..",
});
