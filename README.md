# Yle Teksti-TV kotimaan uutiset (JavaScript)

Tama projekti sisaltaa nyt yksinkertaisen staattisen frontendin, joka toimii GitHub Pagesissa ilman omaa palvelinta.

## Miten toimii

1. Hakee Teksti-TV:n kotimaa-indeksin sivulta `102_0001`.
2. Poimii uutissivujen numerot (yleensa 103-129).
3. Hakee jokaisen uutissivun API:sta.
4. Tallentaa tuloksen tiedostoon `public/news.json`.
5. Staattinen frontend lukee `news.json`-tiedoston ja nayttaa uutiset.

Kaytetty API-endpoint:
- `https://yle.fi/aihe/yle-ttv/json?P=<sivu>_<alasivu>`

Esim:
- `https://yle.fi/aihe/yle-ttv/json?P=102_0001`

## GitHub Pages julkaisu

1. Rakenna staattinen sivu:

```bash
npm run build:pages
```

2. Pushaa repository GitHubiin.
3. Aseta Pages-lahteeksi repositoryn `docs`-kansio.

Sivun julkaistava versio on kansiossa `docs/`.

## Paikallinen testaus (selainkayttoliittyma)

Tarvitset Node.js 18+.

```bash
npm start
```

Taman jalkeen avaa selaimessa:

```text
http://localhost:3000
```

## Uutisdatan paivitys

Kun haluat uudet otsikot GitHub Pages -sivulle:

```bash
npm run build:pages
```

Tama paivittaa `public/news.json` ja `docs/news.json`.

## CLI-ajo (tekstimuoto)

Jos haluat ajaa vanhan tekstitulosteen terminaaliin:

```bash
npm run cli -- 5
```
