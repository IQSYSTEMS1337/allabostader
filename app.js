"use strict";
const $ = (id) => document.getElementById(id),
  fmt = (n) => Math.round(n).toLocaleString("sv-SE"),
  kr = (n) => fmt(n) + " kr";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
let favorites = [],
  only = false,
  limit = 24;
const key = demo ? "ab.sample" : "ab.saved";
try {
  favorites = JSON.parse(localStorage.getItem(key) || "[]").filter((id) =>
    homes.some((x) => x.id === id),
  );
} catch {}
$("intro").textContent = demo
  ? "Demoversion med fiktiva bostäder och AI-bilder. Inga objekt är till salu."
  : homes.length
    ? "Jämför bostäder och gå direkt till mäklarens annons."
    : "Sök hos flera mäklare och bostadsportaler via Google. Samla dina favoriter och jämför månadskostnaden här.";
for (let n of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20])
  $("price").add(new Option(kr(n * 1e6), n * 1e6));
for (let n = 1; n < 9; n++) $("rooms").add(new Option("Minst " + n, n));
if (!homes.length) {
  $("filters").classList.add("web");
  $("price").parentElement.hidden = $("rooms").parentElement.hidden = true;
  $("external").after($("ad"));
}
function render() {
  let q = norm($("q").value).replace(/[,]+/g, " "),
    t = $("type").value,
    p = +$("price").value,
    r = +$("rooms").value,
    s = $("sort").value;
  $("cities").innerHTML = q
    ? places
        .filter((v) => norm(v).startsWith(q))
        .slice(0, 12)
        .map((v) => '<option value="' + esc(v) + '"></option>')
        .join("")
    : "";
  let list = homes.filter(
    (x) =>
      (!only || favorites.includes(x.id)) &&
      (!x.until || Date.parse(x.until) > Date.now()) &&
      (!t || x.type === t) &&
      (!p || x.price <= p) &&
      x.rooms >= r &&
      matches(x) &&
      q
        .split(/\s+/)
        .every((w) =>
          norm([x.street, x.city, x.district].join(" ")).includes(w),
        ),
  );
  if (s)
    list.sort(
      (a, b) =>
        ({
          small: a.area - b.area,
          many: b.rooms - a.rooms,
          az: a.street.localeCompare(b.street, "sv"),
          drop: discount(b) - discount(a),
          low: a.price - b.price,
          high: b.price - a.price,
          big: b.area - a.area,
          sqm: a.price / a.area - b.price / b.area,
        })[s],
    );
  $("saved").setAttribute("aria-pressed", only);
  $("saved").textContent = "♡ Sparade (" + favorites.length + ")";
  $("count").textContent = !homes.length
    ? $("q").value.trim()
      ? "Sök i " + $("q").value.trim()
      : "Välj var du vill söka"
    : (only ? "Sparade" : demo ? "Exempelbostäder" : "Bostäder") +
      " (" +
      list.length +
      ")";
  $("results").hidden = false;
  $("sort").hidden = !homes.length;
  $("compare").hidden = !homes.length;
  $("viewMap").hidden = !homes.length;
  $("mapState").hidden = !homes.length;
  $("saved").hidden = !homes.length;
  $("rooms").disabled = $("price").disabled = !homes.length;
  $("cards").innerHTML = list
    .slice(0, limit)
    .map((x, index) => {
      let i = homes.indexOf(x),
        liked = favorites.includes(x.id);
      return (
        "<article>" +
        picture(x, index < 3) +
        priceTag(x) +
        (x.premium
          ? '<span class="badge tag">Annons · ' + esc(x.brand) + "</span>"
          : "") +
        '<div class="copy"><h3><button data-open="' +
        i +
        '">' +
        esc(x.street) +
        '</button></h3><p class="muted">' +
        esc(x.district) +
        " · " +
        esc(x.city) +
        "</p><b>" +
        kr(x.price) +
        '</b><div style="margin-top:7px">' +
        x.type +
        " &nbsp; · &nbsp; " +
        x.area +
        " m² &nbsp; · &nbsp; " +
        x.rooms.toLocaleString("sv-SE") +
        ' rum</div><small class="unit">' +
        kr(x.price / x.area) +
        "/m² · " +
        esc(x.brand) +
        '</small></div><button class="save" aria-label="Spara ' +
        esc(x.street) +
        '" aria-pressed="' +
        liked +
        '" data-like="' +
        i +
        '"><svg width="22" height="22" viewBox="0 0 24 24" fill="' +
        (liked ? "currentColor" : "none") +
        '" stroke="currentColor" stroke-width="1.8"><path d="M12 21L3 12C-3 4 7 0 12 6C17 0 27 4 21 12Z"/></svg></button><button class="pick" data-pick="' +
        i +
        '" aria-pressed="' +
        selected.has(x.id) +
        '">' +
        (selected.has(x.id) ? "✓ Vald för jämförelse" : "+ Jämför") +
        "</button></article>"
      );
    })
    .join("");
  $("more").innerHTML = !homes.length
    ? ""
    : !list.length
      ? '<p>Inga träffar i det här urvalet.</p><button class="outline" onclick="resetSearch()">Visa alla bostäder</button>'
      : list.length > limit
        ? '<button class="outline" onclick="limit+=24;render()">Visa fler</button>'
        : "";
  $("compare").textContent = "Jämför (" + selected.size + ")";
  $("compare").disabled = !selected.size;
  summary(list);
  external();
  maps(list.slice(0, limit));
  $("ad").innerHTML = list.some((x) => localHouse(x))
    ? advert()
    : !homes.length &&
        ["gavle", "valbo", "sandviken", "skutskar"].includes(q) &&
        t !== "Lägenhet"
      ? advert()
      : list.length
        ? '<div class="ad"><h3>Vad kostar boendet varje månad?</h3><button class="cta" onclick="calc(' +
          list[0].price +
          ')">Räkna själv</button></div>'
        : "";
}
function localHouse(x) {
  return (
    ["Gävle", "Sandviken", "Valbo", "Skutskär"].includes(x.city) &&
    x.type !== "Lägenhet"
  );
}
function advert() {
  return '<aside class="ad"><div><small>Reklam · Furuviks Plåt AB</small><h3>Har du koll på taket inför köpet?</h3><p>Fråga om en separat takbesiktning i Gävle med omnejd.</p></div><a class="cta" href="mailto:Patrik@furuviksplat.se?subject=Fråga%20om%20takbesiktning">Mejla om takbesiktning</a></aside>';
}
function picture(x, eager = true) {
  return x.image
    ? '<img class="photo" alt="' +
        esc((demo ? "Illustration av " : "") + x.type + " i " + x.city) +
        '" decoding="async" loading="' +
        (eager ? "eager" : "lazy") +
        '" src="' +
        esc(x.image) +
        '">'
    : '<div class="photo" style="display:grid;place-items:center">' +
        x.type +
        " · " +
        esc(x.city) +
        "</div>";
}
function openBox(html) {
  $("content").innerHTML = html;
  if (!$("modal").open) $("modal").showModal();
  $("modal").scrollTop = 0;
  const title = $("content").querySelector("h2");
  if (title) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}
