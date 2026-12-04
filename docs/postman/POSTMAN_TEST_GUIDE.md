# LotWise API — Postman Test Guide

This guide walks you through importing the LotWise Postman collection, configuring it, and running every endpoint in the correct order. Follow it end-to-end the first time; afterwards you can jump to whichever folder you need.

## 1. Prerequisites

- **Visual Studio Code** is open on the `lotwise` folder.
- **MySQL** is running and `database/lotwise.sql` has been executed (Blocks A/B/C and sample properties exist).
- **The LotWise API is running.** In VS Code, open a terminal at `lotwise/server` and run:
  ```powershell
  npm run dev