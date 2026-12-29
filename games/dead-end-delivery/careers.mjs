import { places, buildingFor, civicSites } from './map.mjs';
import { islandPortals, trainStops } from './island.mjs';
import { inOpening } from './campaign.mjs';
import { raiseAlarm } from './patrol.mjs';
import { filmHistory, storyInsert } from './story-player.mjs';
import { cut } from './moments.mjs';

const sites = new Map([...places,...islandPortals,...trainStops].map(p=>[p.id,p]));
const interiors = {
  museum:[civicSites.museum,1.9,-.7], bank:[civicSites.bank,1.4,.6],
  night:[civicSites.nightMarket,2.1,-.9], hospital:[civicSites.hospital,-2.5,.8],
  justice:[civicSites.justice,1,.35], cave:['cave',-1.9,1.8], mine:['mine',1.8,-1.7]
};
for (const [id,[door,x,z]] of Object.entries(interiors)) {
  const b=buildingFor(door);
  const entry=b ? {...b.door,name:b.name} : sites.get(id);
  sites.set(id,{id,x,z,name:entry.name,interior:door,entry});
}

// Each chapter starts with a real conversation. Either response takes the
// player to a different work site. The final check rewards paying attention.
const chapter=(title,who,pay,from,brief,publicRoute,privateRoute,to,check,closing,returnLine)=>({
  title,who,pay,from,brief,routes:[publicRoute,privateRoute],to,check,closing,returnLine
});
const docks=[
  chapter('Der rostige Plan','Enno',38,'shipyard',
    'Fähre 13 hat seit März keinen Fahrplan. Im April hat ihr jemand die Uhr geklaut. Wir brauchen eine neue Strecke.',
    ['Schulweg','playground','Familien befragen','Frag die Familien auf dem Abenteuerspielplatz, wann die Fähre fahren soll.'],
    ['Gäste-Tour','restaurant','Menüfahrt kalkulieren','Lass dir im Seestern ausrechnen, was eine Fahrt mit Abendessen kostet.'],
    'quay-office',['Seit wann ohne Plan?','März','April'],'Eine Strecke haben wir. Jetzt fehlt bloss noch ein Schiff, das sie schafft.',
    'Ich warte im Hafenbüro am Westkai. Seit welchem Monat fehlt der Fahrplan?'),
  chapter('Einmal tief durchatmen','Linh',44,'quay-office',
    'Das Horn spielt ein tiefes F. Enno hört ein G. Enno hört auch seinen Wecker nicht.',
    ['Chor einladen','park','Bassstimmen aufnehmen','Der Chor probt im Seerosenpark. Nimm die tiefen Stimmen auf.'],
    ['Studio buchen','cinema','Tonspur abmischen','Im Lichtspielhaus ist das Studio frei. Misch dort die Tonspur ab.'],
    'shipyard',['Welcher Ton?','F','G'],'Die Möwen haben zurückgerufen. Ich werte das als Abnahme.',
    'Bis gleich an der alten Werft. Welchen Ton spielt das Horn?'),
  chapter('Drei Reihen trocken','Enno',46,'shipyard',
    'Drei der sieben Sitzreihen bleiben bei Regen trocken. Auf den anderen lernt man sich schneller kennen.',
    ['Segel flicken','beach','Segeltuch schneidern','Schneide am Muschelstrand ein neues Stück Segeltuch zu.'],
    ['Logen einbauen','mall','Sessel ausmessen','Miss im Marina Center die Sessel für die Logen aus. Die breiten, bitte.'],
    'construction',['Trockene Reihen?','Drei','Sieben'],'Kein Tropfen mehr auf Deck. Im Maschinenraum sammeln wir sie noch.',
    'Komm zur Baustelle Ost. Wie viele Reihen bleiben bei Regen trocken?'),
  chapter('Der freie Platz','Linh',49,'construction',
    'Am Heck sind zwei Meter frei. Die Inselräder brauchen Platz. Der Hotelier hat schon einen Tresen bestellt.',
    ['Velobügel','sports','Lenkerbreite messen','Wie breit sind die Velolenker? Miss ein paar auf dem Sportplatz nach.'],
    ['Saftbar','cafe','Theke skizzieren','Skizziere die Theke im Café Mokka. So eine will ich für die Saftbar.'],
    'harbor',['Freie Länge?','2 m','3 m'],'Die Fähre hat jetzt mehr Abstellfläche als meine Küche.',
    'Ich warte im Lager am Hafen. Wie viel Platz ist am Heck?'),
  chapter('Links vom Kran','Enno',52,'harbor',
    'Am linken Kran steht das alte Schild. Der rechte zeigt nach Oslo. Bitte vor der ersten Fahrt entscheiden.',
    ['Inselnamen','station','Anschlüsse abgleichen','Vergleich die Anschlüsse am Nordbahnhof mit unserem Plan.'],
    ['Reklame','flea-market','Plakat ersteigern','Auf dem Flohmarkt wird unser altes Plakat versteigert. Biete mit.'],
    'shipyard',['Wo ist das Schild?','Links','Rechts'],'Wir fahren vorerst nicht nach Oslo. Der Tankwart wirkt erleichtert.',
    'Zurück zur Werft. An welchem Kran steht das alte Schild?'),
  chapter('Der vierte Schlüssel','Linh',58,'bank',
    'Drei Schlüssel für den Schrank, vier Leute im Dienst. Wer vertritt Enno, wenn sein Knie wieder Wetter meldet?',
    ['Lehrstelle','courier','Lehrling anwerben','Der Kurier am Westkai kennt jemanden für die Lehrstelle. Frag mal nach.'],
    ['Agentur','mall','Vertretung buchen','Buch uns bei der Agentur im Marina Center eine Vertretung.'],
    'hospital',['Leute im Dienst?','Vier','Drei'],'Enno hat unterschrieben. Sein Knie beantragt getrennte Ferien.',
    'Wir rechnen im Spital ab. Wie viele Leute sind heute im Dienst?'),
  chapter('Kalte Füsse','Enno',62,'photo-promenade',
    'Die Probefahrt durchs Hafenbecken dauerte elf Minuten. Mein Kaffee hat nur neun durchgehalten.',
    ['Nachtanschluss','rail-harbour','Umstieg markieren','Zeig am Bahnhof Westkai, wo man nachts von der Inselbahn auf die Fähre umsteigt.'],
    ['Sonnenrunde','lookout','Blickachse suchen','Such am Aussichtspunkt am Nordhang den besten Blick auf die Strecke.'],
    'quay-office',['Dauer der Fahrt?','11 min','9 min'],'Auf dem neuen Fahrplan steht sogar, warum wir zu spät sind.',
    'Komm kurz ins Hafenbüro. Wie lange hat die Probefahrt gedauert?'),
  chapter('Wellenhöhe','Linh',68,'shipyard',
    'Vier Markierungen sind vom Steg verschwunden. Die fünfte taugt noch als Massstab für die neue Rampe.',
    ['Breite Rampe','construction','Steigung prüfen','Prüf auf der Baustelle Ost, wie steil die Rampe ist.'],
    ['Separater Steg','beach','Steglänge abstecken','Steck am Muschelstrand ab, wie lang der neue Steg sein muss.'],
    'harbor',['Wie viele fehlen?','Vier','Fünf'],'Die erste Testperson war Enno mit seinem schweren Koffer. Bestanden.',
    'Ich bin beim Lager am Hafen. Wie viele Markierungen fehlen?'),
  chapter('Münzen im Ärmel','Enno',72,'market',
    'Die letzte Fahrt kostete früher zwei Dollar. Linh hält drei für fair. Ich habe bloss zwei in der Tasche.',
    ['Sozialtarif','bank','Zuschuss beantragen','Beantrage bei der Stadtbank den Zuschuss für die günstigen Tickets.'],
    ['Saisonkarte','airport','Vertrieb vereinbaren','Besprich am Flughafen Süd, wer unsere Saisonkarten verkauft.'],
    'quay-office',['Alter Fahrpreis?','$2','$3'],'Die Kasse stimmt. Der fehlende Dollar lag in meinem Ärmel.',
    'Dein Geld liegt im Hafenbüro. Was kostete die letzte Fahrt früher?'),
  chapter('Alle an Bord','Linh',102,'shipyard',
    'Seit 1984 tauft man hier Schiffe mit Apfelsaft. Das war das letzte Mal, dass Enno Sekt öffnen durfte.',
    ['Offenes Deck','playground','Kinderchor abholen','Hol den Kinderchor vom Abenteuerspielplatz ab. Wir spielen auf dem offenen Deck.'],
    ['Gala','restaurant','Kapelle engagieren','Engagier die Kapelle im Seestern für die Gala. Die kennen sogar zwei Lieder.'],
    'rail-harbour',['Seit welchem Jahr?','1984','1994'],'Die erste Fähre ist weg. Auf dem Kai steht Enno. Er wollte doch mit.',
    'Wir sehen uns am Bahnhof Westkai. Seit wann taufen wir die Schiffe mit Apfelsaft?')
];

