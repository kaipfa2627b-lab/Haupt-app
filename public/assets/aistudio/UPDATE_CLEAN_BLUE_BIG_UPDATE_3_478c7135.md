# SchulOrdner AI – Clean Blue BIG UPDATE 3

## Neu: Favoriten im SchulOrdner-Desktop
- Neue Navigation **Favoriten** mit eigener App-Übersicht.
- Installierte Apps können in der App-Bibliothek über den Stern angeheftet und wieder entfernt werden.
- Favoriten werden lokal in SharedPreferences gespeichert und bleiben nach einem Neustart erhalten.
- Favoritenansicht zeigt einen verständlichen Leerzustand und führt direkt zur App-Bibliothek.
- App-Karten zeigen den Favoritenstatus und haben getrennte Aktionen zum Starten bzw. Anheften.

## Unverändert
- Lernfunktionen, Firebase-/Supabase-Anbindung und Wear-DataLayer-Code wurden in diesem Update nicht geändert.
- Android bleibt das Betriebssystem. Der Launcher ist eine Startoberfläche; fremde Apps laufen weiterhin als normale Android-Apps und nicht eingebettet in frei verschiebbare Desktop-Fenster.

## Prüfung
- Manifest enthält weiterhin die HOME-/DEFAULT-Registrierung des Launchers sowie die Launcher-Intent-Abfrage für installierte Apps.
- Ein vollständiger Gradle-Build wurde nicht ausgeführt. Die vorherige Umgebung konnte die benötigte Gradle-Distribution nicht herunterladen; daher ist die Kompilierung hier nicht bestätigt.
