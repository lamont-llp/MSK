# MSK Project

A React TypeScript storefront built with Vite and Tailwind CSS, with PayFast hosted checkout.

## 🚀 Project Overview

The storefront supports a basic cart for the listed products and starts payments through PayFast. Product prices are recalculated by the serverless checkout endpoint; the browser never supplies the amount to charge.

## 🛠️ Tech Stack

- **Framework**: React 18
- **Language**: TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Development Tools**: ESLint, PostCSS

## 📦 Prerequisites

- Node.js (latest LTS version recommended)
- npm or pnpm package manager

## 🚀 Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Configure the environment variables described below in Vercel.
4. Start the local Vercel development server (the Vite-only `pnpm dev` command does not run API functions):
   ```bash
   vercel dev
   ```

The Vercel CLI is required for local API functions. Configure a public HTTPS URL (for example, a Vercel preview URL) so PayFast can return to the storefront.

## PayFast configuration

Set these environment variables in Vercel and in the local environment used by `vercel dev`:

| Variable | Required | Description |
| --- | --- | --- |
| `PAYFAST_MERCHANT_ID` | Yes | PayFast merchant ID |
| `PAYFAST_MERCHANT_KEY` | Yes | PayFast merchant key |
| `PAYFAST_PASSPHRASE` | No | The passphrase configured in the PayFast account |
| `PAYFAST_SANDBOX` | No | `true` (default) uses sandbox; set to `false` for live payments |
| `PUBLIC_SITE_URL` | Yes | Public HTTPS base URL for this storefront, without a path or trailing slash |

Keep the passphrase in server-side environment configuration; never put it in a `VITE_` variable. The checkout uses PayFast's hosted payment page, so card details are not collected by this application.

The return page only reports that the customer returned from PayFast; it does not prove that payment succeeded. This initial integration does not persist orders or process Instant Transaction Notifications (ITNs). Verify payment in PayFast before fulfilling orders, and implement server-side ITN validation plus durable order tracking before enabling automatic fulfillment in production.

## 🏗️ Project Structure

```
project/
├── api/
│   └── checkout.ts    # Validates cart and signs PayFast checkout requests
├── src/
│   ├── components/     # React components
│   ├── assets/         # Static assets
│   ├── App.tsx         # Main application component
│   └── index.html      # Entry point
├── package.json        # Project dependencies
├── tsconfig.json       # TypeScript configuration
├── vite.config.ts      # Vite configuration
└── tailwind.config.js  # Tailwind CSS configuration
```

## 🛠️ Available Scripts

- `pnpm dev`: Starts the development server
- `pnpm build`: Builds the production version
- `pnpm preview`: Previews the production build
- `pnpm lint`: Runs ESLint for code linting

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Vite for the blazing fast development experience
- React and TypeScript for the robust application foundation
- Tailwind CSS for the utility-first styling approach
