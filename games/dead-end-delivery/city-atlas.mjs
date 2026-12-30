import { BLOCK, districtFor, districtNames, SCHOOL_ID } from './map.mjs';
import { applyVehicleHit } from './fleet.mjs';

// Branch coordinates are fixed, so saves and waypoints survive streaming and
// the same parcel reaches the same shop even after a browser restart.
const trades=[
  ["board","skate","beat","Brettsport","Landung treffen","Anrollen,Absprung,Drehung,Aufsetzen","Skatepark am See","Miniramp am Stadtgarten",[[162,372],[-33,-9]],"Kugellager"],
  ["strings","violin","echo","Strassenmusik","Geigenmotiv nachspielen","Do,Mi,Sol,La","Geigenbogen am Kai","Streicherinsel",[[-30,15],[51,129]],"Notenmappe"],
  ["busk","guitar","beat","Strassenmusik","Gitarrensolo begleiten","Bass,Akkord,Pause,Refrain","Strassenbühne Kanal 7","Bühne Strandgut",[[-81,12],[-231,372]],"Ersatzsaite"],
  ["help","serve","order","Nachbarschaft","Suppe austeilen","Schale nehmen,Suppe schöpfen,Brot dazu,Ausgeben","Suppenküche Lichtblick","Wärmestube Hoffnungsweg",[[9,-48],[-93,72]],"Suppentopf"],
  ["parcel","deliver","sort","Paketshop","Sendungen sortieren","Genf 1200,Bern 3000,Basel 4000,Zürich 8000","Paketshop Roter Blitz","Briefdeck West",[[-51,72],[-150,-69]],"Expresspaket"],
  ["baker","cook","order","Bäckerei","Brezeln backen","Teig kneten,Schlingen formen,Salz streuen,Backen","Bäckerei Frühschicht","Gipfelstube",[[78,-9],[-18,129]],"Brotkorb"],
  ["cocoa","serve","mix","Kaffeebar","Kakao mischen","Milch,Kakao,Schaum,Zimt","Kakaobar Sieben","Tasse mit Aussicht",[[69,-288],[171,189]],"Kakaodose"],
  ["depot","repair","switch","Werkstatt","Velolicht verkabeln","Dynamo,Lampe,Rücklicht,Schalter","Veloklinik Speiche","Schrauberei Nordwind",[[-30,-249],[-171,72]],"Dynamo"],
  ["vinyl","dance","echo","Plattenladen","Samples abmischen","Kick,Clap,Bass,Synth","Plattenladen 45","Klangarchiv Hafen",[[351,27],[-51,-348]],"Testpressung"],
  ["drums","drum","echo","Live-Musik","Trommelrunde spielen","Boom,Tscha,Tik,Dong","Taktinsel","Fassorchester",[[249,372],[-87,-369]],"Trommelstöcke"],
  ["film","camera","order","Fotolabor","Bilder entwickeln","Film einlegen,Belichten,Entwickeln,Trocknen","Fotolabor Prisma","Dunkelkammer Rotlicht",[[69,372],[-74,-108]],"Fotostreifen"],
  ["crates","lift","balance","Umschlagplatz","Fracht ausbalancieren","Kiste,Sack,Koffer,Tonne","Zollfreilager 8","Frachtband Süd",[[-111,-348],[159,-408]],"Frachtbrief"],
  ["tea","sip","mix","Teehaus","Eistee zubereiten","Tee,Eis,Zitrone,Minze","Teehaus Abendrot","Minzgarten",[[90,252],[189,372]],"Bergtee"],
  ["kite","wind","beat","Windstation","Drachen steigen lassen","Anlaufen,Freigeben,Wind fangen,Aufrollen","Drachenfeld Süd","Falkenhöhe",[[162,-348],[-111,342]],"Windfahne"],
  ["orchid","plant","order","Gärtnerei","Orchideen umtopfen","Topf wählen,Substrat füllen,Wurzeln setzen,Angiessen","Orchideengarten Rosa","Gewächshaus Frühling",[[-78,-249],[9,252]],"Setzling"],
  ["shoes","tinker","order","Schuhmacherei","Sneaker restaurieren","Sohle lösen,Reinigen,Kleben,Polieren","Sneakerbar Doppelnaht","Schuhmacher Leo",[[402,-129],[309,102]],"Ersatzsohle"],
  ["basket","hoop","beat","Basketball","Freiwürfe versenken","Füsse setzen,Fokussieren,Heben,Werfen","Hofkorb 24","Freiplatz Komet",[[30,-69],[-51,-228]],"Basketball"],
  ["poetry","read","pair","Lesebühne","Reimduell austragen","Nacht~Macht,Haus~Maus,Stein~Schein,Geld~Held","Lesebühne Silbe","Poesietreppe",[[-51,252],[408,372]],"Gedichtband"],
  ["windmill","repair","switch","Energie","Windräder koppeln","Rotor,Speicher,Turm,Netz","Windpark Wende","Strominsel",[[-201,-48],[132,309]],"Energiezähler"],
  ["ice","serve","mix","Eisdiele","Eisbecher bauen","Vanille,Erdbeere,Schoko,Rahm","Eisdiele Polarbär","Glacé am See",[[171,-213],[219,372]],"Kühltasche"],
  ["cat","wave","echo","Tierheim","Katzen anlocken","Psst,Miau,Schnurr,Klick","Katzenstation Samtpfote","Katerhaus Fips",[[-18,-111],[231,249]],"Futtersack"],
  ["fabric","tinker","pair","Atelier","Stoffe zuordnen","Schal~Wolle,Regenjacke~Nylon,T-Shirt~Baumwolle,Fliege~Seide","Nähatelier Klara","Textilatelier Blau",[[282,-129],[-225,-288]],"Stoffballen"],
  ["surf","skate","balance","Surfschule","Auf dem Board balancieren","Linker Fuss,Rechter Fuss,Blick,Arme","Surfschule Schaum","Wellenbrecher",[[-204,411],[-264,-69]],"Schwimmweste"],
  ["juggle","juggle","echo","Varieté","Jonglierfolge halten","Rot,Blau,Grün,Gold","Gauklerplatz","Zirkus Abendstern",[[-21,372],[24,-228]],"Jonglierbälle"],
  ["salsa","dance","echo","Tanzschule","Salsa-Schritte lernen","Vor,Rechts,Links,Zurück","Tanzstudio Acht","Hafensalsa",[[291,-111],[-228,189]],"Tanzschuhe"],
  ["chalk","chalk","sort","Lernwerkstatt","Zahlen ordnen","6,14,27,39","Rechenbank","Zahlenhof",[[189,98],[210,-189]],"Kreide"],
  ["wood","tinker","order","Schreinerei","Regal zusammenbauen","Messen,Sägen,Schleifen,Montieren","Holzwerk 12","Schreinerei Astloch",[[-129,132],[-111,282]],"Werkzeugrolle"],
  ["bogey","survey","beat","Minigolf","Ball einlochen","Lesen,Zielen,Ausholen,Putten","Minigolf Seewind","Dachterrassen-Golf",[[279,372],[-171,372]],"Golfschläger"],
  ["arc","paint","mix","Farbenladen","Farbauftrag erfüllen","Rot,Gelb,Blau,Weiss","Farbwerk Fuchsia","Pigmentküche",[[327,-288],[-171,-138]],"Farbeimer"],
  ["dock","wind","order","Bootswerft","Segel setzen","Leine lösen,Segel ausrollen,Spannen,Ausrichten","Bootswerft Möwe","Segelclub Nordlicht",[[-150,-408],[-231,-168]],"Segeltuch"],
  ["run","stretch","beat","Lauftreff","Sprintstart üben","Strecken,Aufstellen,Warten,Start","Sprintclub 100","Treppenlauf Hangkante",[[-93,-48],[-78,129]],"Startnummern"],
  ["pot","tinker","balance","Keramik","Ton zentrieren","Ton,Wasser,Druck,Tempo","Töpferei Lehm","Keramikstudio Türkis",[[291,129],[336,-69]],"Tonblock"],
  ["garden","sweep","sort","Umweltdienst","Müll nach Gewicht sortieren","Dose 20 g,Flasche 300 g,Schrott 900 g,Reifen 8000 g","Recyclinghof Süd","Sammelinsel Blaumeise",[[339,-348],[-9,-153]],"Mehrwegkiste"],
  ["cards","collect","pair","Sammlerladen","Spielkarten tauschen","König~Krone,Ass~Eins,Bube~Page,Dame~Diadem","Kartenclub Ass","Tauschbörse Zwei",[[278,51],[42,69]],"Kartensatz"],
  ["flower","plant","mix","Blumenmarkt","Strauss binden","Rose,Lilie,Tulpe,Farn","Blumenstand Flora","Knospenmarkt",[[27,-288],[210,12]],"Blumenbund"],
  ["bell","tinker","switch","Uhrenstube","Glockenspiel stimmen","Stunde,Viertel,Halbe,Melodie","Uhrenstube Pendel","Glockenwerk",[[273,252],[9,372]],"Taschenuhr"],
  ["air","salute","echo","Rollfeld","Flieger einweisen","Links,Rechts,Gerade,Stopp","Einweisung Südtor","Pilotenschule Westwind",[[99,-408],[279,-408]],"Bordkarte"],
  ["baggage","collect","pair","Reisebüro","Koffer zuordnen","Regenmantel~London,Sombrero~Mexiko,Kimono~Japan,Alphorn~Schweiz","Gepäckhalle 9","Reisebüro Horizont",[[339,-408],[270,-228]],"Rollkoffer"],
  ["ranch","wave","order","Hofladen","Obst pressen","Verlesen,Waschen,Pressen,Abfüllen","Mosterei Apfelstern","Birnengut",[[-72,189],[270,111]],"Mostflaschen"],
  ["chess","nod","pair","Denksport","Schachfiguren erkennen","Bauer~Vorwärts,Turm~Gerade,Läufer~Diagonal,Springer~L-Form","Schachplatz Silber","Matt in zwei",[[93,111],[-12,312]],"Schachbrett"],
  ["lifering","resuscitate","beat","Wasserwacht","Rettungsring werfen","Peilen,Schwingen,Loslassen,Einholen","Rettungswache Boje 4","Badeplatz Südkurve",[[-171,-288],[129,372]],"Rettungsring"],
  ["night","survey","switch","Lichttechnik","Platzbeleuchtung starten","Bühne,Steg,Baum,Tor","Lichthof","Laternenplatz",[[129,-108],[309,162]],"Leuchtmittel"],
  ["wine","collect","sort","Hofladen","Kisten nach Jahr sortieren","1985,1996,2005,2024","Traubengasse","Fruchthof Emil",[[96,312],[-249,9]],"Trauben"],
  ["drone","survey","echo","Modellbau","Drohnenkurs fliegen","Hoch,Links,Rechts,Tief","Modellflugwiese","Drohnenlabor",[[39,-348],[150,171]],"Rotorblätter"],
  ["soups","cook","mix","Imbiss","Nudelsuppe kochen","Brühe,Nudeln,Tofu,Chili","Suppenstand Umi","Nudelbar Acht",[[216,-162],[-171,-348]],"Vorratsbox"],
  ["graff","paint","echo","Freie Wand","Wandbild sprühen","Türkis,Magenta,Orange,Violett","Sprayerwand Nord","Farbtunnel",[[-171,252],[9,-138]],"Schablonen"],
  ["cards2","handover","sort","Auktionshaus","Gebote einordnen","CHF 9,CHF 42,CHF 125,CHF 280","Auktion Goldrand","Hafentrödel",[[309,372],[-138,-9]],"Loskatalog"],
  ["bread","serve","pair","Marktstand","Bestellungen merken","Mia~Baguette,Sam~Zopf,Noé~Weggli,Ada~Gipfeli","Pausenkiosk","Brotbar Ost",[[129,72],[129,-288]],"Brötchentüte"],
  ["barber","tinker","order","Barbier","Haare schneiden","Waschen,Kämmen,Schneiden,Föhnen","Barbier Ondé","Salon Pony",[[90,-69],[-9,90]],"Föhn"],
  ["sketch","paint","order","Kunstschule","Porträt zeichnen","Umriss,Augen,Schatten,Signatur","Porträthof","Künstlerkolonie",[[111,129],[-81,372]],"Skizzenbuch"],
  ["fishing","fishing","beat","Angeln","Fang einholen","Auswerfen,Warten,Anhieb,Einholen","Angelsteg Geduld","Fischerhütte Blau",[[-129,30],[-228,-228]],"Köderkasten"],
  ["brass","cheer","echo","Blaskapelle","Fanfare proben","C,E,G,H","Blech am Berg","Festwiese Fanfare",[[141,252],[-90,111]],"Mundstück"],
  ["keys","repair","switch","Reparaturcafé","Spielautomat reparieren","Bild,Ton,Münze,Hebel","Automatenklinik","Reparaturcafé Funke",[[78,51],[-210,-108]],"Platine"],
  ["cloud","survey","pair","Wetterstation","Wettercodes lesen","Regen~Tropfen,Nebel~Sicht,Hagel~Eis,Gewitter~Blitz","Wolkenfenster","Wetterstation Piste",[[30,231],[189,-348]],"Barometer"],
  ["laundry","sweep","order","Waschsalon","Hemden reinigen","Sortieren,Waschen,Trocknen,Bügeln","Waschsalon Wirbel","Dampf und Seife",[[189,72],[-210,51]],"Wäschekorb"],
  ["ferry","salute","sort","Fahrpläne","Abfahrten ordnen","06.10,07.25,08.40,09.55","Fährbüro Welle","Startzeiten West",[[-33,-408],[249,-348]],"Fahrplan"],
  ["clock","box","beat","Boxclub","Pratzen treffen","Jab,Deckung,Haken,Zurück","Boxring Hammer","Sporthalle Reflex",[[-171,219],[207,-288]],"Boxhandschuhe"],
  ["cam","camera","pair","Stadtreporter","Schlagzeilen zuordnen","Konzert~Kultur,Derby~Sport,Sturm~Wetter,Umleitung~Verkehr","Reportertreff Blitz","Redaktion am Hang",[[51,30],[96,192]],"Presseausweis"],
  ["bread2","deliver","balance","Markthalle","Marktwaage einstellen","Kartoffel,Kürbis,Apfel,Birne","Gemüsestand Ernte","Marktwaage 3",[[330,-129],[-111,-108]],"Erntesack"],
  ["antenna","repair","switch","Radio","Antenne ausrichten","West,Kai,Süd,Ost","Radioturm Welle","Radio Kranich",[[231,309],[84,-171]],"Mikrofon"]
];
const relics=[
  ["Die letzte Olive","Auf der goldenen Pizza fehlt genau ein Stück. Auf der Rechnung steht «Für Mama».",42,-408],
  ["Linie Null","Dein Fahrschein gilt bis gestern. Auf der Rückseite winkt ein winziger Busfahrer.",90,12],
  ["Die 25. Stunde","Beim Aufziehen läuft diese Uhr rückwärts. Am Bahnhof hat das noch keiner gemerkt.",309,-258],
  ["Möwe Nummer acht","Ein Kassenbon über sieben Pommes. Die achte hat der Vogel anscheinend bezahlt.",189,-228],
  ["Kiras Kaffeefleck","Der Fleck auf der Serviette zeichnet die ganze Insel nach. Auch die Höhlen.",-111,12],
  ["Ferienvertretung","Ein Zettel am Briefkasten. «Bin kurz am Meer. Die Post kennt den Weg.»",90,231],
  ["Goldene Speiche","Am Ventil dieses Fahrrads steckt ein Schlüssel für eine Tür unter Wasser.",162,-111],
  ["Katzenvertrag","Die Unterschrift ist eine Pfote. Ab heute gehört diesem Kater die halbe Strasse.",-51,132],
  ["Kleine Nachtmusik","Ein Tonband mit drei Takten. Der Rest ist der schnarchende Tonmeister.",129,-348],
  ["Schichtwechsel","Ein Arbeitshelm enthält einen zweiten, noch kleineren Helm.",249,-408],
  ["Das rote Zimmer","Auf einem Polaroid stehst du genau hier. Die Kamera ist noch eingepackt.",78,-129],
  ["Paket für niemanden","Die Adresse lautet «An die erste Person, die dieses Paket öffnet». Glückwunsch.",102,-288],
  ["Teeblätter","In der Tasse schwimmt ein winziges Schiff. Es legt bei jedem Umrühren neu ab.",69,132],
  ["Flugpost","Ein Papierflieger mit Bodenpersonal. Zwei Ameisen halten leuchtende Stäbe.",309,72],
  ["Unkraut vergeht","An einer einzelnen Blume hängt das Schild «Hier wächst morgen ein Wald».",-30,-288],
  ["Schuh links","Ein linker Stiefel. Die Sohle trägt den Stempel der Schatzsucher von Westkai.",-18,-231],
  ["Ewige Nachspielzeit","Auf der Anzeigetafel steht seit Jahren 99 zu 99. Der Ball steckt im Mond.",156,-168],
  ["Alvas Randnotiz","Im Buch steht «Die beste Abkürzung ist die, die du morgen noch kennst».",249,-108],
  ["Stille Post","Das Telefon klingelt einmal. Als du abhebst, hörst du eine Bandprobe von 1988.",39,372],
  ["Kaltes Geschäft","Ein Eis am Stiel, das in der Sonne einen Schneemann wirft.",-231,12],
  ["Samtpfotes Tresor","In der Blechkiste liegt ein völlig unbewachter roter Wollfaden.",138,51],
  ["Unsichtbarer Mantel","Ein Kleiderbügel, ein Preisschild und ein entschuldigender Brief der Schneiderin.",-171,-108],
  ["Sand im Getriebe","Die Muschel auf dem Asphalt rauscht wie ein Motorboot im Leerlauf.",-171,-381],
  ["Hut ab","Im schwarzen Zylinder sitzt ein Hase. In seinem Zylinder sitzt ein Zauberer.",249,279],
  ["Tanzverbot","Fussspuren führen in einem perfekten Walzer um das Verbotsschild.",129,222],
  ["Die Lösung ist sieben","Im Matheheft steht die Lösung. Unter der Frage klebt ein Kaugummi.",36,249],
  ["Baumhaus","Im Holzklotz ist eine Einrichtung aus 26 Streichhölzern geschnitzt.",12,-111],
  ["Loch neunzehn","Hier endete der weiteste Schlag der Insel. Die Golferin sucht noch immer.",-264,51],
  ["Die achte Farbe","Im Dunkeln leuchtet diese Farbprobe. Der Deckel trägt Sonnenbrille.",30,-189],
  ["Land in Sicht","Eine Flaschenpost aus der nächsten Pfütze. Die Überfahrt dauerte sechs Tage.",129,-18],
  ["Zielfoto","Der schnellste Läufer im Bild ist ein Dackel auf dem Weg zur Metzgerei.",291,-210],
  ["Schiefer Turm","Eine Vase mit dem stolzen Aufdruck «Absicht». Sie steht trotzdem.",309,12],
  ["Saubere Sache","Der winzige Besen hat eine eigene Garage mit Rolltor und Hausnummer.",189,42],
  ["Karte ohne Rand","Auf der Rückseite ist noch eine Insel zu sehen. Auf deren Rückseite wieder eine.",48,-48],
  ["Sonnenblume","Die Blüte zeigt immer zur Pizzeria. Sehr vernünftig.",-171,132],
  ["Stundenlohn","Ein Wecker, der seine Schlummertaste selbst drückt. Er wirkt ausgeschlafen.",-249,-48],
  ["Sitzplatz 1A","Dieses Flugticket wurde für einen Koffer gelöst. Sein Besitzer reiste als Gepäck.",-204,111],
  ["Fundbüro","Ein Schild mit der Aufschrift «Fundbüro vermisst. Bitte hier abgeben».",189,132],
  ["Fallobst","Unter dem Baum liegt ein angebissener Apfel aus purem Gold. Zahnabdruck inklusive.",-51,-108],
  ["Patt","Die beiden Könige sind zum Mittagessen gegangen. Die Bauern spielen weiter.",369,-141],
  ["Luftmatrose","Ein Rettungsring für eine Gummiente. Innen steht eine Telefonnummer mit Vorwahl See.",267,12],
  ["Die letzte Laterne","Eine Glühbirne in der Schachtel wirft einen Schatten in Form eines Mondes.",171,-291],
  ["Flaschengeist","Auf dem Korken steht «Drei Wünsche frei». Alle drei sind schon angekreuzt.",111,270],
  ["Wolkenpost","Eine kleine Drohne hat ein Foto vom Inneren einer Wolke gemacht. Es ist weiss.",-111,372],
  ["Scharf genug","Die Chilischote hat ein eigenes Glas Wasser mitgebracht.",276,192],
  ["Galerie im Kleinformat","Hinter einem losen Stein steckt ein Museum für bemalte Kiesel.",411,-231],
  ["Höchstgebot","Du hast soeben für null Dollar ein leeres Auktionshaus ersteigert.",30,48],
  ["Das letzte Gipfeli","Eine Krümelspur führt einmal im Kreis zurück zu deiner Tasche.",-51,45],
  ["Spiegelbild","Der kleine Taschenspiegel zwinkert eine halbe Sekunde zu spät.",351,-228],
  ["Abspann","Im Gästebuch steht dein Name unter «Orte gefunden, die niemand suchen sollte».",390,12]
];
const roadwork=[[-153,63.5],[207,-296.5],[326,363.5],[145,123.5],[30,-56.5],[94,243.5],[331,63.5],[18,363.5],[-214,-176.5],[-95,243.5],[265,-116.5],[30,63.5],[390,-296.5],[214,3.5]];
const names=['Sima','Leonie','Liam','Manu','Soraya','Rahel','Uma','Levi','Ricardo','Anja','Yu','Paul','Kaito','Loïc','Ela','Oskar','Neil','Kaja','Daria','Tom','Nuno','Aylin','Noa','Brett','Iva','Fran','Mara','Tilo','Hanna','Piet','Milan','Ria','Elias','Valentin','Fiona','Olivia','Renato','Eva','Jaro','Ida'];
const indexByBlock=new Map(),lookup=new Map();
const cell=n=>Math.floor(n/BLOCK);
const key=(x,z)=>x*64+z;
function index(p){
  p.district=districtNames[districtFor(cell(p.x),cell(p.z))];
  const k=key(cell(p.x),cell(p.z));
  if(!indexByBlock.has(k))indexByBlock.set(k,[]);
  indexByBlock.get(k).push(p);
  lookup.set(p.id,p);
  return p;
}
export const workshops=trades.flatMap(([type,pose,mode,category,verb,elements,a,b,coords,parcel],n)=>
  coords.map(([x,z],side)=>{
    const rank=n*2+side;
    const name=side?b:a;
    return index({x,z:z-1.68,siteZ:z,id:'place-'+type+'-'+side,rank,side,name,category,verb,parcel,type,pose,mode,
      host:names[rank%names.length]+' '+['M.','L.','S.'][Math.floor(rank/names.length)],
      alias:[category,verb,parcel,'Stand Quartier Auftrag'].join(' '),kind:'workshop',steps:elements.split(',')});
  })
);
export const finds=relics.map(([name,note,x,z],i)=>index({x,z,id:'secret-'+i,name,note,kind:'relic',rank:i}));
export const repairs=roadwork.map(([x,z],i)=>index({x,z,id:'surface-'+i,name:'Schlagloch · '+['Bogen','Ring','Höhe','Kurve','Allee','Brücke','Südtor','Lichtung','Spange','Ufer','Park','Kreisel','Bucht','Alte Post'][i],
  alias:'Strasse reparieren Baustelle Asphalt Werkhof',pose:'repair',kind:'repair',mode:'order',rank:i,verb:'Schlagloch flicken',
  steps:['Absperren','Säubern','Auffüllen','Verdichten']}));
