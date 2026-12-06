# SchulOrdner AI – BIG UPDATE 4 bis 8

## Ziel
Dieses Paket bündelt die nächsten Ausbaustufen in einem zusammenhängenden Update. Die vorhandenen Lern-, Firebase-, Pflegias- und Wear-Module wurden nicht absichtlich ersetzt.

## Enthaltene Änderungen

### BIG UPDATE 4 – Desktop und Multitasking
- Neue Desktop-Seiten für Dateien, Meldungen und Fenster.
- App-Fenster-Seite versucht unterstützte Android-Apps mit `ActivityOptions.setLaunchBounds()` in einem begrenzten Fenster zu starten.
- Normales Starten aus der App-Bibliothek bleibt erhalten.
- Hinweis in der Oberfläche, dass freies Fensterverhalten von Android und Gerätehersteller abhängt.

### BIG UPDATE 5 – Dateizugriff
- Eigene Dateien-Seite im Launcher.
- Verwendet den Android Storage Access Framework-Dateiauswahldialog (`ACTION_OPEN_DOCUMENT`).
- Keine pauschalen Speicherrechte und kein Zugriff auf private App-Ordner.
- Verknüpfung zurück zu SchulOrdner-Unterlagen.

### BIG UPDATE 6 – Kalender und Benachrichtigungen
- Kalender-Verknüpfung öffnet eine installierte Kalender-App über Androids Kalender-Provider-URI.
- Meldungsseite führt zu Android-App-Benachrichtigungseinstellungen und optional zu den Benachrichtigungszugriff-Einstellungen.
- Der Launcher liest keine Benachrichtigungsinhalte heimlich aus.
- Gmail-Schnellzugriff bleibt ein Startlink zur installierten Gmail-App; OAuth-/Gmail-API-Kontointegration ist nicht Teil dieses Pakets.

### BIG UPDATE 7 – Lernplattform
- Vorhandene CE-/Lern-, Arbeitsblatt-, KI-, Lernhistorie- und Pflegias-Komponenten bleiben Bestandteil des Projekts.
- Launcher enthält weiterhin einen direkten Einstieg in SchulOrdner AI.
- Ein vollständiger Abgleich aller CE-Inhalte und die Buch-PDF-Indexierung benötigen das originale Schulbuch-PDF und eine gesonderte Datenprüfung.

### BIG UPDATE 8 – Watch und Geräteoptimierung
- Vorhandenes Wear-Modul und Wear-DataLayer-Sync bleiben erhalten.
- Dieses Paket verändert die bestehende Watch-Kartenlogik nicht absichtlich.
- Tablet-Layout nutzt adaptive App-Kacheln; echtes freies Fensterverhalten ist geräteabhängig.

## Bewusste Grenzen / noch nicht fertig
- Keine eigenständige Android-ROM und kein Ersatz des Android-Systems.
- Kein eigener Notification Listener-Service; die Android-Systemoberfläche bleibt zuständig.
- Keine direkte Gmail-OAuth-/Gmail-API-Anbindung.
- Kein vollwertiger Dateimanager mit eigener Dateidatenbank, Kopieren/Verschieben oder Vorschau-Engine.
- Keine Garantie, dass alle Drittanbieter-Apps auf jedem Tablet im Freeform-Modus starten.
- BONE_31-Intro-Animation ist in diesem Update nicht als fertige Animation implementiert.

## Buildstatus
Ein erfolgreicher Gradle-Build muss in Android Studio auf dem Entwicklungsrechner ausgeführt werden. Der Wrapper dieses Projekts erwartet Gradle 9.6.0; in der vorherigen Umgebung war der Download nicht verfügbar. Dieses Paket wird daher nicht als erfolgreich kompiliert oder auf einem Gerät getestet ausgegeben.

## Empfohlener Test
1. Projekt in Android Studio öffnen und Gradle Sync ausführen.
2. `:app:assembleDebug` und `:wear:assembleDebug` bauen.
3. Launcher als Standard-Home-App auswählen.
4. Datei öffnen, Kalender, App-Benachrichtigungseinstellungen und Fensterstart auf dem Lenovo-Tablet testen.
5. Lernabläufe und Watch-Sync mit vorhandenen Testdaten kontrollieren.
