# Inhalte

[← Dokumentation](README.md)

Alle Inhalte liegen in `src/content/data/de/` und werden mit `npm run seed` in MongoDB geladen.

| Datei | Inhalt |
|---|---|
| `vocab-a.ts` | Wortschatz A1 und A2 |
| `vocab-b.ts` | Wortschatz B1 |
| `grammar-a.ts` / `grammar-b.ts` | Grammatiklektionen A1–A2 / B1 |
| `readings.ts` | Lesetexte und Can-do-Listen |

## Wortschatz-Format

Eine Zeile pro Wort, getrennt durch `|`:

```
Wort|Bedeutung (indonesisch)|pos|Beispiel|Beispiel (indonesisch)|Notiz
der Tisch|meja|n|Der Tisch ist aus Holz.|Mejanya dari kayu.|die Tische
gehen|pergi|v|Ich gehe nach Hause.|Saya pulang.|er geht, ist gegangen
```

- Nomen stehen **mit Artikel**; die Notiz enthält den Plural („–“, falls es keinen gibt).
- Bei Verben enthält die Notiz die Stammformen; trennbare Verben bekommen „(trennbar)“.
- `pos`: `n`, `v`, `adj`, `adv`, `pron`, `num`, `prep`, `konj`, `part`, `q`, `phr`, `interj`, `propn`.

## Grammatik und Lesetexte

Lektionen nutzen `gap`, `mc`, `ord` und `tr` (siehe `src/content/helpers.ts`): Lückentext, Multiple Choice (erste Option ist richtig, wird beim Anzeigen gemischt), Satzbau und Übersetzung Indonesisch → Deutsch. Erklärungen sind auf Indonesisch, Beispiele auf Deutsch.

Nach Änderungen `npm test` (Inhaltsprüfung) und `npm run seed` ausführen.
