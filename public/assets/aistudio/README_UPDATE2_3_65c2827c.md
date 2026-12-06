# SchulOrdner AI – Update 2.3

## Neu in Update 2.3
- Neues Dashboard als Startseite.
- Globale Suche über Fächer, Collegeblock-Notizen, gespeicherte Schulbuchseiten, Arbeitsblätter und Lernhistorie.
- Treffer lassen sich direkt im passenden Bereich öffnen.
- Übersichts-Kacheln für Fächer, Notizseiten, Schulbuchseiten, Arbeitsblätter, Lerneinträge und Favoriten.
- Schnellzugriffe auf Notizen, Scanner, Schulbuch, Arbeitsblätter und Lernzentrum.
- Favoriten und zuletzt bearbeitete Lerneinträge werden auf der Startseite angezeigt.
- Versionsnummer der Android-App auf 1.1 (versionCode 2) angehoben.

## Bereits enthaltene Funktionen bleiben erhalten
- Scanner speichert das Originalfoto im privaten App-Verzeichnis `files/scans/`.
- Texterkennung über ML Kit.
- Scan-Originalbilder bleiben mit den gespeicherten Schulbuchseiten verknüpft.
- ZIP-Datensicherung und Wiederherstellung über `BackupManager`.
- Firebase-Projekt A `schulordner-ai` bleibt aktiv.
- Die zweite Firebase-Konfiguration liegt weiterhin im Ordner `firebase-config-archive/`.

## Öffnen und testen
1. ZIP vollständig entpacken.
2. Den Ordner `SchulOrdnerAI` in Android Studio öffnen.
3. Warten, bis Gradle synchronisiert wurde.
4. Auf dem Android-Handy starten.
5. Prüfen: Dashboard, globale Suche, Schnellzugriffe, Scanner, Lernhistorie und Backup/Wiederherstellung.

## Hinweis zur Prüfung
Die Projektdateien wurden in dieser Umgebung bearbeitet und strukturell geprüft. Ein Gradle-Kompiliertest war hier nicht möglich, weil die benötigte Gradle-Distribution in dieser Umgebung nicht aus dem Internet geladen werden konnte. Bitte führe den Build in deiner Android-Studio-Umgebung aus und sende mir bei Problemen die komplette Fehlermeldung.
