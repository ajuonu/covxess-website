# CovXess WordPress theme

The CovXess website as a WordPress theme. Every page looks exactly like the static site, and all the words, photos, numbers, menus and the contact address can be changed from the WordPress dashboard.

Needs WordPress 6.4 or newer and PHP 8.1 or newer.

## Build

```
npm ci
npm run build:wp
```

The theme folder is `wp-theme/dist/covxess/` and the upload file is `wp-theme/dist/covxess.zip`.

## Install

1. In WordPress go to **Appearance > Themes > Add New > Upload Theme**, choose `covxess.zip`, then **Activate**.
2. Activation sets the site up for you: it creates all 12 pages, makes Home the front page, adds an Insights page for articles, builds the main, phone and footer menus, and turns on pretty links. Running it again only adds what is missing.

## Editing

- **Pages > Website pages** (or any page in **Pages**): each designed page has a *Page content* box with one field per heading, paragraph, photo, number and button. Write `*word*` to show a word in red italics. Each section has a *Show this section* tick box.
- **Appearance > CovXess Site**: header, footer, the "Start a conversation" band, phone numbers, email, social links, and the address that website enquiries are sent to.
- **Appearance > Menus**: the main menu, phone menu and the two footer columns. A dropdown item's *Description* is the small grey line under it.
- **Insights**: write articles here. They appear on the Insights page with the site's design.
- **Enquiries**: every contact form message is kept here as well as emailed.
