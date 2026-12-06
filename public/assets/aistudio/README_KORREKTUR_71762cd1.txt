# SchulOrdnerAI – korrigierte Projektversion

## Änderungen
- Auf dem Start-Dashboard gibt es jetzt eine eigene Karte **„Handy-Scans“**. Sie öffnet die bereits vorhandene Cloud-Scan-Ansicht.
- Auf dem Start-Dashboard gibt es jetzt eine eigene Karte **„PowerPoint erstellen“**. Sie öffnet den bereits vorhandenen Präsentationsersteller.
- Die vorhandenen Funktionen und Bildschirme wurden nicht entfernt.

## Wichtig für Handy-Scans
Die Tablet-App enthält bereits ihre Firebase-Konfiguration. Im Projekt ist außerdem ein separates Modul `phoneApp` für den Smartphone-Scanner enthalten.
Für dieses Modul fehlt in diesem ZIP jedoch die Datei `phoneApp/google-services.json`. Damit die Handy-App Firebase verwenden kann:

1. Öffne die Firebase Console des Projekts `schulordner-ai`.
2. Registriere dort eine zusätzliche Android-App mit der Paket-ID `com.example.schulordnerai.phone`.
3. Lade die dafür erzeugte `google-services.json` herunter.
4. Lege sie in den Projektordner `phoneApp/` (direkt neben `phoneApp/build.gradle.kts`).
5. Baue und installiere anschließend das Modul `phoneApp` auf dem Smartphone.

Auf Tablet und Smartphone muss dasselbe Cloud-Konto verwendet werden. Die Handy-Scans erscheinen dann in der neuen Dashboard-Karte.

## Öffnen
Den entpackten Ordner `SchulOrdnerAI` in Android Studio öffnen. Android Studio kann beim ersten Öffnen Gradle-Abhängigkeiten herunterladen.
