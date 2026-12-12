# ⛔ GEBRUIK NOG NIET
# ⛔ DO NOT USE YET

[English version](README.en.md)

## Windowcats

Pixel-art katten die over je bureaublad lopen. Zet er zoveel neer als je wilt (tot 400), geef ze speelgoed en kijk wat ze doen.

## Starten op Windows

**Met het programma (aanbevolen)**

1. Dubbelklik op `Windowcats.exe`.
2. Er verschijnt een kattenicoon in het systeemvak, bij de klok. Daar bedien je alles.

Heb je alleen de map met bestanden? Maak het programma dan zelf, zie [Het programma bouwen](#het-programma-bouwen).

**Zonder het programma, met Node.js**

1. Installeer de LTS-versie van [Node.js](https://nodejs.org), als je die nog niet hebt.
2. Pak de map uit en dubbelklik op `Start.bat`. De eerste keer worden onderdelen gedownload.
3. Het kattenicoon verschijnt bij de klok.

## Starten op Mac

Dubbelklik op `start.command`, of typ in de Terminal:

```
npm install && npm start
```

## Bediening

Klik met de rechtermuisknop op het kattenicoon.

- Kat erbij of weg, ook 10 tegelijk, tot 400 katten
- Zoomies en allemaal slapen
- Speelgoed neerzetten: bal, bol wol, muis, vis, doos
- Grootte: mini, klein, middel, groot
- Katten volgen je cursor aan of uit
- Alleen onderaan lopen, op de rand van de taakbalk
- Katten verbergen, starten met de computer, afsluiten

### Sneltoetsen

`Ctrl+Alt+1` tot en met `5` zet speelgoed neer op de plek van je muis.

| Toets | Speelgoed |
|---|---|
| `Ctrl+Alt+1` | Bal |
| `Ctrl+Alt+2` | Bol wol |
| `Ctrl+Alt+3` | Muis |
| `Ctrl+Alt+4` | Vis |
| `Ctrl+Alt+5` | Doos |

### Met de muis

- Muis boven een kat: klik om hem te aaien.
- Muis boven speelgoed: sleep en laat los om het weg te gooien.
- Ergens anders klikken gaat gewoon door naar je andere programma's.
- Een vis wordt opgegeten. In een doos gaat een kat zitten slapen.

## Het programma bouwen

Zo maak je een `.exe` (Windows) of `.dmg` (Mac) zonder Node.js op je eigen pc.

1. Zet deze map in een eigen repository op GitHub.
2. Ga naar **Actions**, kies **Bouw Windowcats** en klik op **Run workflow**.
3. Na een paar minuten staat het programma onder **Artifacts**. Dubbelklikken is genoeg, je hebt dan geen Node.js meer nodig.

## Goed om te weten

- De katten lopen op je hoofdscherm. Een tweede scherm doet nog niet mee.
- Op Linux werkt het alleen met een venstermanager die doorzichtige vensters toestaat. Aaien en slepen werkt daar niet.
- Windows kan bij het eerste starten een waarschuwing tonen, omdat het programma niet ondertekend is. Kies dan **Meer informatie** en daarna **Toch uitvoeren**.
