// Three offers at a time. Their routes depend on completed contracts, not
// on frame time or menu visits. Only a number and the chosen slot are saved.
const catalogue={
  courier:[
    ['Die letzte Fähre','Eine Crew kann vor dem Ablegen noch eine Pause machen.','take Brotkorb einladen','timing Becher auffüllen','drop Der Crew das Abendessen bringen'],
    ['Der falsche Karton','Zwei gleich aussehende Schachteln und eine Allergie.','inspect Bestellnummer abgleichen','take Richtige Schachtel mitnehmen','drop Persönlich übergeben'],
    ['Schnellkühlung','Drei Torten. Ein warmer Tag. Ein sehr nervöser Konditor.','take Kühlbox holen','drive Eiswagen abfangen','timing Glasur ausbessern','drop Fest beliefern'],
    ['Spätausgabe','Der Lokalteil wurde in die Sportbeilage gedruckt. Die erste Ausgabe muss zurück.','take Zeitungsstapel holen','inspect Fehldruck prüfen','drop Korrigierte Ausgabe verteilen'],
    ['Vinyl am Sonntag','Die Band ist schon da. Ihre Platte noch nicht.','take Plattenkiste mitnehmen','timing Schallplatte einpacken','drop Der DJ die Single geben'],
    ['Sieben Gänge','Das Küchenpersonal probt heute für die ganze Nachbarschaft.','timing Dessert portionieren','drive Das Buffet abholen','drop Die beiden Menüs servieren'],
    ['Kalte Hände','Eine Frühschicht hat schon seit fünf Uhr Pause verdient.','take Kaffeekanne holen','timing Tassen ausbalancieren','drop Heissen Kaffee verteilen'],
    ['Auf die Sekunde','Der Zauberer braucht sein Requisit vor der Pause. Es gurrt schon.','inspect Bühnenpass zeigen','take Taubenkorb übernehmen','drop Den Korb zur Bühne bringen'],
    ['Die doppelte Lu','Zwei Kundinnen heissen Lu. Nur eine hat einen Hund.','inspect Bestellung nachlesen','take Hundekekse abholen','timing Schleife binden','drop Die richtige Lu finden'],
    ['Schicht im Regen','Eine Pfütze hat der Post die Arbeit abgenommen. Rette die trockenen Briefe.','take Beutel holen','timing Briefe sortieren','drop Einschreiben zustellen'],
    ['Nachtapotheke','Der Bereitschaftsdienst wartet auf Material.','take Verbandstasche einpacken','drive Abholpunkt anfahren','inspect Empfang prüfen','drop Erste-Hilfe-Set übergeben'],
    ['Die grosse Pause','Der Pausenwagen ist ausgefallen. Heute fährst du die ganze Runde.','take Lunchpakete einladen','drive Zur Aushilfe fahren','timing Saft abfüllen','drop Letzte Pause beliefern']
  ],
  officer:[
    ['Flackerlicht','Ein Notruf bricht immer an derselben Stelle ab.','inspect Zeugin anhören','rescue Verletzten versorgen','drop Dem Revier Bericht geben'],
    ['Der blaue Koffer','Ein Koffer auf Reisen, aber ohne Besitzer.','take Fundmarke mitnehmen','timing Nummern abgleichen','arrest Hehler festnehmen'],
    ['Aus der Kurve','Nach dem Knall hat sich ein Wagen abgesetzt.','drive Zum Unfallort fahren','rescue Fahrer stabilisieren','inspect Lackreste prüfen','arrest Flüchtigen stellen'],
    ['Papierkranich','Eine Serie identischer Papierfiguren führt zum nächsten Tatort.','inspect Fund fotografieren','timing Faltspur vergleichen','arrest Fälscher stellen'],
    ['Kein Empfang','Eine Störung trennt die Leitstelle von der Besatzung.','take Reservegerät holen','timing Frequenz einstellen','rescue Die Besatzung versorgen'],
    ['Vermisst','Ein Nachtwächter ist nach Schichtende nicht zurückgekommen.','inspect Letzte Sichtung erfragen','drive Den Suchtrupp erreichen','rescue Nachtwächter helfen'],
    ['Zündfunke','Ein Stromkasten raucht. Der Gehweg ist noch nicht gesperrt.','take Warnschilder holen','timing Absperrung einrichten','rescue Passantin helfen'],
    ['Die zweite Rechnung','Der falsche Kontrolleur hat schon vier Bussen kassiert.','inspect Quittung untersuchen','inspect Werkleiter befragen','arrest Betrüger festnehmen'],
    ['Funkprobe','Das Team übt die Evakuierung. Dann wird aus dem Test ein Ernstfall.','drive Sammelplatz erreichen','timing Durchsage senden','rescue Zurückgebliebenen retten','drop Entwarnung geben'],
    ['Freie Fahrt','Ein Lieferwagen blockiert den Rettungsweg.','inspect Kennzeichen aufnehmen','drive Abschlepphilfe treffen','timing Rettungsweg freigeben'],
    ['Ein stiller Zeuge','Eine Aufnahme könnte zwei offene Fälle verbinden.','take Tonband übernehmen','timing Aufnahme prüfen','arrest Tatverdächtigen finden'],
    ['Feierabendverkehr','Die letzte Schicht endet mit drei Meldungen gleichzeitig.','rescue Gestürztem helfen','drive Zweiten Notruf erreichen','arrest Fluchtfahrer stellen','drop Schichtprotokoll abgeben']
  ],
  robber:[
    ['Die verlorene Wette','Ich hab den Wetteinsatz verlegt. Fang mit dem Wettschein an.','take Wettzettel holen','theft Einsatz einstecken','quiet Bei Kira abrechnen'],
    ['Doppelte Böden','Die falsche Lieferung enthält die richtigen Unterlagen.','inspect Frachtliste lesen','theft Lieferschein nehmen','quiet Im Hinterhof abgeben'],
    ['Die goldene Minute','Der Sammler erwartet eine Uhr. Er besitzt bereits 99.','take Schachtel abholen','timing Sekundenzeiger abpassen','theft Taschenuhr mitnehmen','quiet Bei Nela eintauschen'],
    ['Licht aus','Ein defekter Scheinwerfer hat einen alten Koffer sichtbar gemacht.','inspect Foto abgleichen','theft Koffer mitnehmen','quiet Zum Treffpunkt entkommen'],
    ['Gastliste','Auf einer Gästeliste fehlt ein einziger Name. Deiner.','take Einladung abholen','theft Gästebuch mitnehmen','quiet Namen abgleichen'],
    ['Unter Strom','Tobi braucht seinen alten Verstärker für einen letzten Auftritt.','drive Den Transporter treffen','theft Verstärker mitnehmen','quiet Bei Tobi abladen'],
    ['Seltenes Stück','Ein Filmplakat gilt seit der Premiere als verschollen.','inspect Rahmen untersuchen','theft Plakat einrollen','quiet Sammlerin treffen'],
    ['Der Duft von Geld','Der Umschlag riecht verdächtig nach Kaffee.','take Tassenmarke übernehmen','timing Becher sortieren','theft Umschlag nehmen','quiet Das Versteck erreichen'],
    ['Laufende Bilder','Eine Rolle Film wechselt jede Stunde den Besitzer.','inspect Vorführung prüfen','theft Filmrolle einpacken','quiet Im Dunkeln liefern'],
    ['Der Fundlohn','Zwei Leute suchen dieselbe Brieftasche. Nur einer kennt ihren Inhalt.','inspect Beschreibung anhören','theft Brieftasche einstecken','quiet Fundlohn holen'],
    ['Die rote Tasche','Hol die rote Tasche. Dass der Stoff zu meinem Mantel passt, ist reiner Zufall.','drive Die Übergabe erreichen','theft Reisetasche holen','quiet Tasche loswerden'],
    ['Nadel im Heu','Eine einzige Wertmarke öffnet das Lager. Zwischen zweihundert anderen.','inspect Prägung ansehen','timing Wertmarke finden','theft Kiste entwenden','quiet Kira die Kiste überlassen']
  ],
  hitman:[
    ['Späte Ausgabe','Ein Bandenchef hat seine eigene Todesanzeige aufgegeben.','take Dossier holen','target Hagen','quiet Bestätigung übermitteln'],
    ['Die falsche Stimme','Zwei identische Stimmen und nur ein echter Auftrag.','inspect Stimme erkennen','target Enzo','quiet Tobi anrufen'],
    ['Schwarzfahrt','Ein Kurier der Hafenbande ist unterwegs.','drive Dem Kurier folgen','inspect Jacke erkennen','target Vito','quiet Untertauchen'],
    ['Der dritte Mann','Das dritte Mitglied der Bande hat sich abgesetzt.','inspect Zeugin anhören','target Nino','quiet Nela aufsuchen'],
    ['Keine Autogramme','Der Mann vom Plakat ist auch der Mann aus der Akte.','take Plakat holen','target Tarik','quiet Nachricht hinterlassen'],
    ['Schichtende','Ein alter Rivale ist wieder in der Stadt.','timing Funkspruch empfangen','target Boris','quiet Aus der Fahndung kommen'],
    ['Weisse Schuhe','Kira hat neue Informationen zur Hafenbande.','inspect Foto abgleichen','target Marco','quiet In Deckung bleiben'],
    ['Letzter Tanz','Die Musik hört auf und ein alter Gegner kommt aus der Menge.','take Band abholen','timing Einsatz abpassen','target Lenz','quiet Kira berichten'],
    ['Das zweite Gesicht','Der Mann mit dem Spitznamen Spiegel ist aufgetaucht.','inspect Decknamen erfragen','target Spiegel','quiet Meldepunkt erreichen'],
    ['Kanal sieben','Tobis Sender knackt zweimal. Der Hinweis ist echt.','drive Das Funkteam treffen','target Viktor','quiet Per Funk melden'],
    ['Risse im Lack','Das falsche Kennzeichen hat den Verräter verraten.','inspect Kennzeichen prüfen','target Jon','quiet Dem Informanten berichten'],
    ['Der Vorhang fällt','Die nächste Schicht beginnt erst, wenn der Bandenboss verschwindet.','take Foto einstecken','drive Treffpunkt anfahren','target Rocco','quiet Ohne Verfolger auszahlen lassen']
  ]
};

