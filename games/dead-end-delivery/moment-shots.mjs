// Each cue has a concrete gameplay trigger, a framing and a performance.
// Camera angles are in degrees relative to the heading or line of action.
// Effects and acting are presentation only. The simulation owns every result.
export const shots=Object.create(null);
export const handoffDuration=1.25;
export const safePickups=['first-notes','second-notes','last-bundle'];
function slate(chapter, rows, speakerProp=false) {
  for(const [id, title, lens, seconds, start, end, act='', partner='', prop=''] of rows) {
    if(shots[id])throw new Error('Duplicate shot '+id);
    shots[id]={id,chapter,title,lens,seconds,start,end,act,partner,prop,speakerProp};
  }
}

slate('Westkai',[
  ['concert','Der offene Betrag','close',1.65,81,62,'phone'],
  ['steps','Kein Aufschub','close',1.45,-41,-25,'listen'],
  ['promise','Noch eine Nacht','close',1.54,-73,-39,'vow'],
  ['envelope','Die Mietmahnung öffnen','hands',1.48,57,17,'unfold','','invoice'],
  ['farewell','Vera legt auf','hands',1.35,62,38,'phone'],
  ['spotter','Tobi übernimmt den Funk','hands',2.08,81,69,'phone','','radio'],
  ['juris-shift','Juri erkennt Milo','reply',1.26,36,14,'listen','flinch'],
  ['loan','Der abgelehnte Kredit','duet',1.4,-62,-88,'no','explain'],
  ['the-number','Juri verrät das Geheimnis','reply',1.39,29,46,'listen','hush'],
  ['reminder','Juri wiederholt den Code','shoulder',.95,-42,-21,'tilt','point'],
  ['stand-aside','Platz vor der Tresortür','profile',.87,90,68,'push','recoil'],
  ['pin','Das Schloss gibt nach','detail',1.21,-23,32,'tap','','green'],
  ['first-notes','Das erste Bündel','hands',handoffDuration,61,24,'bundle','','cash'],
  ['second-notes','Scheine zählen','hands',handoffDuration,25,64,'count','','notes'],
  ['last-bundle','Die Tasche schultern','profile',handoffDuration,91,80,'sling','','bag'],
  ['early','Mit einer halbvollen Tasche los','chase',.94,151,187,'glance','','bag'],
  ['service','Hinter den Schaltern','pull',.96,-103,-163,'check'],
  ['front-exit','Auf die Banktreppe','rise',1.58,-74,-174,'dash-bag','','bag'],
  ['alley','Aus der Personaltür in die Gasse','chase',1.38,-82,-175,'check-bag','','bag'],
  ['shutter','Rolltor runter','low',1.03,76,32,'pull','','grit'],
  ['blackout','Die Werkstatt verdunkeln','hands',.89,47,3,'switch','','switch'],
  ['scanner','Eine Stimme im Rauschen','close',1.42,-47,-5,'listen','','radio'],
  ['recap','Kira rechnet nach','duet',1.38,104,74,'wait','count','notes'],
  ['enough','Die Miete sichern','reply',1.36,-35,-49,'vow','nod'],
  ['unseal','Das Lager ist leer','reveal',1.6,92,35,'scan'],
  ['supply','Ersatzmagazin aus der Kiste','hands',.78,-68,-46,'pocket','','supply'],
  ['clear','Stille nach dem Einsatz','pull',1.32,-48,-105,'exhale'],
  ['home-lobby','Zurück an der Marktgasse','chase',1.86,124,165,'check-key','','key'],
  ['safe-home','Kiras Umschlag in der Wohnung','hands',2.38,-46,8,'open-pay','','letter'],
  ['morning-shift','Frühschicht in Inver','notice',2.16,54,16,'read','','job-ad'],
  ['westbound','Von der Heimgarage zur Westbrücke','rear',1.82,143,173],
  ['night-market','Nelas Willkommenspaket','duet',1.41,76,116,'receive','offer','parcel']
]);

