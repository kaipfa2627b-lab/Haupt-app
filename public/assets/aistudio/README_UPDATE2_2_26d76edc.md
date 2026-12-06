# SchulOrdner AI – Update 2.2: Datensicherung

## Neu
- Neuer Menüpunkt **Datensicherung** im Hauptmenü.
- **Backup erstellen** exportiert eine ZIP-Datei über den Android-Dateiauswahldialog.
- Enthalten sind die App-Daten aus `SchulOrdnerSettings` (Fächer, Notizen, Schulbuchseiten, Arbeitsblätter und Lernhistorie), `SchulOrdnerLearningTools` (Hausaufgaben und Lernkarten) sowie die Original-Scanbilder aus `files/scans/`.
- **Backup wiederherstellen** prüft die Backup-Kennung und importiert nur die vorgesehenen Datenpfade.
- Die ZIP-Wiederherstellung schützt vor Pfad-Traversal und ersetzt die entsprechenden lokalen App-Daten.
- Android Auto Backup und Geräteübertragung sind zusätzlich für SharedPreferences und `files/scans/` konfiguriert.

## Wiederherstellung
1. Vor einer Wiederherstellung nach Möglichkeit ein aktuelles Backup erstellen.
2. Im Hauptmenü **Datensicherung** öffnen.
3. **Backup auswählen und wiederherstellen** antippen und eine zuvor erstellte ZIP-Datei wählen.
4. Nach der Erfolgsmeldung die App vollständig schließen (nicht nur in den Hintergrund legen) und neu starten.

## Wichtige Hinweise
- Die Wiederherstellung ersetzt die gesicherten Datenbereiche durch den Stand der ZIP-Datei. Nicht in der ZIP enthaltene Inhalte dieser beiden App-Datenspeicher werden entfernt.
- Die Backup-Datei enthält persönliche Lerninhalte und Scan-Fotos. Sie sollte an einem sicheren Ort aufbewahrt und nicht öffentlich geteilt werden.
- Android Auto Backup hängt von den Android-Geräte- und Google-Backup-Einstellungen ab. Das manuelle ZIP-Backup ist die direkte Möglichkeit, eine eigene Sicherungsdatei zu erstellen.
- Es wurde in dieser Erstellungsumgebung kein erfolgreicher Gradle-Build durchgeführt, da `services.gradle.org` nicht erreichbar war. Der Build muss in Android Studio geprüft werden.

## Firebase
- Aktive Firebase-Konfiguration bleibt `app/google-services.json` für das vom Nutzer ausgewählte Projekt `schulordner-ai`.
