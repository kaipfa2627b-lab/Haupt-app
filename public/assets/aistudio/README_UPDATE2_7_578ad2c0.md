# SchulOrdner AI – Update 2.7

## Neu in Update 2.7
- Schulplaner mit Wochenstundenplan von Montag bis Freitag.
- Unterrichtsstunden mit Fach, Stundenposition, Beginn, Ende und optionalem Raum eintragen und entfernen.
- Hausaufgaben mit Fach, Fälligkeit und Erledigt-Status verwalten.
- Lernstand pro Fach manuell auf einer Skala von 0 bis 100 % einschätzen.
- Dokumente nach Fach über die bestehenden Bereiche Collegeblock, Schulbuch und Arbeitsblätter öffnen.
- Dashboard-Schnellzugriff auf den Schulplaner.
- Neue Planerdaten werden lokal gespeichert und in die vorhandene ZIP-Datensicherung aufgenommen.

## Bewusst nicht enthalten
- Prüfungsmodus
- Notenübersicht
- Sprachfunktionen

## Erhaltene Funktionen
Der Stand basiert auf dem hochgeladenen Update 2.6. Die bisherigen Scanner-, OCR-, Originalbild-, Schulbuch-, Arbeitsblatt-, Notiz-, Lernhistorie-, Statistik-, Lernkarten-, KI-Lernassistent- und Backup-Funktionen wurden im Projekt beibehalten. Die Firebase-Konfiguration wurde nicht verändert.

## Datenspeicherung
Der Schulplaner nutzt eine eigene lokale SharedPreferences-Datei `SchulOrdnerPlanner`. Diese wird durch `BackupManager` mitgesichert und wiederhergestellt. Es wurde keine Cloud-Synchronisierung ergänzt.

## Versionsstand
- versionCode: 6
- versionName: 1.5

## Wichtiger Prüfhinweis
Die Projektdateien wurden angepasst und das ZIP-Archiv wird erstellt. Ein erfolgreicher Android-Gradle-Build oder ein Gerätetest wurde hier nicht bestätigt. Bitte Android Studio öffnen, Gradle synchronisieren und `:app:assembleDebug` ausführen. Falls Android Studio einen Fehler zeigt, sende die vollständige Fehlermeldung.
