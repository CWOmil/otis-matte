# Otis Matte

50 övningskort för andragradsekvationer och parabler i Matte 2b. Övningarna bygger på momenten i uppgift 8–15 på de två provsidorna, med nya tal och exempel.

Tolv uppgifter visar en parabel redan på frågesidan. Tre är flervalsfrågor. På övriga får du bland annat läsa av nollställen, motivera symmetri, lösa olikheter grafiskt eller skriva en funktion från grafens punkter.

## Öppna på datorn

Dubbelklicka på `otis-matte.html`. Filen innehåller hela appen och fungerar utan nätverk. Öppna `index.html` om du vill köra källversionen med separata filer. För en mobil är en vanlig Vercel-länk det enklaste sättet att komma igång.

## För Otis

- Lös kortet på papper eller i huvudet. Håll sedan ned facitknappen i tre sekunder. Med tangentbordet kan du hålla ned mellanslag eller Enter när knappen har fokus.
- Markera **Jag klarade den** eller **Öva igen** efter att du jämfört din lösning. Svåra kort samlas under **Repetera**.
- Första gången du klarar ett kort får du 10 XP. Första gången du klarar ett kort som ligger i repetition får du 5 XP extra. Varje 50 XP höjer nivån. En dag räknas i följden när du självbedömer minst ett kort.
- Ett provpass har 10 slumpade frågor som täcker alla nio moment. Svara här eller på papper. Efter inlämning får du facit och rättar själv. Ett påbörjat pass och sparade svar finns kvar om du stänger sidan.

Framstegen sparas i samma webbläsare och på samma webbplatsadress. En annan telefon, en ny Vercel-adress eller rensade webbläsardata ger en ny start. Sparning från en dubbelklickad HTML-fil beror på webbläsarens stöd för lokal lagring av filer.

## Publicera på Vercel

1. Lägg projektmappen i ett Git-repo som du ansluter till Vercel.
2. Välj **Add New → Project** i Vercel och importera repot. Om projektet ligger i en undermapp i repot, välj den som **Root Directory**.
3. Klicka på **Deploy**. Projektets `vercel.json` anger **Other** som ramverksval, `node build.mjs` som byggkommando och `dist` som utdatakatalog.
4. Öppna produktionslänken på telefonen. Dela den med Otis när sidan fungerar.

Appen körs helt i webbläsaren. Otis behöver ingen ChatGPT-inloggning. Vercel-konfigurationen följer [Vercels dokumentation för statiska projekt](https://vercel.com/docs/project-configuration/vercel-json).

## Lägg till uppgifter

`questions.js` är den kanoniska banken. Varje rad i `questionGroups` börjar med ett unikt ID följt av tal som skickas till gruppens kortmall. Använd en närliggande rad och mallens funktionssignatur som exempel. Behåll gamla ID:n för att bevara befintliga framsteg. För en ny uppgiftstyp, lägg till en kortmall och en grupp. En graf anges med koefficienten `a`, vändpunkten `(h, k)` och eventuella markerade koordinater. Båda varianterna av appen använder samma bank och samma grafritning.

Kör från projektmappen med Node.js 20 eller senare:

```sh
node build.mjs
node tests/mathematics.cjs
```

Byggkommandot uppdaterar den fristående `otis-matte.html` och skapar en identisk `dist/index.html` för Vercel. Ändra källfilerna när du vill göra en uppdatering. Om du utökar banken justerar du förväntat antal och vid behov kontrollerna i matematiktestet.

## Webbläsartester

```sh
npm install --no-save --no-package-lock playwright-core
npx playwright-core install chromium
node tests/browser.mjs
```

Testet kör lokal HTML i Chromium och kontrollerar bland annat tryck med touch, tangentbord, lagring, repetition, provpass och layout från 320 till 1440 pixlar. En redan installerad Chromium kan väljas med miljövariabeln `CHROMIUM_PATH`. Sätt `BROWSER_SINGLE_PROCESS=1` om den lokala testmiljön begränsar Chromiums processhantering.