const archive=[
  chapter('Schnitt bei 59','Mette',40,'museum',
    'Auf dem Band vom Hochwasser folgt auf 11.59 Uhr direkt 12.01 Uhr. Eine Minute fehlt. Der Bürgermeister winkt schon zweimal.',
    ['Zeitzeugen','photo-board','Aushang drucken','Druck bei Esras Fotowand einen Aufruf. Vielleicht erinnert sich jemand an die Aufnahme.'],
    ['Fernseharchiv','cinema','Sendeliste sichten','Sieh im Lichtspielhaus die alten Sendelisten durch.'],
    'museum',['Was fehlt?','Eine Minute','Eine Stunde'],'Unsere Lücke hat einen Namen. Auf der Hülle steht «Pina».',
    'Bis gleich im Museum. Wie viel Zeit fehlt auf dem Band?'),
  chapter('Ein Hund namens Pina','Basil',44,'museum',
    'Pina war der Schlepper meiner Oma. Der Hund hiess Kapitän. Bitte im Stammbaum nicht wieder verwechseln.',
    ['Familienalbum','garden','Rückseiten lesen','Im Garten am Südtor liegt das Familienalbum. Lies die Rückseiten der Fotos.'],
    ['Auktionskatalog','flea-market','Losnummer prüfen','Vergleich auf dem Flohmarkt die Nummer mit der im Katalog.'],
    'photo-promenade',['Name des Hundes?','Kapitän','Pina'],'Auf dem Foto trägt Kapitän ein rotes Halsband und Omas Orden.',
    'Triff mich an der Westpromenade. Wie hiess der Hund meiner Oma?'),
  chapter('Die rote Dose','Mette',48,'photo-promenade',
    'Der Film lag in einer roten Dose im Kühlraum. Die blaue war für Makrelen. Den Unterschied riecht man bis heute.',
    ['Zeitung','market','Suchanzeige setzen','Gib auf dem Markt am Südtor eine Suchanzeige auf.'],
    ['Versicherung','bank','Inventar anfordern','Frag bei der Stadtbank nach der Inventarliste der Versicherung.'],
    'restaurant',['Farbe der Filmdose?','Rot','Blau'],'Der Koch hat die Dose erkannt. Er sagt, er habe noch die Rechnung.',
    'Ich bin im Seestern. Welche Farbe hatte die Dose mit dem Film?'),
  chapter('Schalter neun','Basil',53,'station',
    'Die Rechnung nennt Schliessfach 9. In Fach 6 liegt mein Turnbeutel. Den können wir noch etwas liegen lassen.',
    ['Bahnarchiv','rail-central','Frachtbuch lesen','Am Nordbahnhof hat die Inselbahn ein Archiv. Schau ins Frachtbuch.'],
    ['Privatsammlung','mall','Quittung vergleichen','Vergleich die Quittung im Marina Center mit dem Beleg des Sammlers.'],
    'museum',['Welches Fach?','9','6'],'Eine Tonrolle mit der Aufschrift «Wasserstand». Sehr trocken gelagert.',
    'Komm ins Inselmuseum. Welches Schliessfach steht auf dem Beleg?'),
  chapter('Drei Atemzüge','Mette',56,'museum',
    'Auf der Rolle sind drei Atemzüge vor dem Knall zu hören. Wir suchen denselben Hall in der Stadt.',
    ['Unter den Bögen','photo-canal','Echo aufnehmen','Nimm unter der Kanalbrücke das Echo auf. Pass auf, dass du trocken bleibst.'],
    ['Grosser Saal','cinema','Raumklang messen','Miss im grossen Saal des Lichtspielhauses den Raumklang.'],
    'arcade',['Wie oft hörbar?','Dreimal','Zweimal'],'Das war ein Projektor. Er lief schon, bevor das Wasser kam.',
    'Wir treffen uns in der Pixelhalle. Wie viele Atemzüge sind zu hören?'),
  chapter('Aus dem Fenster','Basil',62,'arcade',
    'Die Kamera stand im zweiten Stock. Das Fenster gegenüber gehörte damals der Schwesternschule.',
    ['Ehemalige fragen','hospital','Skizze vorlegen','Zeig die Skizze im Krankenhaus Westkai herum. Da kennt jemand das alte Gebäude.'],
    ['Baubüro','construction','Grundriss kopieren','Kopier den Grundriss im Büro auf der Baustelle Ost.'],
    'photo-hillside',['Welcher Stock?','Zweiter','Dritter'],'Im Glas spiegelt sich Pina. Und jemand, der den Film wechselt.',
    'Ich warte an der Treppe am Nordhang. In welchem Stock stand die Kamera?'),
  chapter('Unter Tage','Mette',73,'museum',
    'Vier Dosen wurden bei der Räumung in die Berge gebracht. Nur eine kam mit dem Zug zurück.',
    ['Bergleute fragen','mine','Schichtnotiz sichern','Hol die Schichtnotiz aus der alten Kupfermine.'],
    ['Akustikteam','cave','Tonspur vergleichen','Vergleich die Tonspur mit dem Klang in der Kristallhöhle.'],
    'rail-pass',['Dosen im Zug?','Eine','Vier'],'Die letzte Dose war nie weg. Sie wurde als Lehrfilm verliehen.',
    'Fahr zur Passhöhe. Wie viele Dosen kamen mit dem Zug zurück?'),
  chapter('Die Badekappe','Basil',78,'rail-pass',
    'Die Schwimmschule zeigte jeden Freitag den Film. Montags übten wir nur, die Kappe aufzusetzen.',
    ['Elternabend','playground','Vorführbuch lesen','Auf dem Abenteuerspielplatz ist Elternabend. Wirf einen Blick ins Vorführbuch.'],
    ['Sportverband','sports','Bestellkarte prüfen','Prüf die Bestellkarte beim Verband auf dem Sportplatz.'],
    'pond',['Welcher Filmtag?','Freitag','Montag'],'Oma war im Bild. Sie holte die Kinder aus dem Wasser.',
    'Ich bin am Weiher. An welchem Tag war die Vorführung?'),
  chapter('Gesichter im Regen','Mette',81,'pond',
    'Sechs Familien wollen den Film sehen. Zwei bitten um eine Fassung ohne Namen. Die machen wir zuerst.',
    ['Freier Eintritt','park','Leinwand spannen','Spann die Leinwand im Seerosenpark auf. Heute kommt jeder gratis rein.'],
    ['Premiere','cinema','Schnitt abnehmen','Geh ins Lichtspielhaus und prüf den letzten Schnitt vor der Premiere.'],
    'museum',['Anonyme Fassungen für …','Zwei Familien','Sechs Familien'],'Basil hat den Ton wieder angelegt. Man hört Oma pfeifen.',
    'Komm bitte ins Museum. Wie viele Familien wollen eine Fassung ohne Namen?'),
  chapter('12 Uhr genau','Basil',108,'museum',
    'Ein Pfiff für Halt, zwei für Weiterfahrt. Oma hat dreimal gepfiffen. Das hiess bei uns «Abendessen».',
    ['Vorführung am Kai','shipyard','Sitzbänke stellen','Stell an der alten Werft die Sitzbänke auf. Heute läuft der Film am Kai.'],
    ['Senderechte','photo-board','Programm freigeben','Gib an Esras Fotowand das Programm für die Übertragung frei.'],
    'cinema',['Wie viele Pfiffe?','Drei','Zwei'],'In der fehlenden Minute hat niemand gewinkt. Alle hatten die Hände voll.',
    'Ich warte im Lichtspielhaus. Wie oft hat Oma gepfiffen?')
];