// Normalised frame at which the prop leaves its table and joins the rig.
for (const [i,key] of safePickups.entries()) shots[key].grip=[.31,.25,.32][i];

slate('Strasse',[
  ['buy-meal','Eine Mahlzeit zum Mitnehmen','hands',1.52,63,22,'checkout','','lunchbox'],
  ['buy-water','Eine Flasche für unterwegs','hands',1.49,-41,12,'checkout','','bottle'],
  ['buy-kit','Ein Set für den Notfall','hands',1.68,48,6,'checkout','','aidbox'],
  ['outfit','Die Jacke sitzt','profile',1.83,-45,24,'straighten'],
  ['restaurant-meal','Endlich etwas Warmes','hands',1.68,57,25,'sip','','bowl'],
  ['blind-side','Im toten Winkel','duet',2.38,108,61,'clasp','struggle'],
  ['snatch','Griff nach der Geldbörse','profile',2.63,91,61,'hook','recoil','wallet'],
  ['shake-down','Ein Stoss, dann das Bargeld','duet',2.82,-88,-109,'push','stumble','cash'],
  ['give-in','Übergabe mit zitternden Händen','hands',2.48,114,72,'receive','offer','notes'],
  ['caught','Der Griff in die Jacke','shoulder',2.53,-33,-72,'snatch','flinch','wallet'],
  ['till-take','Die Tageskasse','duet',2.19,-68,-96,'count','hands','cash'],
  ['food-theft','Ein Griff über den Tresen','hands',1.03,68,108,'snatch','reach','slice'],
  ['refusal','Ein Nein an der Ladentür','reply',1.15,38,18,'back','no'],
  ['draw','Die Gegenwehr','shoulder',.78,-49,-28,'back','warn'],
  ['resist','Ein Schritt auf Milo zu','duet',1.12,-96,-78,'brace','warn'],
  ['street-call','Ein Notruf vom Trottoir','reply',1.42,36,21,'still','phone'],
  ['counter','Zur Wehr setzen','profile',.86,-83,-57,'hook','fall','impact'],
  ['street-shove','Ein Stoss auf dem Trottoir','profile',.71,-102,-73,'push','recoil'],
  ['street-hit','Kurzer Faustschlag','low',.63,72,109,'hook','flinch','impact'],
  ['street-kick','Der Tritt','profile',.85,-112,-86,'kick','stumble','dust'],
  ['aftershock','Der Knall in der Gasse','toss',1.14,129,163,'pitch'],
  ['black-start','Das blaue Flackern','toss',1.23,-133,-172,'lob'],
  ['smoke-screen','Im Nebel verschwunden','toss',1.28,116,157,'roll'],
  ['loose-cash','Die verlorene Börse','foot',.84,78,41,'scoop','','wallet'],
  ['found-money','Fundgeld auf dem Pflaster','tilt',1.04,-77,-32,'pocket','','coin'],
  ['drawers','Im fremden Schrank','hands',1.13,97,47,'rummage','','cash'],
  ['order','Die letzte Aufforderung','reply',1.2,-14,-41,'still','warn'],
  ['believed','Die Streife lässt dich gehen','duet',1.22,71,105,'exhale','point'],
  ['report','Eine Aussage gegen dich','shoulder',1.11,32,51,'back','radio'],
  ['cuffs-out','Ein Ruck am Handgelenk','hands',1.15,-71,-106,'uncuff','recoil','steel'],
  ['cuffs-miss','Die Fesseln schliessen','hands',.76,118,151,'cuff','lock','steel'],
  ['last-link','Fast losgerissen','profile',.81,-111,-64,'wrench','restrain','steel'],
  ['surrender','Freiwillig stehen bleiben','pull',1.46,60,12,'hands'],
  ['bush','Im Gebüsch untertauchen','low',1.02,123,161,'hide','','leaves']
]);