const teacher={id:'class',x:0,z:3.18,name:'Unterricht bei Frau Aebi',kind:'school',pose:'chalk',verb:'Lektion beginnen'};
export const venueById=id=>id==='class'?teacher:lookup.get(id);
const empty=[];
export const venuesInBlock=(cx,cz)=>indexByBlock.get(key(cx,cz))||empty;
// Public route ends in the kerbside bay, four metres from the dispensers.
export const pumps=[
  [-45,52,-1,'Stadtgarten'],[86,-112,1,'Marktgasse'],[-173,-68,-1,'Westkai'],
  [55,232,-1,'Nordhang'],[-104,352,-1,'Lichtspielhaus'],[282,352,-1,'Seepark'],
  [148,-352,1,'Flugfeld'],[-125,-308,-1,'Frachthof'],[328,8,1,'Ostring'],[-174,-188,-1,'Werften']
].map(([x,base,side,title],n)=>({id:'fuel-'+n,kind:'fuel',name:'Tankstelle · '+title,
  alias:'Treibstoff Benzin Diesel tanken Zapfsäule Pannenhilfe',x,z:base-side*4,base,side,n}));
const pumpBlocks=new Map(pumps.map(p=>[key(cell(p.x),cell(p.base)),p]));
export const pumpByBlock=(cx,cz)=>pumpBlocks.get(key(cx,cz));
export function pumpAt(vehicle) {
  if(!vehicle)return null;
  const pump=pumpByBlock(cell(vehicle.x),cell(vehicle.z));
  return pump&&Math.hypot(pump.x-vehicle.x,pump.z-vehicle.z)<=4.25?pump:null;
}