const spoons=[
  chapter('Tafelsilber','Lio',58,'night',
    'Baron Blank sammelt die Preise unserer Küche. Den goldenen Löffel hat er beim dritten Fest mitgenommen. Hol ihn zurück.',
    ['Köche fragen','restaurant','Gravur beschreiben','Frag die Köche im Seestern. Beschreib ihnen die Gravur.'],
    ['Sammler treffen','flea-market','Angebot einholen','Hol dir auf dem Flohmarkt ein Angebot vom Sammler. Blank wird das melden.'],
    'market',['Welches Fest?','Drittes','Zweites'],'Ein vergoldeter Teelöffel. Das Original ist so lang wie mein Unterarm.',
    'Komm zum Markt am Südtor. Auf welchem Fest hat Blank den Löffel mitgenommen?'),
  chapter('Falscher Glanz','Soraya',66,'market',
    'Auf dem Griff sitzen acht Sterne aus Glas. Blanks Kopie hat neun. Er hatte immer Mühe mit Zurückhaltung.',
    ['Kopie melden','museum','Gutachten abholen','Im Inselmuseum liegt das Gutachten. Hol es ab, dann können wir die Kopie melden.'],
    ['Kopie vertauschen','mall','Dubletten tauschen','Tausch die beiden Kopien im Marina Center. Danach wird nach dir gesucht.'],
    'night',['Sterne im Original?','Acht','Neun'],'Im Stiel steckt ein Garderobenzettel. Der Baron war im Theater.',
    'Bis gleich auf dem Nachtmarkt. Wie viele Sterne sind auf dem Original?'),
  chapter('Loge B','Lio',69,'cinema',
    'In Loge B hat Blank eine Schachtel liegen lassen. In Loge D sitzt mein Vater. Er weiss nichts von meiner neuen Stelle.',
    ['Fundbüro','station','Schachtel abholen','Im Fundbüro am Nordbahnhof liegt die Schachtel. Hol sie ab.'],
    ['Pfandhandel','arcade','Etui zurückholen','Hol das Etui aus der Pixelhalle zurück. Das gibt Ärger mit der Polizei.'],
    'photo-board',['Welche Loge?','B','D'],'Eine Einladung zum Maskenball. Dresscode «bescheidenes Gold».',
    'Ich bin bei Esras Fotowand. In welche Loge müssen wir?'),
  chapter('Eintritt für zwei','Soraya',73,'photo-board',
    'Auf der Karte steht «zwei Gäste». Blank bringt sieben Bodyguards mit. Den Rest vom Buffet lassen wir liefern.',
    ['Zeugen begleiten','justice','Aussage protokollieren','Begleite den Zeugen zur Justizanstalt und schreib seine Aussage auf.'],
    ['Undercover','restaurant','Maske aufsetzen','Setz im Seestern die Maske auf. Blank ruft bestimmt die Polizei.'],
    'night',['Gäste laut Karte?','Zwei','Sieben'],'Unter der Maske sass Blanks Buchhalter. Er möchte auspacken.',
    'Wir sehen uns am Nachtmarkt. Für wie viele Gäste gilt die Karte?'),
  chapter('Die Liste','Lio',79,'night',
    'Drei ausstehende Monatslöhne stehen in diesem Buch. Vier, wenn man die Spülmaschine mitzählt. Sie hat gekündigt.',
    ['Belege sichern','bank','Lohnliste abgleichen','Vergleich die Lohnliste bei der Stadtbank mit den Belegen.'],
    ['Buch zurücktauschen','harbor','Kassenbuch eintauschen','Tausch das Kassenbuch im Lager am Hafen ein. Danach hast du die Polizei am Hals.'],
    'quay-office',['Fehlende Monatslöhne?','Drei','Vier'],'Die Hälfte der Küche steht auf der Liste. Die andere Hälfte wartet draussen.',
    'Triff mich im Hafenbüro. Wie viele Monatslöhne fehlen?'),
  chapter('Gastspiel','Soraya',82,'quay-office',
    'Blanks Ausstellung heisst «Mein Werk». Die Rechnung dafür ging an zwölf andere Leute. Wir holen die erste Kiste.',
    ['Mit den Besitzern','museum','Besitz bestätigen','Lass dir den Besitz im Inselmuseum bestätigen.'],
    ['Neben dem Zug','rail-harbour','Kiste an dich nehmen','Nimm am Bahnhof Westkai die Kiste neben dem Zug mit. Blank lässt nach dir suchen.'],
    'shipyard',['Wer bezahlt?','Zwölf Leute','Der Baron'],'Das ist eine Kiste voll Pokale. Einer davon für Fairplay.',
    'Komm zur alten Werft. Wie viele Leute haben die Rechnung bekommen?'),
  chapter('Glas und Besteck','Lio',86,'shipyard',
    'Ein Kelch klirrt, wenn man ihn schüttelt. Die anderen sieben nicht. Das ist die erste Spur seit Tagen.',
    ['Kuratorin holen','museum','Hohlraum prüfen','Lass die Kuratorin im Inselmuseum den Hohlraum prüfen.'],
    ['Händler anrufen','night','Kelch versetzen','Versetz den Kelch beim Händler auf dem Nachtmarkt. Das wird gemeldet.'],
    'cafe',['Stumme Kelche?','Sieben','Einer'],'Ein kleines Stück Film. Blank vor einem Schrank voller Preise.',
    'Wir sehen uns im Café Mokka. Wie viele Kelche blieben stumm?'),
  chapter('Letzte Runde','Soraya',94,'cafe',
    'Die Aufnahme endet an Gleis vier. Blanks Zug fuhr nach Norden. Meiner ist seit gestern angekündigt.',
    ['Schaffnerin fragen','rail-central','Frachtliste suchen','Frag die Schaffnerin am Nordbahnhof nach der Frachtliste der Inselbahn.'],
    ['Im Gebirge','rail-pass','Koffer tauschen','Tausch am Bahnhof auf der Passhöhe den Koffer. Die Polizei wird dich suchen.'],
    'station',['An welchem Gleis?','Vier','Zwei'],'Der Koffer ist leer, aber das Futter hat die Form eines riesigen Löffels.',
    'Komm zum Nordbahnhof. An welchem Gleis stand der Zug?'),
  chapter('Das Hauptgericht','Lio',102,'station',
    'Der Baron speist um acht. Um neun trägt er die Reste zum Hund. Heute steht unser Löffel in der Suppe.',
    ['Team zusammentrommeln','restaurant','Preis einfordern','Trommle das Team im Seestern zusammen. Fordert euren Preis zurück.'],
    ['Alleingang','mall','Trophäe eintauschen','Tausch die Trophäe im Marina Center ein. Die Polizei bleibt dir dann auf den Fersen.'],
    'night',['Wann isst Blank?','Um acht','Um neun'],'Da ist das Ding. Sieht aus wie ein Paddel mit Selbstbewusstsein.',
    'Wir sehen uns auf dem Nachtmarkt. Um wie viel Uhr isst Blank?'),
  chapter('Wem die Suppe gehört','Soraya',132,'night',
    'Fünfzehn Namen stehen unter der Schale. Keiner davon ist Blank. Du entscheidest, wer den Preis bekommt.',
    ['Küche','restaurant','Löffel zurückgeben','Bring den Löffel in die Küche des Seesterns zurück. Die ganze Mannschaft wartet.'],
    ['Auktion','flea-market','Löffel versteigern','Versteigere den Löffel auf dem Flohmarkt. Blank wird die Polizei rufen.'],
    'market',['Namen am Preis?','Fünfzehn','Fünf'],'Der Baron hat uns verklagt. Auf Herausgabe der Suppe.',
    'Komm zum Markt am Südtor. Wie viele Namen stehen auf dem Preis?')
];