slate('Trakt B',[
  ['booking','Das Schloss von Trakt B','pull',1.39,-69,-8,'wrists','','steel'],
  ['long-term','Elf Minuten hinter Gittern','pull',1.84,21,-29,'sentence','','intake'],
  ['rosi','Rosis Hinweis auf den Schrank','reply',1.24,29,55,'listen','point'],
  ['kenan','Kenan erzählt von der Wache','duet',1.32,-64,-93,'tilt','hush'],
  ['found-file','Zwischen den Handtüchern','hands',1.24,-46,18,'inspect','','file'],
  ['hidden-file','Die Feile verschwindet im Ärmel','close',.93,-78,-43,'pocket','','file'],
  ['grate','Die letzte Strebe wackelt','detail',1.03,19,-27,'pull','','sparks'],
  ['loose-bars','Scharnier aus dem Rahmen','low',.86,64,117,'lean','','grit'],
  ['soup','Essen an der Zellentür','hands',1.04,78,39,'sip','','bowl'],
  ['caught-file','Liv beschlagnahmt die Feile','duet',1.26,84,112,'back','snatch','file'],
  ['wash','Die frische Wäsche ist da','pull',1.21,143,195,'listen'],
  ['keyring','Der Wachschlüssel','hands',1.17,35,70,'snatch','stumble','key'],
  ['unlock','Durch die Tür von Trakt B','chase',1.65,-48,-5,'burst','','key'],
  ['goodwill','Die Gegensprechanlage','close',1.23,72,29,'radio','','radio'],
  ['records','Kenans Suppe ist fertig','hands',1.09,-33,-82,'serve','','bowl'],
  ['chess','Die Konzertkarte im Buch','hands',1.22,42,17,'read','','ticket'],
  ['freedom','Haft abgesessen','rise',1.82,14,-29,'stretch']
]);

