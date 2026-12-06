# BIG UPDATE 9 – Dateimanager, Meldungscenter und BONE_31-Intro

## In diesem Update umgesetzt

- **Dateimanager:** Ordner über den Android-Systemdialog auswählen, dauerhaften Zugriff auf genau diesen Ordner speichern, Unterordner öffnen, Dateien nach Name sortiert anzeigen und Dateien mit einer installierten App öffnen. Android-geschützte Systembereiche bleiben geschützt.
- **Benachrichtigungscenter:** Optionaler `NotificationListenerService`. Nach ausdrücklicher Freigabe in Android werden lokal bis zu 50 aktuelle Benachrichtigungsvorschauen gespeichert und im Launcher angezeigt. Der Zugriff kann in den Android-Einstellungen widerrufen werden.
- **BONE_31-Intro:** Animiertes Clean-Blue-Logo-Intro mit pulsierendem BONE_31-Schriftzug. Es erscheint einmal beim ersten Start des Launchers.

## Noch offen / benötigte Angaben

- **Gmail-OAuth:** Die App startet Gmail bereits als installierte App. Für eine direkte Gmail-Kontointegration (Postfach in SchulOrdner lesen/senden) braucht das Projekt eine korrekt konfigurierte Google-Cloud-OAuth-Webclient-ID, aktivierte Gmail API und den festgelegten OAuth-Scope. Es wird absichtlich kein Client-Secret in die Android-App eingebaut. Ohne diese projektbezogenen Zugangsdaten kann die echte Kontoverknüpfung nicht abgeschlossen oder getestet werden.
- **Pflegias-Bibliothek:** Benötigt das vom Nutzer bereitgestellte PDF/den Scan des eigenen Schulbuchs. Danach können Inhaltsverzeichnis, Kapitel, Seitenzuordnung und Suche integriert werden.
- **BONE_31-Charakterfilm:** Dieses Update enthält ein animiertes Logo-Intro, noch keine vollständige Comic-Sequenz mit der gezeichneten Figur. Dafür muss die endgültige Charaktervorlage/Artwork in die App-Assets eingebunden werden.
- **Systemweite Benachrichtigungen:** Das Center zeigt nur Vorschauen, die Android über den optionalen Benachrichtigungszugriff bereitstellt. Android kann Inhalte einzelner Apps ausblenden.
- **Windows-Fenster:** Freie Fenster bleiben abhängig von Android-Version, Hersteller und Desktop-/Fenstermodus des Geräts.

## Datenschutz

Benachrichtigungstexte können private Inhalte enthalten. Sie werden in dieser Implementierung lokal in den App-Einstellungen gespeichert, nicht an einen Server übertragen. Die Berechtigung ist optional und wird ausschließlich durch den Nutzer in Android aktiviert.