$("cards").onclick = (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.pick !== undefined) {
    let id = homes[b.dataset.pick].id;
    if (selected.has(id)) selected.delete(id);
    else if (selected.size < 3) selected.add(id);
    else
      return openBox(
        "<h2>Jämför upp till tre bostäder</h2><p>Avmarkera en bostad först.</p>",
      );
    render();
    return;
  }
  if (b.dataset.like !== undefined) {
    let id = homes[b.dataset.like].id;
    favorites = favorites.includes(id)
      ? favorites.filter((v) => v !== id)
      : [...favorites, id];
    try {
      localStorage.setItem(key, JSON.stringify(favorites));
    } catch {
      notice("Kunde bara spara under detta besök.");
    }
    render();
    return;
  }
  showHome(+b.dataset.open);
};
function showHome(i) {
  let x = homes[i];
  if (!x || !active(x)) return render();
  let street =
    x.lat != null
      ? '<a class="outline" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' +
        x.lat +
        "," +
        x.lng +
        '">Google Street View ↗</a><small>Visar närmaste tillgängliga vy' +
        (demo ? " i området, inte en verklig annons" : "") +
        ".</small>"
      : "";
  openBox(
    "<small>" +
      (demo ? "Fiktivt exempel · " : "") +
      (x.premium ? "Annons · " : "Källa · ") +
      esc(x.brand) +
      "</small><h2>" +
      esc(x.street) +
      "</h2>" +
      esc(x.city) +
      picture(x) +
      "<h3>" +
      kr(x.price) +
      "</h3><p>" +
      x.type +
      " · " +
      x.area +
      " m² · " +
      x.rooms.toLocaleString("sv-SE") +
      " rum · " +
      kr(x.price / x.area) +
      '/m²</p><div class="row">' +
      (x.url
        ? '<a class="cta" target="_blank" rel="noopener noreferrer' +
          (x.premium ? " sponsored" : "") +
          '" href="' +
          esc(x.url) +
          '">Till annonsen ↗</a>'
        : "") +
      '<button class="outline" onclick="calc(' +
      x.price +
      "," +
      (x.fee ?? 3000) +
      ')">Räkna på bostaden</button>' +
      street +
      "</div>" +
      detailActions(x, i) +
      (localHouse(x) ? advert() : ""),
  );
}
function calc(price, fee = 3000) {
  openBox(
    '<h2>Bolånekalkyl</h2><p>Räkneexempel med egna antaganden.</p><form id="math">' +
      [
        "Köpeskilling (kr)",
        "Kontantinsats (kr)",
        "Årsränta (%)",
        "Amortering per år (%)",
        "Drift och avgift per månad (kr)",
      ]
        .map(
          (l, i) =>
            "<label>" +
            l +
            '<input id="n' +
            i +
            '" type="number" required min="' +
            (i === 0 ? 1 : 0) +
            '" max="' +
            ([2, 3].includes(i) ? 100 : 1e10) +
            '" step="any" value="' +
            [price, Math.round(price * 0.2), 4, 2, fee][i] +
            '"></label>',
        )
        .join("") +
      '</form><div id="result" aria-live="polite"></div><p><small>Första månaden före ränteavdrag. Amortering minskar skulden. Banken avgör lånevillkoren. Inga uppgifter skickas.</small></p>',
  );
  let f = $("math");
  f.onsubmit = (e) => e.preventDefault();
  calcExtras(f);
  (f.oninput = () => {
    let [p, c, r, a, d] = Array.from(f.elements, (x) => +x.value),
      l = p - c;
    scenario(p, c, r, a, d);
    $("result").innerHTML =
      !f.checkValidity() || l < 0
        ? "Kontrollera beloppen. Insatsen får högst vara köpeskillingen."
        : "<b>" +
          kr((l * (r + a)) / 1200 + d) +
          " per månad</b><br>Lån " +
          kr(l) +
          "<br>Ränta " +
          kr((l * r) / 1200) +
          " · Amortering " +
          kr((l * a) / 1200) +
          "<br>Drift och avgift " +
          kr(d) +
          "<hr>Med 2 procentenheter högre ränta<br><b>" +
          kr((l * (r + a + 2)) / 1200 + d) +
          " per månad</b> (+" +
          kr(l / 600) +
          ")";
  })();
}
function resetSearch() {
  only = false;
  $("filters").reset();
  $("sort").value = "";
  extraIds.forEach((id) => ($(id).value = ""));
  limit = 24;
  render();
}
$("loan").onclick = () => calc(3000000);
$("all").onclick = resetSearch;
$("saved").onclick = () => {
  resetSearch();
  only = true;
  render();
};
$("filters").oninput = () => {
  limit = 24;
  render();
};
$("sort").onchange = render;
$("filters").onsubmit = (e) => {
  e.preventDefault();
  only = false;
  render();
  $("results").focus();
  $("results").scrollIntoView();
};
$("info").onclick = () =>
  openBox(
    "<h2>Om sökningen</h2><p>" +
      (demo
        ? "Bostäderna är påhittade. Bilderna är AI-genererade och annonsmärkningen visar hur ett samarbete kan se ut."
        : "Här visas objekt från godkända källor när sådana finns. Sök vidare öppnar en separat webbsökning.") +
      ' Standardordningen följer inläsningen. Betalda objekt märks som annonser och får ingen förtur i sorteringen.</p><p>Furuviks Plåt annonserar om egna tjänster. Annonsen baseras på bostadstyp och ort. Den säger inget om takets skick.</p><p>Mina objekt, favoriter och sökningar sparas lokalt i din webbläsare. Andra användare av samma webbläsarprofil kan se dem. Ta bort objekten under Mina objekt och sökningarna under Mina sökningar. Startsidesbilden är AI-genererad. Externa länkar öppnar andra tjänster med egna villkor.</p><button class="outline" id="clear">Rensa sparade bostäder</button>',
  );