slate('Unterwegs',[
  ['pull-car','Am Fahrersitz','door',1.35,53,17,'yank','stumble'],
  ['pull-side','Am Türrahmen','door',1.28,129,169,'drag','brace'],
  ['pull-low','Vom Türgriff zum Fahrersitz','wheel',1.31,53,30,'tug','flinch'],
  ['pull-bike','Wechsel am Lenker','saddle',1.02,-48,-14,'vault','stumble'],
  ['pull-moto','Über den Sattel','saddle',1.13,-127,-174,'swing','flinch'],
  ['pull-cab','Vorne aus dem Bus','cab',1.47,36,77,'drag','stumble'],
  ['pull-argument','Am streitenden Fahrer vorbei','door',1.1,49,98,'brace','back'],
  ['evicted','Zurück auf der Strasse','door',1.4,124,86,'stumble','yank'],
  ['dragged-out','Der Unfallgegner reisst die Tür auf','door',1.43,64,111,'stumble','drag','grit'],
  ['thrown-clear','Raus auf den Asphalt','wheel',1.31,127,87,'recoil','tug','dust'],
  ['seat-belt','Hinter dem Lenkrad','wheel',1.21,49,111,'handle','','chrome'],
  ['mount','Aufs Rad','saddle',.96,71,125,'lean'],
  ['visor','Visier runter','saddle',1.12,-53,-101,'visor'],
  ['skate','Erster Schwung','foot',.92,117,43,'lean','','dust'],
  ['helm','Leinen los','wide',1.77,103,173,'','','spray'],
  ['rotor','Rotor läuft an','fly',1.76,42,141,'','','wind'],
  ['wing','An der Startbahn','fly',1.88,-79,-165,'','','chrome'],
  ['trailer','Abschlepphaken eingerastet','rear',1.23,122,89,'','','sparks'],
  ['unhook','Die Ladung absetzen','rear',1.25,-114,-81,'','','dust'],
  ['body-shop','Letzte Schraube der Reparatur','wheel',1.16,113,62,'repair','','sparks'],
  ['spray-booth','Der neue Lack','wide',1.77,125,32,'','','chrome'],
  ['garage','Ein neuer Garagenplatz','rear',1.42,-170,-85,'','','key'],
  ['pump','Tank wieder voll','wheel',.95,-126,-75,'','','green'],
  ['wreck','Der Motor streikt','wide',1.31,-12,-74,'','','grit'],
  ['collision','Blechschaden im Verkehr','wheel',.76,28,66,'','','impact'],
  ['taxi','Letzte Meter nach der Taxifahrt','pull',1.1,69,136,'wave'],
  ['coach','Der Bus hält','wide',1.29,53,125,'stretch'],
  ['platform','Ankunft am Bahnsteig','rise',1.38,-146,-79,'glance'],
  ['train-brake','Funken auf den Schienen','wide',1.48,31,89],
  ['cable-car','Bergstation erreicht','vista',2.12,128,192,'survey'],
  ['ferry','Am anderen Ufer','reveal',1.86,64,24,'wave','','spray']
]);
slate('Leben',[
  ['empty-stomach','Der Magen knurrt','close',1.31,-57,-6,'hunger'],
  ['last-drop','Kein Wasser mehr','tilt',1.36,43,14,'thirst','','bottle'],
  ['hunger-fall','Ohne Essen zusammenbrechen','collapse',2.64,102,36,'starve'],
  ['stagger','Der letzte Schritt','kneel',2.23,-67,-129,'stagger'],
  ['dehydrated','Letzter Versuch zu trinken','collapse',2.52,-88,-26,'parched','', 'bottle'],
  ['dry-palm','Kein Tropfen mehr','kneel',2.54,39,116,'dizzy'],
  ['fatal-crash','Nach dem Aufprall','crash',2.34,-149,-75,'tumble','','grit'],
  ['fatal-skid','Die Bremsspur','drop',2.17,143,94,'skid','','dust'],
  ['fatal-fall','Der Fall vom Dach','drop',2.48,131,197,'fall','','dust'],
  ['fatal-ledge','Unterhalb der Dachkante','crash',2.41,74,151,'brace-fall','','grit'],
  ['fatal-hit','Die Kraft geht aus','collapse',2.73,-33,-92,'wound'],
  ['fatal-knees','Auf die Knie','kneel',2.37,58,99,'knees'],
  ['road-hit','Von den Beinen gerissen','crash',1.16,72,128,'tumble','','dust'],
  ['getting-up','Wieder auf den Beinen','tilt',.94,-74,-31,'rise'],
  ['revived','Aufwachen vor der Notaufnahme','pull',1.75,-28,19,'breathe'],
  ['bite','Ein Bissen unterwegs','close',1.09,62,19,'bite','','slice'],
  ['refreshed','Ein Schluck Wasser','profile',1.21,-67,-37,'drink','','bottle'],
  ['bandage','Verband anlegen','hands',1.34,22,54,'wrap','','bandage'],
  ['strength','Letzte Wiederholung','low',1.08,-71,-41,'flex'],
  ['rhythm','Das Gleichgewicht halten','profile',1.15,27,81,'balance'],
  ['workout','Geschafft im Gym','rise',1.31,-56,-6,'stretch'],
  ['bench','Auf der Bank durchatmen','pull',1.6,-14,-84,'rest'],
  ['bin','Die Tonne kippt','foot',.85,69,109,'kick','','paper'],
  ['rooftop','Über den Dächern','vista',2.33,124,187,'scan']
]);

