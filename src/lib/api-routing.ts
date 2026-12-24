/**
 * Authoritative upstream routing for every catalogue entry.
 *
 * The catalogue in the database is editable by administrators, but the
 * upstream contract (host, path template, public parameter names and the
 * names the provider expects) is defined here so every deployment and every
 * seed produces the same, verified behaviour.
 *
 * `params` entries follow the catalogue shape:
 *   - `name`        public parameter name accepted from the customer
 *   - `upstream`    name the provider expects (defaults to `name`)
 *   - `aliases`     additional public names that are accepted
 *   - `default`     value used when an optional parameter is omitted
 *   - `required`    `false` marks a parameter that may be omitted
 */

export type RoutingParam = {
  name: string;
  type?: string;
  description?: string;
  upstream?: string;
  aliases?: string[];
  default?: string;
  required?: boolean;
};

export type ApiRouting = {
  /** Provider id. `null` means the API is served straight from its base URL. */
  providerId: string | null;
  /** Upstream base URL. Must match the provider base URL. */
  baseUrl: string;
  /** Endpoint template, may contain `{placeholder}` segments. */
  endpoint: string;
  requiredParams?: RoutingParam[];
  optionalParams?: RoutingParam[];
  /** Documentation examples refreshed from the real upstream responses. */
  requestExample?: string;
  responseExample?: string;
};

const P = process.env;