const family=[
  chapter('Die verkauften Platten','Mara',45,'hospital',
    'Ich singe heute im Spitalhof. Meine erste Platte wurde versehentlich verkauft. Such die gelbe Hülle mit dem Kaffeering.',
    ['Leihkiste','flea-market','In der Tauschkiste stöbern','Schau auf dem Flohmarkt in die Tauschkiste. Die Platte muss da sein.'],
    ['Sammler','market','Den Sammler fragen','Frag den Sammler auf dem Markt am Südtor. Er kennt jedes Stück von mir.'],
    'hospital',['Was war auf der Hülle?','Kaffeering','Lippenstift'],'Da ist sie. Den Kaffeering hab ich damals selbst gemacht. Bühnenfieber.',
    'Ich warte im Spital. Weisst du noch, was auf der Hülle war?'),
  chapter('Seite B, Spur zwei','Basil',55,'museum',
    'Auf dem Etikett steht «Mara und die Möwen». Die Möwen waren echt. Wir brauchen einen Spieler mit 45 Touren.',
    ['Filmclub','cinema','Den Plattenspieler ausleihen','Im Lichtspielhaus steht ein Plattenspieler für uns bereit. Holst du ihn ab?'],
    ['Werkstatt','garage','Den alten Motor abholen','Hol den alten Motor in der Werkstatt West ab. Vielleicht kriegen wir den Spieler wieder hin.'],
    'museum',['Wie viele Touren?','45','33'],'Hörst du das Lachen am Ende? Da hat eine Möwe das Mikro geklaut.',
    'Wir sehen uns im Inselmuseum. Wie viele Umdrehungen brauchen wir?'),
  chapter('Zugabe im Hof','Mara',70,'hospital',
    'Die Nachtschicht hat zwanzig Minuten Pause. Das reicht für einen Walzer im Hof. Hol die Lautsprecher!',
    ['Hoffest','park','Die Boxen vom Pavillon holen','Am Pavillon im Seerosenpark stehen die Boxen. Hol sie für das Hoffest.'],
    ['Tisch für zwei','cafe','Das Kofferradio ausleihen','Leih uns das Kofferradio im Café Mokka aus. Für zwei reicht das.'],
    'hospital',['Wie viele Minuten Pause?','Zwanzig','Zwölf'],'',
    'Zurück ins Spital. Wie lange hat die Nachtschicht Pause?')
];
const calls={
  rain:chapter('Neun Schirme','Ada',39,'cafe',
    'Acht Gäste und neun Schirme. Einer gehört dem Hund. Der mit den Enten.',
    ['Fundbüro','station','Die Schirme abgeben','Bring die Schirme zum Fundbüro am Nordbahnhof.'],
    ['Gassi-Service','park','Den Hundeschirm bringen','Der Hund wartet im Seerosenpark. Bring ihm den Schirm mit den Enten.'],
    'cafe',['Was ist auf dem Hundeschirm?','Enten','Knochen'],'Der Hund ist trocken. Sein Mensch hätte gern eine Zeitung zum Auswringen.',
    'Wir sehen uns im Café Mokka. Was ist auf dem Schirm vom Hund?'),
  cloud:chapter('Der falsche Himmel','Basil',44,'museum',
    'Weiches Licht! Heute fotografiere ich den Kai für die Postkarte. Nur der Himmel auf dem Muster ist aus Rom.',
    ['Stadtarchiv','photo-promenade','Ein Hafenpanorama aufnehmen','Fürs Archiv brauchen wir den ganzen Hafen. Fotografier ihn von der Westpromenade aus.'],
    ['Postkartenladen','photo-canal','Die Spiegelung fotografieren','Geh auf die Kanalbrücke. Fang das Spiegelbild im Wasser ein.'],
    'museum',['Woher kam der alte Himmel?','Rom','Oslo'],'Jetzt stimmt alles. Sogar die Möwe hat unterschrieben.',
    'Komm ins Museum. Aus welcher Stadt kam der alte Himmel?'),
  sun:chapter('Schneller als Vanille','Ravi',42,'market',
    'Mein Eiswagen hat einen Platten. Die Zitrone hält durch, die Vanille läuft schon Richtung Meer.',
    ['Spielpause','playground','Das Eis verteilen','Auf dem Abenteuerspielplatz ist Pause. Verteil das Eis, solange es noch Eis ist.'],
    ['Strandkorb','beach','Das Eis ausliefern','Liefer das Eis zum Muschelstrand. Wenn es tropft, läufst du zu langsam.'],
    'market',['Welche Sorte schmolz zuerst?','Vanille','Zitrone'],'Restbestand null. Bis auf einen Liter Milchshake.',
    'Ich bin wieder auf dem Markt am Südtor. Welche Sorte ist zuerst geschmolzen?'),
  night:chapter('Der letzte Fahrgast','Jutta',48,'rail-harbour',
    'Im leeren Zug sitzt ein Teddybär mit einer Fahrkarte nach Gleis drei. Sein Kind wartet schon.',
    ['Bahnhofsinfo','rail-central','Den Teddy am Schalter abgeben','Gib den Teddy am Schalter der Inselbahn am Nordbahnhof ab.'],
    ['Heimfahrt','pizzeria','Den Teddy zur Familie bringen','Die Familie sitzt bei Sofia in der Pizzeria. Bring ihr den Teddy.'],
    'rail-harbour',['Welches Gleis?','Drei','Vier'],'Alle wieder vereint. Der Bär bekommt künftig eine Monatskarte.',
    'Ich warte am Bahnhof Westkai. Welches Gleis steht auf der Fahrkarte vom Teddy?')
};
const arcs=[
  { id:'family',title:'Maras B-Seite',jobs:family,
    ends:['Der ganze Hof tanzt. Mara zählt bis zwanzig und fängt mit der Nachtschicht wieder bei eins an.',
      'Ihr tanzt zu zweit. Nach zwanzig Minuten legt Mara die Platte wieder auf. «Jetzt die A-Seite.»'] },
  { id:'dock',title:'Liegeplatz 13',jobs:docks,
    ends:['Die Fähre ist jetzt eine Quartierlinie. Die Crew zahlt dir $18 Zulage pro Schicht.',
      'Das Schiff fährt für Hotelgäste. Jeder weitere Privatauftrag bringt dir $16 Provision.'] },
  { id:'archive',title:'Die fehlende Minute',jobs:archive,
    ends:['Die Schulen bekommen den Film. Für richtige Antworten gibt es weitere $14.',
      'Das Fernsehen kauft die Rechte. Du erhältst für jede Schicht $12 Lizenzgeld.'] },
  { id:'spoons',title:'Der goldene Löffel',jobs:spoons,
    ends:['Der Preis hängt wieder in der Küche. Das Team zahlt nach jeder Schicht $22 Trinkgeld.',
      'Der Löffel steht in einer Vitrine. Jeder weitere Privatauftrag bringt $24 Auktionsanteil.'] }
];
const shifts=[
  ['Frühdienst','Ada','shipyard',[
    chapter('Erster Kaffee','Ada',34,'shipyard',
      'Früh um sechs kommt die erste Crew. Acht Becher, neun Menschen. Einer trinkt grundsätzlich aus der Thermoskanne.',
      ['Kanne auffüllen','cafe','Kaffee aufbrühen','Brüh im Café Mokka eine frische Kanne Kaffee auf. Stark, bitte.'],
    ['Wagen bestellen','market','Standplatz buchen','Buch auf dem Markt am Südtor einen Platz für den Kaffeewagen.'],
      'quay-office',['Wie viele Becher?','Acht','Neun'],'Die erste Crew ist wach. Das gilt rechtlich als Erfolg.',
    'Der Lohn liegt im Hafenbüro. Wie viele Becher hatten wir noch mal?'),
    chapter('Verlorene Handschuhe','Ada',39,'shipyard',
      'Wir haben elf linke Handschuhe gefunden. Wenn du einen rechten siehst, bitte nicht erschrecken.',
      ['Funde aushängen','station','Aushang verteilen','Verteil am Nordbahnhof die Zettel mit den gefundenen Handschuhen.'],
    ['Ersatz kaufen','mall','Handschuhe bestellen','Bestell im Marina Center neue Handschuhe. Diesmal bitte paarweise.'],
      'harbor',['Wie viele linke?','Elf','Zwölf'],'Ein rechtes Paar! Ich lege es zu den anderen Einzelstücken.',
    'Komm zum Lager am Hafen. Wie viele linke Handschuhe waren es?')
  ]],
  ['Spätdienst','Ravi','quay-office',[
    chapter('Mittag mit Verspätung','Ravi',38,'quay-office',
      'Sechzehn Portionen sind bestellt. Der Koch macht siebzehn. Die letzte ist offiziell für die Möwe.',
      ['Topf teilen','restaurant','Portionen abfüllen','Füll im Seestern die Portionen ab. Lass der Möwe noch was übrig.'],
    ['Menüs ordern','pizzeria','Bestellung bestätigen','Bestätige die Bestellung bei Sofia in der Pizzeria.'],
      'shipyard',['Bestellte Portionen?','16','17'],'Die Möwe ist satt. Ihr Anwalt möchte Nachtisch.',
    'Wir rechnen an der alten Werft ab. Wie viele Portionen waren bestellt?'),
    chapter('Ferienpost','Ravi',42,'quay-office',
      'Drei Schulklassen wollen an Bord. Die erste fragt nach Piraten, die zweite nach WLAN, die dritte nach dem WC.',
      ['Führung planen','playground','Gruppen einteilen','Teil die Kinder auf dem Abenteuerspielplatz in Gruppen ein.'],
    ['Audioguide','arcade','Hörprobe prüfen','Hör in der Pixelhalle kurz in die Aufnahme für die Führung rein.'],
      'rail-harbour',['Wie viele Klassen?','Drei','Zwei'],'Die Piraten haben jetzt WLAN. Morgen kümmern wir uns um den Rest.',
    'Bis gleich am Bahnhof Westkai. Wie viele Schulklassen erwarten wir?')
  ]],
  ['Nachtdienst','Jutta','rail-harbour',[
    chapter('Letztes Licht','Jutta',50,'rail-harbour',
      'Im Wartehäuschen sind vier Lampen aus. Eine fünfte blinkt, wenn der Zug kommt. Fast praktisch.',
      ['Gemeinschaftskiste','garage','Leuchten testen','Teste die Lampen in der Werkstatt West. Eine davon blinkt immer im falschen Takt.'],
    ['Leuchtreklame','night','Leuchtband verhandeln','Verhandle auf dem Nachtmarkt über den Preis für das Leuchtband.'],
      'quay-office',['Defekte Lampen?','Vier','Eine'],'Jetzt blendet es wenigstens alle gleich stark.',
    'Zurück ins Hafenbüro. Wie viele Lampen waren kaputt?'),
    chapter('Katzennacht','Jutta',53,'rail-harbour',
      'Kater Admiral und zwei Matrosen sitzen im Kran. Die Matrosen sind ebenfalls Katzen.',
      ['Lockruf','park','Katzenglocke holen','Hol die Katzenglocke aus dem Seerosenpark. Darauf hört der Admiral.'],
    ['Futterautomat','market','Fischdose öffnen','Öffne auf dem Markt am Südtor eine Dose Fisch. Die drei finden dich von allein.'],
      'shipyard',['Wie viele Katzen?','Drei','Zwei'],'Admiral ist unten. Er verlangt eine Beförderung.',
    'Ich bin an der alten Werft. Wie viele Katzen sitzen im Kran?')
  ]]
];
const roster=new Map();
for(const [condition,job] of Object.entries(calls)) {
  job.id='daily-'+condition;
  job.daily=true;
  roster.set(job.id,job);
}
const day=s=>Number.isSafeInteger(s.day) && s.day>0 ? s.day : 1;
function dailyCall(s) {
  if(s.careers.lastDay===day(s)) return null;
  if(s.hour>=20 || s.hour<6) return calls.night;
  return s.weather==='rain' ? calls.rain : s.weather==='cloud' ? calls.cloud : calls.sun;
}
for(const arc of arcs) arc.jobs.forEach((job,i)=>{
  job.id=arc.id+'-'+i;
  job.arc=arc.id;
  job.index=i;
  roster.set(job.id,job);
});
shifts.forEach(([, , ,jobs],i)=>jobs.forEach((job,j)=>{
  job.id='shift-'+i+'-'+j;
  job.shift=i;
  roster.set(job.id,job);
}));
const band=hour=>hour>=6 && hour<14 ? 0 : hour>=14 && hour<22 ? 1 : 2;
const worksite=state=>shifts[band(state.hour)];
const foremen=[{x:-206,z:370},{x:-73,z:28},{x:-268,z:-3}];
function clockIn(s) {
  if(!s.careers || s.careers.active || s.interior || occupied(s)) return null;
  const i=band(s.hour);
  return shifts[i][3][s.careers.shifts[i]%2];
}
const count=n=>Number.isSafeInteger(n) && n>0 ? Math.min(n,999999) : 0;
const opening=s=>s.film && inOpening(s);
const occupied=s=>s.activities?.active || s.trialIndex!=null || s.unit==='cell' || opening(s) ||
  (s.profession?.active && (!s.careers?.active || s.careers.active.paused));
