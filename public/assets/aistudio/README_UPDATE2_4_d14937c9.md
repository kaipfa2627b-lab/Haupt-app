# SchulOrdner AI – Update 2.4

## Neu: Lernfortschritt & Statistiken
- Neue Statistikseite, erreichbar über das Dashboard.
- Übersicht der gespeicherten Lerneinträge pro Fach.
- Aktivitätsübersicht für die letzten sieben Tage.
- Tagesziel für gespeicherte Lerneinträge (1–20), lokal gespeichert.
- Tagesziel und Lernhistorie bleiben in den App-Daten und werden durch die bestehende Backup-Funktion mitgesichert.

## Datenbasis und Grenzen
Die vorhandene Lernhistorie speichert KI-Erklärungen/Lerneinträge, aber noch keine Antworten richtig/falsch und keine tatsächliche Bearbeitungsdauer. Deshalb zeigt Update 2.4 nur Werte, die aus diesen vorhandenen Einträgen zuverlässig berechnet werden können. Es werden keine Lernzeiten oder Erfolgsquoten erfunden.

Die aktuelle App-Konfiguration enthält Firebase AI, aber keine Firestore-Abhängigkeit und keine eingerichtete Benutzer-/Cloud-Datenstruktur für Statistiken. Die neuen Statistikwerte werden deshalb zunächst lokal in SharedPreferences gespeichert. Eine Firebase-Cloud-Synchronisierung ist nicht Bestandteil dieses Updates.

## Firebase
Das aktive `app/google-services.json` bleibt Projekt A `schulordner-ai`. Die zweite Konfiguration bleibt im Ordner `firebase-config-archive`.

## Versionsstand
- versionCode: 3
- versionName: 1.2

## Build-Prüfung
Der Gradle-Build konnte in der Erstellungsumgebung nicht ausgeführt werden, weil Gradle 9.6.0 aus dem Internet geladen werden müsste und der Download hier nicht erreichbar war. Bitte in Android Studio synchronisieren und `:app:assembleDebug` ausführen.
