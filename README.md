# EEG Explorer

**▶ Demo: https://mendeltem.github.io/EEG/**

Ein interaktives Lernspiel zum Elektroenzephalogramm — von der einzelnen Sinuswelle
bis zum Brain-Computer-Interface. Alles läuft im Browser, ohne Server-Backend,
ohne externe Abhängigkeiten, ohne Tracking.

**Lokal starten:** `index.html` im Browser öffnen. Fertig.

---

## Was drin ist

19 Module in fünf aufeinander aufbauenden Welten. Jedes Modul besteht aus

1. einer **Vorhersage-Frage** (erst raten, dann messen),
2. einer **Simulation zum Selbstschrauben** (Regler, Klicks, kleine Spiele),
3. den **Kernaussagen** mit Beleg,
4. einem **Kurzcheck** mit erklärendem Feedback,
5. den **Quellen** des Moduls.

| Welt | Module |
|---|---|
| **1 · Grundlagen** | Welle 101 (Amplitude/Frequenz/Phase) · Woher kommt das Signal (Synchronität von Pyramidenzellen) · Volumenleitung |
| **2 · Messtechnik** | 10–20-System (mit Suchaufgabe) · Referenz & Montage · Abtastrate & Aliasing · Artefakt-Detektiv |
| **3 · Rhythmen** | Bänder-Mixer mit Live-FFT · Berger-Effekt · Filter und Filterverzerrung · 1/f-Hintergrund |
| **4 · Ereignisse** | Mittelung & Wurzel-N · Oddball-Experiment mit eigener P300 · Komponenten-Zoo (N170/MMN/N400/P3b/ERN) · ERD & ERS |
| **5 · Anwendung** | Schlafstadien scoren · Klinische Muster · SSVEP-Speller (BCI) · Das inverse Problem |

Dazu ein **Wiederholungs-Tab**: Beantwortete Fragen kehren nach 1, 3, 7 und 21 Tagen
zurück (Leitner-Boxen). Der Fortschritt liegt in `localStorage` — gerätelokal,
nichts verlässt den Browser.

## Didaktische Grundlage

Die Struktur ist nicht zufällig gewählt; der Tab **Didaktik** in der App legt jede
Entscheidung mit Quelle offen. Kurzfassung:

- **Simulation statt Text.** Simulationen wirken in der Naturwissenschaftsdidaktik
  mindestens so gut wie klassischer Unterricht — aber nur mit Unterstützung,
  Reflexionsanlässen und produktivem Widerspruch (Smetana & Bell 2012; Rutten et al. 2011).
- **Predict–Observe–Explain.** Jede Simulation beginnt mit einer Vorhersage, damit
  der kognitive Konflikt entsteht, der als Wirkmechanismus gilt.
- **Segmentierung mit Zwischenfragen** statt langer Blöcke (Mayer & Moreno 2003;
  Liu 2024; Ljubojević et al. 2025; Noetel et al. 2021).
- **Abrufen statt Wiederlesen**, mit sofortigem erklärendem Feedback
  (Carpenter et al. 2022).
- **Verteiltes Wiederholen.** Metaanalytisch belegt (Latimier et al. 2020;
  Karpicke & Bauernschmidt 2011) — mit dem Vorbehalt, dass der Effekt in realen
  Kursen kleiner und variabler ausfällt (Bego et al. 2024).
- **Generative Aufgaben** statt Zuschauen: Zielspektrum nachbauen, Ausschnitte
  klassifizieren, mit dem BCI ein Wort schreiben (Makransky et al. 2020).
- **Abnehmende Führung** von Welt 1 nach Welt 5 (Expertise-Umkehr-Effekt,
  Castro-Alonso et al. 2021).

Die vollständige Quellenliste (rund 50 Arbeiten zu EEG-Physiologie, Methodik,
Klinik und Lernpsychologie) steht im Tab **Quellen** und in `js/sources.js`.

## Aufbau des Codes

```
index.html                     Gerüst und Script-Tags
css/style.css                  gesamtes Styling
js/core.js                     DOM-Helfer, Fortschritt, DSP (FFT, Filter, Rauschen),
                               Zeichenroutinen, 10-20-Elektroden, Topographie
js/widgets.js                  Regler, Vorhersage-Box, Quiz-Engine, Klassifikationsspiel
js/sources.js                  Quellenverzeichnis
js/modules-grundlagen.js       Welt 1
js/modules-messtechnik.js      Welt 2  (+ gemeinsame Artefakt-Generatoren)
js/modules-rhythmen.js         Welt 3
js/modules-erp.js              Welt 4
js/modules-anwendung.js        Welt 5
js/app.js                      Router, Lernpfad, Wiederholung, Quellen, Didaktik
```

Ein neues Modul anlegen heißt: ein Objekt in `MODULES` schieben.

```js
MODULES.push({
  id:'x1', world:3, title:'…', sub:'…',
  goal:'Was man danach kann.',
  poe:{q:'Vorhersagefrage?', options:['a','b','c']},
  build(root){ /* Simulation aufbauen */ },
  facts:['…'],
  quiz:[{q:'…', opts:['…'], a:0, why:'Erklärung'}],
  sources:['schluessel','aus','sources.js']
});
```

Alles Rechnen passiert in `js/core.js`: `spectrum()` (radix-2-FFT mit Hann-Fenster),
`highpass()` / `lowpass()` / `notch()`, `pinkNoise()` (1/f-Rauschen),
`bandSignal()`, `drawTopo()` (Inverse-Distance-Interpolation über die 19 Elektroden).

## Lokal starten

Direkt `index.html` öffnen genügt. Wer lieber über HTTP arbeitet:

```bash
python -m http.server 8129
```

## Wichtiger Hinweis

Sämtliche Kurven sind **simuliert**. Sie bilden die charakteristischen Formen realer
Signale nach, sind aber keine Messdaten. Die Anwendung ersetzt weder ein Lehrbuch
noch praktische Erfahrung am Gerät und ist ausdrücklich kein Werkzeug für klinische
Befundung.

## Lizenz

MIT