$("modal").addEventListener("click", (e) => {
  if (e.target.id === "clear") {
    favorites = [];
    try {
      localStorage.removeItem(key);
    } catch {
      notice("Kunde bara spara under detta besök.");
    }
    render();
    $("modal").close();
  }
});
const externalSites = [
  ["Hemnet", "hemnet.se/bostad"],
  ["Booli", "booli.se/bostad"],
  ["Bergmans", "bergmansmaklarbyra.se"],
  ["Fastighetsbyrån", "fastighetsbyran.com"],
  ["Svensk Fastighetsförmedling", "svenskfast.se"],
  ["Alla mäklare", ""],
];
function external() {
  const q = $("q").value.trim(),
    term = [q, $("type").value, "till salu"].filter(Boolean).join(" ");
  const paths = [
    "M3 10L12 3L21 10M5 9V21H19V9M10 21V14H14V21",
    "M4 20V4H15V20M15 10H20V20M2 20H22M8 8H11M8 12H11M8 16H11",
    "M3 21V10L12 4L21 10V21H3ZM7 21V13H17V21M3 10H21",
    "M3 21H21M5 21V8L12 3L19 8V21M9 10H15M9 14H15M9 18H15",
    "M3 20V9L8 4L13 9V20H3ZM13 9L17 5L22 10V20H13M7 20V14H9V20",
    "M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M16 16L22 22",
  ];
  $("external").innerHTML =
    (homes.length
      ? "<h3>Sök vidare på webben</h3><small>Pris och antal rum gäller bara annonser här på sidan.</small>"
      : "<small>Öppnar en Google-sökning med din ort eller adress och vald bostadstyp.</small>") +
    '<div class="row">' +
    externalSites
      .map(
        ([name, domain], i) =>
          '<a class="outline" target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?q=' +
          encodeURIComponent(
            (domain ? "site:" + domain + " " : "mäklare bostad ") + term,
          ) +
          '"><span class="sourceIcon"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="' +
          paths[i] +
          '"/></svg></span>' +
          name +
          '<span aria-hidden="true"><svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 16L16 4M5 4H16V15"/></svg></span></a>',
      )
      .join("") +
    "</div>";
}
let selected = new Set(),
  current = [],
  map,
  layer;
function comparison() {
  const pick = homes.filter(
    (x) => selected.has(x.id) && (!x.until || Date.parse(x.until) > Date.now()),
  );
  if (!pick.length) return;
  const rows = [
    ["Adress", (x) => esc(x.street)],
    ["Ort", (x) => esc(x.city)],
    ["Pris", (x) => kr(x.price)],
    ["Boyta", (x) => x.area + " m²"],
    ["Antal rum", (x) => x.rooms],
    ["Pris per m²", (x) => kr(x.price / x.area)],
    ["Egen insats (20 %)", (x) => kr(x.price * 0.2)],
    ["Ränta per månad", (x) => kr((x.price * 0.8 * 0.04) / 12)],
    ["Amortering per månad", (x) => kr((x.price * 0.8 * 0.02) / 12)],
  ];
  openBox(
    '<h2>Jämför bostäder</h2><p>Räkneexempel med 4 % ränta och 2 % årlig amortering. Drift och avgifter tillkommer.</p><div style="overflow:auto"><table>' +
      rows
        .map(
          ([name, get]) =>
            "<tr><th>" +
            name +
            "</th>" +
            pick.map((x) => "<td>" + get(x) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      '</table></div><button id="emptyPick">Rensa jämförelsen</button>',
  );
  $("emptyPick").onclick = () => {
    selected.clear();
    $("modal").close();
    render();
  };
}
function maps(list) {
  current = list.filter((x) => x.lat != null);
  $("viewMap").disabled = !current.length;
  $("viewMap").setAttribute("aria-expanded", String(!$("mapPanel").hidden));
  if (!$("mapPanel").hidden) drawMap();
}
function drawMap() {
  if (!current.length) {
    $("mapPanel").hidden = true;
    $("viewMap").textContent = "Karta";
    return;
  }
  if (location.protocol === "file:" || !window.L) {
    $("mapPanel").innerHTML =
      "<p>Öppna " +
      (demo ? "exempelområdet" : "läget") +
      " i Google Maps. Den inbyggda kartan kräver webbserver.</p>" +
      current
        .map(
          (x) =>
            '<a class="outline" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=' +
            x.lat +
            "," +
            x.lng +
            '">' +
            esc(x.street) +
            " ↗</a>",
        )
        .join(" ");
    return;
  }
  if (!map) {
    map = L.map("map", { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
      .on("tileerror", () => {
        $("mapState").textContent =
          "Kartbilden kunde inte hämtas. Objektlistan fungerar fortfarande.";
      })
      .addTo(map);
    layer = L.layerGroup().addTo(map);
  }
  $("mapState").textContent =
    current.length +
    " positioner bland visade bostäder. Sparade markeras i brunt.";
  map.invalidateSize();
  layer.clearLayers();
  for (let x of current) {
    const b = document.createElement("button");
    b.textContent = x.street + " · " + kr(x.price);
    b.onclick = () =>
      $("cards")
        .querySelector('[data-open="' + homes.indexOf(x) + '"]')
        .click();
    L.circleMarker([x.lat, x.lng], {
      radius: favorites.includes(x.id) ? 14 : 10,
      color: "white",
      fillColor: favorites.includes(x.id) ? "#95570b" : "#145642",
      fillOpacity: 1,
      weight: 3,
    })
      .bindTooltip(document.createTextNode(x.street + " · " + kr(x.price)))
      .bindPopup(b)
      .addTo(layer);
  }
  map.fitBounds(
    current.map((x) => [x.lat, x.lng]),
    { maxZoom: 14, padding: [32, 32] },
  );
}
$("viewMap").onclick = () => {
  $("mapPanel").hidden = !$("mapPanel").hidden;
  $("viewMap").textContent = $("mapPanel").hidden ? "Karta" : "Dölj karta";
  $("viewMap").setAttribute("aria-expanded", String(!$("mapPanel").hidden));
  if (!$("mapPanel").hidden) drawMap();
};
$("compare").onclick = comparison;
const watchKey = key + ".queries";
let watches = [];
try {
  const w = JSON.parse(localStorage.getItem(watchKey));
  if (Array.isArray(w))
    watches = w.filter(
      (row) => Array.isArray(row) && row.every((v) => typeof v === "string"),
    );
} catch {}
function params() {
  return criteria.map((id) => $(id).value);
}
function watchPanel() {
  openBox(
    '<h2>Mina sökningar</h2><p>Sparas bara i denna webbläsare. Öppna en sökning för att se aktuella träffar.</p><button class="cta" id="keep">Spara nuvarande sökning</button>' +
      watches
        .map(
          (w, i) =>
            '<div class="line"><button data-run="' +
            i +
            '">' +
            esc(
              [
                w[0] || "Hela landet",
                w[1],
                w[2] && "max " + kr(+w[2]),
                w[3] && w[3] + "+ rum",
                ...describe(w).slice(4),
              ]
                .filter(Boolean)
                .join(" · "),
            ) +
            '</button><button data-remove="' +
            i +
            '">Ta bort</button></div>',
        )
        .join(""),
  );
  function save() {
    try {
      localStorage.setItem(watchKey, JSON.stringify(watches));
      watchPanel();
    } catch {
      alert("Webbläsaren tillåter inte lokal lagring.");
    }
  }
  $("keep").onclick = () => {
    if (watches.some((w) => JSON.stringify(w) === JSON.stringify(params())))
      return notice("Sökningen är redan sparad.");
    else watches.push(params());
    save();
  };
  $("content")
    .querySelectorAll("[data-run]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          criteria.forEach(
            (id, i) => ($(id).value = watches[b.dataset.run][i] || ""),
          );
          only = false;
          limit = 24;
          $("modal").close();
          render();
        }),
    );
  $("content")
    .querySelectorAll("[data-remove]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          watches.splice(+b.dataset.remove, 1);
          save();
        }),
    );
}
$("watch").onclick = watchPanel;
if (location.protocol === "file:")
  $("mapState").textContent = "Öppna områden i Google Maps.";

