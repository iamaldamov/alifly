# Prayer times: location search and privacy

Status: implementation and privacy note for the first browser prototype. City search is not enabled in the public deployment.

## How a location is selected

The prayer-times screen supports three paths:

1. **Search for a city.** The user enters a city name and submits the form. Search is not sent on every keystroke. The user selects a result, then the app asks GeoNames for the IANA time-zone identifier for the selected coordinates.
2. **Use device geolocation.** The browser asks for permission only after the user taps the location button. Coordinates stay in the browser. The device's configured time zone is suggested, then shown for confirmation or manual correction; the device setting is not claimed to be a verified time zone for the coordinates.
3. **Enter location manually.** The user enters a label, latitude, longitude, and IANA time-zone identifier.

The app never silently uses the device time zone as the selected place's time zone.

## GeoNames provider

The optional city-search adapter uses the official GeoNames JSON web services:

- City search: `https://secure.geonames.org/searchJSON` (`style=FULL`, name-matched results)
- Time-zone lookup: `https://secure.geonames.org/timezoneJSON`

GeoNames requires users to register their own username and enable web services. The `demo` account must not be used by applications or tests.

The service terms currently state:
- The GeoNames database and web services are available under CC BY attribution.
- Commercial use is allowed.
- The free web-service quota is 10,000 credits per day and 1,000 per hour per application username.
- The data is supplied as-is, without a warranty of accuracy or completeness.

The UI links to GeoNames and the CC BY 4.0 license. Search is explicit (submit button, not autocomplete) and only the selected city's coordinates are sent to GeoNames to resolve its time-zone name. Browser GPS coordinates are not sent to GeoNames.

## Configuration

Set the optional Vite variable locally:

```dotenv
VITE_GEONAMES_USERNAME=your_geonames_username
```

The username is not a secret: Vite embeds it in the static client bundle and every visitor can read it. All visitors would share the same GeoNames quota, so a public application could be rate-limited by accidental or automated traffic. The variable is therefore **not passed to the public GitHub Pages build**. Do not add it to the production Actions variables.

A developer can use their own account in a local `.env.local` for controlled testing. Public city search needs a server-side proxy with per-client rate limits, caching, abuse controls, and quota monitoring before it is enabled in production. Do not expose an account password or private token in the frontend.

Until that proxy exists, city search stays disabled in the public deployment. Manual coordinates and user-approved device geolocation remain available.

## Privacy and storage

- Geolocation is requested only after a button press.
- Exact coordinates are held in page memory only and are not written to browser storage.
- The selected location and calculation settings are cleared when the page is reloaded or closed.
- The selected place is not sent to analytics.
- City search sends the text the user enters to GeoNames. Selecting a result sends that result's coordinates to GeoNames only to resolve its time-zone name.
- No account sign-in or cloud sync is required for prayer-time calculation.

## Provider limits and future scale

The GeoNames free quota is 10,000 credits per day and 1,000 per hour per username; these are service limits, not uptime commitments. Each public browser request consumes shared quota, and client-side rate-limiting can be bypassed. A public proxy must therefore cache normalized searches and time-zone lookups, enforce per-client and total rate limits, and monitor provider failures. Keep provider code isolated so a paid or self-hosted geocoding service can replace it without changing the calculation engine or UI contract.

Official references:
- https://www.geonames.org/export/geonames-search.html
- https://www.geonames.org/export/web-services.html
- https://www.geonames.org/export/
- https://creativecommons.org/licenses/by/4.0/

Do not switch to the public OpenStreetMap Nominatim endpoint for client-side autocomplete; its current public-service policy forbids that pattern and imposes a strict shared request limit. The current implementation deliberately uses manual submit and a provider with commercial-use terms.

## Release gates still required

- Add a configured GeoNames account and verify production city search after the GitHub Actions variable has been set.
- Compare selected city/time-zone results at geographic time-zone boundaries.
- Complete independent reference timetable comparisons for multiple dates, locations, and calculation methods.
- Run the live browser suite and manual iPhone/Android checks.
- Get religious-methodology review of user-facing descriptions before calling the timetable a dependable public religious reference.
