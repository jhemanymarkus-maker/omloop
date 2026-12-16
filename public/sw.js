// Service worker: bewaart de app op het toestel, zodat die ook zonder internet opent.
// Roostergegevens staan los hiervan in IndexedDB en komen hier nooit langs.

// Elke deployment registreert deze service worker met ?v=<versie>. Daardoor ziet de telefoon
// bij elke nieuwe versie een nieuwe service worker, die direct de nieuwe pagina's ophaalt.
const VERSIE = new URL(self.location.href).searchParams.get("v") || "basis";
const CACHE = `omloop-${VERSIE}`;

// Elke pagina van de app. tests/sw.test.ts controleert of deze lijst compleet is.
const PAGINAS = [
  "/",
  "/kalender",
  "/menu",
  "/overzicht",
  "/verdiensten",
  "/verdiensten/exporteren",
  "/agenda",
  "/reiskosten",
  "/instellingen",
  "/instellingen/toeslagen",
  "/instellingen/locatiecodes",
  "/instellingen/extra-codes",
  "/instellingen/back-up",
  "/welkom",
  "/welkom/terugzetten",
  "/shift",
  "/toevoegen/scan",
  "/toevoegen/handmatig",
];

const BESTANDEN = [
  "/manifest.webmanifest",
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

const STATISCH_IN_HTML = /\/_next\/static\/[^"'\\\s)]+/g;
const MAX_STATISCH = 400;

async function ophalenEnBewaren(cache, url) {
  const antwoord = await fetch(url, { cache: "no-cache" });
  if (antwoord.ok) await cache.put(url, antwoord.clone());
  return antwoord;
}

async function opruimen(cache) {
  const statisch = (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith("/_next/static/"));
  const teVeel = statisch.length - MAX_STATISCH;
  if (teVeel > 0) await Promise.all(statisch.slice(0, teVeel).map((r) => cache.delete(r)));
}

async function verversen() {
  const cache = await caches.open(CACHE);
  await Promise.allSettled(BESTANDEN.map((url) => ophalenEnBewaren(cache, url)));

  const paginas = await Promise.allSettled(
    PAGINAS.map(async (url) => {
      const antwoord = await ophalenEnBewaren(cache, url);
      return antwoord.ok ? antwoord.text() : "";
    }),
  );

  // Haal ook de scripts, stijlen en lettertypes op waar de pagina's naar verwijzen.
  const statisch = new Set();
  for (const pagina of paginas) {
    if (pagina.status !== "fulfilled") continue;
    for (const treffer of pagina.value.matchAll(STATISCH_IN_HTML)) statisch.add(treffer[0]);
  }
  await Promise.allSettled(
    [...statisch].map(async (url) => {
      if (!(await cache.match(url))) await ophalenEnBewaren(cache, url);
    }),
  );

  await opruimen(cache);
}

async function eerstUitCache(request) {
  const cache = await caches.open(CACHE);
  const opgeslagen = await cache.match(request);
  if (opgeslagen) return opgeslagen;
  const antwoord = await fetch(request);
  if (antwoord.ok) await cache.put(request, antwoord.clone());
  return antwoord;
}

// Schermwisselingen in de app halen geen volledige pagina op, maar een klein "RSC"-bestand.
// Dat bewaren we ook: de eerste keer van het netwerk, daarna direct van het toestel.
// Veilig, want de cache hoort bij één versie van de app en roostergegevens zitten er niet in.
async function schermwissel(request) {
  const cache = await caches.open(CACHE);
  const opgeslagen = await cache.match(request, { ignoreVary: true });
  if (opgeslagen) return opgeslagen;
  const antwoord = await fetch(request);
  if (antwoord.ok) await cache.put(request, antwoord.clone());
  return antwoord;
}

// De opgeslagen pagina komt direct, dus de app opent meteen, ook met slecht bereik.
async function pagina(request) {
  const cache = await caches.open(CACHE);
  const pad = new URL(request.url).pathname;
  const opgeslagen = await cache.match(pad);
  if (opgeslagen) return opgeslagen;
  try {
    return await fetch(request);
  } catch {
    return (await cache.match("/")) ?? Response.error();
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(verversen().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "verversen") event.waitUntil(verversen());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.headers.get("RSC")) {
    event.respondWith(schermwissel(request));
  } else if (request.mode === "navigate") {
    event.respondWith(pagina(request));
  } else if (url.pathname.startsWith("/_next/static/") || BESTANDEN.includes(url.pathname)) {
    event.respondWith(eerstUitCache(request));
  }
});
