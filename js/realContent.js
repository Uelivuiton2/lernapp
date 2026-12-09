// realContent.js — Füllt die App beim ersten Start mit echten Lernkarten, die aus
// Thomas' eigenem Kursmaterial (Ordner "Schule" auf dem Desktop) erstellt wurden.
// Läuft einmalig pro Browser/Gerät (Marker in Store 'realContentMeta'), benennt die
// 4 Fächer passend um und legt pro Kapitel ein Dokument mit bestätigten Lernkarten an.
// Das ist ein Startpaket mit den wichtigsten Fakten je Kapitel — keine vollständige
// Abdeckung des gesamten Stoffs. Weiteres Material kann jederzeit manuell oder über
// den verknüpften Material-Ordner (Chrome/Edge, PC) ergänzt werden.
import { DB, uid } from './db.js';
import { renameSubject } from './settingsStore.js';

const SUBJECT_NAMES = {
  'fach-1': 'Bau',
  'fach-2': 'Buchhaltung',
  'fach-3': 'Immobilien Managment',
  'fach-4': 'Recht',
};

// subjectId -> Liste von Themen { topic, filename, cards: [[Frage, Antwort], ...] }
const CONTENT = {
  'fach-1': [
    {
      topic: 'Nachhaltige Gebäudebewirtschaftung & Bauwerkserhaltung',
      filename: '1-12 Gebaudebewirtschaftung.pptx',
      cards: [
        ['Was bedeutet nachhaltige Gebäudebewirtschaftung?', 'Ein Gebäude so zu betreiben und unterhalten, dass es langfristig funktioniert, wirtschaftlich bleibt, wenig Ressourcen verbraucht und umweltfreundlich ist.'],
        ['Was bedeutet Erhaltung von Bauwerken?', 'Gebäude rechtzeitig pflegen, reparieren und instand halten, damit sie ihren Wert behalten, sicher bleiben und möglichst lange nutzbar sind.'],
        ['Wie lange ist die technische Lebensdauer eines Wohngebäudes ungefähr?', 'Ca. 60–100 Jahre; sie kann durch Instandhaltungsmassnahmen verlängert werden.'],
        ['Was ist der Unterschied zwischen technischer und wirtschaftlicher Lebensdauer?', 'Die technische Lebensdauer endet bei unzureichender Gebrauchstauglichkeit/Sicherheit. Die wirtschaftliche Nutzungsdauer endet, wenn Umnutzung oder Neubau einen grösseren wirtschaftlichen Mehrwert bringt — sie ist meist kürzer.'],
        ['Was bedeutet SIA und was regelt die Norm SIA 469?', 'SIA = Schweizerischer Ingenieur- und Architektenverein. SIA 469:1997 regelt die Erhaltung von Bauwerken (einheitliche Planung, Bau, Unterhalt in der ganzen Schweiz).'],
        ['Was ist der Unterschied zwischen Instandhaltung und Instandsetzung?', 'Instandhaltung erhält Zustand und Funktion (kontrollieren, warten, pflegen), z. B. Heizung regelmässig warten. Instandsetzung stellt Zustand und Funktion wieder her (reparieren, ersetzen), z. B. defekte Heizung ersetzen.'],
        ['Welche drei Instandhaltungsstrategien gibt es?', 'Vorausbestimmt (nach festem Zeitpunkt, z. B. jährlicher Autoservice), zustandsorientiert (nach Zustand, z. B. Bremsbeläge), korrektiv (nach Ausfall, z. B. defekte Lampe ersetzen).'],
        ['Welche vier Hauptphasen umfasst der Lebenszyklus eines Gebäudes?', 'Planung/Realisation, 1. Nutzungsphase, Leerstand/Redevelopment (Sanierung oder Rückbau/Neubau), 2. Nutzungsphase.'],
      ],
    },
    {
      topic: 'Energieeffizienz',
      filename: '2-12 Energieeffizienz.pptx',
      cards: [
        ['Was ist das Ziel der Energiestrategie 2050?', 'Sicherung der Energieversorgung der Schweiz, weniger Energieverbrauch, mehr erneuerbare Energien, Reduktion des CO2-Ausstosses, keine neuen Atomkraftwerke.'],
        ['Was ist die 2000-Watt-Gesellschaft?', 'Eine von der ETH Zürich entwickelte Vision: jeder Mensch soll nicht mehr als 2000 Watt Energieleistung pro Jahr verbrauchen (heute verbraucht ein/e Schweizer/in ca. 5000–6000 Watt).'],
        ['Wofür steht MuKEn und wer erlässt sie?', 'Mustervorschriften der Kantone im Energiebereich — gemeinsame Energieregeln für alle Kantone, erstellt von der Konferenz der kantonalen Energiedirektoren (EnDK). Aktuelle Version: MuKEn 2014.'],
        ['Welche drei Möglichkeiten bietet MuKEn, um die Anforderungen beim Heizungsersatz zu erfüllen?', 'Minergie-Zertifikat, GEAK-Klasse D oder besser, oder eine der 11 MuKEn-Standardlösungen (z. B. Wärmepumpe, Fernwärme, Dämmung).'],
        ['Was ist Minergie und welche drei Hauptstandards gibt es?', 'Ein freiwilliger Schweizer Baustandard (Label) für energieeffiziente, komfortable Gebäude. Standards: Minergie (Basis), Minergie-P (Passivhaus, sehr tiefer Verbrauch), Minergie-A (autark, produziert eigenen Strom via PV).'],
        ['Was zeigt der GEAK und wie sind die Klassen aufgebaut?', 'Der Gebäudeenergieausweis der Kantone zeigt, wie energieeffizient ein Gebäude ist (Gebäudehülle + Heiz-/Stromtechnik), in Klassen von A (sehr gut) bis G (schlecht). Gültigkeit: 10 Jahre.'],
        ['Was beschreibt der U-Wert (Wärmedurchgangskoeffizient)?', 'Wie viel Wärme durch ein Bauteil verloren geht, in W/m²K. Je kleiner der U-Wert, desto besser die Dämmung.'],
        ['Welche drei Wärmetransportarten gibt es?', 'Wärmeleitung (Konduktion, durch feste Stoffe), Wärmeströmung (Konvektion, durch Luft/Flüssigkeit), Wärmestrahlung (Radiation, elektromagnetische Wellen).'],
        ['Nenne drei konkrete Energieeinsparmassnahmen bei Gebäuden.', 'Z. B. Fassade/Dach dämmen, kontrollierte Lüftung statt Dauerlüften, alte Öl-/Gasheizung durch Wärmepumpe ersetzen, LED statt Glühbirnen, Photovoltaik nutzen.'],
      ],
    },
    {
      topic: 'Renovations- und Bauerneuerungsablauf',
      filename: '3-12 Renovationsablauf.pptx',
      cards: [
        ['Warum ist eine Bauerneuerung komplizierter als ein Neubau?', 'Es wird in einem bestehenden, oft weiter genutzten/bewohnten Gebäude gearbeitet — Planung, Organisation und Terminierung sind viel anspruchsvoller (Lärm, Platz, laufender Betrieb, Mieterrechte).'],
        ['Was regelt Art. 260 OR bei Bauerneuerungen?', 'Der Vermieter darf Erneuerungen nur vornehmen, wenn sie für den Mieter zumutbar sind; er muss auf die Interessen des Mieters Rücksicht nehmen (Anspruch auf Mietzinsherabsetzung/Schadenersatz bleibt vorbehalten).'],
        ['Welche 5 Phasen hat die Bauerneuerung?', 'Diagnose, Projektierung, Vorbereitung der Ausführung, Ausführung, Abschluss.'],
        ['Was ist das Ziel der Diagnosephase und was ist das Ergebnis?', 'Erkennen/Einschätzen des Gebäudezustands und der Bedürfnisse; Ergebnis ist ein Objektbericht (Vorschriften, fehlende Unterlagen, Mängel, Entwurf Bauablauf).'],
        ['Was passiert in der Phase "Vorbereitung der Ausführung"?', 'Alle Unterlagen werden vorbereitet (Baueingabe, Kostenermittlung nach BKP), es folgt der Stop/Go-Entscheid, danach Finanzierung sichern und Werkverträge abschliessen.'],
        ['Was gehört in der Abschlussphase zur ordnungsgemässen Beendigung?', 'Abnahme jeder Einheit, Schlussabrechnung, Schlussdokumentation (Pläne, Garantien), Instruktion der Nutzer, Information über Mietzinserhöhung.'],
        ['Was sind typische Warnsignale für dringenden baulichen Handlungsbedarf?', 'Hoher Mieterwechsel, steigende Nebenkosten, häufende Schäden/Beschwerden (Rohrbrüche, Schimmel), schlechter Zustand des Wohnumfelds.'],
        ['Welche Provisorien können Mietern während einer Renovation angeboten werden?', 'Je nach Dauer: andere Zimmer/provisorische Nasszelle (Container) bei kurzer Dauer, Ersatzwohnung/Wohnbaracke bei Wochen, neue/interne Wohnung bei mehreren Monaten.'],
      ],
    },
    {
      topic: 'Planungsstufen im Bauprojekt',
      filename: '4-12 Planungsstufen OO.pptx',
      cards: [
        ['Welche 5 Planungsstufen umfasst der strukturierte Ablauf nach SIA 112?', 'Strategische Planung, Vorstudien, Projektierung, Ausschreibung, Realisierung.'],
        ['Warum werden Bauprojekte selten erst auf der Baustelle zum Problem?', 'Die wichtigsten Entscheide (Kosten, Termine) fallen bereits vor der Ausführung — Fehler in frühen Phasen wirken sich später stark aus.'],
        ['In welcher Planungsphase können Kosten am stärksten beeinflusst werden?', 'In den frühen Phasen (strategische Planung / Vorstudien), weil dort die grundlegenden Entscheide getroffen werden.'],
        ['Was ist der Unterschied zwischen Balkenplan und Netzplan?', 'Der Balkenplan zeigt Termine grafisch als Balken (einfach, übersichtlich). Der Netzplan zeigt Abhängigkeiten zwischen Vorgängen inkl. kritischem Weg (komplexer, zeigt Engpässe).'],
        ['Was bedeutet "kritischer Weg" im Netzplan?', 'Die Abfolge von Vorgängen, die ohne Puffer direkt die Gesamtdauer des Projekts bestimmt — eine Verzögerung hier verzögert das ganze Projekt.'],
        ['Welche drei Ebenen umfasst das Controlling des Bauablaufs?', 'Planung, Steuerung und Kontrolle des Bauablaufs.'],
      ],
    },
    {
      topic: 'Baukostenplan BKP',
      filename: '5-12 Baukostenplan BKP OO.pptx',
      cards: [
        ['Wofür steht BKP und wozu dient er?', 'Baukostenplan — gliedert Baukosten systematisch nach Bauleistungen, schafft eine einheitliche Sprache/Vergleichbarkeit und ist Grundlage für Entscheidungen. Schweizer Standard.'],
        ['Wie ist der BKP grundsätzlich aufgebaut?', 'Hierarchisch: 1-stellige Hauptgruppen (0–9), die 2- bzw. 3-stellig weiter vertieft werden.'],
        ['In welchen Einsatzbereichen wird der BKP verwendet?', 'Kostenschätzung, Kostenvoranschlag, Abrechnung, Kontrolle.'],
        ['Welche Rolle spielt der BKP für die Immobilienbewirtschaftung?', 'Grundlage für Sanierungsplanung, Investitionsentscheide und den Vergleich mehrerer Varianten.'],
        ['Was ist der Nutzen einer einheitlichen BKP-Gliederung?', 'Kostentransparenz, Vergleichbarkeit zwischen Projekten und besseres Kosten-Controlling.'],
      ],
    },
  ],
  'fach-3': [
    {
      topic: 'Grundlagen der Immobilienbewirtschaftung (Kapitel 2)',
      filename: 'Grundlagen der Immobilienbewirtschaftung Studenten.pdf',
      cards: [
        ['Wie gross ist der Anteil der Immobilien-Wirtschaft am Bruttoinlandprodukt (BIP) der Schweiz?', 'Rund 18% des BIP; 14% aller Beschäftigten arbeiten in der Immobilien-Wirtschaft.'],
        ['Welcher Anteil der Schweizer Wohnungen wird von Mietern bewohnt?', 'Über 60% der Wohnungen werden von Mietern/Untermietern bewohnt — die Schweiz gilt als "Volk von Mietern".'],
        ['Was ist die Leerwohnungsziffer und wie stark variiert sie regional?', 'Der Anteil leerstehender Wohnungen; sie geht regional stark auseinander (z. B. 2020: Genf 0.49%, Solothurn 3.22%, CH-Schnitt 1.72%).'],
        ['Nenne typische Aufgaben eines Sachbearbeiters Immobilienbewirtschaftung.', 'Bindeglied zwischen Mieter/Eigentümer, Übergabe/Abnahme von Mietobjekten, Mietzinsanpassungen, STWEG-Versammlungen inkl. Protokoll, Liegenschaftsbuchhaltung, Mahnwesen/Inkasso.'],
        ['Mit wem steht ein Immobilienbewirtschafter im regelmässigen Kontakt?', 'Mietern, Eigentümern, Handwerkern, Hauswarten, Behörden, Versicherungsagenturen.'],
      ],
    },
    {
      topic: 'Bewirtschaftungs-/Verwaltungsvertrag & Stammakten (Kapitel 3)',
      filename: 'Bewirtschaftungs Verwaltungsvertrag Kapitel 3 Studenten.pdf',
      cards: [
        ['Welcher Vertragsart ist der Bewirtschaftungsvertrag unterstellt?', 'Dem einfachen Auftrag (Art. 394 ff. OR) — ein zweiseitiges Rechtsgeschäft.'],
        ['Nenne 5 typische Bestandteile eines Bewirtschaftungsvertrags.', 'Vertragsparteien, Objekt, Beginn der Tätigkeit, Leistungsbeschrieb, Honorar/Spesen, Kündigung, Kompetenzsumme, Vollmachten.'],
        ['Was sind Stammakten und wie lange gelten sie?', 'Dauerakten mit Gültigkeit über einen längeren Zeitraum oder die gesamte Lebensdauer der Liegenschaft (diese ist i. d. R. für ca. 100 Jahre ausgelegt).'],
        ['Nenne mindestens 4 typische Stammakten einer Mietliegenschaft.', 'Mietvertrag, Hauswartvertrag, Servicevertrag, Versicherungspolice, Grundbuchauszug, Planakten, Schliessplan, Hypothekarverträge.'],
        ['Was muss bei einem Mandatswechsel besonders sauber dokumentiert werden?', 'Ein Übergabeprotokoll, insbesondere bezüglich der Schlüssel (Passpartout) und Übereinstimmung mit dem Schliessplan.'],
        ['Was sollte vor der Vernichtung von Akten beachtet werden?', 'Vorgängige Absprache mit dem Kunden, da die Akten dessen Eigentum sind.'],
      ],
    },
    {
      topic: 'Marketing',
      filename: 'Powerpointprasentation Marketing.pdf',
      cards: [
        ['Wie wird Immobilien-Marketing definiert?', 'Ein gesteuerter Prozess, der basierend auf Informationen, Zielen und Instrumenten geeignete Märkte definiert, ein Angebot bereitstellt und Kundenbeziehungen generiert/pflegt.'],
        ['Was bedeutet "duales Marketing" in der Immobilienbranche?', 'Der Marktauftritt muss sowohl bei der Beschaffung (Akquise von Mandaten) als auch beim Absatz (Vermarktung an Mieter/Käufer) wirkungsvoll sein.'],
        ['Nenne die vier Arten der Zielgruppen-Segmentierung.', 'Sozio-demographisch, psychographisch, geographisch, verhaltensorientiert.'],
        ['Welche Angaben darf ein Vermieter beim Mietgesuch grundsätzlich verlangen?', 'Name, Geburtsdatum, Beruf/Arbeitgeber, Einkommenskategorie, Betreibungsauszug, Anzahl Personen/Kinder, Haustiere — nicht aber z. B. chronische Krankheiten oder Preis-Leistungs-Urteile.'],
        ['Wie hoch darf die Mietkaution bei Wohnungen maximal sein (Art. 257e OR)?', 'Maximal drei Bruttomonatsmietzinsen.'],
        ['Was kann ein Mieter beim Anfangsmietzins innert welcher Frist anfechten?', 'Er kann den Anfangsmietzins (amtliches Formular, Art. 270 OR) innert 30 Tagen nach Übernahme bei der Schlichtungsbehörde anfechten, z. B. bei persönlicher Notlage oder bei einer Erhöhung von mehr als 10% gegenüber dem Vormieter ohne Änderungen.'],
        ['Welche Vermarktungsinstrumente gibt es neben Internetinseraten noch?', 'Flyer, Printwerbung, Vermarktungstafel, Tag der offenen Tür, Mailing, Musterwohnung, Visualisierungen/Grundrisse.'],
      ],
    },
    {
      topic: 'Stockwerkeigentum (STWEG)',
      filename: 'Powerpointprasentation Stockwerkeigentum.pdf',
      cards: [
        ['Wie wird Stockwerkeigentum in Art. 712a ZGB definiert?', 'Miteigentumsanteil an einem Grundstück, der dem Miteigentümer das Sonderrecht gibt, bestimmte Gebäudeteile ausschliesslich zu benutzen und innen auszubauen.'],
        ['Seit wann gibt es Stockwerkeigentum als eigenständige Form im ZGB?', 'Seit dem 1.1.1965.'],
        ['Nenne Beispiele für zwingend gemeinschaftliche Teile (Art. 712b Abs. 2 ZGB).', 'Grundstück, Fassade, Dach, Treppenhaus, Aufzug, Heizung, tragende Wände, Leitungen bis zum Verzweiger.'],
        ['Was braucht es, damit eine Stockwerkeinheit sonderrechtsfähig ist?', 'Sie muss in sich abgeschlossen sein, eine wirtschaftliche Einheit bilden und einen eigenen Zugang (von einem gemeinschaftlichen Teil aus) haben.'],
        ['Wie entsteht Stockwerkeigentum formell?', 'Durch Eintragung im Grundbuch, gestützt auf einen Vertrag der Miteigentümer oder eine einseitige Erklärung des Eigentümers — beide bedürfen der öffentlichen Beurkundung (Art. 712d ZGB).'],
        ['Welche Mehrheiten gibt es bei STWEG-Beschlüssen und wofür gelten sie typischerweise?', 'Einfaches Mehr (ordentliche Geschäfte wie Jahresrechnung, Budget, Wahlen), qualifiziertes Mehr (wichtigere/nützliche bauliche Massnahmen, Reglementsänderung), Einstimmigkeit (Veräusserung, Zweckänderung, Aufhebung STWEG).'],
        ['Wann ist eine STWEG-Versammlung bei der 1. bzw. 2. Einberufung beschlussfähig?', '1. Versammlung: Hälfte der Anteile/Wertquoten und zugleich Hälfte der Köpfe (mind. 2 Eigentümer). 2. Versammlung (frühestens 10 Tage später): Drittel aller Stockwerkeigentümer, mind. 2.'],
        ['Innert welcher Frist kann ein Stockwerkeigentümer einen Beschluss anfechten?', 'Innert 30 Tagen nach Kenntnisnahme, bei Gericht, gestützt auf Art. 75 ZGB — nur wer nicht zugestimmt hat.'],
        ['Wozu dient der Erneuerungsfonds einer STWEG?', 'Als Rückstellung für bauliche Erneuerungen und Ersatzvornahmen an gemeinschaftlichen Teilen; Einlagen erfolgen meist nach Wertquote.'],
      ],
    },
    {
      topic: 'Hauswartung (Kapitel 5)',
      filename: 'Powerpointprasentation ibw Schuler.pdf',
      cards: [
        ['Welche drei Vertragsarten kommen für einen Hauswart in Frage?', 'Arbeitsvertrag (Haupt- oder Nebenerwerb, OR 319 ff.), einfacher Auftrag (OR 394 ff.) oder Werkvertrag (OR 363 ff.).'],
        ['Was ist ein Koppelungsgeschäft bei einer Hauswartwohnung?', 'Eine unzulässige Verknüpfung von Mietvertrag und Arbeitsvertrag (Art. 254 OR) — Mietvertrag und Arbeitsvertrag müssen als zwei separate Verträge geführt werden.'],
        ['Wie viele Wochen bezahlte Ferien stehen einem Hauswart gemäss OR 329a mindestens zu?', 'Mindestens 4 Wochen pro Jahr, auch im Nebenamt (proportional bei Teilzeit).'],
        ['Ab welchem Jahreslohn ist ein Hauswart obligatorisch BVG-versichert (Eintrittsschwelle)?', 'Ab CHF 22’680 Jahreslohn bei einem Arbeitgeber.'],
        ['Wie hoch ist der ALV-1-Abzug und bis zu welchem Jahreslohn gilt er?', '1.1% bis zu einem Jahreslohn von CHF 148’200 (bzw. Monatslohn CHF 12’350).'],
        ['Welche Lohnfortzahlung gilt bei einem Unfall ab dem 3. Tag?', '80% des Bruttolohns während maximal 2 Jahren (UVG); die ersten 2 Tage zahlt der Arbeitgeber mindestens 80%.'],
        ['Was regelt ein Pflichtenheft für den Hauswart?', 'Die genaue Beschreibung der Arbeiten und deren Intervalle — meist tabellarisch, zum Vorteil beider Parteien.'],
        ['Welche Vorschrift gilt für die Kündigung eines Hauswart-Arbeitsverhältnisses?', 'Die vertraglich vereinbarten Kündigungsfristen, ansonsten die gesetzlichen Fristen; Kündigung muss zwingend am letzten Werktag des Monats eintreffen.'],
      ],
    },
    {
      topic: 'Mietvertrag (Kapitel 7)',
      filename: 'Powerpointprasentation Schuler.pdf',
      cards: [
        ['Wie definiert Art. 253 OR den Mietvertrag?', 'Der Vermieter verpflichtet sich, dem Mieter eine Sache zum Gebrauch zu überlassen, der Mieter verpflichtet sich, dafür einen Mietzins zu leisten.'],
        ['Welche drei Arten der Vertragsdauer gibt es bei Mietverträgen?', 'Feste Vertragsdauer, unbestimmte Vertragsdauer, unbestimmte Vertragsdauer mit Mindestmietdauer.'],
        ['Was ist ein indexierter Mietvertrag und welche Mindestlaufzeit braucht er?', 'Ein an den Landesindex der Konsumentenpreise (LIK) gebundener Mietvertrag; Mindestlaufzeit 5 Jahre, Anpassung einmal jährlich.'],
        ['Welche drei Berechnungsgrundlagen für den Mietzins kennt das Mietrecht?', 'Referenzzinssatz (Hypothekarzins, quartalsweise publiziert), Teuerung (LIK, max. 40% überwälzbar), allgemeine Kostensteigerung (0–1% p.a.).'],
        ['Was regelt Art. 260a OR zu baulichen Veränderungen durch den Mieter?', 'Erneuerungen/Änderungen nur mit schriftlicher Zustimmung des Vermieters; ohne Zustimmung muss der ursprüngliche Zustand wiederhergestellt werden.'],
        ['Wie läuft ein Schlichtungsverfahren bei Mietstreitigkeiten ab?', 'Es ist kostenlos, dient der Versöhnung; endet durch Einigung, Klagebewilligung, Urteilsvorschlag oder (bis CHF 2’000) direkten Entscheid.'],
        ['Was zählt bei einer Familienwohnung bezüglich Kündigung besonders?', 'Bei Kündigung durch den Mieter müssen beide Ehegatten unterschreiben; bei Kündigung durch den Vermieter muss diese an beide Ehegatten separat zugestellt werden.'],
      ],
    },
    {
      topic: 'Beendigung Mietverhältnis (Kapitel 8)',
      filename: 'Beendigung Mietverhaltnis Kapitel 8.pdf',
      cards: [
        ['Was ist der Unterschied zwischen ordentlicher, ausserterminlicher und ausserordentlicher Kündigung?', 'Ordentlich: unter Einhaltung vereinbarter Termine/Fristen. Ausserterminlich: vorzeitig mit zumutbarem Nachmieter. Ausserordentlich: aus bestimmten gesetzlichen Gründen ohne Rücksicht auf Fristen/Termine (z. B. Zahlungsverzug).'],
        ['Welche Frist gilt bei Zahlungsverzug nach Mahnung gemäss Art. 257d OR?', 'Der Vermieter muss dem Mieter nach Mahnung mindestens 30 Tage Zahlungsfrist setzen, bevor er kündigen kann.'],
        ['Was gilt bei schwerer, vorsätzlicher Beschädigung der Mietsache durch den Mieter?', 'Der Vertrag kann in jedem Fall fristlos gekündigt werden, eine Mahnung ist nicht nötig.'],
        ['Was passiert bei Eigentümerwechsel mit bestehenden Mietverträgen (Art. 261 OR)?', 'Alle Verträge gehen auf den neuen Eigentümer über; bei dringendem Eigenbedarf kann er unter Einhaltung der gesetzlichen Fristen trotzdem kündigen.'],
        ['Wie lange kann ein Mietverhältnis bei Wohn- bzw. Gewerberäumen maximal erstreckt werden (Art. 272b OR)?', 'Wohnräume: max. 4 Jahre (2+2), Gewerbe: max. 6 Jahre (3+3).'],
        ['Was bedeutet die eingeschränkte Empfangstheorie bei der Zustellung?', 'Ein Einschreiben gilt am letzten Tag der 7-tägigen postalischen Abholfrist als zugestellt, auch wenn es nicht abgeholt wurde.'],
        ['Innert welcher Frist kann eine missbräuchliche Kündigung angefochten werden?', 'Innert 30 Tagen nach Erhalt bei der Schlichtungsbehörde (Art. 273 OR).'],
      ],
    },
    {
      topic: 'Objektübergabe und Abnahme (Kapitel 9)',
      filename: 'PP Objektubergabe Schuler.pdf',
      cards: [
        ['Welche Punkte muss ein Übergabeprotokoll zwingend enthalten?', 'Adresse/Objekt, Koordinaten alter/neuer Mieter, Datum/Zeit, Mängel inkl. Kostenzuordnung, fehlende Einrichtungsgegenstände, Reinigungszustand, Schlüsselverzeichnis, Unterschriften.'],
        ['Was ist der Unterschied zwischen normaler und übermässiger Abnutzung?', 'Normale Abnutzung ist im Mietzins inbegriffen und geht zulasten des Vermieters. Übermässige Abnutzung (z. B. Nikotinschäden, Risse, Haustierschäden) muss der Mieter anteilig bezahlen.'],
        ['Wie schnell muss der Vermieter einen bei Rückgabe entdeckten Mangel rügen (Art. 267a OR)?', 'Sofort, spätestens 2–3 Tage nach der Wohnungsabnahme, per Einschreiben ("Mängelrüge mit Haftungsforderung").'],
        ['Was bedeutet "Zeitwert statt Neuwert" bei Mieterschäden?', 'Für Ersatz eines Bauteils schuldet der Mieter nur den Restwert gemäss Lebensdauertabelle, nicht den Neuwert; eine reine Reparatur muss er dagegen vollumfänglich bezahlen.'],
        ['Wer erstellt die Lebensdauertabelle für Mieterschäden und wofür wird sie genutzt?', 'Mieterverband und Hauseigentümerverband gemeinsam; sie zeigt den Zeit-/Restwert von Bauteilen und dient als Empfehlung für Gerichte.'],
        ['Was muss der Mieter bei starkem Nikotinbelag an Wänden immer selbst bezahlen?', 'Die Zusatzkosten für die Nikotinsperre (Isoliergrund); normale Malerarbeiten übernimmt die Vermieterschaft nach Ablauf der Lebensdauer.'],
        ['Was passiert mit der Mietkaution bei der Schlussabrechnung?', 'Sie kann mit Zustimmung des Mieters mit der Schlussrechnung verrechnet werden; bei ausstehenden Nebenkosten ist ein Rückbehalt möglich.'],
      ],
    },
  ],
  'fach-4': [
    {
      topic: 'Rechtsgrundlagen (Block 1)',
      filename: '01_Immo Recht_Einfuhrung_Rechtsgrundlagen.pdf',
      cards: [
        ['Was ist der Unterschied zwischen materiellem und formellem Recht?', 'Materielles Recht (Verhaltensregeln) verlangt ein bestimmtes Verhalten. Formelles Recht (Verfahrensregeln) regelt den Ablauf vor Behörden und hilft, die Verhaltensregeln durchzusetzen.'],
        ['Welche drei Staatsebenen und zugehörigen Normstufen gibt es in der Schweiz?', 'Bund, Kanton, Gemeinde — mit je Verfassung (Volk), Gesetz (Parlament) und Verordnung (Exekutive).'],
        ['Was ist der Unterschied zwischen Gewohnheitsrecht und Richterrecht (Art. 1 Abs. 2 ZGB)?', 'Gewohnheitsrecht entsteht durch dauernde Übung; Richterrecht entsteht, wenn das Gericht ohne Gesetz oder Gewohnheit nach der Regel entscheidet, die es als Gesetzgeber aufstellen würde.'],
        ['Was ist der Unterschied zwischen zwingendem und dispositivem Recht?', 'Zwingendes Recht darf vertraglich nicht abgeändert werden (v. a. Arbeits-/Mietrecht, Formvorschriften). Dispositives Recht gilt nur, "wenn nicht anders vereinbart" — kann meist abgeändert werden.'],
        ['Welche fünf wichtigsten Gesetze wurden genannt?', 'SchKG, StGB, OR, ZGB, ZPO.'],
        ['Was ist der Unterschied zwischen öffentlichem Recht und Privatrecht?', 'Öffentliches Recht regelt das Verhältnis Staat–Bürger (zwingend, automatische Anwendung). Privatrecht regelt das Verhältnis zwischen Privatpersonen (oft dispositiv, Anwendung auf Verlangen).'],
        ['Nenne die drei Schritte der Rechtsanwendung.', 'Tatbestand analysieren, zutreffende Gesetzesbestimmung suchen, prüfen ob Tatbestandsmerkmale erfüllt sind (Rechtsfolge).'],
      ],
    },
    {
      topic: 'Entstehung einer Obligation (Block 2, OR AT)',
      filename: '02_ Immo Recht_OR AT.pdf',
      cards: [
        ['Was ist eine Obligation?', 'Ein Schuldverhältnis zwischen zwei oder mehreren Personen: der Schuldner ist zu einer Leistung verpflichtet, der Gläubiger kann sie fordern.'],
        ['Durch welche drei Entstehungsgründe kann eine Obligation entstehen?', 'Durch Vertrag (Willenserklärungen), durch unerlaubte Handlung (Art. 41–61 OR), durch ungerechtfertigte Bereicherung (Art. 62–67 OR).'],
        ['Welche vier Voraussetzungen braucht ein gültiger Vertrag?', 'Konsens in den wesentlichen Punkten, Handlungsfähigkeit, zulässiger Vertragsinhalt, Formvorschriften (sofern verlangt).'],
        ['Welche drei Formvorschriften unterscheidet das OR?', 'Einfache Schriftlichkeit (Unterschrift), qualifizierte Schriftlichkeit (z. B. eigenhändiges Testament), öffentliche Beurkundung (z. B. Grundstückkauf, Art. 216 OR).'],
        ['Welche vier Voraussetzungen müssen für eine Verschuldenshaftung (Art. 41 OR) erfüllt sein?', 'Schaden, Widerrechtlichkeit, Kausalzusammenhang (natürlich und adäquat), Verschulden (Vorsatz oder Fahrlässigkeit).'],
        ['Was unterscheidet natürlichen von adäquatem Kausalzusammenhang?', 'Natürlich: das Verhalten kann nicht weggedacht werden, ohne dass der Schaden entfiele. Adäquat: nur Folgen, die nach dem normalen Lauf der Dinge zu erwarten sind, begründen die Haftpflicht.'],
        ['Was ist der Unterschied zwischen Verschuldenshaftung und Kausalhaftung?', 'Verschuldenshaftung setzt ein Verschulden (Vorsatz/Fahrlässigkeit) voraus. Kausalhaftung knüpft an eine verletzte Aufsichts-/Sorgfaltspflicht an, unabhängig vom persönlichen Verschulden.'],
        ['Wann liegt eine ungerechtfertigte Bereicherung vor (Art. 62 OR)?', 'Wenn eine Vermögensvergrösserung (oder Nicht-Verminderung) ohne gültigen Rechtsgrund erfolgt, z. B. Zahlung einer Nicht-Schuld.'],
      ],
    },
    {
      topic: 'Mängel beim Vertragsabschluss (Block 3, Vertragsrecht)',
      filename: '03_Immo_Recht_Vertragsrecht.pdf',
      cards: [
        ['Kann ein gültig zustande gekommener Vertrag einfach wieder aufgelöst werden?', 'Grundsatz: Nein. Ausnahmen: Aufhebungsvertrag, Kündigung bei Dauerverträgen, Rücktrittsrecht (z. B. Haustürgeschäft, 14 Tage), Anfechtung wegen Mängeln.'],
        ['Was ist Übervorteilung (Art. 21 OR) und wie lange kann man sie anfechten?', 'Offenbares Missverhältnis zwischen Leistung und Gegenleistung unter Ausnutzung von Notlage, Unerfahrenheit oder Leichtsinn; Anfechtungsfrist 1 Jahr seit Kenntnis.'],
        ['Was ist ein wesentlicher Grundlagenirrtum (Art. 24 Abs. 1 Ziff. 4 OR)?', 'Eine falsche Vorstellung über einen Sachverhalt, der für den Irrenden und nach Treu und Glauben eine unerlässliche Voraussetzung für den Vertragsabschluss war.'],
        ['Ist ein blosser Rechnungsfehler ein wesentlicher Irrtum?', 'Nein — blosse Rechnungsfehler stellen keinen wesentlichen Irrtum dar, sie werden einfach korrigiert (Art. 24 Abs. 3 OR).'],
        ['Was ist absichtliche Täuschung (Art. 28 OR)?', 'Jemand wird durch bewusste Irreführung des Vertragspartners zum Vertragsabschluss verleitet (z. B. ein Teppich wird wissentlich falsch als handgeknüpft verkauft).'],
        ['Welche Rechtsfolge haben Mängel beim Vertragsabschluss und wie lange kann angefochten werden?', 'Der Vertrag ist einseitig unverbindlich; Anfechtungsfrist beträgt 1 Jahr seit Kenntnis des Mangels bzw. Wegfall der Drohung.'],
        ['Was gilt bei einem Haustürgeschäft über CHF 100?', 'Der Käufer kann innert 14 Tagen schriftlich widerrufen (Art. 40a ff. OR).'],
      ],
    },
    {
      topic: 'Mietrecht (Block 4)',
      filename: '04_Immo Recht_Mietrecht.pdf',
      cards: [
        ['Was unterscheidet Miete, Pacht und Gebrauchsleihe?', 'Miete: Sache zum Gebrauch, entgeltlich. Pacht: Sache zum Gebrauch und zur Nutzung/Fruchtziehung, entgeltlich. Gebrauchsleihe: Sache zum Gebrauch, unentgeltlich.'],
        ['Was ist ein Koppelungsgeschäft und wann ist es nichtig (Art. 254 OR)?', 'Eine Verknüpfung des Mietvertrags mit einer Verpflichtung, die nicht unmittelbar mit dem Gebrauch der Mietsache zusammenhängt (z. B. Möbelkauf) — nichtig, wenn Abschluss/Weiterführung der Miete davon abhängig gemacht wird.'],
        ['Welches sind die Hauptpflichten des Vermieters?', 'Übergabe und Erhalt der Mietsache in gebrauchstauglichem Zustand zum vereinbarten Zeitpunkt (Art. 253, 256 OR).'],
        ['Welche Nebenpflicht hat der Vermieter bezüglich des Vormietzinses?', 'In einigen Kantonen muss er auf Verlangen den Mietzins des Vormieters bekanntgeben (Art. 256a OR) — nicht Pflicht im Kanton GR.'],
        ['Wie hoch darf die Mietkaution bei Wohnräumen höchstens sein und wie wird sie verwahrt (Art. 257e OR)?', 'Höchstens drei Monatsmieten, auf einem Sperrkonto lautend auf den Namen des Mieters.'],
        ['Wann darf der Vermieter eine Untermiete verweigern (Art. 262 OR)?', 'Wenn der Mieter die Bedingungen nicht bekanntgeben will, die Bedingungen im Vergleich zur Hauptmiete missbräuchlich sind, oder dem Vermieter daraus wesentliche Nachteile entstehen.'],
        ['Welche vier Möglichkeiten hat ein Mieter bei einem Mangel gemäss Art. 259a OR?', 'Mangelbeseitigung verlangen, Mietzins senken, Schadenersatz verlangen, Übernahme des Rechtsstreits mit Dritten verlangen.'],
        ['Was ist die Mietzinshinterlegung (Art. 259g OR) und welche formellen Voraussetzungen hat sie?', 'Ein Druckmittel zur Mängelbeseitigung: schriftliche Fristansetzung + explizite Androhung der Hinterlegung bei einer vom Kanton bezeichneten Stelle; danach gilt der Mietzins als bezahlt.'],
        ['Welche drei Arten von Kündigungen kennt das Mietrecht?', 'Ordentliche (Einhaltung Fristen/Termine), ausserordentliche (gesetzliche Gründe, z. B. Zahlungsverzug Art. 257d), ausserterminliche (vorzeitig mit zumutbarem Nachmieter, Art. 264 OR).'],
      ],
    },
    {
      topic: 'Werkvertrag und Auftrag (Block 5)',
      filename: '05_Immo Recht_Werkvertrag_Auftrag.pdf',
      cards: [
        ['Wie definiert Art. 363 OR den Werkvertrag?', 'Der Unternehmer verpflichtet sich zur Herstellung eines Werkes, der Besteller zur Leistung einer Vergütung.'],
        ['Was unterscheidet ein Werk von einem Auftrag?', 'Ein Werk ist eine durch ihr Ergebnis definierte Arbeitsleistung (Erfolg geschuldet), ein Auftrag ist blosses Tätigwerden (kein Erfolg garantiert).'],
        ['Wie lange haftet der Unternehmer für versteckte Mängel bei Bauwerken?', 'Fünf Jahre seit Abnahme (analog bei eingebauten Sachen; zwei Jahre bei gewöhnlichen beweglichen Sachen, Art. 371 OR).'],
        ['Was passiert, wenn das Werk vor Ablieferung durch Zufall untergeht (Art. 376 OR)?', 'Der Werklohn geht zulasten des Unternehmers, das Material zulasten desjenigen, der es geliefert hat.'],
        ['Wie wird der Auftrag in Art. 394 OR definiert?', 'Der Beauftragte verpflichtet sich, die übertragenen Geschäfte/Dienste vertragsgemäss zu besorgen; eine Vergütung ist geschuldet, wenn vereinbart oder üblich.'],
        ['Welche Treuepflichten hat der Beauftragte (Art. 400 OR)?', 'Rechenschaftspflicht, Herausgabepflicht, Geheimhaltungspflicht.'],
        ['Was passiert bei einem Widerruf des Auftrags zur Unzeit (Art. 404 OR)?', 'Es kann eine Schadenersatzpflicht entstehen.'],
      ],
    },
    {
      topic: 'Arbeitsrecht / Einzelarbeitsvertrag (Block 6)',
      filename: '05_Immo Recht_Arbeitsvertrag.pdf',
      cards: [
        ['Wie definiert Art. 319 OR den Einzelarbeitsvertrag?', 'Der Arbeitnehmer verpflichtet sich zur Leistung von Arbeit im Dienst des Arbeitgebers, dieser zur Entrichtung eines Lohnes (Zeit- oder Akkordlohn).'],
        ['Welche Hauptpflicht hat der Arbeitnehmer (Art. 321 OR)?', 'Persönliche Arbeitsleistung — er muss die Arbeit grundsätzlich selbst erbringen.'],
        ['Was umfasst die Sorgfalts- und Treuepflicht des Arbeitnehmers (Art. 321a OR)?', 'Sorgfältige Arbeitsausführung, sorgfältiger Umgang mit Material/Geräten, kein Konkurrenzieren des Arbeitgebers während des Arbeitsverhältnisses, Geheimhaltung von Geschäftsgeheimnissen.'],
        ['Wie viele Ferienwochen stehen einem Arbeitnehmer mindestens zu (Art. 329a OR)?', 'Mindestens 4 Wochen pro Jahr (5 Wochen für Jugendliche unter 20 Jahren).'],
        ['Wie lange gelten die gesetzlichen Kündigungsfristen nach Ablauf der Probezeit (Art. 335c OR)?', '1. Dienstjahr: 1 Monat; 2.–9. Dienstjahr: 2 Monate; ab 10. Dienstjahr: 3 Monate, jeweils auf Ende Monat.'],
        ['Was passiert, wenn ein Arbeitnehmer während der Kündigungsfrist unverschuldet krank wird (Sperrfrist)?', 'Die Kündigungsfrist wird um die Dauer der Verhinderung unterbrochen/verlängert (Art. 336c OR); da der Kündigungstermin zwingend Ende Monat ist, verlängert sich die Frist oft um einen ganzen Monat.'],
        ['Was ist die Voraussetzung für eine fristlose Kündigung?', 'Die Fortführung des Arbeitsverhältnisses ist für die kündigende Partei nicht mehr zumutbar (wichtiger Grund), z. B. strafbare Handlungen zulasten des Arbeitgebers.'],
        ['Was muss bei einem Konkurrenzverbot (Art. 340 ff. OR) beachtet werden?', 'Es muss schriftlich vereinbart und zeitlich, örtlich und inhaltlich beschränkt sein.'],
      ],
    },
  ],
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export async function installRealContent(subjects) {
  // 1) Fächer passend benennen, falls noch Standardnamen ("Fach 1" etc.) gesetzt sind
  for (const s of subjects) {
    const target = SUBJECT_NAMES[s.id];
    if (target && /^Fach \d$/.test(s.name)) {
      await renameSubject(s.id, target);
      s.name = target;
    }
  }

  // 2) Nicht doppelt installieren
  const marker = await DB.get('realContentMeta', 'installed');
  if (marker) return { installed: false, already: true };

  let docCount = 0;
  let cardCount = 0;

  for (const [subjectId, topics] of Object.entries(CONTENT)) {
    for (const topicEntry of topics) {
      const docId = uid();
      const pageText = topicEntry.cards.map(([q, a], i) => `${i + 1}. ${q}\n${a}`).join('\n\n');
      const blob = new Blob([pageText], { type: 'text/plain' });
      const doc = {
        id: docId,
        subjectId,
        topic: topicEntry.topic,
        filename: topicEntry.filename,
        mimeType: 'text/plain',
        importDate: new Date().toISOString(),
        status: 'verarbeitet',
        blob,
        pages: [{ index: 0, text: pageText, recognized: true }],
        demo: false,
      };
      await DB.put('documents', doc);
      docCount++;

      for (const [front, back] of topicEntry.cards) {
        const card = {
          id: uid(),
          documentId: docId,
          subjectId,
          topic: topicEntry.topic,
          sourcePage: 0,
          type: 'qa',
          front,
          back,
          frontIsReworded: false,
          confirmed: true,
          autoGenerated: false,
          unclear: false,
          createdAt: new Date().toISOString(),
          ease: 2.5,
          interval: 0,
          dueDate: todayStr(),
          demo: false,
        };
        await DB.put('cards', card);
        cardCount++;
      }
    }
  }

  await DB.put('realContentMeta', { id: 'installed', when: new Date().toISOString(), docCount, cardCount });
  return { installed: true, docCount, cardCount };
}