const countShifts=c=>c.shifts.reduce((a,b)=>a+b,0);
const conclusion=history=>history.reduce((a,n)=>a+n,0)>history.length/2 ? 1 : 0;
const outcome=(c,arc)=>conclusion(c.history[arc.id]);
const tipped=c=>arcs.filter(a=>c.history[a.id].length===a.jobs.length);
const epilogues={family:['courtyard','waltz'],dock:['line13','gala13'],
  archive:['projector','broadcast'],spoons:['ladle','gavel']};
const finale=(c,arc)=>epilogues[arc.id][outcome(c,arc)];
const clues={
  'family-0':'coffee-ring','family-1':'forty-five','family-2':'waltz-count',
  'dock-0':'rusty-map','dock-5':'key-count','dock-9':'launch-day',
  'archive-0':'lost-minute','archive-2':'fish-tin','archive-9':'three-whistles',
  'spoons-0':'cutlery','spoons-4':'wages','spoons-9':'inscription'
};

// Older saves have choices but no film log. Restore earned endings silently.
export function restoreFinales(s) {
  // The caller selects the mode only after decoding. Keep the same inert
  // history as a current save. availableFilms filters by the selected mode.
  const earned=tipped(s.careers).map(arc=>finale(s.careers,arc));
  if(s.voyage.complete.includes('cat'))earned.push('poppy');
  if(earned.length)s.film.reels=filmHistory([...s.film.reels,...earned]);
}