const bookKey = demo ? "ab.demo.buyer.v1" : "ab.buyer.v1";
let book = [],
  rates = [20, 4, 2],
  memoryOnly = false;
function goodLink(link) {
  try {
    if (!link) return true;
    const u = new URL(link);
    return u.protocol === "https:" && !u.password && !u.username;
  } catch {
    return false;
  }
}
try {
  const last = JSON.parse(localStorage.getItem(bookKey));
  if (
    last &&
    Array.isArray(last.book) &&
    last.book.every(
      (x) =>
        typeof x.name === "string" &&
        typeof x.url === "string" &&
        goodLink(x.url) &&
        ["price", "area", "fee", "fix"].every(
          (k) => Number.isFinite(x[k]) && x[k] >= 0,
        ) &&
        x.area > 0 &&
        x.price > 0,
    )
  )
    book = last.book.slice(0, 6);
  if (
    last &&
    Array.isArray(last.rates) &&
    last.rates.length === 3 &&
    last.rates.every((x) => Number.isFinite(x) && x >= 0 && x <= 100)
  )
    rates = last.rates;
} catch {}
function persist() {
  try {
    localStorage.setItem(bookKey, JSON.stringify({ book, rates }));
  } catch {
    memoryOnly = true;
  }
}
function openBook() {
  openBox(
    '<section id="book"><h2>Mina objekt</h2><small>' +
      (memoryOnly
        ? "Lagring är avstängd. Objekten försvinner när sidan stängs."
        : "Sparas i den här webbläsaren. Du kan lägga in upp till sex bostäder. Inga uppgifter hämtas från länkarna.") +
      "</small>" +
      (book.length
        ? '<div class="row">' +
          ["Insats (%)", "Ränta (%)", "Amortering (%)"]
            .map(
              (l, i) =>
                "<label>" +
                l +
                '<input type="number" step="any" min="0" max="100" required data-rate="' +
                i +
                '" value="' +
                rates[i] +
                '"></label>',
            )
            .join("") +
          '</div><div style="overflow:auto" id="bookRows"></div><small>Första månaden före ränteavdrag. Månadsbeloppet inkluderar ränta, amortering, avgift och drift. Renoveringar antas betalas kontant. Engångsavgifter ingår inte.</small>'
        : "<p>Hittat något intressant? Lägg in pris och boendekostnader så kan du jämföra bostäder sida vid sida.</p>") +
      '<div class="row">' +
      (book.length < 6
        ? '<button class="cta" id="addHome">Lägg till bostad</button>'
        : "") +
      (book.length
        ? '<button class="outline" id="exportBook">Hämta jämförelse</button>'
        : "") +
      "</div></section>",
  );
  bookActions();
  if ($("addHome")) $("addHome").onclick = () => editHome();
  if (!book.length) return;
  $("exportBook").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ book, rates }, null, 2)], {
        type: "application/json",
      }),
    );
    link.download = "MinaBostader.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
  };
  const fields = [...$("book").querySelectorAll("[data-rate]")];
  function updateBook() {
    if (fields.some((f) => !f.checkValidity())) {
      $("bookRows").textContent = "Ange värden mellan 0 och 100.";
      return;
    }
    rates = fields.map((f) => +f.value);
    const [down, rate, amort] = rates;
    const loan = (x) => x.price * (1 - down / 100),
      monthly = (x) => (loan(x) * (rate + amort)) / 1200 + x.fee;
    const rows = [
      [
        "Bostad",
        (x) =>
          x.url
            ? '<a target="_blank" rel="noopener noreferrer" href="' +
              esc(x.url) +
              '">' +
              esc(x.name) +
              " ↗</a>"
            : esc(x.name),
      ],
      ["Pris", (x) => kr(x.price)],
      ["Boyta", (x) => x.area + " m²"],
      ["Pris per m²", (x) => kr(x.price / x.area)],
      ["Avgift och drift/mån", (x) => kr(x.fee)],
      ["Renovering", (x) => kr(x.fix)],
      ["Kontantbehov", (x) => kr((x.price * down) / 100 + x.fix)],
      ["Lån", (x) => kr(loan(x))],
      ["Pris inkl. renovering", (x) => kr(x.price + x.fix)],
      ["Ränta/mån", (x) => kr((loan(x) * rate) / 1200)],
      ["Amortering/mån", (x) => kr((loan(x) * amort) / 1200)],
      ["Utan amortering", (x) => kr((loan(x) * rate) / 1200 + x.fee)],
      ["Årstakt", (x) => kr(monthly(x) * 12)],
      [
        "Skillnad mot lägst/mån",
        (x) => kr(monthly(x) - Math.min(...book.map(monthly))),
      ],
      ["Visning", (x) => esc((x.viewing || "–").replace("T", " "))],
      ["Anteckning", (x) => esc(x.note || "–")],
      ["Per månad", (x) => kr(monthly(x))],
      ["Vid +2 procentenheter", (x) => kr(monthly(x) + loan(x) / 600)],
      [
        "",
        (_, i) =>
          '<button data-edit="' +
          i +
          '">Ändra</button><button data-del="' +
          i +
          '">Ta bort</button>',
      ],
    ];
    $("bookRows").innerHTML =
      "<table>" +
      rows
        .map(
          ([label, fn]) =>
            '<tr class="' +
            (label === "Per månad" ? "total" : "") +
            '"><th scope="row">' +
            label +
            "</th>" +
            book.map((x, i) => "<td>" + fn(x, i) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      "</table>";
  }
  fields.forEach(
    (f) =>
      (f.oninput = () => {
        updateBook();
        persist();
      }),
  );
  $("bookRows").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.edit !== undefined) editHome(+b.dataset.edit);
    if (
      b.dataset.del !== undefined &&
      confirm("Ta bort bostaden från Mina objekt?")
    ) {
      book.splice(+b.dataset.del, 1);
      persist();
      openBook();
    }
  };
  updateBook();
}
function editHome(i = book.length, seed = null) {
  const x = seed ||
    book[i] || {
      name: "",
      url: "",
      area: "",
      price: "",
      fee: "",
      fix: 0,
    };
  openBox(
    '<section id="book"><h2>' +
      (book[i] ? "Ändra bostad" : "Lägg till bostad") +
      '</h2><form id="homeForm">' +
      Object.entries({
        name: "Adress eller namn",
        url: "Annonslänk (valfri, https)",
        price: "Pris (kr)",
        area: "Boyta (m²)",
        fee: "Avgift och drift (kr/mån)",
        fix: "Renovering (kr)",
      })
        .map(
          ([k, l]) =>
            "<label>" +
            l +
            '<input name="' +
            k +
            '" value="' +
            esc(x[k] ?? "") +
            '" ' +
            (k === "url"
              ? 'type="url" pattern="https://.+"'
              : k === "name"
                ? 'required maxlength="95" pattern=".*\\S.*"'
                : 'required type="number" step="any" max="10000000000" min="' +
                  (["price", "area"].includes(k) ? 1 : 0) +
                  '"') +
            "></label>",
        )
        .join("") +
      '<div class="row"><button class="cta">Spara bostad</button><button type="button" class="outline" id="cancelHome">Avbryt</button></div></form></section>',
  );
  $("homeForm").lastElementChild.insertAdjacentHTML(
    "beforebegin",
    '<label>Visning<input id="viewing" type="datetime-local" value="' +
      esc(x.viewing || "") +
      '"></label><label>Anteckning<textarea id="notes" maxlength="800">' +
      esc(x.note || "") +
      "</textarea></label>",
  );
  $("cancelHome").onclick = openBook;
  $("homeForm").onsubmit = (e) => {
    e.preventDefault();
    const record = Object.fromEntries(new FormData(e.target));
    record.name = record.name.trim();
    if (!goodLink(record.url))
      return notice(
        "Kontrollera länken. Inloggningsuppgifter får inte finnas med.",
      );
    if (record.url && book.some((x, j) => j !== i && x.url === record.url))
      return notice("Länken finns redan i Mina objekt.");
    for (let k of ["price", "fee", "fix", "area"])
      record[k] = Number(record[k]);
    record.note = $("notes").value.trim();
    record.viewing = $("viewing").value;
    book[i] = record;
    persist();
    openBook();
  };
}
$("bookOpen").onclick = $("startBook").onclick = openBook;
$("tryLoan").onclick = () => calc(3000000);
const extraIds = [
  "minprice",
  "minarea",
  "maxarea",
  "maxsqm",
  "maxrooms",
  "must",
];
const criteria = ["q", "type", "price", "rooms", ...extraIds, "sort"];
const active = (x) => !x.until || Date.parse(x.until) > Date.now();
const discount = (x) =>
  x.previousPrice > x.price ? 100 * (1 - x.price / x.previousPrice) : 0;
