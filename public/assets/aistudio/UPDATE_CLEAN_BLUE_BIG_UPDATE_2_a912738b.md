# Clean Blue – BIG UPDATE 2

## Launcher-Verbesserungen
- Die App-Bibliothek zeigt jetzt einen verständlichen Leerzustand, wenn keine Apps gefunden werden oder die Suche keinen Treffer liefert.
- Gmail und andere App-Shortcuts melden verständlich, wenn die Ziel-App nicht installiert oder nicht startbar ist.
- Die Statusleiste behauptet nicht mehr pauschal, dass das Gerät online sei.
- Uhrzeit und Datum werden gemeinsam aktualisiert; das Datum wird nicht mehr nur einmal beim ersten Zeichnen berechnet.
- App-Karten nutzen die verfügbare Breite ihres Grid-Feldes.

## Grenzen / Hinweise
- SchulOrdner OS ist weiterhin eine Android-Launcher-App und kein eigenständiges Betriebssystem.
- Gmail wird als installierte Android-App geöffnet. Eine direkte Gmail-Konto-/API-Integration ist damit nicht umgesetzt.
- Die App-Bibliothek listet startbare Android-Apps. Welche Apps sichtbar sind, hängt zusätzlich von Android-Paket-Sichtbarkeit und Gerätehersteller ab.
- Ein vollständiger Gradle-Build konnte in dieser Umgebung nicht bestätigt werden, da Gradle 9.6.0 lokal nicht vorhanden ist und der Wrapper die Distribution aus dem Internet laden müsste.