export function loadCareers(data) {
  const history={};
  for(const arc of arcs) {
    const saved=data?.history?.[arc.id];
    history[arc.id]=[];
    if(Array.isArray(saved)) for(const v of saved.slice(0,arc.jobs.length)) {
      if(v!==0 && v!==1) break;
      history[arc.id].push(v);
    }
  }
  const shiftsDone=shifts.map((_,i)=>count(data?.shifts?.[i]));
  const c={ history,shifts:shiftsDone,active:null,checks:count(data?.checks),income:count(data?.income),
    lastDay:count(data?.lastDay),calls:count(data?.calls) };
  const a=data?.active, job=roster.get(a?.id);
  if(!job || ![0,1,2].includes(a.stage) || (job.arc && history[job.arc].length!==job.index) ||
    (a.stage>0 && a.choice!==0 && a.choice!==1)) return c;
  c.active={ id:job.id, stage:a.stage, choice:a.stage ? a.choice : null, paused:a.paused===true };
  return c;
}

function available(s,job) {
  if(!job || (job.arc==='spoons' && s.rating!=='brutal')) return false;
  if(job.daily) return job===dailyCall(s);
  if(job.arc==='family' && (s.film?.chosen!=='care' || s.film.scene!=='free')) return false;
  if(job.arc) return s.careers.history[job.arc].length===job.index;
  return job.shift===band(s.hour) && job.id===worksite(s)[3][s.careers.shifts[job.shift]%2].id;
}
function running(s) {
  const a=s.careers?.active;
  if(!a || a.paused || occupied(s)) return null;
  const job=roster.get(a.id);
  return job && (!job.arc || available(s,job)) ? job : null;
}
function target(c,job) {
  const a=c.active;
  const site=a.stage===0 ? job.from : a.stage===1 ? job.routes[a.choice][1] : job.to;
  return sites.get(site);
}
function instruction(c,job) {
  const a=c.active;
  if(a.stage===0) return 'Mit '+job.who+' sprechen';
  if(a.stage===1) return job.routes[a.choice][2];
  return 'Bei '+job.who+' abrechnen';
}
function correctSide(c,job) {
  return (job.title.length+job.pay+countShifts(c)+c.checks)%2;
}
function weekly(c,job,choice) {
  let pay=job.pay+(choice===1 ? 15 : 0);
  if(job.shift!=null) pay+=Math.min(15,Math.floor(countShifts(c)/3)*5);
  if(job.arc) {
    const record=c.history[job.arc];
    if(record.length>=3 && conclusion(record)===choice) pay+=9;
  }
  for(const arc of tipped(c)) {
    const end=outcome(c,arc);
    if(arc.id==='dock') pay+=end ? (choice ? 16 : 0) : (job.shift!=null ? 18 : 0);
    if(arc.id==='archive' && end && job.shift!=null) pay+=12;
    if(arc.id==='spoons') pay+=end ? (choice ? 24 : 0) : (job.shift!=null ? 22 : 0);
  }
  return pay;
}
const bonus=c=>tipped(c).some(arc=>arc.id==='archive' && !outcome(c,arc)) ? 26 : 12;
const isInside=(s,p)=>!p.interior || s.interior===p.interior;
const near=(s,p)=>isInside(s,p) && (s.interior||null)===(p.interior||null) &&
  Math.hypot(s.x-p.x,s.z-p.z)<=(p.interior ? 2.7 : 3.6);

export function careerObjective(s) {
  const job=running(s);
  if(!job) return null;
  const a=s.careers.active, p=target(s.careers,job);
  const loc=isInside(s,p) ? p : p.entry;
  const text=instruction(s.careers,job);
  return {id:'career:'+job.id+':'+a.stage,kind:'courier',x:loc.x,z:loc.z,name:p.name,
    progress:(a.stage+1)+'/3',label:isInside(s,p) ? text : 'Reingehen · '+text,radius:3.6};
}

export function careerAction(s) {
  const job=running(s);
  if(s.inCar || s.onTrain || s.swimming || s.onRoof || s.climb || s.jumpAge || s.seat) return null;
  if(!job) {
    const shift=clockIn(s);
    if(!shift) return null;
    const p=foremen[shift.shift];
    return Math.hypot(p.x-s.x,p.z-s.z)<2.2 ? {id:'career:start:'+shift.id,label:worksite(s)[0],
      detail:shift.who+' · '+shift.title+' · $'+weekly(s.careers,shift,0),x:p.x,z:p.z} : null;
  }
  const c=s.careers, a=c.active, p=target(c,job);
  if(!near(s,p)) return null;
  const detail=a.stage===2 ? job.check[0] : job.who+' · '+job.title+
    (a.stage===0 && job.arc==='spoons' ? ' · Privat löst Fahndung aus' : '');
  const choice=i=>({ id:'career:step:'+job.id+':'+a.stage+':'+i, detail,
    label:a.stage===0 ? job.routes[i][0] : a.stage===1 ? instruction(c,job) :
      job.check[1+Number(i!==correctSide(c,job))],x:p.x,z:p.z });
  return a.stage===1 ? choice(0) : { ...choice(0),alternate:choice(1) };
}

