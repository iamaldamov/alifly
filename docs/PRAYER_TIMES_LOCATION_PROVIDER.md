# Prayer times: location search and privacy

Status: implementation note for the first browser-based release.

## How a location is selected

The prayer-times screen supports three paths:

1. **Search for a city.** The user enters a city name and submits the form. Search is not sent on every keystroke. The user selects a result, then the app asks GeoNames for the IANA time-zone identifier for the selected coordinates.
2. **Use device geolocation.** The browser asks for permission only after the user taps the location button. Coordinates stay in the browser. The device's configured time zone is suggested, then shown for confirmation or manual correction; the device setting is not claimed to be a verified time zone for the coordinates.
3. **Enter location manually.** The user enters a label, latitude, longitude, and IANA time-zone identifier.

The app never silently uses the device time zone as the selected place's time zone.

## GeoNames provider

The optional city-search adapter uses the official GeoNames JSON web services:

- City search: `https://secure.geonames.org/searchJSON`
- Time-zone lookup: `https://secure.geonames.org/timezoneJSON`

GeoNames requires users to register their own username and enable web services. The `demo` account must not be used by applications or tests.

The service terms currently state:
- The GeoNames database and web services are available under CC BY attribution.
- Commercial use is allowed.
- The free web-service quota is 10,000 credits per day and 1,000 per hour per application username.
- The data is supplied as-is, without a warranty of accuracy or completeness.

The UI includes an attribution link. The app uses GeoNames only after an explicit user search or selection. It does not send browser GPS coordinates to the provider when the user chooses the device-location path.

## Configuration

Set the optional Vite variable locally:

```dotenv
VITE_GEONAMES_USERNAME=your_geonames_username
```

For GitHub Pages, add a repository Actions **variable** named `VITE_GEONAMES_USERNAME`. It is a public service identifier, not a password or API secret: Vite embeds it in the static client bundle. Do not put an account password or private API token in this variable.

Until configured, city search stays disabled. Manual coordinates and user-approved device geolocation remain available.

## Privacy and storage

- Geolocation is requested only after a button press.
- Exact coordinates are held in page memory by default.
- The user must tick "Remember this place on this device" before coordinates are written to local storage.
- The selected place is not sent to analytics.
- City search sends the text the user enters to GeoNames. Selecting a result sends that result's coordinates to GeoNames only to resolve its time-zone name.
- No account sign-in or cloud sync is required for prayer-time calculation.

## Provider limits and future scale

GeoNames' free quota is a service limit, not a guaranteed uptime commitment. Monitor its use and failures before promoting global city search at scale. Keep provider code isolated so a paid or self-hosted geocoding service can replace it without changing the calculation engine or UI contract.

Do not switch to the public OpenStreetMap Nominatim endpoint for client-side autocomplete; its current public-service policy forbids that pattern and imposes a strict shared request limit. The current implementation deliberately uses manual submit and a provider with commercial-use terms.

## Release gates still required

- Add a configured GeoNames account and verify production city search after the GitHub Actions variable has been set.
- Compare selected city/time-zone results at geographic time-zone boundaries.
- Complete independent reference timetable comparisons for multiple dates, locations, and calculation methods.
- Run the live browser suite and manual iPhone/Android checks.
- Get religious-methodology review of user-facing descriptions before calling the timetable a dependable public religious reference.