slate('Insel',[
  ['birch','Birkentor im Wind','reveal',1.84,128,178,'tilt','','leaves'],
  ['larch','Über der Goldlärchenalp','vista',1.93,-117,-178,'shield','','leaves'],
  ['eagle','Der Blick von der Adlerkanzel','rise',2.16,132,194,'survey','','wind'],
  ['snow','Die Schneegrenze','low',1.7,68,9,'cold','','snow'],
  ['ice','Am Gletscherauge','reveal',2.08,-133,-179,'kneel','','snow'],
  ['summit','Himmelsgrat · Über allen Wolken','summit',3.24,85,190,'horizon','','wind'],
  ['lookout','Nordhang · Westkai bei den Füssen','vista',2.29,113,169,'horizon'],
  ['book','Das blaue Buch','hands',.93,71,29,'pull','','book'],
  ['compartment','Das Geheimfach','tilt',1.62,119,141,'inspect','','crest'],
  ['museum','Ein Stück Stadtgeschichte','detail',1.5,-117,-79,'read'],
  ['cave','Ein Kristall antwortet','detail',1.49,128,86,'tap','','crystal'],
  ['mine','Eine Spur im Kupferstaub','detail',1.4,-36,-69,'kneel','','grit'],
  ['valve','Wasser marsch','detail',1.36,68,18,'turn','','spray'],
  ['island-key','Vier verborgene Orte','hands',1.72,76,2,'proud','','key'],
  ['drain-exit','Ein Gully am anderen Ende','rise',1.16,-57,34,'breathe','','spray'],
  ['hill-win','Unter dem letzten Tor','wide',1.69,59,128,'cheer','','ribbons'],
  ['fair','Hoch über dem Jahrmarkt','vista',2.08,-146,-186,'glance'],
  ['tram','Lichtbrück aus dem Fenster','reveal',1.62,138,198,'point']
]);

slate('Arbeit',[
  ['pizza','Der warme Karton','profile',1.21,71,102,'receive','serve','pizza'],
  ['first-pizza','Die erste Lieferung für Lu','duet',1.48,-94,-66,'offer','receive','pizza'],
  ['tip','Trinkgeld an der Tür','hands',1.1,-61,-113,'receive','offer','coin'],
  ['dispatch','Nicos Etikett','profile',1.16,112,63,'inspect','offer','parcel'],
  ['delivered','Ein Paket weniger','duet',1.28,64,103,'offer','receive','parcel'],
  ['quay','Ein Hinweis vom Hafen','pull',1.32,76,132,'glance','point'],
  ['lu','Lu ist zurück','duet',1.53,76,91,'wave','cheer'],
  ['camera-lost','Imani sucht die Kamera','reply',1.28,60,17,'listen','explain'],
  ['camera-found','Die Kamera am Kanal','tilt',1.45,92,45,'scoop','','camera'],
  ['negatives','Der letzte Sommer','profile',1.39,73,118,'offer','inspect','camera'],
  ['commission','Esras Fotowand','shoulder',1.48,53,29,'nod','point'],
  ['exhibit','Die fertige Bildreihe','hands',1.5,-106,-60,'unfold','receive','photos'],
  ['bridge-photo','Ein Bild für die Sammlung','profile',1.18,66,118,'photo','','camera'],
  ['lift-repair','Der Kran läuft wieder','low',1.31,113,67,'repair','','sparks'],
  ['paving','Die letzte Asphaltschicht','foot',1.28,13,69,'kneel','','grit'],
  ['plaster','Neue Farbe an der Wand','profile',1.12,-102,-54,'brush','','dust'],
  ['tree-cleared','Der Stamm ist vom Weg','wide',1.29,64,151,'wipe','','leaves'],
  ['peak-tea','Tee am Berg','close',1.37,-41,12,'drink','','cup'],
  ['stew','Heisse Suppe','hands',1.28,53,4,'sip','','bowl'],
  ['basket','Frisch vom Beet','foot',1.13,77,39,'pick','','fruit'],
  ['watering','Wasser für die Setzlinge','tilt',1.23,-66,-117,'water','','spray'],
  ['produce','Eine Lieferung für die Küche','profile',1.18,139,184,'offer','','fruit'],
  ['all-orders','Alle zwölf Küchen beliefert','rise',1.89,-12,-84,'proud','','ribbons'],
  ['aboard','Eine Taxischicht beginnt','wheel',1.07,83,34,'','','green'],
  ['first-aid','Erste Hilfe vor Ort','profile',1.62,109,65,'wrap','','bandage'],
  ['hoop','Am Korb getroffen','rise',1.3,15,75,'cheer','','ribbons'],
  ['checkpoint','Die Zeit ist geschlagen','wide',1.5,66,141,'','','ribbons']
]);

