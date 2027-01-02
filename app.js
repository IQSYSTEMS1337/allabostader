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
  let q = norm($("q").value),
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
          low: a.price - b.price,
          high: b.price - a.price,
          big: b.area - a.area,
          sqm: a.price / a.area - b.price / b.area,
        })[s],
    );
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
    .map((x) => {
      let i = homes.indexOf(x),
        liked = favorites.includes(x.id);
      return (
        "<article>" +
        picture(x) +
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
        ' rum</div></div><button class="save" aria-label="Spara ' +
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
function picture(x) {
  return x.image
    ? '<img class="photo" alt="" loading="lazy" src="' + esc(x.image) + '">'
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
    } catch {}
    render();
    return;
  }
  let x = homes[b.dataset.open];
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
      ')">Räkna på bostaden</button>' +
      street +
      "</div>" +
      (localHouse(x) ? advert() : ""),
  );
};
function calc(price) {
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
            [price, Math.round(price * 0.2), 4, 2, 3000][i] +
            '"></label>',
        )
        .join("") +
      '</form><div id="result" aria-live="polite"></div><p><small>Första månaden före ränteavdrag. Amortering minskar skulden. Banken avgör lånevillkoren. Inga uppgifter skickas.</small></p>',
  );
  let f = $("math");
  f.onsubmit = (e) => e.preventDefault();
  (f.oninput = () => {
    let [p, c, r, a, d] = Array.from(f.elements, (x) => +x.value),
      l = p - c;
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
    } catch {}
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
      radius: 10,
      color: "white",
      fillColor: "#145642",
      fillOpacity: 1,
      weight: 3,
    })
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
  if (!$("mapPanel").hidden) drawMap();
};
$("compare").onclick = comparison;
const watchKey = key + ".queries";
let watches = [];
try {
  const w = JSON.parse(localStorage.getItem(watchKey));
  if (Array.isArray(w)) watches = w;
} catch {}
function params() {
  return ["q", "type", "price", "rooms"].map((id) => $(id).value);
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
    if (!watches.some((w) => JSON.stringify(w) === JSON.stringify(params())))
      watches.push(params());
    save();
  };
  $("content")
    .querySelectorAll("[data-run]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ["q", "type", "price", "rooms"].forEach(
            (id, i) => ($(id).value = watches[b.dataset.run][i]),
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

render();
const bookKey = "ab.buyer.v1";
let book = [],
  rates = [20, 4, 2],
  memoryOnly = false;
function goodLink(link) {
  try {
    return !link || new URL(link).protocol === "https:";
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
function editHome(i = book.length) {
  const x = book[i] || {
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
            esc(x[k]) +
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
  $("cancelHome").onclick = openBook;
  $("homeForm").onsubmit = (e) => {
    e.preventDefault();
    const record = Object.fromEntries(new FormData(e.target));
    if (!goodLink(record.url)) return;
    for (let k of ["price", "fee", "fix", "area"])
      record[k] = Number(record[k]);
    book[i] = record;
    persist();
    openBook();
  };
}
$("bookOpen").onclick = $("startBook").onclick = openBook;
$("tryLoan").onclick = () => calc(3000000);
