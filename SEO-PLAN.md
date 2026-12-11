# SEO launch plan

## 1. Before you deploy (10 minutes)

1. Buy a domain. Short and descriptive is best, e.g. `bulkdeletechats.com`.
   Avoid putting "ChatGPT" or "GPT" in the domain: OpenAI's brand rules discourage it.
2. In `config.json` set `siteUrl` (your domain) and `contactEmail`.
   Add `youtubeUrl` once the video is up.
3. Run `node build.js` and make sure there are no ⚠ warnings.
4. Deploy: push this folder to GitHub and import it in Netlify (it reads `netlify.toml`),
   or drag the `dist` folder onto app.netlify.com/drop. Connect your domain.

## 2. Get indexed (day 1)

- Google Search Console: add the domain, verify, submit `https://YOUR-DOMAIN/sitemap.xml`,
  then use "URL inspection → Request indexing" on each of the 5 main pages.
- Bing Webmaster Tools: import from Search Console (also covers DuckDuckGo, Yahoo and ChatGPT search).
- Chrome Web Store developer dashboard: set the listing's **Homepage URL** and
  **Privacy policy URL** to the new site.

## 3. Keyword map (one main topic per page, no two pages competing)

| Page | Main keywords | Supporting keywords |
|---|---|---|
| `/` | chatgpt bulk delete extension | bulk delete chatgpt chats, chatgpt chat manager, clean chatgpt sidebar |
| `/bulk-delete-chatgpt-chats/` | how to delete multiple chatgpt chats | delete multiple chats chatgpt, bulk delete chatgpt conversations, delete all chatgpt chats except some, select multiple chats chatgpt |
| `/bulk-archive-chatgpt-chats/` | archive multiple chatgpt chats | bulk archive chatgpt, where do archived chats go chatgpt, find archived chats chatgpt, unarchive chatgpt chat |
| `/export-chatgpt-chat-to-pdf/` | export chatgpt chat to pdf | save chatgpt conversation as pdf, chatgpt to json, chatgpt to txt, export multiple chatgpt chats |
| `/chatgpt-message-timestamps/` | chatgpt timestamps | see when chatgpt message was sent, chatgpt message date and time |

The page title, H1, first paragraph, image alt text and FAQ of each page already use these phrases.

## 4. What actually moves rankings (weeks 1–8)

Google ranks pages that other sites link to and that people click and stay on. The site is
technically ready; these steps bring the links and visitors:

1. **Chrome Web Store listing**: the store is where most installs come from. Put the main
   keywords in the listing title and first lines of the description, add 5 real screenshots,
   and link to the guides.
2. **YouTube**: upload the promo video with the title and description already drafted, and link
   to `/bulk-delete-chatgpt-chats/`. YouTube videos often show in Google results for "how to" searches.
3. **Answer real questions** (honestly, not spam): OpenAI community threads, Reddit (r/ChatGPT,
   r/ChatGPTPro), Quora and Stack Exchange where people ask how to delete or archive many chats.
   Give the built-in options first, then mention the extension and link the guide.
4. **Directory listings**: Product Hunt launch, AlternativeTo, There's An AI For That,
   Futurepedia, Chrome extension roundups. Each gives a backlink.
5. **New guides every 2–4 weeks** in `src/pages/` (copy an existing page's format), e.g.
   "How to clear ChatGPT history", "How to organize ChatGPT chats", "ChatGPT chat limit".
   Add each to `FEATURES` in `build.js` only if it should appear in the guide cards.
6. **Watch Search Console → Performance** monthly. For queries with impressions but few clicks,
   rewrite that page's title and description to match the query better.

## 5. Realistic expectations

No one can guarantee a #1 position or a fixed number of impressions: Google decides rankings,
and competing extensions already rank for these terms. A new site typically shows first
impressions within 1–4 weeks and builds over 3–6 months. Steps 4.1–4.4 decide how fast.