slate('Begegnungen',[
  ['first-sniff','Eine vorsichtige Begrüssung','paws',1.46,-88,-57,'hand-out','nose'],
  ['collar','Ein Zettel am Halsband','paws',1.52,-62,-115,'read-tag','nuzzle'],
  ['new-cat','Pfeffer kommt mit','paws',1.93,65,101,'coax','nuzzle'],
  ['new-dog','Pünktli findet ein Zuhause','paws',1.82,-69,-107,'welcome','wag'],
  ['chin-scratch','Hinter den Ohren','paws',1.38,108,76,'scratch','purr'],
  ['high-paw','Gib Pfote!','paws',1.41,-112,-75,'paw','shake'],
  ['bowl','Bis auf den letzten Krümel','paws',1.56,53,85,'feed','sniff','bowl'],
  ['keepsake','Eine geteilte Erinnerung','reply',1.67,-51,-26,'listen','heart'],
  ['advice','Ein guter Rat','duet',1.35,93,51,'explain','nod'],
  ['introductions','Ihr zwei kennt euch noch nicht','pull',1.69,-117,-64,'introduce','wave'],
  ['together','Unser erstes Foto zu dritt','reveal',1.84,64,17,'photo','cheer','camera'],
  ['pour-tea','Auf dem Sofa zu Hause','duet',1.69,66,93,'serve','sip','cup'],
  ['birthday','Alles Gute!','rise',1.93,-112,-65,'wave','proud','ribbons'],
  ['reconcile','Wieder geradebiegen','profile',1.6,81,54,'sorry','tilt'],
  ['postcard','Eine Karte fürs Fensterbrett','hands',1.28,-67,-93,'offer','read','photos'],
  ['little-gift','Eine kleine Aufmerksamkeit','duet',1.29,124,77,'offer','receive','parcel']
]);

// The speaker keeps the clue. Nothing is put in the player's inventory.
slate('Entscheidungen',[
  ['coffee-ring','Die gelbe Hülle','reply',1.63,57,36,'tilt','trace','sleeve'],
  ['forty-five','Basil prüft die Platte','reply',1.58,62,39,'listen','turn-disc','record'],
  ['waltz-count','Mara gibt den Takt an','reply',1.86,-37,-61,'heart','conduct','notesheet'],
  ['rusty-map','Enno faltet den Fahrplan auf','shoulder',1.46,-62,-35,'nod','unfold','schedule'],
  ['key-count','Drei Schlüssel für vier','reply',1.38,36,55,'wait','jingle','spares'],
  ['launch-day','Linh tauft die Dreizehn','profile',1.59,84,50,'cheer','toast','cider'],
  ['lost-minute','Ein Sprung auf dem Band','reply',1.66,39,58,'no','turn-disc','spool'],
  ['fish-tin','Auf keinen Fall die blaue Dose','profile',1.49,118,138,'back','sniff-tin','tin'],
  ['three-whistles','Omas Ruf zum Abendessen','reply',1.69,38,49,'listen','whistle','whistle'],
  ['cutlery','Das vermisste Tafelsilber','shoulder',1.45,38,68,'tilt','trace','sketch'],
  ['wages','Drei fehlende Monatslöhne','reply',1.54,61,36,'no','tally','ledger'],
  ['inscription','Fünfzehn eingravierte Namen','reply',1.67,51,36,'nod','polish','spoon']
],true);