const priceTag = (x) =>
  discount(x)
    ? '<span class="discount">Sänkt ' +
      discount(x).toLocaleString("sv-SE", { maximumFractionDigits: 1 }) +
      " %</span>"
    : "";
const value = (id) => Math.max(0, +$(id).value || 0);
function matches(x) {
  const must = $("must").value;
  return (
    x.price >= value("minprice") &&
    x.area >= value("minarea") &&
    (!value("maxarea") || x.area <= value("maxarea")) &&
    (!value("maxsqm") || x.price / x.area <= value("maxsqm")) &&
    (!value("maxrooms") || x.rooms <= value("maxrooms")) &&
    (!must || (must === "lower" ? discount(x) > 0 : !!x[must]))
  );
}
function describe(w) {
  return [
    w[0],
    w[1],
    w[2] && "Max " + kr(w[2]),
    w[3] && w[3] + "+ rum",
    w[4] && "Minst " + kr(w[4]),
    w[5] && "Från " + w[5] + " m²",
    w[6] && "Till " + w[6] + " m²",
    w[7] && "Max " + kr(w[7]) + "/m²",
    w[8] && "Högst " + w[8] + " rum",
    ...["must", "sort"].map(
      (k, i) =>
        w[i + 9] &&
        Array.from($(k).options).find((o) => o.value === w[i + 9])?.text,
    ),
  ];
}
function summary(list) {
  $("watch").textContent =
    "Mina sökningar" + (watches.length ? " (" + watches.length + ")" : "");
  $("chips").innerHTML = describe(params())
    .map((v, i) =>
      v
        ? '<button aria-label="Ta bort ' +
          esc(v) +
          '" data-chip="' +
          i +
          '">' +
          esc(v) +
          " ×</button>"
        : "",
    )
    .join("");
  $("clearFilters").hidden = !$("chips").childElementCount && !only;
  $("moreFilters").hidden = !homes.length;
  $("stats").hidden = !homes.length;
  let issue =
    value("price") && value("minprice") > value("price")
      ? "Minpriset överstiger maxpriset."
      : value("maxarea") && value("minarea") > value("maxarea")
        ? "Minsta ytan är större än maxytan."
        : value("maxrooms") && value("rooms") > value("maxrooms")
          ? "Kontrollera intervallet för antal rum."
          : "";
  const sorted = list.map((x) => x.price).sort((a, b) => a - b),
    mid = Math.floor(sorted.length / 2);
  $("stats").textContent =
    issue ||
    (!list.length
      ? ""
      : "Visar " +
        Math.min(limit, list.length) +
        " av " +
        list.length +
        " · Medianpris i urvalet " +
        kr((sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2) +
        " · Snittyta " +
        fmt(list.reduce((a, x) => a + x.area, 0) / list.length) +
        " m²");
  if (only && !list.length)
    $("more")
      .querySelector("p")
      ?.replaceChildren(
        favorites.length
          ? "Inga sparade matchar dina filter."
          : "Tryck på hjärtat för att spara ett objekt.",
      );
}
$("chips").onclick = (e) => {
  if (e.target.dataset.chip !== undefined) {
    $(criteria[e.target.dataset.chip]).value = "";
    limit = 24;
    render();
  }
};
$("moreFilters").onclick = () => {
  $("extra").hidden = !$("extra").hidden;
  $("moreFilters").setAttribute("aria-expanded", !$("extra").hidden);
};
$("extra").oninput = () => {
  limit = 24;
  render();
};
$("clearFilters").onclick = resetSearch;
function listView(v) {
  $("cards").classList.toggle("list", v);
  $("listmode").setAttribute("aria-pressed", v);
  $("listmode").textContent = v ? "Rutnät" : "Lista";
}
$("listmode").onclick = () => {
  let on = !$("cards").classList.contains("list");
  listView(on);
  try {
    localStorage.setItem(key + ".list", String(on));
  } catch {}
};
try {
  listView(localStorage.getItem(key + ".list") === "true");
} catch {}
let toastTimer;
function notice(message) {
  const t = $("toast");
  ($("modal").open ? $("modal") : document.body).append(t);
  t.textContent = message;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3200);
}
$("modal").addEventListener("close", () => {
  $("toast").hidden = true;
});
$("backTop").onclick = () => {
  window.scrollTo(0, 0);
  $("q").focus({ preventScroll: true });
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !$("modal").open &&
    !e.target.matches("input,select,textarea")
  ) {
    e.preventDefault();
    $("q").focus();
    $("q").select();
  }
});
async function copyText(s) {
  try {
    await navigator.clipboard.writeText(s);
    notice("Kopierat");
  } catch {
    prompt("Kopiera texten", s);
  }
}
$("share").onclick = () => {
  const u = new URL(location.href);
  u.hash = new URLSearchParams(
    criteria.map((id) => [id, $(id).value]).filter((r) => r[1]),
  ).toString();
  copyText(
    location.protocol === "file:"
      ? "Alla Bostäder · " +
          (describe(params()).filter(Boolean).join(" · ") || "Hela landet")
      : u.href,
  );
};
function applyLocation() {
  const h = new URLSearchParams(location.hash.slice(1));
  criteria.forEach((id) => ($(id).value = (h.get(id) || "").slice(0, 140)));
  only = false;
  limit = 24;
  render();
}
window.addEventListener("hashchange", applyLocation);
function detailActions(x, i) {
  const position = encodeURIComponent(x.street + ", " + x.city + ", Sverige");
  return (
    (discount(x)
      ? "<p>Tidigare pris " +
        kr(x.previousPrice) +
        " · Sänkt med " +
        kr(x.previousPrice - x.price) +
        "</p>"
      : "") +
    (x.fee != null ? "<p>Avgift och drift " + kr(x.fee) + "/mån</p>" : "") +
    (x.built ? "<p>Byggår " + x.built + "</p>" : "") +
    (x.energy ? "<p>Energiklass " + esc(x.energy) + "</p>" : "") +
    (x.until
      ? "<small>Visas längst till " +
        new Date(x.until).toLocaleDateString("sv-SE") +
        "</small>"
      : "") +
    '<div class="row"><button class="outline" onclick="toBook(' +
    i +
    ')">Till Mina objekt</button><button class="outline" onclick="copyText(homes[' +
    i +
    "].street+', '+homes[" +
    i +
    '].city)">Kopiera adress</button><button class="outline" onclick="inspection(' +
    i +
    ')">Visningslista</button><a target="_blank" rel="noopener noreferrer" class="outline" href="https://www.google.com/maps/dir/?api=1&destination=' +
    (demo ? encodeURIComponent(x.city) : position) +
    '">' +
    (demo ? "Väg till orten" : "Vägbeskrivning") +
    " ↗</a></div>"
  );
}
function toBook(i) {
  const x = homes[i],
    name = x.street + ", " + x.city;
  const j = book.findIndex((b) => (x.url ? x.url === b.url : name === b.name));
  if (j >= 0) return editHome(j);
  if (book.length >= 6)
    return notice("Mina objekt är full. Ta bort en bostad först.");
  editHome(book.length, {
    name,
    url: x.url || "",
    price: x.price,
    area: x.area,
    fee: x.fee ?? "",
    fix: 0,
  });
}
function calcExtras(f) {
  f.insertAdjacentHTML(
    "beforebegin",
    '<div class="row">' +
      [15, 20, 25, 30]
        .map(
          (v) =>
            '<button class="outline" data-cash="' +
            v +
            '">' +
            v +
            " % insats</button>",
        )
        .join("") +
      "</div>",
  );
  f.insertAdjacentHTML(
    "afterend",
    '<button id="restart">Återställ kalkyl</button>',
  );
  $("restart").onclick = () => {
    f.reset();
    f.oninput();
  };
  $("result").insertAdjacentHTML("afterend", '<div id="forecast"></div>');
  $("content")
    .querySelectorAll("[data-cash]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          $("n1").value = Math.round((value("n0") * +b.dataset.cash) / 100);
          f.oninput();
        }),
    );
}
function scenario(p, c, r, a, d) {
  const l = p - c,
    monthly = (rate) => (l * (rate + a)) / 1200 + d;
  $("forecast").innerHTML =
    !$("math").checkValidity() || l < 0
      ? ""
      : "<p>Belåningsgrad " +
        ((l / p) * 100).toLocaleString("sv-SE", { maximumFractionDigits: 1 }) +
        " % · Utan amortering " +
        kr((l * r) / 1200 + d) +
        "/mån<br>Årstakt " +
        kr(monthly(r) * 12) +
        " · Per vecka " +
        kr((monthly(r) * 12) / 52) +
        "</p><details><summary>Jämför räntor</summary><table><tr><th>Ränta</th><th>Per månad</th><th>Ändring</th></tr>" +
        [...new Set([Math.max(0, r - 1), r, r + 1, r + 2, r + 3])]
          .map(
            (rate) =>
              '<tr class="' +
              (rate === r ? "selected" : "") +
              '"><td>' +
              rate.toLocaleString("sv-SE") +
              " %</td><td>" +
              kr(monthly(rate)) +
              "</td><td>" +
              kr(monthly(rate) - monthly(r)) +
              "</td></tr>",
          )
          .join("") +
        "</table></details>";
}
function bookActions() {
  $("book").insertAdjacentHTML(
    "beforeend",
    '<div class="row"><button id="loadBook">Läs in jämförelse</button><input id="bookFile" type="file" accept=".json" hidden>' +
      (book.length
        ? '<button onclick="window.print()">Skriv ut</button><button id="resetRates">Återställ räntor och insats</button><button id="sortBook">Billigast per månad först</button>'
        : "") +
      "</div>",
  );
  if (book.length) {
    $("resetRates").onclick = () => {
      rates = [20, 4, 2];
      persist();
      openBook();
    };
    $("sortBook").onclick = () => {
      const cost = (x) =>
        (x.price * (1 - rates[0] / 100) * (rates[1] + rates[2])) / 1200 + x.fee;
      book.sort((a, b) => cost(a) - cost(b));
      persist();
      openBook();
    };
  }
  $("loadBook").onclick = () => $("bookFile").click();
  $("bookFile").onchange = async (e) => {
    try {
      let f = e.target.files[0];
      if (!f) return;
      if (f.size > 100000) throw Error();
      const v = JSON.parse(await f.text());
      if (
        !Array.isArray(v.book) ||
        !v.book.length ||
        v.book.length > 6 ||
        !Array.isArray(v.rates) ||
        v.rates.length !== 3 ||
        !v.rates.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)
      )
        throw Error();
      const rows = v.book.map((x) => {
        if (
          typeof x.name !== "string" ||
          !x.name.trim() ||
          x.name.length > 150 ||
          typeof x.url !== "string" ||
          !goodLink(x.url) ||
          !["price", "area", "fee", "fix"].every(
            (k) => Number.isFinite(x[k]) && x[k] >= 0 && x[k] <= 1e10,
          ) ||
          x.area < 1 ||
          x.price < 1
        )
          throw Error();
        return {
          name: x.name,
          url: x.url,
          price: x.price,
          area: x.area,
          fee: x.fee,
          fix: x.fix,
          note: String(x.note || "").slice(0, 800),
          viewing: String(x.viewing || "").slice(0, 16),
        };
      });
      if (
        book.length &&
        !confirm("Ersätta din nuvarande jämförelse med den valda filen?")
      )
        return;
      book = rows;
      rates = v.rates;
      persist();
      openBook();
      notice("Jämförelsen är inläst.");
    } catch {
      notice("Ogiltig jämförelsefil. Dina objekt finns kvar.");
    }
  };
}
const projects = [
  "Tak och avvattning",
  "Fasad och fönster",
  "Badrum",
  "Kök",
  "Värme och ventilation",
  "El",
  "Dränering",
  "Övrigt",
];
const visits = [
  "Begär besiktningsprotokoll och fråga om undantag",
  "Kontrollera takets ålder och tidigare reparationer",
  "Fråga om läckage och fukt på vinden",
  "Fråga om dränering och källare",
  "Be om våtrumsintyg",
  "Fråga om elinstallationer",
  "Kontrollera fönster och fasad",
  "Be om energideklaration",
  "Jämför faktiska driftkostnader",
  "Fråga efter radonmätning",
  "Undersök planerade renoveringar och avgifter",
  "Gå igenom vad som ingår i köpet",
];
function readLocal(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key + k)) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeLocal(k, v) {
  try {
    localStorage.setItem(key + k, JSON.stringify(v));
  } catch {
    notice("Lagring är avstängd i webbläsaren.");
  }
}
function inspectMenu() {
  openBox(
    "<h2>Inför bostadsköpet</h2>" +
      [
        ["Renoveringsbudget", "Räkna på åtgärder och reserv."],
        ["Visningslista", "Ta med frågor och spara svar på visningen."],
        ["Mitt pristak", "Beräkna ett köppris utifrån din månadsbudget."],
        ["Bolånekalkyl", "Prova olika räntor och kontantinsatser."],
        ["Mina objekt", "Jämför egna bostäder sida vid sida."],
      ]
        .map(
          ([t, d], i) =>
            '<button class="menuItem" data-tool="' +
            i +
            '">' +
            t +
            "<small>" +
            d +
            "</small></button>",
        )
        .join(""),
  );
  $("content")
    .querySelectorAll("[data-tool]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          [renovate, inspection, ceiling, () => calc(3000000), openBook][
            b.dataset.tool
          ]()),
    );
}
$("tools").onclick = inspectMenu;
function inputs(names, values) {
  return (
    '<div class="fields">' +
    names
      .map(
        (n, i) =>
          "<label>" +
          n +
          '<input type="number" step="any" min="0" max="10000000000" required id="v' +
          i +
          '" value="' +
          esc(values[i] ?? 0) +
          '"></label>',
      )
      .join("") +
    "</div>"
  );
}
function renovate() {
  const names = [...projects, "Reserv (%)", "Tillgänglig budget (kr)"];
  let vals = readLocal(".fix", [0, 0, 0, 0, 0, 0, 0, 0, 10, 0]);
  openBox(
    '<h2>Renoveringsbudget</h2><p>Ange egna uppskattningar i kronor inklusive moms. Kalkylen sparas på enheten.</p><form id="fix">' +
      inputs(names, vals) +
      '<output id="sum"></output></form><div class="row"><button id="copyFix">Kopiera kalkyl</button><button id="resetFix">Nollställ</button><button onclick="window.print()">Skriv ut</button></div>' +
      (book.length
        ? '<label>Överför till ett objekt<select id="target">' +
          book
            .map(
              (x, i) =>
                '<option value="' + i + '">' + esc(x.name) + "</option>",
            )
            .join("") +
          '</select></label><button class="cta" id="useFix">Använd totalsumma</button>'
        : ""),
  );
  let total = 0;
  const f = $("fix");
  f.onsubmit = (e) => e.preventDefault();
  f.oninput = () => {
    if (!f.checkValidity()) {
      $("sum").textContent = "Ange giltiga positiva belopp eller noll.";
      return;
    }
    vals = names.map((_, i) => value("v" + i));
    let base = vals.slice(0, 8).reduce((a, b) => a + b, 0);
    total = Math.round(base * (1 + vals[8] / 100));
    $("sum").innerHTML =
      "Åtgärder " +
      kr(base) +
      " · Reserv " +
      kr(total - base) +
      "<br><b>Totalt " +
      kr(total) +
      "</b>" +
      (vals[9]
        ? "<br>" +
          (total > vals[9] ? "Över budget " : "Kvar i budget ") +
          kr(Math.abs(vals[9] - total))
        : "");
    writeLocal(".fix", vals);
  };
  f.oninput();
  $("resetFix").onclick = () => {
    if (confirm("Nollställa alla belopp?")) {
      writeLocal(".fix", null);
      renovate();
    }
  };
  $("copyFix").onclick = () => {
    if (f.reportValidity())
      copyText(
        names.map((n, i) => n + " " + vals[i]).join("\n") +
          "\nTotalt " +
          kr(total),
      );
  };
  if ($("useFix"))
    $("useFix").onclick = () => {
      if (
        f.reportValidity() &&
        total <= 1e10 &&
        confirm("Ersätta objektets renoveringsbelopp?")
      ) {
        book[value("target")].fix = total;
        persist();
        openBook();
      }
    };
}
function ceiling() {
  const names = [
    "Budget per månad (kr)",
    "Kontantinsats (kr)",
    "Drift och avgift (kr/mån)",
    "Ränta (%)",
    "Amortering (%)",
    "Marginal (kr/mån)",
  ];
  openBox(
    '<h2>Mitt pristak</h2><p>En förenklad budget för första månaden före skatteavdrag. Banken bedömer hur mycket du kan låna.</p><form id="cap">' +
      inputs(names, [15000, 600000, 3000, 4, 2, 1000]) +
      '<output id="capSum"></output></form><button class="outline" id="capApply">Prova i bolånekalkylen</button>',
  );
  const f = $("cap");
  f.onsubmit = (e) => e.preventDefault();
  $("v3").max = $("v4").max = 100;
  f.oninput = () => {
    let [m, c, d, r, a, b] = names.map((_, i) => value("v" + i)),
      free = m - d - b;
    $("capApply").disabled = true;
    if (!f.checkValidity() || free < 0 || (!r && !a)) {
      $("capSum").textContent =
        "Kontrollera marginal, drift och ränta. Ränta och amortering kan inte båda vara noll.";
      return;
    }
    const price = Math.floor(c + (free * 1200) / (r + a));
    $("capSum").innerHTML =
      "Kvar till ränta och amortering " +
      kr(free) +
      "/mån<br>Beräknat köppris <b>" +
      kr(price) +
      "</b><br>Vid två procentenheter högre ränta " +
      kr(c + (free * 1200) / (r + a + 2));
    $("capApply").disabled = price < 1 || price > 1e10;
    $("capApply").onclick = () => {
      calc(price);
      [price, c, r, a, d].forEach((v, i) => ($("n" + i).value = v));
      $("math").oninput();
    };
  };
  f.oninput();
}
function inspection(i) {
  const home = homes[i],
    id = ".visit." + (home ? "id." + home.id : "general"),
    data = readLocal(id, {});
  const title = home ? home.street + ", " + home.city : "Min visning";
  openBox(
    "<h2>Visningslista</h2><p>" +
      esc(title) +
      '</p><progress id="progress" max="' +
      visits.length +
      '"></progress><small id="done" role="status"></small><form id="visit">' +
      visits
        .map(
          (t, j) =>
            '<label><input type="checkbox" ' +
            (data.checks?.[j] ? "checked" : "") +
            ">" +
            t +
            "</label>",
        )
        .join("") +
      '<label>Frågor och svar<textarea id="answers" rows="4" maxlength="4000">' +
      esc(data.notes || "") +
      '</textarea></label></form><div class="row"><button id="pending">Kopiera återstående frågor</button><button onclick="window.print()">Skriv ut</button><button id="resetVisit">Rensa lista</button></div><small>Sparas på denna enhet. Listan ersätter inte en besiktning.</small>',
  );
  const f = $("visit");
  f.oninput = () => {
    const checks = [...f.querySelectorAll("input")].map((c) => c.checked),
      done = checks.filter(Boolean).length;
    $("progress").value = done;
    $("done").textContent =
      " " + done + " av " + visits.length + " genomgångna";
    writeLocal(id, { checks, notes: $("answers").value });
    $("pending").onclick = () =>
      copyText(
        title +
          "\n" +
          visits.filter((_, k) => !checks[k]).join("\n") +
          "\n" +
          $("answers").value,
      );
  };
  f.oninput();
  $("resetVisit").onclick = () => {
    if (confirm("Rensa anteckningar och markeringar?")) {
      writeLocal(id, null);
      inspection(i);
    }
  };
}
$("erase").onclick = () => {
  openBox(
    "<h2>Sparade uppgifter</h2><p>Denna version har " +
      book.length +
      " egna objekt, " +
      watches.length +
      " sökningar och " +
      favorites.length +
      ' favoriter på denna enhet. Renoveringsbudget och visningslistor lagras också här.</p><button id="wipe" class="outline">Rensa alla lokala uppgifter för denna version</button>',
  );
  $("wipe").onclick = () => {
    if (confirm("Radera alla uppgifter för denna version på enheten?")) {
      try {
        for (let k of Object.keys(localStorage))
          if (k === key || k.startsWith(key + ".") || k === bookKey)
            localStorage.removeItem(k);
        location.reload();
      } catch {
        notice("Kunde inte rensa lagringen.");
      }
    }
  };
};
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (img.tagName === "IMG" && img.classList.contains("photo")) {
      const fallback = document.createElement("div");
      fallback.className = "photo";
      fallback.style.cssText = "display:grid;place-items:center";
      fallback.textContent = "Bild saknas";
      img.replaceWith(fallback);
    }
  },
  true,
);
applyLocation();
if (homes.some((x) => x.until)) {
  let upcoming = homes
    .map((x) => Date.parse(x.until))
    .filter((t) => t > Date.now())
    .sort((a, b) => a - b);
  function expire() {
    if (!upcoming.length) return;
    setTimeout(
      () => {
        if (upcoming[0] <= Date.now()) {
          upcoming = upcoming.filter((t) => t > Date.now());
          favorites = favorites.filter((id) =>
            homes.some((x) => x.id === id && active(x)),
          );
          if ($("content").querySelector(".photo")) $("modal").close();
          render();
        }
        expire();
      },
      Math.min(2147483000, Math.max(1, upcoming[0] - Date.now())),
    );
  }
  expire();
}
