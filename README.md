# Fireside Heroes

Make a Daggerheart character, level it up and play from an interactive sheet. Fireside Heroes works offline, needs no account and sends your characters nowhere.

**[Open the web app](https://eodclxvi.github.io/fireside-heroes/)** · **[Downloads](https://github.com/eodclxvi/fireside-heroes/releases)**

This is an unofficial fan project. It is not affiliated with Darrington Press or Critical Role.

## Features

- **Guided character creation:** class, heritage, traits, gear, Experiences, domain cards and story
- **Automatic math:** Evasion, armor, damage thresholds, Hit Points and Stress, showing where each number comes from
- **Rule warnings:** for example, when your weapons need three hands
- **Leveling to 10:** subclass upgrades, multiclassing and companion training, with undo
- **Export and import:** move characters between devices as a file or a code

## Get started

You need two things: the app and a [rules file](#make-a-rules-file). The app asks for the rules file the first time it opens.

### iPhone and iPad

Needs iOS 17.5 or later.

1. Open the [web app](https://eodclxvi.github.io/fireside-heroes/) in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Open Fireside from your Home Screen.
4. Load your rules file there. Send it to your device first with AirDrop or iCloud Drive.

The Home Screen app and Safari keep separate characters, so use the Home Screen app.

### Computers and Android

Download the file for your system from [Releases](https://github.com/eodclxvi/fireside-heroes/releases). If there is none for your system yet, use the web app.

| System | File | First run |
|---|---|---|
| Windows | `.exe` | If SmartScreen appears, choose **More info**, then **Run anyway** |
| macOS | `arm64.dmg` (Apple silicon) or `x64.dmg` (Intel) | After the first blocked attempt, open **System Settings > Privacy & Security** and choose **Open Anyway** |
| Arch, Omarchy | `.pacman` | `sudo pacman -U fireside-heroes-*.pacman` |
| Debian, Ubuntu | `.deb` | `sudo apt install ./fireside-heroes-*.deb` |
| Other Linux | `.AppImage` | `chmod +x` the file, then run it. It may need FUSE 2 |
| Android | `android.apk` | Allow your browser or file app to install apps when Android asks |

The Windows and macOS warnings appear because the app is not signed with a paid developer certificate.

## Make a rules file

The app does not include the game's rules text, so you make the file from the official document. You do this once, on a computer.

1. Download this project: **Code > Download ZIP**, then unzip it.
2. Download the [Daggerheart SRD 2.0 PDF](https://www.daggerheart.com/srd) into the same folder and name it `SRD.pdf`.
3. Install Python 3.9 or later and `pdftotext` (`poppler` on Arch and Homebrew, `poppler-utils` on Debian and Ubuntu).
4. Run these in the project folder:

```sh
python3 -m venv .venv && source .venv/bin/activate
pip install pdfplumber
python3 tools/build_rules.py SRD.pdf fireside-rules.json
```

On Windows, activate with `.venv\Scripts\activate` instead.

The tool is written for the PDF dated 2026-08-25. If it can't read a PDF correctly, it says so and saves nothing.

**Why it is separate:** the SRD may be used under the [Darrington Press Community Gaming License](https://darringtonpress.com/license/). As of version 2.0, that license lists the formats it allows for sharing, and apps are not among them. Please don't post a rules file or the PDF publicly, including in a fork or an issue.

## Your characters

Characters save as you type, on the device you are using. To move one, export it and import it on the other device.

- **Computer:** **File > Open the save folder** shows the files. The app keeps the last good copy, and copies your characters before you load a different rules file.
- **Phone or tablet:** removing the app or clearing its data deletes its characters, so export backups.

## For developers

You need Node.js 24 or later.

```sh
npm install
npm start        # run the app
npm test         # run the tests
npm run dist     # build installers for your system, in dist/
npm run web      # build the phone and browser version, in www/
```

For an Android test app, which installs beside the real one, you also need JDK 21 and the Android SDK:

```sh
npm run android
cd android && ./gradlew assembleDebug
```

The tests use made-up sample rules. To test with real ones too, run `RULES=/path/to/fireside-rules.json npm test`.

| Path | What it holds |
|---|---|
| `app/rules.js` | Rules engine: calculations, level-ups and import checks |
| `app/app.js` | Screens |
| `app/art.js` | Header pictures and color themes |
| `app/boot.js` | Startup and first-run screen |
| `app/host.js` | Saving, file picking and sharing on phones and in browsers |
| `src/main.js` | Desktop window, menus and file dialogs |
| `src/store.js` | Saving and loading files on desktop |
| `mobile/sw.js` | Offline support for the web app |
| `android/` | Android project, made with Capacitor |
| `tools/build_rules.py` | Turns the SRD PDF into a rules file |

### Releases

The web app updates with every push to `main`. For a release, set the version in `package.json` to three numbers such as `1.2.0`, commit it, and push a matching tag:

```sh
git tag v1.2.0
git push origin main v1.2.0
```

GitHub builds the installers and adds them to a draft release. Check it, then publish it.

The Android app is only built once a signing key is set up. Android accepts an update only if it has the same key as before:

```sh
keytool -genkeypair -v -keystore ~/fireside.jks -alias fireside -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 ~/fireside.jks | gh secret set ANDROID_KEYSTORE_BASE64
gh secret set ANDROID_KEYSTORE_PASSWORD
```

Back up `fireside.jks` and its password, and never commit them.

## License

The code is under the [MIT License](LICENSE). It does not cover Daggerheart material, which belongs to its owners and stays under their license, or the fonts, which keep their own.

## Credits

The app is designed to work with material from the Daggerheart System Reference Document 2.0, © Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at https://www.daggerheart.com.

Fonts: Grenze and Alegreya Sans, under the SIL Open Font License.
