<p align="center">
  <img src="portfolio/public/user.png" alt="Azizbek Aslanov" width="72" />
</p>

<h1 align="center">oaziz.cc</h1>

<p align="center">
  <a href="https://github.com/itsaslanov/oaziz/actions/workflows/ci.yml"><img src="https://github.com/itsaslanov/oaziz/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white" alt="Supabase" />
</p>

<p align="center">
  Personal portfolio of Azizbek Aslanov: full-stack developer and product designer.<br />
  <a href="https://oaziz.cc"><strong>oaziz.cc</strong></a>
</p>

---

## About this project

This is more than a static landing page. It's a small full-stack app: the public site reads all of its content from a Postgres database, and a private admin dashboard lets me edit projects, experience and images without changing any code.

I designed it, built it and deployed it myself.

## Highlights

- **Bilingual (English / 한국어).** Every piece of content is stored per locale, and visitors switch languages with one click.
- **Content managed from a database.** Projects, experience, profile text and social links all come from Supabase (Postgres), not from hard-coded files.
- **Private admin dashboard.** Pages at `/admin` let me create, edit and delete projects, experience entries, profile text, resume PDF and social links, protected by Supabase Auth and an admin-only database check.
- **Image uploads.** Project images go straight to Supabase Storage from the dashboard.
- **Live GitHub activity.** A server route pulls my contribution graph from the GitHub API and shows it on the site.
- **Detailed project pages.** Each project has a featured card, a category, a URL slug and a detail view.
- **Polished motion.** An intro loader, a top progress bar, Framer Motion transitions and a back-to-top button.
- **Secure by default.** Row Level Security on every table: visitors can read only published content, and only the admin can write.

## Tech stack

| Layer      | Tools                                                        |
| ---------- | ------------------------------------------------------------ |
| Frontend   | Next.js 16 (App Router), React 19, Tailwind CSS v4, Framer Motion |
| Backend    | Next.js Route Handlers (REST API for public data and admin)  |
| Data       | Supabase: Postgres, Auth, Storage, Row Level Security        |
| Deployment | Netlify (`@netlify/plugin-nextjs`)                           |
| Design     | Figma                                                        |

## Project structure

```
portfolio/
├── app/
│   ├── page.js              # Public portfolio page
│   ├── components/          # Hero, work, experience, featured project, footer...
│   ├── admin/               # Admin dashboard (works, experiences)
│   ├── api/
│   │   ├── public-data/     # Published content for the site
│   │   ├── admin/           # Authenticated CRUD and image upload
│   │   └── github-contributions/
│   ├── context/             # Language, loader and portfolio data providers
│   └── utils/
├── lib/supabase/            # Browser and server Supabase clients
└── supabase/                # SQL schema, seed data and migrations
```

## Run it locally

```bash
cd portfolio
npm install
npm run dev
```

Then open <http://localhost:3000>.

### Environment variables

Create `portfolio/.env.local`:

| Variable                               | Purpose                                         |
| -------------------------------------- | ----------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Your Supabase project URL                       |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (anon) key                 |
| `GITHUB_USERNAME`                      | GitHub user for the contribution graph (optional) |
| `GITHUB_TOKEN`                         | Raises the GitHub API rate limit (optional)     |

### Database

1. In Supabase, create an auth user for the admin account.
2. Set `admin_email` near the bottom of `supabase/schema.sql` to that user's email.
3. Run `supabase/schema.sql` in the SQL Editor. It creates the tables, security policies and seed data.
4. On an existing database, also run `supabase/profile-links.sql` once. It adds the resume/contact columns, lets the storage bucket accept PDF resumes, and enables the Profile & Links admin page.

### Checks

```bash
npm run lint
npm run build
```

## Testing

```bash
cd portfolio
npm test            # run the unit tests once
npm run test:watch  # re-run on save
```

Unit tests (Vitest) cover the pure helpers: project URL slugs, date ranges in English and Korean, work categories and statuses, social link order, the admin stack and section text formats, and how admin form data becomes database rows. GitHub Actions runs them on every push and pull request.

## Get in touch

I'm open to full-stack and frontend roles, and to freelance work.

- 🌐 [oaziz.cc](https://oaziz.cc)
- 💼 [LinkedIn](https://www.linkedin.com/in/itsaslanov)
- 📷 [Instagram @kr.oaziz](https://www.instagram.com/kr.oaziz)

## License

© 2026 Azizbek Aslanov. All rights reserved.
The source is public for portfolio review only.

<div align="center">

<sub>Designed and built by Azizbek Aslanov · Busan, South Korea</sub>

</div>
