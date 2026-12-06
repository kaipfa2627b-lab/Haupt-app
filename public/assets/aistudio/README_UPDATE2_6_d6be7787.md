# SchulOrdner AI – Update 2.6: KI-Lernassistent

## Neue Funktionen
- KI-Zusammenfassungen aus den gespeicherten Inhalten des aktuell ausgewählten Fachs.
- Quizfragen mit Antwortmöglichkeiten und Erklärungen.
- Einfache Schritt-für-Schritt-Erklärungen.
- Lernkarten aus dem Lernstoff generieren und in das bestehende Lernkarten-System übernehmen.
- Lernpläne mit optionalen Zusatzangaben, zum Beispiel einem Prüfungsdatum.
- Schulbuchseiten, Notizen und Arbeitsblatttexte des aktuell ausgewählten Fachs werden beim Öffnen des Lernzentrums als Ausgangsmaterial übernommen.
- Eigener Text und Zusatzangaben können ergänzt oder geändert werden.

## Technische Hinweise
- Die KI-Anfragen laufen über das vorhandene Firebase AI SDK und das bestehende Firebase-Projekt `schulordner-ai`.
- Es wurde kein API-Schlüssel in den Android-Quellcode geschrieben.
- Voraussetzung: Firebase AI muss im Firebase-Projekt eingerichtet und für die verwendete App freigeschaltet sein. App Check und die in Firebase AI unterstützten Modellnamen müssen in der Firebase-Konfiguration korrekt eingerichtet sein.
- Der Modellname `gemini-4-hydrogen` wurde aus der bereits vorhandenen `WorksheetAi.kt` übernommen. Falls Firebase dieses Modell für das Projekt nicht freigibt oder nicht mehr anbietet, muss dort ein aktuell unterstütztes Modell eingestellt werden.
- KI-Antworten können Fehler enthalten und sollten mit dem Unterrichtsmaterial abgeglichen werden.
- Der KI-Lernassistent benötigt eine Internetverbindung.
- Generierte Lernkarten werden in der vorhandenen lokalen Lernkarten-Speicherung abgelegt und bleiben in der bestehenden Datensicherung enthalten.

## Erhaltene Funktionen
Scanner mit gespeicherten Originalbildern, Schulbuchseiten, Arbeitsblätter, Notizen, Lernhistorie, Dashboard, Suche, Favoriten, Lernstatistik, Lernkarten, Wiederholungsmodus und Backup/Wiederherstellung.

## Firebase
Aktive Konfiguration: Firebase-Projekt A `schulordner-ai`.
Die zusätzliche Konfigurationsdatei bleibt unverändert im Projekt; sie wird nicht als aktive Google-Services-Konfiguration verwendet.

## Build-Status
Das ZIP-Archiv wurde auf Integrität geprüft. Ein Android/Gradle-Build konnte in dieser Umgebung nicht ausgeführt werden, da hier kein Android SDK und keine lokale Gradle-Installation verfügbar sind. Bitte den Build in Android Studio ausführen.
