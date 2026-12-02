<div align="center">

  <img src="public/images/moneylog-logo.png" alt="MoneyLog logo" width="96">

  # MoneyLog

  **Version 1.1.0**

  A clean, private, and responsive money tracker for everyday finances.

  [Live Demo](https://kaankayali.github.io/MoneyLog/)

</div>

---

<div align="center">

## About

MoneyLog helps you understand where your money goes and keeps your personal account balance up to date.
Create an account, set your starting balance once, and record income or expenses with a place, category, description
and exact timestamp. Your entries stay connected to your account and can be analyzed on desktop or mobile.

</div>

---

<div align="center">

## Features

</div>

### Transaction Tracking

- Record income and expenses.
- Enter the place or source of every transaction.
- Add a description to remember what the money was used for.
- Organize entries with categories such as food, shopping, transport, housing, leisure, health, and salary.
- Saves the exact date and time automatically.
- Recalculates and updates the current account balance immediately.
- Scan supported receipt QR codes to fill in the merchant and amount before saving.
- Camera scanning requires permission and HTTPS (or localhost). QR codes must contain both a merchant and a total; website links and payment QR codes are not treated as receipts.

### Transaction History

- Review all recorded transactions, grouped by day.
- See the category icon, exact date, and 24-hour time for every entry.

### Statistics

- Compare expenses by category with a visual chart.
- Compare weekday and weekend spending for each category.
- Follow estimated balance changes over time, with increases and decreases highlighted.
- Identify the biggest expense and the most expensive spending location.
- Search transaction history by place or description.
- Review exact dates, times, categories, descriptions, and amounts.

### Account and Settings

- Sign in securely with Google or email and password.
- Set an initial account balance after registration.
- Update the balance whenever needed.
- Switch the interface between English and German.
- Sign out and protect your financial records with account-based access.

### Responsive Experience

- Use a three-tab desktop navigation or a bottom navigation bar on mobile.
- Enjoy layouts designed for laptop, tablet, and phone screens.
- Navigate with clear labels, accessible controls, and helpful empty states.
- Add MoneyLog to a phone's home screen with the supplied app icon.

---

<div align="center">

## Technology

**React 19** · **TypeScript** · **Vite 8** · **Tailwind CSS 4** · **Firebase** · **Recharts** · **Lucide React**

</div>

The application uses React and TypeScript for the interface, Vite for fast development and production builds,
and Tailwind CSS for the responsive design. Firebase provides authentication and cloud data storage, Recharts
creates the spending visualizations, and Lucide supplies the interface icons.

---

<div align="center">

## Getting Started

</div>

```bash
npm install
npm run dev
```

Open the local address printed by Vite in your browser.

```bash
npm run build
npm run preview
```

---

<div align="center">

## Version

Current release: **v1.1.0**

See [CHANGELOG.md](CHANGELOG.md) for the release history.

---

Created by **[@KaanKayali](https://github.com/KaanKayali)**

</div>
