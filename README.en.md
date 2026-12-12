# ⛔ DO NOT USE YET

[Nederlandse versie](README.md)

## Windowcats

Pixel-art cats that walk across your desktop. Add as many as you like (up to 400), give them toys and watch what they do.

The app's menu is currently in Dutch only. The Dutch names are shown in brackets below.

## Running on Windows

**With the program (recommended)**

1. Double-click `Windowcats.exe`.
2. A cat icon appears in the system tray, next to the clock. You control everything from there.

If you only have the folder with the files, build the program yourself. See [Building the program](#building-the-program).

**Without the program, using Node.js**

1. Install the LTS version of [Node.js](https://nodejs.org), if you don't have it yet.
2. Unzip the folder and double-click `Start.bat`. The first time, some components are downloaded.
3. The cat icon appears next to the clock.

## Running on Mac

Double-click `start.command`, or type this in Terminal:

```
npm install && npm start
```

## Controls

Right-click the cat icon.

- Add or remove cats, also 10 at once, up to 400 cats
- Zoomies ("Zoomies!") and everyone sleeps ("Allemaal slapen")
- Place toys ("Speelgoed neerzetten"): ball, yarn, mouse, fish, box
- Size ("Grootte"): mini, small, medium, large
- Cats follow your cursor, on or off
- Walk along the bottom only, on the edge of the taskbar
- Hide cats, start with the computer, quit ("Afsluiten")

### Keyboard shortcuts

`Ctrl+Alt+1` to `5` places a toy at your mouse position.

| Key | Toy |
|---|---|
| `Ctrl+Alt+1` | Ball |
| `Ctrl+Alt+2` | Yarn |
| `Ctrl+Alt+3` | Mouse |
| `Ctrl+Alt+4` | Fish |
| `Ctrl+Alt+5` | Box |

### Using the mouse

- Hover over a cat and click to pet it.
- Hover over a toy, drag and release to throw it.
- Clicking anywhere else goes straight through to your other programs.
- A fish gets eaten. A cat will curl up and sleep in a box.

## Building the program

This makes an `.exe` (Windows) or `.dmg` (Mac) without Node.js on your own computer.

1. Put this folder in your own repository on GitHub.
2. Go to **Actions**, choose **Bouw Windowcats** and click **Run workflow**.
3. After a few minutes the program appears under **Artifacts**. Just double-click it; you no longer need Node.js.

## Good to know

- The cats walk on your main screen. A second screen is not supported yet.
- On Linux it only works with a window manager that allows transparent windows. Petting and dragging don't work there.
- Windows may show a warning the first time, because the program is not signed. Choose **More info** and then **Run anyway**.