function speak(s,job,text) {
  if(s.events.length>=12) s.events.shift();
  s.events.push({type:'subtitle',speaker:job.who,text});
}
function directions(job,choice) {
  return job.routes[choice][3];
}
function recall(job,choice) {
  return (job.arc==='spoons' && choice ? 'Blank hat Alarm ausgelöst. ' : '')+job.returnLine;
}
const receipt=(job,correct,text)=>(correct?'Mit Bonus. ':'Richtig wäre «'+job.check[1]+'». ')+text;

// Use exactly the text spoken by the simulation, with both branch outcomes.
// A cash amount varies with the player's record and is displayed separately.
export function* dutyRecordings() {
  for(const job of roster.values()){
    const arc=arcs.find(a=>a.id===job.arc);
    const endings=arc && job.index===arc.jobs.length-1 ? arc.ends : [job.closing];
    const lines=new Set([job.brief]);
    for(const choice of [0,1]){
      lines.add(directions(job,choice));
      lines.add(recall(job,choice));
      for(const text of endings)lines.add(receipt(job,!!choice,text));
    }
    yield {id:job.id,who:job.who,lines:[...lines]};
  }
}

export function doCareer(s,id) {
  if(typeof id!=='string' || !s.careers) return false;
  const c=s.careers, a=c.active;
  if(id.startsWith('career:start:')) {
    const job=roster.get(id.slice('career:start:'.length));
    if(a || !available(s,job) || occupied(s)) return false;
    c.active={id:job.id,stage:0,choice:null,paused:false};
    if(s.journal) s.journal.waypoint=null;
    speak(s,job,job.brief);
    return true;
  }
  if(!a) return false;
  if(id==='career:drop') { c.active=null; return true; }
  if(id==='career:pause' && !a.paused) { a.paused=true; return true; }
  if(id==='career:resume' && a.paused && !occupied(s)) {
    if(roster.get(a.id)?.arc==='spoons' && s.rating!=='brutal') return false;
    a.paused=false;
    if(s.journal) s.journal.waypoint=null;
    return true;
  }
  const action=careerAction(s);
  if(!action || (id!==action.id && id!==action.alternate?.id)) return false;
  const job=roster.get(a.id), choice=Number(id!==action.id);
  if(a.stage===0) {
    const clue=clues[a.id];
    if(clue&&!s.aiming&&!s.stars) {
      const who=job.who==='Mara'?'singer':'work-'+job.who;
      const actor=s.extraPeople?.find(p=>p.id===who&&p.visible!==false);
      if(actor&&Math.hypot(actor.x-s.x,actor.z-s.z)>.64)cut(s,clue,actor);
    }
    a.choice=choice;
    a.stage=1;
    speak(s,job,directions(job,choice));
  } else if(a.stage===1) {
    a.stage=2;
    if(job.arc==='spoons' && a.choice) raiseAlarm(s,1,24);
    speak(s,job,recall(job,a.choice));
  } else {
    const correct=choice===correctSide(c,job);
    const pay=weekly(c,job,a.choice)+(correct ? bonus(c) : 0);
    if(correct) c.checks++;
    if(job.arc) c.history[job.arc].push(a.choice);
    else if(job.daily) {
      c.calls=Math.min(999999,c.calls+1);
      c.lastDay=day(s);
    } else c.shifts[job.shift]=Math.min(999999,c.shifts[job.shift]+1);
    c.income=Math.min(999999,c.income+pay);
    s.money+=pay;
    c.active=null;
    const arc=arcs.find(a=>a.id===job.arc);
    const end=arc && c.history[job.arc].length===arc.jobs.length;
    if(end)storyInsert(s,finale(c,arc));
    speak(s,job,'+$'+pay+' · '+receipt(job,correct,end ? arc.ends[outcome(c,arc)] : job.closing));
  }
  return true;
}

// The person assigned at clock-in stays until handover, including overnight.
const cast={ Mara:9,Enno:4,Linh:7,Mette:11,Basil:5,Lio:3,Soraya:8,Ada:2,Ravi:6,Jutta:10 };
export function careerActors(s) {
  const job=running(s) ?? clockIn(s);
  if(!job || s.onTrain || s.careers.active?.stage===1 || job.who==='Mara') return [];
  const p=s.careers.active ? target(s.careers,job) : foremen[job.shift];
  if((p.interior||null)!==(s.interior||null) || Math.hypot(p.x-s.x,p.z-s.z)>70) return [];
  return [{ id:'work-'+job.who, name:job.who, role:job.title, storyActor:true, visible:true,
    x:p.x,z:p.z,homeX:p.x,homeZ:p.z,interior:p.interior||null, y:p.interior ? .04 : undefined,
    heading:Math.atan2(s.x-p.x,s.z-p.z),pose:'wave',variant:cast[job.who],kind:'person',adult:true,
    emotion:'happy',emotionAge:0,personality:'aufmerksam' }];
}

export function careerList(s) {
  const c=s.careers;
  const [familyJob,...others]=arcs.map(a=>a.jobs[c.history[a.id].length]);
  const shift=worksite(s)[3][c.shifts[band(s.hour)]%2];
  const choices=[familyJob,dailyCall(s),...others].filter(job=>available(s,job));
  return [shift,...choices].map(job=>({ id:job.id,title:job.title,who:job.who,arc:job.arc,daily:!!job.daily,
    place:sites.get(job.from).name,pay:weekly(c,job,0),brief:job.brief,action:'career:start:'+job.id }));
}

const dutyCovers={
  family:'record',dock:'coast',archive:'cinema',spoons:'spoons',
  'daily-rain':'umbrella','daily-cloud':'photo','daily-sun':'icecream','daily-night':'bear',
  'shift-0-0':'coffee','shift-0-1':'tool','shift-1-0':'plate','shift-1-1':'letter','shift-2-0':'train','shift-2-1':'cat'
};
const routeCovers={
  cafe:'coffee',cinema:'cinema',bank:'bank',garage:'tool',pizzeria:'food',restaurant:'plate',
  'rail-central':'train','rail-harbour':'train',station:'train',harbor:'coast',shipyard:'coast',
  'photo-promenade':'photo','photo-board':'photo',hospital:'rescue',night:'theft',museum:'inspect'
};
const coverFor=job=>dutyCovers[job.arc||job.id] || 'dispatch';
const routeCover=(job,i)=>routeCovers[job.routes[i][1]]||coverFor(job);

// Never infer a branch from a preview. Only the actual conversation chooses it.
export function dutyPath(s) {
  const job=running(s);
  if(!job)return null;
  const {stage,choice}=s.careers.active;
  return {ids:['talk',stage?routeCover(job,choice):'fork','till'],stage};
}

