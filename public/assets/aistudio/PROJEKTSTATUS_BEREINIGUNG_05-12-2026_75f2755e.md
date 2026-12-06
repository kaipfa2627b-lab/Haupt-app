# SchulOrdner AI – Projektbereinigung und Funktionsabgleich
Stand: 05.12.2026

## Änderungen in diesem Durchlauf
- Die Navigation zum Eintrag „Ordner“ öffnet jetzt einen eigenen Schulordner-Bereich.
- Im Schulordner kann zwischen allen sechs Fächern gewechselt werden.
- Collegeblock, Schulbuchverwaltung und Arbeitsblätter sind als eigene Bereiche erreichbar.
- Notizen, Buchseiten und Arbeitsblätter können angelegt und gelöscht werden.
- Diese Inhalte werden lokal in SharedPreferences als JSON gespeichert.
- Scans aus dem Scanner werden dem ausgewählten Fach als Arbeitsblatt zugeordnet.
- Die Intro-Farbwelt wurde an das Navy/Cyan-Dashboard angepasst.
- Die redundante leere Kotlin-Datei `ui/screens/CloudSyncManager.kt` wurde entfernt.
- `app/google-services (1).json` wurde entfernt; inhaltlich identische Archivkopie liegt bereits unter `firebase-config-archive/`.
- `local.properties` wurde entfernt, da es lokale Rechnerpfade enthält und nicht in ein weitergebbares Projekt gehört.
- Generierte Ordner wie `.gradle`, `build`, `.idea`, `.kotlin` und Git-Arbeitsdaten wurden nicht in das bereinigte Archiv übernommen.

## Bewusst NICHT gelöscht
- `CloudAccountScreen.kt` und `ui/screens/CloudAccountScreen.kt` liegen in unterschiedlichen Kotlin-Paketen und haben unterschiedliche Aufgaben/Implementierungen.
- Die zwei `CloudSyncManager.kt`-Dateien waren nicht gleich: die aktive Root-Datei enthält Firebase-Cloud-Funktionen; nur die leere UI-Platzhalterdatei wurde entfernt.
- `SupabaseAuth.kt` bleibt erhalten, weil `SupabaseFileStorage.kt` und der aktive Cloud-Anmeldebildschirm darauf verweisen.
- `Skoolz-app-main/` bleibt als Legacy-Web-Projektkopie erhalten. Ein Vergleich zeigte abweichende Versionen bei App, CSS, Tutorial und Wear-Ansicht. Das pauschale Löschen könnte Funktionen entfernen. Die aktive Android-App ist das Gradle-Modul `:app`; aktive Web-Quellen liegen unter `src/`.

## Noch offene technische Prüfung
- Ein vollständiger Gradle-Build konnte in dieser Umgebung nicht ausgeführt werden, da Gradle 9.6.0 nicht lokal installiert ist und der Wrapper-Download von `services.gradle.org` benötigt wird.
- Supabase/Firebase-Live-Verbindung und Geräte-UI wurden nicht gegen ein echtes Gerät getestet.
- Die hier ergänzten Ordnerinhalte sind lokal persistent; ein automatischer Hintergrundabgleich aller Inhalte in die Cloud ist nicht implementiert.
