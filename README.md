# t2b-frontend

Static front-end demo for the T2B website. Pure HTML/CSS/JS, zero build step, no backend.

Every interaction runs on simulated data: the API layer (`assets/api.js`) and the fetch shim
(`assets/demo-mock.js`) answer all `/api/*` calls in the browser with mock payloads.

## Pages

| Page | Path |
|------|------|
| Landing | `index.html` |
| How it works | `how_it_works.html` |
| Pricing | `pricing.html` |
| Contact | `contact.html` |
| Consumer chat | `consumer.html` (also `/chat.html`) |
| Sign in / register | `auth/index.html` (also `/login.html`, `/register.html`) |
| Contractor portal | `app/index.html` (also `/portal.html`) |
| Legal | `privacy.html`, `terms.html`, `sms_optin.html` |

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## License

GNU Affero General Public License v3.0 — see [LICENSE](LICENSE).
