# Alla Bostäder
Bostadssökning, jämförelse och import av godkända mäklarannonser. Kör python build.py och öppna dist/index.html för normal drift.

## Visa lokalt
Bygg först och öppna dist/index.html. Fyra fiktiva objekt med AI-bilder och ungefärliga områdeskoordinater. Bygg om med Python 3.11 eller senare via python build.py --demo. Kör python test.py efter demobygge med Playwright och Chromium installerade. Miljövariabeln CHROME kan ange annan lokal Chromium-sökväg.

## Import
Använd en privat arbetskopia. För inte in avtal, privata uppgifter eller hemliga nycklar i GitHub. Granska först avtal, databasrätt, personuppgifter, fotolicens, åtkomstvillkor, återkallelse och uppdateringsfrekvens per källa. En flagga är ingen juridisk kontroll. Lägg bara till uppgifter som får offentliggöras. En källa i sources.json kan se ut så här efter verklig granskning.

    {"byra":{"brand":"Exempelbyrån","host":"www.example.org","reviewed":true,"paidPlacement":true,"photoRights":false,"until":"2027-12-31T23:00:00Z"}}

Öppna annons.html lokalt och använd byra som källkod. Exporten är en ny omgång. Sammanfoga med befintliga giltiga objekt innan objects.json ersätts. Ett objekt i filen kan se ut så här.

    [{"source":"byra","id":"byra_12","url":"https://www.example.org/12","street":"Exempelgatan 1","district":"Centrum","city":"Gävle","type":"Villa","rooms":5,"area":120,"price":3000000,"premium":true,"until":"2027-05-01T00:00:00Z"}]

Valfria fält är lat, lng och image. Använd egna tillåtna koordinater. Bilder läggs i images med filnamn som images/byra_12.webp och kräver photoRights. Premium kräver paidPlacement. Bara individuellt godkända bilder får användas. I publikt repo blir även filer utanför dist offentliga.

Kör python build.py utan demoflagga för skarp import. Vid tomt urval visas extern sökning. Fel stoppar bygget. Publicera aldrig tidigare dist efter ett fel. Sidan döljer utgångna objekt vid ny visning men filerna kan ligga kvar. Vid borttagning krävs nytt bygge och publicering. Inför produktion behövs löpande uppdatering, avpubliceringsrutin, integritetstext, ansvarigt bolag och kontroll av annonsavtal. Sidan har noindex tills lanseringen godkänts.

## GitHub
Den tidigare insamlingen och dess data ligger utanför bygget. Kontrollera tidigare Maps-nyckel i Google Cloud. Endast dist får publiceras. Välj GitHub Actions som Pages-källa. Ändringsförslag testas utan publicering. Manuell körning på main publicerar produktionsbygget. Kontrollera CNAME, DNS och miljöbehörigheter innan körning. Ingen schemalagd skrapning, låneförmedling, betallösning eller extern spårning ingår.

## Funktioner och leverans
Med tomma indata ger python build.py en söksida med länkar till externa Google-sökningar. Pris och rum filtrerar endast egna annonser. Sparade sökningar och favoriter finns på enheten. Inga automatiska aviseringar. En lokal SQLite-databas byggs från hela godkända urvalet. Den publiceras aldrig via arbetsflödet och är tillfällig i GitHub Actions. Underlag som tas bort ur objects.json rensas vid nästa bygge. Förnya publiceringen när en annons upphör. Spara inte personuppgifter eller kommersiella avtal i det publika projektet.

För kartan, starta python -m http.server 8000 --directory dist och besök http://localhost:8000. Klick på Karta laddar kartbilder från OpenStreetMap för visade träffar med koordinater. I lokala HTML-filer visas externa Google Maps-länkar. Leaflet 1.9.4 omfattas av licensen i vendor/LICENSE. Se https://operations.osmfoundation.org/policies/tiles/ och använd avtalad kartleverantör före större trafik. Berätta i integritetstexten vilka externa tjänster som anropas.

Kör python check.py för import och register. Kör python build.py --demo före python test.py. Demobilderna får aldrig beskrivas som verkliga annonsbilder. Byt inte den aktiva sajten förrän innehåll, rättigheter och publiceringsinställningar är kontrollerade.

## Mina objekt
Besökaren registrerar själv pris, yta, länk, drift och renoveringar för högst sex bostäder. Uppgifterna lagras i webbläsaren. Export till JSON görs via Hämta jämförelse. Vid delad enhet kan andra med samma webbläsarprofil se jämförelsen. Ta bort registrerade bostäder efter användning på en delad enhet. Kontantbehovet räknas som insats plus uppskattad renovering. Månadsbeloppet beräknas på ingående skuld. Kontrollera kostnaderna mot egna offerter. Startsidesbilden är en AI-genererad illustration.

## Senaste ändringar

Se [160 förbättringar](ANDRINGAR.md). Kör även python extended.py efter demobygget. För externa sökningar öppnas Google med ort eller adress och bostadstyp. Övriga filter gäller bara egna annonser. Den som delar en sökning på webben delar sökvillkoren via URL-fragmentet, inklusive eventuell gatuadress.

Annonsimporten tar även emot previousPrice, fee, built och energy. Ange belopp i kronor, kombinerad avgift och drift per månad, helt årtal och klass A till G. Utelämna okända värden. Bilder måste ligga direkt i images och vara giltiga JPG-, PNG- eller WebP-filer upp till 10 MB. Annonsverktyget kan öppna och uppdatera en tidigare JSON-omgång. Kontrollera alltid avtal och källor före publicering.

Köpverktygen sparar uppgifter lokalt. Demo har separat lagring. Importera tidigare exporterade jämförelser under Mina objekt. Renoveringsbudgeten är gemensam tills totalsumman överförs till ett valt objekt. Visningslistor för enskilda objekt knyts till objektets id. Återanvänd aldrig ett id för en annan bostad.
