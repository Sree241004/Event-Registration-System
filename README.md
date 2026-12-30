# Skillora — Event Registration Website

Skillora is a responsive workshop registration website built for the frontend project-based practice assignment. Participants can explore workshops, register, view their tickets and manage registrations. Administrators have a separate dashboard for monitoring participants and attendance.

**Live demo:** https://event-registration-system-i8ur.onrender.com/

## Technology stack

- HTML5 and CSS3
- Bootstrap 5.3.3 and Bootstrap Icons
- TypeScript, compiled to JavaScript
- npm and TypeScript compiler
- Browser localStorage and sessionStorage

## Run locally

```bash
git clone https://github.com/Sree241004/Event-Registration-System.git
cd Event-Registration-System
npm ci
npm run build
npm start
```

Open the local address printed by the server. An internet connection is needed for the Bootstrap and icon CDN resources.

## Demonstration

1. Select **User** on the login page and use the demo account option.
2. Log in and select **Visit website** to access the assignment homepage, navigation, workshop cards, registration form and contact section.
3. Select Java Programming, Angular Development, Python Programming or Data Analytics.
4. Fill the registration form or use the profile details button. The summary displays the selected workshop and experience.
5. Try submitting empty or invalid values. Correct the field messages, submit and view the confirmation and QR ticket.
6. Try registering with the same email for the same workshop again. An active duplicate is rejected.
7. Use Reset to clear the form and its validation messages. The experience field returns to its default.
8. Return to the portal to manage registrations, download tickets or log out.
9. Select **Administrator** and use the demo account option to demonstrate workshop statistics, registration lists, attendance and CSV export.

## Assignment requirements

| Requirement | Implementation |
| --- | --- |
| Responsive homepage | Navigation, hero, four workshop cards, registration form, summary and contact footer |
| Bootstrap layout | Responsive grid with one, two or four workshop columns depending on viewport |
| Registration fields | Full name, email, phone, workshop and experience |
| Field validation | Separate typed validators and inline messages for invalid fields |
| Form reset | Clears input values, validation messages and selected-workshop summary |
| Confirmation | Shows registration details, confirmation ID and a QR ticket |
| Session count | Counts successful registrations by the signed-in user in the current browser tab session |
| Duplicate prevention | Case-insensitive email and workshop matching for active registrations |
| TypeScript | Interfaces, typed arrays, union types, functions and DOM interactions |
| DOM events | Typed query selectors, null checks and event listeners for form submission and navigation |

## Code organization

- `index.html` — homepage, workshop grid, registration form, summary and footer
- `styles.css` — responsive layout, UI, forms, tickets and portals
- `app.ts` — TypeScript data models, registration, authentication demo, validation, DOM events and administrator logic
- `app.js` — compiled JavaScript generated with the TypeScript build
- `tsconfig.json` — compiler configuration
- `package.json` — dependencies and npm scripts

### TypeScript concepts used

- Interfaces such as `Workshop`, `Registration` and `RegistrationInput` define consistent data structures.
- Union types constrain roles, registration fields and other permitted values.
- Arrays hold workshop and registration records. Array methods including `find`, `filter`, `map` and `forEach` retrieve, select and display data.
- Separate functions validate a name, email, phone, workshop and experience; `validateRegistration` combines their results.
- `normalizeEmail` and `isDuplicateRegistration` prevent active duplicate registrations. A cancelled registration can be registered again if a seat is available.
- Typed DOM queries, event listeners and form submission handling keep the interface updated without a page reload.

## Verification

The TypeScript production build and local browser regression checks passed on desktop (1366 px), tablet (820 px) and mobile (390 px).

Checks covered login, responsive layout, registration form, invalid inputs, reset, workshop selection, signed-in email matching, normalized email duplicate detection, successful registration, ticket display, per-session counting, reload, a new tab, quick registration, administrator roster and logout.

## Screenshots

### Homepage
![Homepage](screenshots/01-homepage.jpg)

### Workshop selection
![Workshop selection](screenshots/02-workshops.jpg)

### Form validation
![Form validation](screenshots/03-form-validation.jpg)

### Successful registration
![Registration confirmation](screenshots/04-registration-success.jpg)

### Mobile and tablet layouts
[Mobile workshop layout](screenshots/05-mobile-workshops.jpg) · [Tablet workshop layout](screenshots/06-tablet-workshops.jpg)

### Administrator dashboard
![Administrator dashboard](screenshots/07-admin-dashboard.jpg)

## Demo data and limitations

This is a frontend practice project, not a production authentication or database system. Accounts and registrations are stored in localStorage for the same browser and origin; they are not shared across browsers or devices. The current-session registration count uses sessionStorage and starts anew in a new independent browser tab session. The administrator approval mechanism is a demo, not server-enforced access control. Use fictional details only. A production version would require a backend, secure authentication, authorization and a shared database.