slate('Nachtschicht',[
  ['shake-off','Die Hose war auf Raten','paws',1.08,103,69,'sweep','flinch'],
  ['block-paws','Kein Leckerli','paws',1.03,-114,-76,'parry','ears'],
  ['body-check','Mit der Schulter voraus','profile',.83,111,74,'check-body','double-over','grit'],
  ['southpaw','Die andere Hand','duet',.72,-71,-113,'left','turn-cheek','impact'],
  ['low-kick','Das Standbein','foot',.87,97,67,'sickle','buckled','dust'],
  ['close-call','Haarscharf vorbei','profile',1.04,111,72,'slip','spill','impact'],
  ['swept','Aus dem Gleichgewicht','low',.98,-111,-73,'sickle','twist-out','dust'],
  ['last-click','Das lauteste Klicken der Stadt','hands',.89,39,71,'empty','', 'magazine'],
  ['hot-hand','Pulver am Ärmel','close',1.23,-48,-14,'shake-wrist'],
  ['steady-now','Zählen bis drei','profile',1.39,67,29,'steady'],
  ['quiet-exit','Juri tritt freiwillig zurück','reply',1.14,55,26,'lower','yield'],
  ['fast-clock','Fünf Sekunden Kulanz','tight',.92,-96,-79,'set-clock','','timer'],
  ['lost-hearing','Ohrensausen','tight',.96,94,109,'ringing','','dust'],
  ['all-clear','Das Echo im Schliessfach','profile',1.13,114,76,'peek','','dust'],
  ['late-fee','In bar, ohne Quittung','detail',1.21,116,62,'purse','','wallet'],
  ['wrong-pocket','Rote Karte im Nachttisch','hands',1.08,114,84,'open-kit','','aidbox'],
  ['not-a-receipt','Kein Rückgaberecht','hands',1.28,64,24,'count-out','','cartridges'],
  ['cut-seal','Nelas Siegel','detail',1.34,59,101,'tear-seal','','case'],
  ['lifeline','Der Plan für Trakt B','hands',1.28,-73,-41,'test-file','','file']
]);

slate('Zellenpost',[
  ['night-mail','Die letzte Instanz','tight',1.34,96,71,'stamp','','docket'],
  ['wastebasket','Ablage P','tight',1.16,-81,-107,'crumple','','docket'],
  ['grip-slip','Verdächtig still','tight',.88,-78,-109,'quiet'],
  ['chess-help','Eine Partie auf Bewährung','duet',1.48,-112,-79,'think','move-piece'],
  ['kitchen-help','Zwei linke Hände','duet',1.33,93,73,'roll-up','cook'],
  ['guard-clock','Liv zählt nach','reply',1.46,53,16,'wait','watch'],
  ['behind-bars','Sechs Kerben','shoulder',1.24,-63,-41,'nod','six']
]);
slate('Zellenpost',[
  ['appeal','Der Dienstweg','reply',1.58,41,69,'no','stamp','docket'],
  ['casserole','Die Nudel von gestern','reply',1.36,-51,-29,'back','smell','saucepan'],
  ['way-below','Unter der Marktgasse','shoulder',1.49,-34,-68,'follow-finger','route','drainplan'],
  ['what-soup','Warm auf Antrag','reply',1.31,-62,-33,'tilt','present','saucepan']
],true);

slate('Feierabend',[
  ['sink','Wasser aus der Wand','hands',1.21,99,78,'taste','','cup'],
  ['tomato','Dampf über der Schüssel','hands',1.55,97,77,'blow','','saucepan'],
  ['pan','Einmal Hafen mit allem','hands',1.47,103,79,'stir','','pan'],
  ['lunchbox','Proviant für morgen','hands',1.23,-96,-77,'snap-lid','','lunchbox'],
  ['pay-in','Für schlechte Zeiten','hands',1.17,42,105,'stash','','bundle'],
  ['pay-out','Die schlechten Zeiten','hands',1.24,-111,-63,'purse','','cash'],
  ['tourniquet','Roter Ärmel','hands',1.24,-36,-67,'bandage','','aidbox'],
  ['last-crust','Krümel zählen','close',1.32,51,23,'crumbs','','sandwich'],
  ['bottoms-up','Kein Tropfen übrig','low',1.17,-86,-48,'last-sip','','bottle']
]);
