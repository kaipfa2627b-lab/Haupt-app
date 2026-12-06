# SchulOrdner AI – Clean Blue Big Update

## Enthaltene Änderungen
- Neuer Clean-Blue-Desktop für den Android-Launcher mit linker Navigationsleiste.
- Startseite mit SchulOrdner-Einstieg, Uhr/Datum und Schnellzugriffskarten.
- App-Bibliothek mit Suche über installierte Launcher-Aktivitäten.
- Schnellzugriff auf Browser, Gmail (falls installiert), Dateiauswahl und Android-Einstellungen.
- Planungsseite als Einstieg in SchulOrdner und Dateiverwaltung.
- Einblendbares Schnellzugriffs-Panel.
- Einheitliche blaue Material-3-Farbpalette für die Haupt-App.
- Galaxy-Watch-Oberfläche farblich auf Navy/Cyan umgestellt; Lernkarten- und Sync-Logik blieb erhalten.
- Compose Material Icons Extended als Abhängigkeit ergänzt.

## Installation / Aktivierung
1. Projekt in Android Studio öffnen und Gradle synchronisieren.
2. `:app:assembleDebug`, `:phoneApp:assembleDebug` und `:wear:assembleDebug` bauen.
3. App auf dem Tablet installieren.
4. Android-Start-App-Auswahl öffnen und „SchulOrdner OS“ als Standard-Start-App festlegen.

## Hinweise
- Der Launcher ist eine Android-Startoberfläche, kein Ersatz für Android.
- Android verwaltet weiterhin App-Wechsel und Mehrfensterbetrieb; dieses Update simuliert keine frei verschiebbaren Windows-Fenster.
- Die Gmail-Kachel startet die Gmail-App, sofern sie installiert ist. Eine Gmail-REST-Integration ist damit nicht automatisch eingerichtet.
- Der Build konnte in dieser Umgebung nicht ausgeführt werden: Gradle Wrapper benötigt Gradle 9.6.0 von services.gradle.org, aber der Host war nicht erreichbar.
- Auf dem Lenovo-Tablet bitte nach dem Build insbesondere App-Erkennung, Launcher-Auswahl, Bildschirmrotation und Skalierung testen.
