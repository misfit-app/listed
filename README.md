# listed

Build a fashion shopping list web app called misfit using Lovable, 
TanStack Start, and Supabase for auth and database.

CORE CONCEPT
Users save product links from any fashion store into named lists, see 
each item's image and price, and see a running total. Lists can be 
shared via a read-only link.

AUTH
- Supabase email/password auth (with option to add social login later)
- Require sign-in before any list can be created or viewed as the owner
- After sign-in, land on a "My Lists" page

DATABASE SCHEMA (Supabase)
Table: lists
- id (uuid, pk, default gen_random_uuid())
- owner_id (uuid, fk to auth.users, not null)
- name (text, not null)
- share_token (text, unique, not null, default a random 12-char string)
- created_at (timestamptz, default now())

Table: list_items
- id (uuid, pk, default gen_random_uuid())
- list_id (uuid, fk to lists, not null, on delete cascade)
- url (text, not null)
- store_domain (text) -- extracted from url hostname
- title (text)
- image_url (text)
- price (numeric)
- currency (text) -- 3-letter code, e.g. EUR, USD
- position (int, default 0)
- fetch_status (text, default 'ok') -- 'ok' or 'failed_manual'
- created_at (timestamptz, default now())

Enable Row Level Security:
- Owners can select/insert/update/delete their own lists and their items
- Anyone (including anonymous) can SELECT a list and its items if they 
  know the share_token (read-only, no auth required for this path)

EDGE FUNCTION: fetch-product-metadata
- Input: a URL
- Fetches the page server-side
- Parses Open Graph tags (og:title, og:image) and attempts to find a 
  price from product:price:amount, itemprop="price", or JSON-LD 
  "@type": "Product" schema if present
- Also parses product:price:currency or defaults to EUR if not found
- Returns { title, image_url, price, currency, store_domain, success: boolean }
- If parsing fails or no price is found, return success: false so the 
  frontend can show the manual entry fallback

PAGES / FLOWS

1. "My Lists" (authenticated home)
   - Grid/list of the user's lists with name and item count
   - "New list" button -> prompts for a name, creates it, navigates in

2. List detail page (owner view, authenticated, must own the list)
   - Header: list name, "Share" button (copies the share_token URL, 
     e.g. /shared/[share_token])
   - "Add item" input: paste a URL, click Add
     - Calls the fetch-product-metadata edge function
     - On success: adds the item card immediately with image, title, price
     - On failure: shows an inline manual entry form (title, price, 
       currency, and optional image URL) so the user can fill it in 
       and save anyway, with fetch_status set to 'failed_manual'
   - Item list: each item shown as a card with image, title, store 
     domain, price, and a remove (trash) button
   - Items can be manually reordered by drag and drop (updates position)
   - Sticky footer or header showing the running total, grouped by 
     currency if items have mixed currencies (e.g. "EUR 245.00 + 
     USD 60.00" rather than converting)

3. Shared list view (/shared/[share_token], no auth required)
   - Read-only version of the list detail page: same cards, same total, 
     no add/remove/edit controls
   - If the share_token doesn't match any list, show a simple "list 
     not found" state

DESIGN
- Clean, editorial, fashion-forward feel -- generous white space, large 
  product imagery, minimal chrome
- Mobile-first responsive layout since most people will be adding items 
  while browsing on their phone
- Empty states: friendly prompts on "My Lists" when there are no lists 
  yet, and on a list detail page when it has no items yet

Do not implement payment, checkout, or any store integrations beyond 
reading public page metadata. Each item card should have a "View at 
store" link that opens the original url in a new tab.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://misfitapp.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0bb80ad8-b52b-4b21-8fbf-db7677e7b6bd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