export const ROUTING: Record<string, ApiRouting> = {
  /* ---------------------------------------------------------------- weather */
  weather: {
    providerId: "prov_open_meteo",
    baseUrl: "https://api.open-meteo.com",
    endpoint: "/v1/forecast",
    requiredParams: [
      { name: "latitude", type: "number", description: "Latitude of the location.", aliases: ["lat"] },
      { name: "longitude", type: "number", description: "Longitude of the location.", aliases: ["lon"] },
    ],
    optionalParams: [
      { name: "current", type: "string", description: "Comma separated current fields." },
    ],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/weather?latitude=28.61&longitude=77.21"',
    responseExample:
      '{\n  "data": { "current": { "temperature_2m": 27.4, "wind_speed_10m": 6.2 } },\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "weather-forecast": {
    providerId: "prov_open_meteo",
    baseUrl: "https://api.open-meteo.com",
    endpoint: "/v1/forecast",
    requiredParams: [
      { name: "latitude", type: "number", aliases: ["lat"] },
      { name: "longitude", type: "number", aliases: ["lon"] },
    ],
    optionalParams: [
      { name: "daily", type: "string", description: "Daily variables to return." },
      { name: "forecast_days", type: "number", description: "Number of days to forecast." },
    ],
  },
  "weather-history": {
    providerId: "prov_open_meteo_archive",
    baseUrl: "https://archive-api.open-meteo.com",
    endpoint: "/v1/archive",
    requiredParams: [
      { name: "latitude", type: "number", aliases: ["lat"] },
      { name: "longitude", type: "number", aliases: ["lon"] },
      { name: "start_date", type: "date" },
      { name: "end_date", type: "date" },
    ],
    optionalParams: [{ name: "daily", type: "string" }],
  },
  "air-quality": {
    providerId: "prov_open_meteo_air",
    baseUrl: "https://air-quality-api.open-meteo.com",
    endpoint: "/v1/air-quality",
    requiredParams: [
      { name: "latitude", type: "number", aliases: ["lat"] },
      { name: "longitude", type: "number", aliases: ["lon"] },
    ],
    optionalParams: [{ name: "hourly", type: "string" }],
  },
  "current-weather-by-city": {
    providerId: "prov_script_weather",
    baseUrl: "https://weather.ansh-aft.example",
    endpoint: "/weather/current",
    requiredParams: [{ name: "city", type: "string" }],
    optionalParams: [],
  },
  "weather-forecast-by-city": {
    providerId: "prov_script_weather",
    baseUrl: "https://weather.ansh-aft.example",
    endpoint: "/weather",
    requiredParams: [{ name: "city", type: "string" }],
    optionalParams: [],
  },

  /* ---------------------------------------------------------------- github */
  github: {
    providerId: "prov_github",
    baseUrl: "https://api.github.com",
    endpoint: "/users/{username}",
    requiredParams: [{ name: "username", type: "string" }],
    optionalParams: [],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/github?username=octocat"',
    responseExample:
      '{\n  "data": { "login": "octocat", "public_repos": 8 },\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "github-repository": {
    providerId: "prov_github",
    baseUrl: "https://api.github.com",
    endpoint: "/repos/{owner}/{repo}",
    requiredParams: [
      { name: "owner", type: "string" },
      { name: "repo", type: "string" },
    ],
    optionalParams: [],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/github-repository?owner=vercel&repo=next.js"',
    responseExample:
      '{\n  "data": { "stargazers_count": 128000 },\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "github-issues": {
    providerId: "prov_github",
    baseUrl: "https://api.github.com",
    endpoint: "/repos/{owner}/{repo}/issues",
    requiredParams: [
      { name: "owner", type: "string" },
      { name: "repo", type: "string" },
    ],
    optionalParams: [
      { name: "state", type: "string", default: "open" },
      { name: "per_page", type: "number", default: "30" },
    ],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/github-issues?owner=vercel&repo=next.js&state=open"',
    responseExample:
      '{\n  "data": [ { "number": 1, "title": "…" } ],\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "github-releases": {
    providerId: "prov_github",
    baseUrl: "https://api.github.com",
    endpoint: "/repos/{owner}/{repo}/releases",
    requiredParams: [
      { name: "owner", type: "string" },
      { name: "repo", type: "string" },
    ],
    optionalParams: [{ name: "per_page", type: "number", default: "10" }],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/github-releases?owner=vercel&repo=next.js"',
    responseExample:
      '{\n  "data": [ { "tag_name": "v15.0.0" } ],\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "github-gists": {
    providerId: "prov_github",
    baseUrl: "https://api.github.com",
    endpoint: "/users/{username}/gists",
    requiredParams: [{ name: "username", type: "string" }],
    optionalParams: [],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/github-gists?username=octocat"',
    responseExample:
      '{\n  "data": [ { "id": "abc123" } ],\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "github-profile-lookup": {
    providerId: "prov_script_github",
    baseUrl: "https://github.ansh-aft.example",
    endpoint: "/github",
    requiredParams: [{ name: "username", type: "string" }],
    optionalParams: [],
  },

  /* ---------------------------------------------------------- postal codes */
  pincode: {
    providerId: "prov_postcodes",
    baseUrl: "https://api.postcodes.io",
    endpoint: "/postcodes/{postcode}",
    requiredParams: [{ name: "postcode", type: "string", aliases: ["pincode"] }],
    optionalParams: [],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/pincode?postcode=SW1A1AA"',
    responseExample:
      '{\n  "data": { "result": { "parish": "Westminster" } },\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "postcode-bulk": {
    providerId: "prov_postcodes",
    baseUrl: "https://api.postcodes.io",
    endpoint: "/postcodes",
    requiredParams: [
      {
        name: "postcodes",
        type: "string",
        upstream: "q",
        description: "Comma separated postcodes.",
      },
    ],
    optionalParams: [],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/postcode-bulk?postcodes=SW1A1AA,EC1A1BB"',
  },
  "indian-pincode-lookup": {
    providerId: "prov_script_pincode",
    baseUrl: "https://pincode.ansh-aft.example",
    endpoint: "/pincode",
    requiredParams: [{ name: "pincode", type: "string" }],
    optionalParams: [],
  },

  /* ------------------------------------------------------------------ ifsc */
  ifsc: {
    providerId: "prov_ifsc",
    baseUrl: "https://api.ifsclookup.com",
    endpoint: "/{ifsc}",
    requiredParams: [{ name: "ifsc", type: "string" }],
    optionalParams: [],
    requestExample:
      'curl -H "Authorization: Bearer ansh_live_..." "/api/v1/ifsc?ifsc=HDFC0000001"',
    responseExample:
      '{\n  "data": { "BANK": "HDFC Bank", "BRANCH": "Main" },\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  "ifsc-bank": {
    providerId: "prov_ifsc",
    baseUrl: "https://api.ifsclookup.com",
    endpoint: "/{bank_code}",
    requiredParams: [{ name: "bank_code", type: "string" }],
    optionalParams: [],
  },
  "ifsc-code-lookup": {
    providerId: "prov_script_ifsc",
    baseUrl: "https://ifsc.ansh-aft.example",
    endpoint: "/ifsc",
    requiredParams: [{ name: "ifsc", type: "string" }],
    optionalParams: [],
  },

  /* ----------------------------------------------------------------- image */
  "image-generation": {
    providerId: "prov_placeholder",
    baseUrl: "https://api.example-image-provider.com",
    endpoint: "/v1/images/generations",
    requiredParams: [{ name: "prompt", type: "string" }],
    optionalParams: [{ name: "size", type: "string" }],
  },
  "image-edits": {
    providerId: "prov_placeholder",
    baseUrl: "https://api.example-image-provider.com",
    endpoint: "/v1/images/edits",
    requiredParams: [
      { name: "prompt", type: "string" },
      { name: "image", type: "string" },
    ],
    optionalParams: [],
  },
  "image-variations": {
    providerId: "prov_placeholder",
    baseUrl: "https://api.example-image-provider.com",
    endpoint: "/v1/images/variations",
    requiredParams: [{ name: "image", type: "string" }],
    optionalParams: [{ name: "n", type: "number" }],
  },
  "ai-image-generation": {
    providerId: "prov_script_image",
    baseUrl: "https://image.ansh-aft.example",
    endpoint: "/generate",
    requiredParams: [{ name: "prompt", type: "string" }],
    optionalParams: [],
  },

  /* ------------------------------------------------------------- geo / util */
  geocode: {
    providerId: "prov_nominatim",
    baseUrl: "https://nominatim.openstreetmap.org",
    endpoint: "/search",
    requiredParams: [{ name: "q", type: "string" }],
    optionalParams: [
      { name: "format", type: "string", default: "jsonv2" },
      { name: "limit", type: "number", default: "5" },
    ],
  },
  "reverse-geocode": {
    providerId: "prov_nominatim",
    baseUrl: "https://nominatim.openstreetmap.org",
    endpoint: "/reverse",
    requiredParams: [
      { name: "lat", type: "number" },
      { name: "lon", type: "number" },
    ],
    optionalParams: [{ name: "format", type: "string", default: "jsonv2" }],
  },
  countries: {
    providerId: "prov_restcountries",
    baseUrl: "https://restcountries.com",
    endpoint: "/v3.1/all",
    requiredParams: [],
    optionalParams: [],
  },
  country: {
    providerId: "prov_restcountries",
    baseUrl: "https://restcountries.com",
    endpoint: "/v3.1/alpha/{code}",
    requiredParams: [{ name: "code", type: "string" }],
    optionalParams: [],
  },
  "ip-geolocation": {
    providerId: "prov_ipapi",
    baseUrl: "https://ipapi.co",
    endpoint: "/{ip}/json/",
    requiredParams: [{ name: "ip", type: "string" }],
    optionalParams: [],
  },
  "ip-insights": {
    providerId: "prov_ipstack",
    baseUrl: "https://api.ipstack.com",
    endpoint: "/",
    requiredParams: [{ name: "ip", type: "string" }],
    optionalParams: [],
  },
  timezone: {
    providerId: "prov_timeapi",
    baseUrl: "https://timeapi.io",
    endpoint: "/api/time/current/zone",
    requiredParams: [
      { name: "zone", type: "string", upstream: "timeZone", aliases: ["timeZone"] },
    ],
    optionalParams: [],
  },
  holidays: {
    providerId: "prov_nager",
    baseUrl: "https://date.nager.at",
    endpoint: "/api/v3/PublicHolidays/{year}/{country}",
    requiredParams: [
      { name: "country", type: "string" },
      { name: "year", type: "number" },
    ],
    optionalParams: [],
  },
  "us-holidays": {
    providerId: "prov_nager",
    baseUrl: "https://date.nager.at",
    endpoint: "/api/v3/PublicHolidays/{year}/{country}",
    requiredParams: [{ name: "year", type: "number" }],
    optionalParams: [
      { name: "country", type: "string", default: "US" },
    ],
  },
  emoji: {
    providerId: "prov_gemoji",
    baseUrl: "https://raw.githubusercontent.com/github/gemoji/master/db",
    endpoint: "/emoji.json",
    requiredParams: [],
    optionalParams: [{ name: "limit", type: "number" }],
    responseExample:
      '{\n  "data": [ { "emoji": "😀", "description": "grinning face", "category": "Smileys & Emotion" } ],\n  "meta": { "request_id": "b1f0…" }\n}',
  },
  dictionary: {
    providerId: "prov_dictionaryapi",
    baseUrl: "https://api.dictionaryapi.dev",
    endpoint: "/api/v2/entries/en/{word}",
    requiredParams: [{ name: "word", type: "string" }],
    optionalParams: [],
  },
  "random-user": {
    providerId: "prov_randomuser",
    baseUrl: "https://randomuser.me",
    endpoint: "/api",
    requiredParams: [],
    optionalParams: [{ name: "seed", type: "string" }],
  },

  /* --------------------------------------------------------------- finance */
  "currency-conversion": {
    providerId: "prov_frankfurter",
    baseUrl: "https://api.frankfurter.app",
    endpoint: "/latest",
    requiredParams: [
      { name: "from", type: "string" },
      { name: "to", type: "string" },
    ],
    optionalParams: [{ name: "amount", type: "number", default: "1" }],
  },
  currencies: {
    providerId: "prov_frankfurter",
    baseUrl: "https://api.frankfurter.app",
    endpoint: "/currencies",
    requiredParams: [],
    optionalParams: [],
  },
  "exchange-history": {
    providerId: "prov_frankfurter",
    baseUrl: "https://api.frankfurter.app",
    endpoint: "/{start_date}..{end_date}",
    requiredParams: [
      { name: "start_date", type: "date" },
      { name: "end_date", type: "date" },
    ],
    optionalParams: [{ name: "base", type: "string", default: "EUR" }],
  },
  "exchange-rate": {
    providerId: "prov_frankfurter",
    baseUrl: "https://api.frankfurter.app",
    endpoint: "/latest",
    requiredParams: [
      { name: "base", type: "string" },
      { name: "symbols", type: "string" },
    ],
    optionalParams: [],
  },
  "exchange-rate-host": {
    providerId: "prov_exchangerate_host",
    baseUrl: "https://api.exchangerate.host",
    endpoint: "/latest",
    requiredParams: [{ name: "base", type: "string" }],
    optionalParams: [{ name: "symbols", type: "string" }],
  },
  "crypto-prices": {
    providerId: "prov_coingecko",
    baseUrl: "https://api.coingecko.com",
    endpoint: "/api/v3/simple/price",
    requiredParams: [
      { name: "ids", type: "string" },
      { name: "vs_currencies", type: "string" },
    ],
    optionalParams: [],
  },
  "crypto-market": {
    providerId: "prov_coingecko",
    baseUrl: "https://api.coingecko.com",
    endpoint: "/api/v3/coins/markets",
    requiredParams: [],
    optionalParams: [
      { name: "vs_currency", type: "string", default: "usd" },
      { name: "per_page", type: "number", default: "10" },
    ],
  },

  /* ------------------------------------------------------------- developer */
  "hacker-news": {
    providerId: "prov_hn",
    baseUrl: "https://hn.algolia.com",
    endpoint: "/api/v1/search",
    requiredParams: [{ name: "query", type: "string" }],
    optionalParams: [{ name: "hitsPerPage", type: "number", default: "20" }],
  },
  stackoverflow: {
    providerId: "prov_stackexchange",
    baseUrl: "https://api.stackexchange.com",
    endpoint: "/2.3/search/advanced",
    requiredParams: [{ name: "q", type: "string" }],
    optionalParams: [
      { name: "site", type: "string", default: "stackoverflow" },
      { name: "order", type: "string", default: "desc" },
      { name: "sort", type: "string", default: "activity" },
    ],
  },
  "npm-package": {
    providerId: "prov_npm",
    baseUrl: "https://registry.npmjs.org",
    endpoint: "/{package}",
    requiredParams: [{ name: "package", type: "string" }],
    optionalParams: [],
  },
  "pypi-package": {
    providerId: "prov_pypi",
    baseUrl: "https://pypi.org",
    endpoint: "/pypi/{package}/json",
    requiredParams: [{ name: "package", type: "string" }],
    optionalParams: [],
  },
  earthquakes: {
    providerId: "prov_usgs",
    baseUrl: "https://earthquake.usgs.gov",
    endpoint: "/fdsnws/event/1/query",
    requiredParams: [],
    optionalParams: [
      { name: "format", type: "string", default: "geojson" },
      { name: "minmagnitude", type: "number", default: "4" },
      { name: "limit", type: "number", default: "10" },
    ],
  },

  /* ---------------------------------------------------------- video / media */
  "wikipedia-summary": {
    providerId: "prov_wikipedia",
    baseUrl: "https://en.wikipedia.org",
    endpoint: "/api/rest_v1/page/summary/{title}",
    requiredParams: [{ name: "title", type: "string" }],
    optionalParams: [],
  },
  "wikipedia-search": {
    providerId: "prov_wikipedia",
    baseUrl: "https://en.wikipedia.org",
    endpoint: "/w/rest.php/v1/search/title",
    requiredParams: [{ name: "q", type: "string", aliases: ["query"] }],
    optionalParams: [{ name: "limit", type: "number", default: "10" }],
  },
  "book-search": {
    providerId: "prov_openlibrary",
    baseUrl: "https://openlibrary.org",
    endpoint: "/search.json",
    requiredParams: [{ name: "q", type: "string", aliases: ["query"] }],
    optionalParams: [{ name: "limit", type: "number", default: "10" }],
  },
  "book-details": {
    providerId: "prov_openlibrary",
    baseUrl: "https://openlibrary.org",
    endpoint: "/works/{id}.json",
    requiredParams: [{ name: "id", type: "string" }],
    optionalParams: [],
  },
  "youtube-video": {
    providerId: "prov_youtube",
    baseUrl: "https://www.googleapis.com",
    endpoint: "/youtube/v3/videos",
    requiredParams: [{ name: "id", type: "string" }],
    optionalParams: [{ name: "part", type: "string", default: "snippet,statistics" }],
  },
  "youtube-channel": {
    providerId: "prov_youtube",
    baseUrl: "https://www.googleapis.com",
    endpoint: "/youtube/v3/channels",
    requiredParams: [{ name: "id", type: "string" }],
    optionalParams: [{ name: "part", type: "string", default: "snippet,statistics" }],
  },
  "youtube-video-info": {
    providerId: "prov_script_youtube",
    baseUrl: "https://youtube.ansh-aft.example",
    endpoint: "/yt",
    requiredParams: [{ name: "id", type: "string" }],
    optionalParams: [],
  },
  "vimeo-video": {
    providerId: "prov_vimeo",
    baseUrl: "https://api.vimeo.com",
    endpoint: "/videos/{id}",
    requiredParams: [{ name: "id", type: "string" }],
    optionalParams: [],
  },
  "dailymotion-video": {
    providerId: "prov_dailymotion",
    baseUrl: "https://api.dailymotion.com",
    endpoint: "/video/{id}",
    requiredParams: [{ name: "id", type: "string" }],
    optionalParams: [],
  },

  /* -------------------------------------------------- operator deployed set */
  "email-address-lookup": {
    providerId: "prov_script_email",
    baseUrl: "https://email.ansh-aft.example",
    endpoint: "/",
    requiredParams: [{ name: "email", type: "string" }],
    optionalParams: [],
  },
  "phone-number-lookup": {
    providerId: "prov_script_num",
    baseUrl: "https://number.ansh-aft.example",
    endpoint: "/lookup",
    requiredParams: [{ name: "number", type: "string" }],
    optionalParams: [],
  },
  "family-ration-card": {
    providerId: "prov_script_family",
    baseUrl: "https://family.ansh-aft.example",
    endpoint: "/ration",
    requiredParams: [{ name: "rc", type: "string" }],
    optionalParams: [],
  },
  "ration-to-aadhaar": {
    providerId: "prov_script_ration",
    baseUrl: "https://ration-aadhaar.ansh-aft.example",
    endpoint: "/aadhaar",
    requiredParams: [{ name: "rc", type: "string" }],
    optionalParams: [],
  },
  "gst-registration-lookup": {
    providerId: "prov_script_gst",
    baseUrl: "https://gst.ansh-aft.example",
    endpoint: "/gst",
    requiredParams: [{ name: "gstin", type: "string" }],
    optionalParams: [],
  },
  "pan-card-lookup": {
    providerId: "prov_script_pan",
    baseUrl: "https://pan.ansh-aft.example",
    endpoint: "/pan",
    requiredParams: [{ name: "pan", type: "string" }],
    optionalParams: [],
  },
  "pan-to-gst-mapping": {
    providerId: "prov_script_pan_to_gst",
    baseUrl: "https://pan-to-gst.ansh-aft.example",
    endpoint: "/pan",
    requiredParams: [{ name: "pan", type: "string" }],
    optionalParams: [],
  },
  "imei-device-check": {
    providerId: "prov_script_imei",
    baseUrl: "https://imei.ansh-aft.example",
    endpoint: "/check",
    requiredParams: [{ name: "imei", type: "string" }],
    optionalParams: [],
  },
  "ip-address-lookup": {
    providerId: "prov_script_ip",
    baseUrl: "https://ip.ansh-aft.example",
    endpoint: "/ip",
    requiredParams: [{ name: "ip", type: "string" }],
    optionalParams: [],
  },
  "pak-number-analysis": {
    providerId: "prov_script_pak",
    baseUrl: "https://pak.ansh-aft.example",
    endpoint: "/",
    requiredParams: [{ name: "number", type: "string" }],
    optionalParams: [],
  },
  "truecaller-trace": {
    providerId: "prov_script_truecaller",
    baseUrl: "https://truecaller.ansh-aft.example",
    endpoint: "/api/trace",
    requiredParams: [{ name: "number", type: "string" }],
    optionalParams: [],
  },
  "upi-vpa-check": {
    providerId: "prov_script_upi",
    baseUrl: "https://upi.ansh-aft.example",
    endpoint: "/vpa",
    requiredParams: [{ name: "vpa", type: "string" }],
    optionalParams: [],
  },
  "vahan-vehicle-details": {
    providerId: "prov_script_vahan",
    baseUrl: "https://vahan.ansh-aft.example",
    endpoint: "/api/vahan",
    requiredParams: [{ name: "registration_number", type: "string" }],
    optionalParams: [],
  },
  "vehicle-registration-lookup": {
    providerId: "prov_script_vehicle",
    baseUrl: "https://vehicle.ansh-aft.example",
    endpoint: "/api/vehicle",
    requiredParams: [{ name: "registration_number", type: "string" }],
    optionalParams: [],
  },
  "vehicle-challan-lookup": {
    providerId: "prov_script_challan",
    baseUrl: "https://challan.ansh-aft.example",
    endpoint: "/api/challan",
    requiredParams: [{ name: "registration_number", type: "string" }],
    optionalParams: [],
  },
  "rc-to-pdf-report": {
    providerId: "prov_script_rc_pdf",
    baseUrl: "https://rc-to-pdf.ansh-aft.example",
    endpoint:
      "/api/scan/rc/pdf/key={api_key}/registration_number={registration_number}",
    requiredParams: [{ name: "registration_number", type: "string" }],
    optionalParams: [],
  },
  "bgmi-uid-player-info": {
    providerId: "prov_script_bgmi",
    baseUrl: "https://bgmi.ansh-aft.example",
    endpoint: "/lookup",
    requiredParams: [{ name: "uid", type: "string" }],
    optionalParams: [],
  },
  "instagram-profile-lookup": {
    providerId: "prov_script_instagram",
    baseUrl: "https://instagram.ansh-aft.example",
    endpoint: "/api/profile/key={api_key}/username={username}",
    requiredParams: [{ name: "username", type: "string" }],
    optionalParams: [],
  },
};

