# Fireside Heroes

An app for making Daggerheart characters, leveling them up and playing from an interactive sheet. It runs on Windows, macOS, Linux, Android, iPhone and iPad, works offline and needs no account.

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
| Android | `android.apk` | Allow your browser or file app to install apps when Android asks |
| Other Linux | `.AppImage` | `chmod +x` the file, then run it. It may need FUSE 2 |

The Windows and macOS warnings appear because the app is not signed with a paid developer certificate.

### iPhone and iPad

1. Open the web app in Safari: `https://eodclxvi.github.io/fireside-heroes/`
2. Tap **Share**, then **Add to Home Screen**.
3. Open Fireside from the Home Screen and load your rules file there, not in Safari. The two keep separate characters.

This needs iOS 17.5 or later. The web app also works in Chrome on Android and in desktop browsers.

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

Characters are saved as you type, on the device you are using. Nothing is sent anywhere. To move one to another device, export it and import it there.

On a computer, **File > Open the save folder** shows the files. The app keeps the last good copy, and it copies your characters before you load a different rules file. On a phone, removing the app or clearing its data deletes its characters, so export backups.

## Work on the code

You need Node.js 24 or later.

```sh
npm install
npm start        # run the app
npm test         # run the tests
npm run dist     # build installers for your system, in dist/
npm run web      # build the phone and browser version, in www/
```

For Android you also need JDK 21 and the Android SDK:

```sh
npm run android
cd android && ./gradlew assembleDebug
```

That makes a test app that installs beside the real one.

The tests use made-up sample rules. To test with the real ones too, run `RULES=/path/to/fireside-rules.json npm test`.

| Path | What it holds |
|---|---|
| `app/rules.js` | The rules engine: every calculation, level-ups and import checks |
| `app/app.js` | The screens |
| `app/art.js` | Header pictures and color themes |
| `app/boot.js` | Startup and the first-run screen |
| `app/host.js` | Saving, file picking and sharing on phones and in browsers |
| `src/main.js` | The window, menus and file dialogs |
| `src/store.js` | Saving and loading files |
| `mobile/sw.js` | Makes the web app work offline |
| `android/` | The Android project, made with Capacitor |
| `tools/build_rules.py` | Turns the SRD PDF into a rules file |

## One-time setup on GitHub

**Web app:** in the repository, go to **Settings > Pages** and set **Source** to **GitHub Actions**. Then run the **Web app** workflow from the **Actions** tab. After that it updates with every push to `main`.

**Android signing key:** Android only installs an update if it is signed with the same key as before. Make one key and keep it safe:

```sh
keytool -genkeypair -v -keystore ~/fireside.jks -alias fireside -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 ~/fireside.jks | gh secret set ANDROID_KEYSTORE_BASE64
gh secret set ANDROID_KEYSTORE_PASSWORD
```

Run the last two from this folder. The last one asks for the password you chose. **Back up `fireside.jks` and its password, and never commit them.** If you lose them, people must remove the app and its characters before they can install a newer version.

## Make a release

Set the version in `package.json` as three numbers, such as `1.1.0`, commit it, then push a matching tag:

```sh
git tag v1.0.0
git push origin v1.0.0
```

GitHub builds the installers and the Android app, then adds them to a draft release. Check it, then publish it from the Releases page.

## Credits

The app is designed to work with material from the Daggerheart System Reference Document 2.0, © Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at https://www.daggerheart.com.

Fonts: Grenze and Alegreya Sans, under the SIL Open Font License.