export function renderCareers(tools) {
  const {state:s,body,node,button,line,section,caption,changed,done,close,routeButton,panel,heading,picture,reveal}=tools;
  const c=s.careers, a=c.active;
  heading.textContent='Schichten';
  const current=worksite(s), shiftsDone=countShifts(c);
  const rank=shiftsDone>=9 ? 'Schichtleitung' : shiftsDone>=3 ? 'Stammcrew' : 'Aushilfe';
  const command=(id,label,exit=false)=>{
    if(!doCareer(s,id)) {
      if(id.startsWith('career:start:')) {
        panel('careers');
        changed('Der Dienstplan hat sich geändert.');
      }
      return;
    }
    if(exit) { close(); done?.(); }
    else { panel('careers'); changed(label); }
  };

  const top=node('div',null,'duty-stats');
  top.append(node('strong',rank),node('span',shiftsDone+(shiftsDone===1?' Dienst':' Dienste')),node('b','$'+c.income+' verdient'));
  body.append(top);
  if(!a&&occupied(s))body.append(caption('Schliesse zuerst den laufenden Auftrag ab.'));
  for(const item of a?[a]:careerList(s)){
    const job=roster.get(item.id), arc=arcs.find(x=>x.id===job.arc);
    const active=!!a, goal=active?careerObjective(s):null;
    const card=node(active?'article':'details',null,'duty-ticket');
    const header=node(active?'header':'summary',null,'duty-heading');
    const series=arc ? arc.title+' · '+(job.index+1)+'/'+arc.jobs.length :
      job.daily ? 'Tagesauftrag · Tag '+day(s) : shifts[job.shift][0];
    const pay=weekly(c,job,a?.choice??0);
    const title=node('span');
    title.append(node('small',series),node('strong',job.title));
    const amount=node('b',(a?.stage?'':'ab ')+'$'+pay);
    header.append(picture(coverFor(job)),title,amount);
    card.append(header);
    if(!active){
      card.name='duty';
      reveal(card,()=>tools.stopVoice?.());
    }
    const contact=node('div',null,'duty-current');
    const text=node('span');
    const label=goal?goal.label:active?(a.paused?'Schicht pausiert':'Gerade belegt'):'Mit '+job.who+' sprechen';
    text.append(node('strong',label),node('small',goal?.name||sites.get(job.from).name));
    const path=dutyPath(s);
    if(active&&path&&tools.fillPictures){
      const progress=node('span');
      tools.fillPictures(progress,path);
      title.append(progress);
    }
    contact.append(picture(path?.ids[path.stage]||'talk'),text);
    if(goal)contact.append(node('b',goal.progress));
    card.append(contact);
    if(!a?.stage){
      const paths=node('div',null,'duty-paths');
      for(const [i,[title,at,task]] of job.routes.entries()){
        const stop=node('div');
        const way=node('span');
        way.append(picture(routeCover(job,i)),node('b','$'+weekly(c,job,i)));
        stop.append(way,node('strong',title),node('small',sites.get(at).name));
        if(i&&job.arc==='spoons')stop.append(node('b','Fahndung','duty-risk'));
        stop.title=task;
        paths.append(stop);
      }
      card.append(node('small','Du entscheidest bei '+job.who,'duty-label'),paths);
    }else if(a.stage===2){
      const question=node('div',null,'duty-current');
      question.append(picture('talk'),node('strong',job.check[0]),node('b','+$'+bonus(c)));
      card.append(question);
    }else{
      const finish=node('div',null,'duty-current');
      finish.append(picture('till'),node('small','Danach · '+sites.get(job.to).name));
      card.append(finish);
    }
    const actions=node('div',null,'duty-actions');
    if(active){
      if(goal){
        const p=target(c,job), point={...goal,...(p.entry||{})};
        actions.append(p.interior && p.interior===s.interior ? button('Weiter',close,null,'gold') : routeButton(point,'Zur Route'));
      }else if(!a.paused)card.append(caption('Beende die andere Aufgabe, um hier weiterzumachen.'));
    }else{
      const take=button('Annehmen',()=>command(item.action,'',true),'ticket','gold');
      take.disabled=!!occupied(s);
      actions.append(take);
    }
    if(tools.prefs?.voice&&tools.listen){
      const text=a?.stage===2?recall(job,a.choice):a?.stage===1?directions(job,a.choice):job.brief;
      actions.append(tools.listen(text,job.who,a?.stage?'Weg hören':'Anhören'));
    }
    card.append(actions);
    const note=node('details',null,'duty-letter shift-info');
    note.append(node('summary','Nachricht von '+job.who),caption(job.brief));
    if(job.daily)note.append(caption('Der Tag der Abgabe zählt.'));
    if(!a?.stage) {
      for(const [i,route] of job.routes.entries())note.append(line((i?'Privat':'Gemeinschaft')+' · '+route[0],route[2]+' · '+sites.get(route[1]).name));
    }else note.append(caption(job.routes[a.choice][0]+' · $'+pay+' sicher · $'+bonus(c)+' für die richtige Antwort.'));
    if(arc){
      const history=c.history[arc.id], privateCount=history.reduce((n,i)=>n+i,0);
      note.append(caption('Gemeinschaft '+(history.length-privateCount)+' · Privat '+privateCount+
        (history.length>=3 ? ' · $9 Treuebonus auf '+(outcome(c,arc)?'Privat':'Gemeinschaft') : '')));
    }
    reveal(note);
    card.append(note);
    if(active){
      const row=node('div',null,'duty-actions duty-options');
      const resume=button(a.paused?'Fortsetzen':'Pausieren',()=>command(a.paused?'career:resume':'career:pause',
        a.paused?'Fortgesetzt':'Pausiert'));
      resume.disabled=a.paused && (occupied(s) || job.arc==='spoons' && s.rating!=='brutal');
      row.append(resume,button('Abbrechen',()=>command('career:drop','Auftrag beendet. Frühere Kapitel bleiben erhalten.')));
      card.append(row);
    }
    body.append(card);
  }
  if(c.lastDay===day(s)) body.append(line('Tagesauftrag ✓ · '+c.calls+' geschafft','Ab Mitternacht gibt es einen neuen Anruf.'));
  const plan=node('details',null,'duty-letter shift-info');
  plan.append(node('summary','Dienstplan · '+current[0]),caption(current[0]+' mit '+current[1]+' · '+c.checks+' richtige Antworten'));
  for(const [i,[name,who,site]] of shifts.entries())plan.append(line(name+' · '+['06–14 Uhr','14–22 Uhr','22–06 Uhr'][i],
    who+' · '+sites.get(site).name+' · '+c.shifts[i]+' Dienste'));
  plan.append(caption('Nach je drei Diensten steigt dein Schichtlohn um $5, bis zu $15 extra. Dein Kontakt bleibt bis zum Abschluss da.'));
  plan.append(caption('Die erste Route hilft der Gemeinschaft. Die zweite ist privat und bringt $15 mehr. Die Mehrheit deiner Entscheidungen bestimmt das Ende. Bei Gleichstand gewinnt die Gemeinschaft.'));
  reveal(plan);
  body.append(plan);
  const completed=tipped(c);
  if(completed.length){
    const history=node('details',null,'duty-letter shift-info');
    history.append(node('summary','Abgeschlossene Reihen · '+completed.length));
    for(const arc of completed)history.append(line(arc.title+' ✓',arc.ends[outcome(c,arc)]));
    reveal(history);
    body.append(history);
  }
}
