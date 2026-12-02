# Changelog

Alle nennenswerten Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

Das Format basiert auf [Keep a Changelog](https://keepachangelog.com/de/1.0.0/)
und dieses Projekt hält sich an [Semantic Versioning](https://semver.org/lang/de/).

---

## [1.1.0] - 2026-12-02

### Hinzugefügt
- **Transaktionsverlauf**: Eigener Verlauf mit nach Tagen gruppierten Einträgen sowie Kategorie-Icon, Datum und Uhrzeit.
- **Transaktionen verwalten**: Bestehende Buchungen lassen sich bearbeiten oder löschen; der Kontostand wird passend zur letzten manuellen Anpassung aktualisiert.
- **Kontostandsanpassungen im Verlauf**: Manuelle Änderungen halten den vorherigen und neuen Kontostand als eigenen Verlaufseintrag fest.
- **Erweiterte Statistiken**: Zusätzlicher Vergleich der Ausgaben an Wochentagen und Wochenenden sowie eine Verlaufsgrafik für den geschätzten Kontostand.
- **Finanzprognosen**: Geschätzte Einnahmen, Ausgaben und Kontostände für den nächsten Monat und das nächste Jahr sowie eine mögliche Aufbrauchzeit des Guthabens auf Basis des gewählten Zeitraums.
- **Mobile Navigation**: Drei Tabs auf größeren Bildschirmen und eine untere Navigation auf Mobilgeräten.
- **App-Icons und Web-App-Manifest**: MoneyLog kann mit passenden Icons zum Startbildschirm hinzugefügt werden.

### Verbessert
- Statistik- und Verlaufsansichten sowie Texte für die deutsche und englische Oberfläche überarbeitet.
- Kontostandsanpassungen werden in Statistiken nicht als Einnahmen oder Ausgaben gezählt; ältere Buchungen verändern nach einer neueren manuellen Anpassung den aktuellen Kontostand nicht mehr.
- Angemeldete E-Mail-Adresse wird in den Einstellungen und vor dem Abmelden angezeigt.
- Geldbeträge einschließlich negativer Kontostände korrekt formatiert.
- Logo, Hintergrundbilder und App-Icons für die Nutzung und Bereitstellung über GitHub Pages korrigiert.
- GitHub Actions akzeptiert Firebase-Konfiguration sowohl als Repository-Variable als auch als Secret und meldet fehlende Werte vor dem Build.

## [1.0.0] - 2026-11-29

### Hinzugefügt
- **Projekt-Initialisierung**: Modernes Setup mit React 18, TypeScript, Vite und Tailwind CSS v4.
- **Responsives Interface**: Perfekt angepasstes Layout für Laptop- und Handy-Bildschirme.
- **No-Outline Design**: Konsequenter Verzicht auf Outlines an allen Schaltflächen, Textfeldern und Containern.
- **Header & Footer**:
  - Header mit App-Logo, Name `MoneyLog` und Versionsnummer `v1.0.0`.
  - Footer mit Ersteller-Vermerk `@KaanKayali` und Link zum GitHub Repository.
- **Firebase Anbindung**:
  - Google One-Click Login & E-Mail/Passwort Authentifizierung.
  - Cloud Firestore Synchronisation für Benutzerprofile und Transaktionen.
  - Integrierter Firebase Setup-Assistent direkt in der App.
- **Login-Zwang**: App ist ausschließlich für authentifizierte Benutzer zugänglich.
- **Initial-Balance Abfrage**: Zwingender Ersteinrichtungs-Dialog zur Eingabe des Start-Kontostands direkt nach der Registrierung.
- **Screen 1 (Erfassen / LogScreen)**:
  - Textfeld 1: Ausgaben- bzw. Einnahmenbetrag in Euro.
  - Textfeld 2: Ort / Quelle des Geldes.
  - Textfeld 3: Detaillierte Beschreibung (Was & Wieso).
  - Kategorie-Auswahl (Essen, Transport, Wohnen, etc.).
  - Automatisches Logging des exakten Datums und der sekundengenauen Uhrzeit.
  - Verrechnung mit aktuellem Kontostand (Current Balance).
- **Screen 2 (Statistiken & Settings)**:
  - Analyse: Wo wurde wieviel ausgegeben (Balkendiagramm).
  - Analyse: Wofür wurde am meisten ausgegeben (Höchste Einzelausgabe & Hauptausgabenort).
  - Zeitraum-Filter (Gesamt, Letzte 7 Tage, Letzte 30 Tage, Dieser Monat).
  - Settings-Menü: Manuelle Anpassung des Kontostands.
  - Vollständige Transaktionsliste mit Textsuche.
- **GitHub Pages & CI/CD**:
  - Konfiguration für GitHub Pages Deployment (`base: './'`).
  - GitHub Actions Workflow (`.github/workflows/deploy.yml`).
