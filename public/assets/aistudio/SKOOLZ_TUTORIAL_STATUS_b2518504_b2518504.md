# Skoolz – Stand des ersten Tutorial-Ausbaus

## In diesem Zwischenstand enthalten
- Das bisherige Intro wird durch ein geführtes Tutorial mit dem vierköpfigen Charakter-Team ersetzt.
- Reihenfolge: Skoolz-KI-Begrüßung, Klinge, Joint, Feuerzeug, Bong, gemeinsamer Abschluss.
- Jeder Abschnitt hat einen eigenen Text sowie eine unterscheidbare Sprachlage (Tonhöhe und Sprechtempo) über die deutsche Geräte-Sprachausgabe.
- Ton kann ein- und ausgeschaltet werden; Abschnitte können erneut abgespielt werden; das Tutorial kann übersprungen werden.
- Der Abschluss wird lokal gespeichert, damit das Tutorial nach einem normalen App-Neustart nicht jedes Mal erneut erscheint. Über „Intro erneut starten“ kann es wieder geöffnet werden.
- Die 3D-Teamgrafik liegt unter `public/skoolz-tutorial-team-3d.png`.

## Wichtige technische Grenzen dieses Zwischenstands
- Die Stimmen sind aktuell keine eigens trainierten KI-Stimmen. Es wird `SpeechSynthesis` des Geräts verwendet; Tonhöhe und Tempo unterscheiden die Figuren. Für echte individuelle KI-Stimmen ist später ein angebundener Sprachdienst mit Zugangsdaten und Datenschutzkonzept erforderlich.
- Das React/Vite-Projekt und der native Android-Launcher liegen weiterhin als getrennte Teile im Projekt. Dieser Zwischenstand verbindet die neue Tutorial-Oberfläche noch nicht mit dem nativen Android-Launcher.
- Device-Owner-Einrichtung, echte App-Installation/-Entfernung, Systemsteuerung und automatische Wiederherstellung nach Systemupdates sind damit nicht fertiggestellt.
- Ein vollständiger Vite-Build und ein Android-Gradle-Build konnten in dieser Umgebung nicht ausgeführt werden, da die Abhängigkeiten nicht installiert werden konnten. Die beiden geänderten TSX-Dateien wurden auf Syntax geprüft.

## Nächste technische Schritte
1. Abhängigkeiten installieren und vollständigen Vite-Build/Lint ausführen.
2. Die Tutorial-Oberfläche in die native Android-App integrieren oder die Weboberfläche kontrolliert als Android-WebView bereitstellen.
3. Originalfiguren einzeln aus der bestätigten Vorlage sauber freistellen und animieren, ohne ihre Form zu verändern.
4. Echte individuelle Sprachprofile/TTS anbinden und auf dem Tablet testen.
5. Erst danach Android-Launcher, Device Owner, Update- und Datenwiederherstellungsabläufe testen.
