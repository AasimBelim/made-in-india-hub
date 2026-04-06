// import { defineConfig } from "vite";
// import react from "@vitejs/plugin-react";
 
// export default defineConfig({
//   plugins: [react()],
//   server: {
//     // proxy: {
//     //   "/api": {
//     //     // target: "https://made-in-india-hub-backend-api.onrender.com",
//     //     target: "http://localhost:3000/api/v1",

//     //     changeOrigin: true,
//     //     secure: true,
//     //   },
//     // },
//   },
// });

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      // Proxy all /public/uploads requests to backend
      '/public/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        rewrite: (path) => path, // Keep the path as is
      },
      // Alternative: also proxy /uploads (if needed)
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        rewrite: (path) => path,
      },
    },
  },
})
 