# Fireside Heroes

A desktop app for making Daggerheart characters, leveling them up and playing from an interactive sheet. It runs on Windows, macOS and Linux, works offline and needs no account.

This is an unofficial fan project. It is not affiliated with Darrington Press or Critical Role.

## What it does

- Builds a level 1 character step by step: class, heritage, traits, gear, Experiences, domain cards and story
- Works out Evasion, armor, damage thresholds, Hit Points and Stress, and shows where each number comes from
- Warns about rule problems, such as weapons that need three hands
- Levels up to 10, including subclass upgrades, multiclassing and companion training, with undo
- Exports and imports characters as a file or a code

## Install

Download the file for your system from the Releases page.

| System | File | First run |
|---|---|---|
| Windows | `.exe` | If SmartScreen appears, choose **More info**, then **Run anyway** |
| macOS | `arm64.dmg` for Apple silicon, `x64.dmg` for Intel | After the first blocked attempt, go to **System Settings > Privacy & Security** and choose **Open Anyway** |
| Arch, Omarchy | `.pacman` | `sudo pacman -U fireside-heroes-*.pacman` |
| Debian, Ubuntu | `.deb` | `sudo apt install ./fireside-heroes-*.deb` |
| Other Linux | `.AppImage` | `chmod +x` the file, then run it. It may need FUSE 2 |

The warnings appear because the app is not signed with a paid developer certificate.

## Rules file

The app does not include the game's rules text. The first time it opens, it asks for a rules file. To make one, download the [Daggerheart SRD 2.0 PDF](https://www.daggerheart.com/srd), then run:

```sh
pip install pdfplumber
python3 tools/build_rules.py SRD.pdf fireside-rules.json
```

You also need `pdftotext`: package `poppler` on Arch and Homebrew, `poppler-utils` on Debian and Ubuntu. If your system blocks `pip`, as Arch does, run `python3 -m venv .venv && source .venv/bin/activate` first.

The tool is written for the PDF dated 2026-08-25. If it can't read a PDF correctly, it says so and saves nothing.

### Why it is separate

The SRD may be used under the [Darrington Press Community Gaming License](https://darringtonpress.com/license/). As of version 2.0, that license lists the formats it allows for sharing, and apps are not among them. **Do not commit a rules file or the PDF to a public repository.** `.gitignore` already blocks both.

## Your characters

Characters are saved as you type. **File > Open the save folder** shows them. The app keeps the last good copy, and it copies your characters before you load a different rules file.

## Work on the code

You need Node.js 22 or later.

```sh
npm install
npm start        # run the app
npm test         # run the tests
npm run dist     # build installers for your system, in dist/
```

The tests use made-up sample rules. To test with the real ones too, run `RULES=/path/to/fireside-rules.json npm test`.

| Path | What it holds |
|---|---|
| `app/rules.js` | The rules engine: every calculation, level-ups and import checks |
| `app/app.js` | The screens |
| `app/art.js` | Header pictures and color themes |
| `app/boot.js` | Startup and the first-run screen |
| `src/main.js` | The window, menus and file dialogs |
| `src/store.js` | Saving and loading files |
| `tools/build_rules.py` | Turns the SRD PDF into a rules file |

## Make a release

Set the version in `package.json`, commit it, then push a matching tag:

```sh
git tag v1.0.0
git push origin v1.0.0
```

GitHub builds the installers and adds them to a draft release. Check it, then publish it from the Releases page.

## Credits

The app is designed to work with material from the Daggerheart System Reference Document 2.0, © Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at https://www.daggerheart.com.

Fonts: Grenze and Alegreya Sans, under the SIL Open Font License.