/**
 * Providers that must exist so every catalogue entry has a routing authority.
 * `baseUrlEnv` mirrors the operator deployed script convention.
 */
export const ROUTING_PROVIDERS: {
  id: string;
  name: string;
  baseUrl: string;
  authMethod?: string;
  credentialReference?: string | null;
  baseUrlEnv?: string;
}[] = [
  { id: "prov_open_meteo", name: "Open-Meteo Forecast", baseUrl: "https://api.open-meteo.com" },
  { id: "prov_open_meteo_archive", name: "Open-Meteo Archive", baseUrl: "https://archive-api.open-meteo.com" },
  { id: "prov_open_meteo_air", name: "Open-Meteo Air Quality", baseUrl: "https://air-quality-api.open-meteo.com" },
  { id: "prov_github", name: "GitHub", baseUrl: "https://api.github.com", credentialReference: "github.token" },
  { id: "prov_postcodes", name: "Postcodes.io", baseUrl: "https://api.postcodes.io" },
  { id: "prov_ifsc", name: "IFSC Lookup", baseUrl: "https://api.ifsclookup.com" },
  { id: "prov_nominatim", name: "OpenStreetMap Nominatim", baseUrl: "https://nominatim.openstreetmap.org" },
  { id: "prov_restcountries", name: "Rest Countries", baseUrl: "https://restcountries.com" },
  { id: "prov_ipapi", name: "ipapi.co", baseUrl: "https://ipapi.co" },
  { id: "prov_ipstack", name: "ipstack", baseUrl: "https://api.ipstack.com", credentialReference: "ipstack.api_key" },
  { id: "prov_timeapi", name: "TimeAPI.io", baseUrl: "https://timeapi.io" },
  { id: "prov_nager", name: "Nager Holidays", baseUrl: "https://date.nager.at" },
  { id: "prov_gemoji", name: "GitHub Gemoji", baseUrl: "https://raw.githubusercontent.com/github/gemoji/master/db" },
  { id: "prov_dictionaryapi", name: "Free Dictionary API", baseUrl: "https://api.dictionaryapi.dev" },
  { id: "prov_randomuser", name: "Random User", baseUrl: "https://randomuser.me" },
  { id: "prov_frankfurter", name: "Frankfurter", baseUrl: "https://api.frankfurter.app" },
  { id: "prov_exchangerate_host", name: "ExchangeRate Host", baseUrl: "https://api.exchangerate.host", credentialReference: "exchangerate.api_key" },
  { id: "prov_coingecko", name: "CoinGecko", baseUrl: "https://api.coingecko.com" },
  { id: "prov_hn", name: "Hacker News (Algolia)", baseUrl: "https://hn.algolia.com" },
  { id: "prov_stackexchange", name: "Stack Exchange", baseUrl: "https://api.stackexchange.com" },
  { id: "prov_npm", name: "npm Registry", baseUrl: "https://registry.npmjs.org" },
  { id: "prov_pypi", name: "PyPI", baseUrl: "https://pypi.org" },
  { id: "prov_usgs", name: "USGS Earthquakes", baseUrl: "https://earthquake.usgs.gov" },
  { id: "prov_wikipedia", name: "Wikipedia", baseUrl: "https://en.wikipedia.org" },
  { id: "prov_openlibrary", name: "OpenLibrary", baseUrl: "https://openlibrary.org" },
  { id: "prov_youtube", name: "YouTube Data API", baseUrl: "https://www.googleapis.com", credentialReference: "youtube.api_key" },
  { id: "prov_vimeo", name: "Vimeo", baseUrl: "https://api.vimeo.com", credentialReference: "vimeo.token" },
  { id: "prov_dailymotion", name: "Dailymotion", baseUrl: "https://api.dailymotion.com" },
  { id: "prov_placeholder", name: "Image Provider (placeholder)", baseUrl: "https://api.example-image-provider.com", credentialReference: "image.api_key" },
];

void P;
