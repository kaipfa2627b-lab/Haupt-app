# SchulOrdner AI – Update 2.5

## Neu: Lernkarten-Auswertung
- Lernkarten können nach dem Anzeigen der Antwort mit „Gewusst“ oder „Noch üben“ bewertet werden.
- Jede Bewertung speichert Fach, Karten-ID, Frage, Ergebnis, Zeitstempel und gemessene Antwortzeit.
- Antwortzeitmessung beginnt beim Anzeigen der Rückseite und endet bei der Selbsteinschätzung.
- Die Lernstatistik zeigt bewertete Antworten, Gesamt-Antwortzeit und Ergebnisse pro Fach.
- Fächer mit mehr „Noch üben“- als „Gewusst“-Bewertungen werden als Wiederholungsthemen angezeigt.
- Im Lernzentrum gibt es den Filter „Schwierige Karten“, der solche Karten gezielt zum erneuten Üben anbietet.
- Die letzten bis zu 5.000 Bewertungen werden lokal gespeichert.

## Grenzen / Transparenz
- „Gewusst“ und „Noch üben“ sind Selbsteinschätzungen. Die App bewertet keine frei eingegebenen Antworten automatisch.
- Die gemessene Zeit ist die Zeit zwischen dem Anzeigen der Kartenantwort und dem Antippen der Bewertung. Sie ist keine vollständige Lernzeit.
- Die neuen Daten werden in den bestehenden SharedPreferences `SchulOrdnerLearningTools` gespeichert. Die vorhandene Backup-Funktion sichert diese Datei bereits mit.
- Es wurde keine Firestore-Abhängigkeit oder Cloud-Synchronisierung ergänzt. Firebase AI und das aktive Firebase-Projekt bleiben unverändert.

## Erhalten
- Scanner und gespeicherte Scan-Originalbilder
- Backup und Wiederherstellung
- Dashboard, Suche und Favoriten
- Lernhistorie und Lernstatistik
- Hausaufgaben und Lernkarten
- Aktive Firebase-Konfiguration: Projekt A `schulordner-ai`

## Versionsstand
- versionCode: 4
- versionName: 1.3

## Build-Prüfung
Bitte nach dem Öffnen in Android Studio Gradle synchronisieren und `:app:assembleDebug` ausführen. Ein erfolgreicher Build wurde in dieser Umgebung nicht bestätigt.