// Three disjoint groups ensure every route has a real journey between stops.
// They deliberately use stable public interaction anchors and avoid schools.
const groups=[
  ['pizzeria','tea-kiosk','cafe','market','courier','garage','quay-office','gym'],
  ['harbor','cinema','shipyard','station','sports','beach','arcade','restaurant'],
  ['delivery','lookout','garden','mall','airport','park','flea-market','photo-board']
];
export const boardCycle=12*8*8*8;
export function ticket(role,number,slot){
  if(!Object.hasOwn(catalogue,role)||!Number.isSafeInteger(number)||number<0||
      !Number.isInteger(slot)||slot<0||slot>2)return null;
  // 149 has no common factor with 6144. Each slot traverses every variant
  // once, with different contacts and stops in adjacent offers.
  const code=(number%boardCycle*149+slot*2033)%boardCycle;
  const tale=code%12,route=Math.floor(code/12);
  const nodes=groups.map((g,i)=>g[(route>>(3*i))&7]);
  const [title,story,...parts]=catalogue[role][tale];
  const steps=parts.map((instruction,i)=>{
    const [kind,...rest]=instruction.split(' ');
    const label=rest.join(' ');
    const at=nodes[i===parts.length-1?2:i===0?0:1];
    return kind==='target'?{kind,at,label:label+' identifizieren und treffen',target:label,range:0}:
      {kind,at,label};
  });
  return {title,story,steps,code};
}
export const grades=['Einsteiger','Stammkraft','Profi','Spezialist','Legende'];
export const gradeFor=n=>grades[[4,12,30,70].filter(limit=>n>=limit).length];