export function loadAtlas(raw){
  const safe=(array,from)=>Array.isArray(array)?from.filter(p=>array.includes(p.id)).map(p=>p.id):[];
  const validDay=n=>Number.isInteger(n)&&n>=0&&n<=999999;
  const daily={};
  for(const [id,n] of Object.entries(raw?.daily||{})){
    if(validDay(n)&&(lookup.has(id)||['Mathematik','Deutsch','Naturkunde','Geografie','tricks-0','tricks-1'].includes(id)))daily[id]=n;
  }
  return {found:safe(raw?.found,finds),routes:safe(raw?.routes,workshops),daily,
    parcel:lookup.get(raw?.parcel)?.kind==='workshop'?raw.parcel:null,
    completed:validDay(raw?.completed)?raw.completed:0,lessons:validDay(raw?.lessons)?raw.lessons:0};
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const allowed=s=>!!s.atlas&&!s.jail&&!s.arrest&&!s.defeat&&!s.onRoof&&!s.onTrain&&!s.busRide&&!s.climb&&!s.seat&&
  !s.swimming&&!s.altitude&&['free','shift'].includes(s.film?.scene);
export function packageGoal(s){
  const from=lookup.get(s.atlas?.parcel);
  if(!from||!allowed(s))return null;
  const dest=workshops[from.rank^1];
  return {id:dest.id,x:dest.x,z:dest.z,name:dest.name,label:from.parcel+' abliefern',progress:'2/2'};
}
export function nearVenue(s){
  if(!allowed(s)||s.inCar||s.aiming||s.jumpAge)return null;
  if(s.interior)return s.interior===SCHOOL_ID&&gap(s,teacher)<3.75?teacher:null;
  const rows=venuesInBlock(cell(s.x),cell(s.z));
  for(const p of rows){
    if(p.kind==='relic'&&s.atlas.found.includes(p.id))continue;
    if(p.kind==='repair'&&s.atlas.daily[p.id]===s.day)continue;
    if(gap(s,p)<(p.kind==='repair'?2.95:p.kind==='workshop'?2.42:1.86))return p;
  }
  return null;
}
export function atlasAction(s){
  const p=nearVenue(s);
  if(!p)return null;
  const label=p.kind==='relic'?'Fund untersuchen':packageGoal(s)?.id===p.id?'Paket abliefern':p.kind==='workshop'?p.category:p.verb;
  return {id:'atlas:'+p.id,x:p.x,z:p.z,label,detail:p.kind==='relic'?'Etwas glitzert …':p.name};
}
export function atlasFits(x,z,r,clearance){
  if(clearance>3.1)return true;
  const pump=pumpByBlock(cell(x),cell(z));
  if(pump&&Math.abs(x-pump.x)<1.64+r&&Math.abs(z-pump.base)<.55+r)return false;
  for(const p of venuesInBlock(cell(x),cell(z))){
    if(p.kind!=='workshop')continue;
    const dx=Math.max(0,Math.abs(x-p.x)-1.47),dz=Math.max(0,Math.abs(z-p.siteZ)-.68);
    if(dx*dx+dz*dz<r*r)return false;
    if(p.type==='board' && clearance<=2.15) {
      // Two quarter-pipes, leaving the two approaches to the rail clear.
      const side=Math.max(0,Math.abs(Math.abs(x-p.x)-4.5)-1.4);
      const depth=Math.max(0,Math.abs(z-p.siteZ-.55)-1.2);
      if(side*side+depth*depth<r*r)return false;
    }
  }
  return true;
}
const countLandmarks=s=>s.atlas.found.length;
function reward(s,amount,pose,who,text){
  s.money+=amount;
  s.gesture={pose,at:s.time,duration:2.65};
  s.events.push({type:'subtitle',speaker:who,text});
}
export function parcelPay(from){
  return 16+Math.round(gap(from,workshops[from.rank^1])*.125);
}
export function carryParcel(s,p){
  if(!p||nearVenue(s)!==p||s.atlas.parcel||p.kind!=='workshop'||s.stars||s.atlas.routes.includes(p.id))return false;
  s.atlas.parcel=p.id;
  const dest=packageGoal(s);
  s.journal.waypoint={...dest};
  reward(s,0,'collect',p.host,'Bring das Paket zu «'+dest.name+'». Auf dem Weg darfst du gern den Bus nehmen.');
  return true;
}
export function visitVenue(s,id){
  const p=nearVenue(s);
  if(!p||p.id!==id)return false;
  if(p.kind==='relic'){
    s.atlas.found.push(p.id);
    s.atlasRevision=(s.atlasRevision||0)+1;
    const n=countLandmarks(s),bonus=n%10===0?50:5;
    reward(s,bonus,n%10?'collect':'cheer',p.name+' · '+n+'/50',p.note);
  } else if(p.id===packageGoal(s)?.id){
    const from=lookup.get(s.atlas.parcel);
    s.atlas.routes.push(from.id);
    s.atlas.parcel=null;
    if(s.journal.waypoint?.id===p.id)s.journal.waypoint=null;
    reward(s,parcelPay(from),'handover',p.host,'Endlich da! Ich habe auf das Paket von '+from.host+' gewartet.');
  } else {
    s.atlasId=p.id;
    s.openPanel='workshop';
  }
  return true;
}
export function completeVenue(s,p,subject=''){
  if(!p||nearVenue(s)!==p||p.kind==='relic')return false;
  const key=p.kind==='school'?subject:p.id;
  if(p.kind==='school'&&!Object.hasOwn(subjects,subject))return false;
  const first=s.atlas.daily[key]!==s.day;
  const bonus=first?(subject?32:p.kind==='repair'?36:15+p.rank%7*3):0;
  if(subject&&first)s.atlas.lessons++;
  s.atlas.daily[key]=s.day;
  if(first)s.atlas.completed++;
  if(first&&['baker','tea','ice','soups','cocoa','help','ranch','bread'].includes(p.type)){
    s.life.food=Math.min(100,s.life.food+20);s.life.drink=Math.min(100,s.life.drink+14);
  }
  if(first&&p.kind==='repair')s.atlasRevision=(s.atlasRevision||0)+1;
  const line=!first?'Zum Üben kannst du heute wiederkommen. Morgen gibt es wieder Lohn.':
    subject?'Gut gelöst! Nimm das Stipendium für '+subject+' mit.':p.kind==='repair'?'Die Fahrbahn ist wieder frei. Danke für die schnelle Hilfe.':
      ['Das hat gesessen. Morgen ist wieder eine Schicht frei.','Gute Arbeit! Lohn ist unterwegs.','Wenn du wieder in der Gegend bist, komm vorbei.'][p.rank%3];
  reward(s,bonus,p.pose,p.host||(subject?'Frau Aebi':'Werkhof'),line);
  return true;
}
export function advanceStreet(s){
  const trick=s.skateSession;
  if(trick){
    const spot=lookup.get(trick.id);
    if(!allowed(s)||s.interior||s.stars||s.inCar||s.aiming||s.knockedAt!=null||gap(s,spot)>9||s.time>trick.until){
      s.skateSession=null;
      s.events.push({type:'notification',text:'Skaterunde beendet · Noch eine Runde an der Rampe?'});
    }
  }
  if(!s.inCar||s.altitude>0||s.time<(s.nextBump||0)||Math.abs(s.speed)<5)return;
  for(const p of venuesInBlock(cell(s.x),cell(s.z))){
    if(p.kind==='repair'&&gap(p,s)<1.48&&s.atlas.daily[p.id]!==s.day){
      s.speed*=.75;
      s.nextBump=s.time+4;
      applyVehicleHit(s,s.parked,2,p);
      s.events.push({type:'notification',text:'Schlagloch · Steig aus, um die Strasse zu flicken.'});
      break;
    }
  }
}

export function startSkate(s,p) {
  if(s.stars||p?.type!=='board'||nearVenue(s)!==p)return false;
  s.skateSession={id:p.id,stage:0,until:s.time+60,trickAt:null};
  s.events.push({type:'notification',text:'Drei Tricks in einer Minute · Bleib in der Nähe der Rampe.'});
  return true;
}
export function boardTrick(s) {
  const run=s.skateSession;
  if(!run||run.stage===0||!s.jumpAge||run.trickAt!=null)return false;
  if(s.jumpAge>.46){
    s.events.push({type:'notification',text:'Schon im Sinkflug · Drücke beim nächsten Sprung etwas früher.'});
    return false;
  }
  run.trickAt=s.jumpAge;
  return true;
}
export function boardSpin(s){
  const run=s.skateSession;
  if(!run||run.trickAt==null)return 0;
  const phase=Math.min(1,Math.max(0,(s.jumpAge-run.trickAt)/(.8-run.trickAt)));
  return phase*phase*(3-2*phase);
}
export function boardLanding(s){
  const run=s.skateSession;
  if(!run)return;
  const p=lookup.get(run.id);
  if(run.stage!==0&&run.trickAt==null)return;
  run.trickAt=null;
  const title=['Ollie','Kickflip','360°'][run.stage++];
  if(run.stage<3){
    s.events.push({type:'notification',text:title+' gelandet · '+run.stage+'/3'});
    return;
  }
  const key='tricks-'+p.side;
  const win=s.atlas.daily[key]!==s.day;
  s.skateSession=null;
  s.atlas.daily[key]=s.day;
  reward(s,win?55:0,'cheer',p.host,'Ollie, Kickflip und eine volle Drehung. Sauber gelandet!'+(win?'':' Morgen wieder mit Preisgeld.'));
}

function civilian(id,name,role,pose,x,z,variant){
  return {id,name,role,pose,x,z,visible:true,kind:'adult',adult:true,variant,heading:Math.PI,emotion:'neutral',emotionAge:0};
}
export function streetHosts(s){
  if(!s.atlas||s.onTrain||s.busRide||s.jail||s.arrest)return [];
  // refreshCast runs after every tick. Preserve identity and animation
  // timers per game, without serializing the crowd or sharing preview NPCs.
  let cast=hostCast.get(s);
  if(!cast || cast.atlas!==s.atlas || cast.time>s.time){
    cast={atlas:s.atlas,time:s.time,hosts:new Map()};
    hostCast.set(s,cast);
  }
  cast.time=s.time;
  const {hosts}=cast;
  if(s.interior===SCHOOL_ID){
    const id='artisan:teacher';
    if(!hosts.has(id))hosts.set(id,{...civilian(id,'Frau Aebi','Lehrerin','chalk',-.8,3.45,9),interior:SCHOOL_ID,
      protected:true,teacher:true,storyActor:true});
    return [hosts.get(id)];
  }
  if(s.interior||s.altitude>20)return [];
  const near=[];
  for(let x=cell(s.x-35);x<=cell(s.x+35);x++)for(let z=cell(s.z-35);z<=cell(s.z+35);z++){
    for(const p of venuesInBlock(x,z)){
      if(p.kind!=='workshop'||gap(s,p)>35)continue;
      const id='artisan:'+p.rank;
      const down=s.down?.[id];
      if(!hosts.has(id)){
        const x=p.x+(p.side?1.1:-1.1),z=p.siteZ-1.2;
        hosts.set(id,{...civilian(id,p.host,p.category,p.pose,x,z,p.rank%12),
          hostPose:p.pose,homeX:x,homeZ:z,fleeUntil:0,local:true});
      }
      const a=hosts.get(id);
      if(down?.until>s.time){
        Object.assign(a,{pose:'down',x:down.x,z:down.z,injuredAt:down.injuredAt,downUntil:down.until,
          counter:null,impact:null,emotion:'neutral',talkUntil:0,resistUntil:0,fleeUntil:0});
        if(!down.transported)near.push(a);
      }else if(!a.downUntil || s.time>a.downUntil+3){
        if(a.downUntil)Object.assign(a,{x:a.homeX,z:a.homeZ,pose:a.hostPose,heading:Math.PI,downUntil:0,
          y:null,injuredAt:null,returnSteps:null});
        near.push(a);
      }
      if(p.type==='help'){
        const guest=id+'-guest';
        if(!hosts.has(guest))hosts.set(guest,{...civilian(guest,p.side?'Nico':'Belle','Ohne festen Wohnsitz',
          'sip',p.x+1.1*(p.side?-1:1),p.siteZ-1.35,7),heading:2.5,openTalk:true,unhoused:true,protected:true});
        near.push(hosts.get(guest));
      }
    }
  }
  return near;
}

const hostCast=new WeakMap();

// One short explanation per question is also usable as a subtitle with voice off.
export const subjects={
  Mathematik:[
    ['Für die Hälfte teilst du durch zwei. Ein Viertel ist die Hälfte der Hälfte.','Wie viel ist ein Viertel von 48?','12','24','16','4'],
    ['Bei einer Multiplikation mit Klammern rechnest du zuerst die Klammer aus.','Wie viel ist 3 × (4 + 5)?','27','17','12','32'],
    ['Zehn Prozent sind ein Zehntel. Ziehe den Rabatt vom alten Preis ab.','Ein Skateboard kostet 80 Franken. Mit 10 % Rabatt zahlst du …','72 Franken','8 Franken','70 Franken','88 Franken'],
    ['Eine Fläche in Quadratmetern erhältst du beim Rechteck aus Länge mal Breite.','Der Hof ist 8 m lang und 6 m breit. Wie gross ist er?','48 m²','28 m²','14 m²','36 m²']
  ],
  Deutsch:[
    ['Ein Verb bezeichnet oft eine Handlung. Du kannst es mit «ich» und «wir» verändern.','Welches Wort ist ein Verb?','liefern','Garage','schnell','besonders'],
    ['Das Subjekt zeigt, wer oder was etwas tut. Frage danach mit «Wer oder was?».','«Heute baut Sam eine Rampe.» Wer ist das Subjekt?','Sam','Heute','baut','eine Rampe'],
    ['Im Nebensatz nach «weil» steht das gebeugte Verb am Schluss.','Welche Fortsetzung passt zu «Ich renne, …»?','weil der Bus fährt.','weil fährt der Bus.','weil der fährt Bus.','weil Bus der fährt.'],
    ['Das Pronomen «das» kannst du durch «welches» ersetzen. «Dass» verbindet Sätze.','«Das ist das Haus, … ich suche.»','das','dass','den','dem']
  ],
  Naturkunde:[
    ['Eine Pflanze macht in grünen Blättern mit Licht aus Wasser und Kohlendioxid Zucker. Dabei wird Sauerstoff frei.','Was braucht eine Pflanze als Energiequelle für die Fotosynthese?','Licht','Lärm','Kälte','Wind'],
    ['Beim Verdunsten wird flüssiges Wasser zu Wasserdampf. Beim Kondensieren geschieht das Gegenteil.','Wieso wird eine Pfütze in der Sonne kleiner?','Verdunstung','Gefrieren','Kondensation','Schmelzen'],
    ['Kupfer leitet Strom. Gummi isoliert und umgibt deshalb viele Kabel.','Welcher Stoff leitet besonders gut?','Kupfer','Gummi','Glas','Porzellan'],
    ['Die Erde dreht sich in etwa einem Tag einmal um die eigene Achse.','Warum wechseln sich Tag und Nacht ab?','Die Erde dreht sich.','Der Mond blinkt.','Das Meer steigt.','Die Wolken wandern.']
  ],
  Geografie:[
    ['Bei einer nach Norden ausgerichteten Karte ist Osten rechts, Westen links.','Du läufst auf der Karte nach links. Wohin gehst du?','Westen','Osten','Süden','Norden'],
    ['Auf einer Karte im Massstab 1 zu 1000 sind 1 cm in Wirklichkeit 10 m.','Wie weit sind 7 cm auf dieser Karte?','70 m','7 m','700 m','17 m'],
    ['Höhenlinien verbinden Orte gleicher Höhe. Eng liegende Linien bedeuten viel Anstieg auf kurzer Strecke.','Was zeigen eng beieinander liegende Höhenlinien?','Steiler Hang','Flacher Strand','Tunnel','Bahnhof'],
    ['Eine Insel ist ganz von Wasser umgeben. Eine Halbinsel hat eine Landverbindung.','Wo brauchst du für den Weg zum Festland ein Boot, eine Brücke oder ein Flugzeug?','Auf einer Insel','Im Tal','Auf einem Hügel','In einer Ebene']
  ]
};
function shuffle(values,rand){
  const mix=[...values];
  for(let i=mix.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [mix[i],mix[j]]=[mix[j],mix[i]];
  }
  return mix;
}
export function challengeFor(p,day,subject) {
  const mode=p.kind==='school'?'quiz':p.mode;
  let seed=(day*317+(p.rank||0)*977+37)>>>0;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const choices=shuffle([0,1,2,3],rand);
  if(choices.every((v,i)=>v===i))choices.reverse();
  const count=4+(p.side||0);
  const steps=p.steps||[];
  const state={mode,choices,subject,progress:0,tries:0,goal:4,steps,answers:[0,1,2,3],done:false};
  if(mode==='quiz'){
    state.questions=shuffle(subjects[subject],rand);
    state.steps=state.questions[0].slice(2);
    state.answers=state.questions.map(()=>0);
  }
  if(mode==='echo'||mode==='mix'){
    state.goal=count+(mode==='mix'?1:0);
    state.answers=Array.from({length:state.goal},()=>Math.floor(rand()*4));
  }
  if(mode==='mix'){
    state.remaining=steps.map((_,j)=>state.answers.filter(x=>x===j).length);
  }
  if(mode==='pair'){
    state.keys=steps.map(s=>s.split('~')[0]);
    state.steps=steps.map(s=>s.split('~')[1]);
    state.answers=shuffle(state.answers,rand);
  }
  if(mode==='beat')state.period=1550-(p.side||0)*220;
  if(mode==='switch'){
    // Start solved, then apply a nonempty series of legal moves.
    state.bits=15;
    for(const n of choices.slice(0,2+(p.side||0)))state.bits^=1<<n|1<<((n+1)%4);
    state.choices=[0,1,2,3];
  }
  if(mode==='balance'){
    state.goal=2+(p.side||0);
    state.values=[-4,-1,1,4];
    state.load=(rand()>.5?1:-1)*(5+Math.floor(rand()*7));
    state.choices=[0,1,2,3];
  }
  return state;
}
export function playMove(task,key,phase){
  if(task.done||!Number.isInteger(key)||key<0||key>3)return false;
  const mode=task.mode;
  if(mode==='switch'){
    task.bits^=1<<key|1<<((key+1)%4);
    task.progress=task.bits.toString(2).split('1').length-1;
    task.done=task.bits===15;
    return true;
  }
  if(mode==='balance'){
    task.load=Math.max(-16,Math.min(16,task.load+task.values[key]));
    if(task.load!==0)return true;
    task.progress++;
    task.load=(task.progress%2?-1:1)*(6+task.progress*2);
  } else {
    const valid=mode==='beat'?Number.isFinite(phase)&&Math.abs(phase-.5)<=.145:
      mode==='mix'?task.remaining[key]>0:task.answers[task.progress]===key;
    if(!valid){
      task.tries++;
      if(mode==='echo')task.progress=0;
      return false;
    }
    if(mode==='mix')task.remaining[key]--;
    task.progress++;
  }
  task.done=task.progress===task.goal;
  if(mode==='quiz'&&!task.done){
    task.steps=task.questions[task.progress].slice(2);
    task.choices.push(task.choices.shift());
  }
  return true;
}
