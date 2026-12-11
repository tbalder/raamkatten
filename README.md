
RAAMKATTEN - pixel-art katten op je bureaublad
==============================================

Starten op Windows
  1. Installeer Node.js (LTS-versie) van https://nodejs.org, als je dat nog niet hebt.
  2. Pak deze map uit.
  3. Dubbelklik op Start.bat. De eerste keer worden onderdelen gedownload.
  4. Er verschijnt een kattenicoon in het systeemvak, bij de klok. Daar bedien je alles.

Starten op Mac
  Dubbelklik op start.command (of typ in de Terminal: npm install && npm start).

Bediening (rechtermuisknop op het kattenicoon)
  - Kat erbij of weg, 10 tegelijk, tot 400 katten
  - Zoomies, allemaal slapen
  - Speelgoed neerzetten: bal, bol wol, muis, vis, doos
  - Grootte: mini, klein, middel, groot
  - Katten volgen je cursor aan of uit
  - Alleen onderaan lopen (op de rand van de taakbalk)
  - Katten verbergen, starten met de computer, afsluiten

Sneltoetsen: Ctrl+Alt+1 t/m 5 zet speelgoed neer op de plek van je muis
  1 bal, 2 wol, 3 muis, 4 vis, 5 doos

Met de muis
  - Muis boven een kat: klik om hem te aaien.
  - Muis boven speelgoed: sleep en laat los om het weg te gooien.
  - Ergens anders klikken gaat gewoon door naar je andere programma's.
  - Een vis wordt opgegeten. In een doos gaat een kat zitten slapen.

Een echt programma (.exe) maken zonder Node.js op je eigen pc
  1. Zet deze map in een eigen repository op GitHub.
  2. Ga naar Actions, kies "Bouw Raamkatten" en klik op Run workflow.
  3. Na een paar minuten staat het programma onder Artifacts. Windows geeft een .exe,
     Mac een .dmg. Dubbelklikken is genoeg, je hebt dan geen Node.js meer nodig.

Goed om te weten
  - De katten lopen op je hoofdscherm. Een tweede scherm doet nog niet mee.
  - Op Linux werkt het alleen met een venstermanager die doorzichtige vensters toestaat,
    en het aaien en slepen werkt daar niet.
  - Windows kan bij het eerste starten een waarschuwing tonen omdat het programma niet
    ondertekend is. Kies dan "Meer informatie" en daarna "Toch uitvoeren".
