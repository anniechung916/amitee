# DressMe 🎀

Personal AI stylist, digital closet, autonomous shopping, and virtual try-on app.

## Tech Stack

| Layer | Tech |
|-------|------|
| Mobile | React Native + Expo SDK 51 + Expo Router |
| Backend | Node.js + Express + Socket.IO |
| Database | PostgreSQL + pgvector |
| Storage | Cloudinary |
| AI Styling | Anthropic Claude (claude-opus-4-6) |
| Cartoonization | fal.ai |
| Virtual Try-On | Nano Banana API |
| Body Scan | ARKit (iOS) / ARCore (Android) |
| Weather | OpenWeatherMap |
| Shopping | Playwright + store APIs |
| Social Intel | Apify scrapers |
| Payments | Stripe |
| Notifications | Expo Notifications |

## Quick Start

### Mobile App

```bash
cd DressMe
npm install
cp .env.example .env   # fill in EXPO_PUBLIC_API_URL
npx expo start
```

### Backend

```bash
cd DressMe/backend
npm install
cp .env.example .env   # fill in all API keys
npm run dev
```

## Project Structure

```
DressMe/
├── app/                        # Expo Router screens
│   ├── _layout.tsx             # Root layout (fonts, providers, themes)
│   ├── index.tsx               # Entry — redirects to onboarding or tabs
│   ├── (tabs)/                 # Main tab screens
│   │   ├── index.tsx           # Home (weather + Colette greeting)
│   │   ├── closet.tsx          # Cartoon wardrobe grid
│   │   ├── planner.tsx         # Outfit calendar
│   │   ├── shop.tsx            # Trend picks + gap analysis
│   │   └── chat.tsx            # Chat with Colette (streaming)
│   ├── onboarding/             # 4-step onboarding
│   │   ├── index.tsx           # Step 1: Body scan
│   │   ├── vibe-detection.tsx  # Step 2: Vibe photos → Claude
│   │   ├── social-connect.tsx  # Step 3: Connect socials
│   │   └── theme-settings.tsx  # Step 4: Theme + shopping settings
│   ├── try-on-studio.tsx
│   ├── item/[id].tsx
│   └── settings.tsx
├── constants/
│   ├── themes.ts               # ⭐ Full design tokens (Coquette + Y2K)
│   └── config.ts               # App config, enums, constants
├── context/
│   ├── ThemeContext.tsx         # Theme switching + persistence
│   └── UserContext.tsx          # User profile, measurements, vibe
├── hooks/
│   └── useTheme.ts
├── components/
│   ├── ui/                     # ThemedText, Button, Card, Input, ProgressDots
│   ├── decorative/             # BowDivider, ButterflyDivider (SVG)
│   └── onboarding/             # StepHeader
├── backend/
│   ├── server.js               # Express + Socket.IO
│   ├── config.js               # Colette system prompt
│   └── routes/
│       ├── vibe.js             # Claude Vision vibe analysis
│       ├── chat.js             # Streaming Colette chat (SSE)
│       ├── wardrobe.js         # Item tagging + fal.ai cartoonization
│       ├── body-model.js       # Nano Banana body model creation
│       ├── social.js           # Apify social scraping
│       └── shop.js             # Shopping + purchase automation
└── assets/
```

## Implementation Progress

- [x] **Step 1**: Project scaffold + design system + navigation + onboarding
- [ ] **Step 2**: Closet upload + Claude tagging + fal.ai cartoonization
- [ ] **Step 3**: Daily planner + weather + Claude outfit generation
- [ ] **Step 4**: Colette streaming chat (full system prompt)
- [ ] **Step 5**: Social scraping + Trend DNA
- [ ] **Step 6**: Shopping engine + purchase autonomy
- [ ] **Step 7**: Restock monitoring + push notifications
- [ ] **Step 8**: Try-On Studio (full Nano Banana integration)

## Design Themes

### Coquette 🎀 (default)
Pink/lavender palette, Playfair Display italic, bow SVG accents, soft cel-shaded cartoon cards

### Y2K ✨
Dark iridescent aesthetic, Space Grotesk bold, butterfly clip accents, neon magenta/cyan

## Security Notes

- All API keys are **server-side only** — never in the app bundle
- Stripe payment methods stored via Customer API (no raw card data)
- Body scan data stored privately, never shared
- Auto-purchase audit trail kept for 1-hour reversal window
