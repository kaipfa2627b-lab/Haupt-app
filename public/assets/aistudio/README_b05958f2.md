# Skoolz – zusammengeführtes Projekt

Dieses Verzeichnis enthält **ein gemeinsames Projekt** mit mehreren Plattform-Modulen:

- **Web/Desktop:** React + Vite im Projektstamm (`src/`, `public/`).
- **Android-Haupt-App:** `app/`
- **Android Phone Companion:** `phoneApp/`
- **Wear-OS-Begleiter:** `wear/`
- **Firebase Functions und Regeln:** `functions/`, `firebase.json`, `firestore.rules`, `storage.rules`

## Was zusammengeführt wurde

Die Skoolz-Web-Version aus `Skoolz-app-main` bleibt die aktive Web-Oberfläche.
Die Android-, Phone- und Wear-Module sowie die Firebase-/Gradle-Projektdateien
wurden aus `SchulOrdnerAI` übernommen. Doppelte Projektwurzeln wurden vermieden.

## Aufgeräumt

Entfernt wurden generierte oder lokale Dateien und doppelte Exportordner:
`.gradle/`, `build/`, `.idea/`, `.kotlin/`, `local.properties`, `node_modules/`,
`dist/` sowie eingebettete ZIP-/AI-Studio-Exportkopien. Diese Dateien werden bei
Bedarf lokal neu erzeugt und gehören nicht in ein sauberes Quellcode-Archiv.

## Starten

### Web-App
1. Node.js installieren.
2. Im Projektstamm `npm install` oder `bun install` ausführen.
3. `npm run dev` starten.

### Android
Das Projekt in Android Studio öffnen. Gradle synchronisieren und anschließend
bei Bedarf `:app:assembleDebug`, `:phoneApp:assembleDebug` oder `:wear:assembleDebug`
bauen.

## Wichtige Hinweise

- Die Android `applicationId`-/`namespace`-Werte wurden bewusst nicht umbenannt,
  damit bestehende Firebase-/Google-Registrierungen nicht versehentlich brechen.
- `google-services.json`-Dateien wurden aus den jeweiligen Android-Modulen übernommen,
  sofern vorhanden. Prüfe vor einem öffentlichen Teilen, ob diese Projektkonfiguration
  zu deinem Firebase-Projekt gehört.
- Die alte SchulOrdnerAI-Web-Oberfläche wurde nicht in die aktive Skoolz-Web-Oberfläche
  hineinkopiert, da beide unterschiedliche React-App-Einstiegspunkte und Komponenten
  besitzen. Die Android- und Backend-Bestandteile wurden dagegen in dieselbe Projektwurzel
  integriert.
- Ein vollständiger Web-/Android-Build wurde in dieser Umgebung nicht ausgeführt.
