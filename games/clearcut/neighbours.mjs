import { damageTrust, hasGrudge } from './district-life.mjs';
import { cut, cycle } from './moments.mjs';
import { hostAction, loadStreetRecord, shiftChoice } from './licht-people.mjs';

// Behaviour is keyed by the stable resident ID, never by a translated name.
// The first pair is a profession-specific question. The second pair belongs
// to the short interaction available beside Talk in the street.
const trades = {
  Villenbesitzerin: ['Wer hat das Haus entworfen?', 'Ich habe zuerst den Blick aus dem Fenster gezeichnet. Meine Schwester hat dann das Haus darum herum gebaut.', 'Aussicht', 'Die Aussicht gehört uns allen. Vom Weg vor dem Haus siehst du fast genauso weit.'],
  Bergführer: ['Wie findest du die alten Wege?', 'Auf den alten Karten sind sogar noch die Trampelpfade der Ziegen eingezeichnet.', 'Wanderkarte', 'Die feinen Striche sind Höhenlinien. Am Hang liegen sie ganz eng zusammen.'],
  Wanderin: ['Wie hoch geht es noch?', 'Bis zum letzten Haus. Dann folge ich den Wegweisern. Das letzte Mal bin ich nach dem Duft von Kaffee gelaufen und stand in einer Küche.', 'Foto anbieten', 'Warte, ich nehme kurz den Rucksack ab. Der war auf den letzten drei Bildern grösser als der Berg.'],
  Landpost: ['Kennst du alle Adressen?', 'Hier oben ja. Wo eine Katze auf der Zeitung sitzt, war ich schon. Weiter unten helfen mir die Hausnummern.', 'Poststempel', 'Das ist der alte Bergstempel. Siehst du die zwei winzigen Tannen am Rand?'],
  Imkerin: ['Woran erkennst du den Frühling?', 'Wenn die Bienen mit leuchtend gelben Hosen heimkommen, blühen die ersten Weiden.', 'Honigglas', 'Die Sommertracht ist dunkel und schmeckt ein wenig nach Wald.'],
  'Kanalfüchse · Chefin': ['Wer sind die Kanalfüchse?', 'Meine Gang hat früher gestohlene Autoradios verkauft. Seit uns die halbe Strasse nichts mehr glaubt, mache ich die Rechnungen selber.', 'Grüssen', 'Rika. Der Durchgang ist frei. Ärger mit den Leuten im Hof ist Ärger mit mir.'],
  'Kanalfüchse · Fahrer': ['Woher kommt die Delle?', 'Ich bin mit dem Fluchtwagen in unseren eigenen Lieferwagen gefahren. Seither darf ich nur noch den Plattenkoffer tragen.', 'Motor anhören', 'Zwei Takte zu viel. Das ist Zoras Bass aus dem Fenster.'],
  'Kanalfüchse · DJ': ['Was ist das für ein Beat?', 'Das Klacken der alten Laderampe. Die Halle ist dicht, aber auf meinen Platten geht die Schicht weiter.', 'Mithören', 'Links hörst du die Kette, rechts den Regen auf dem Blechdach.'],
  'Modedesignerin': ['Was nähst du für den Herbst?', 'Wendejacken aus Segeltuch. Aussen sturmgrau, innen das Orange der alten Rettungsringe.', 'Stoff fühlen', 'Das ist die weiche Seite vom Segel. Die andere hält den Wind ab.'],
  'Druckerin': ['Druckst du noch von Hand?', 'Jedes Plakat zweimal. Erst das Blau vom Kanal, dann die schwarzen Buchstaben.', 'Farbe prüfen', 'Noch klebrig. Jetzt hast du auch ein bisschen Himmel am Daumen.'],
  Pizzabäckerin: ['Woran erkennst du guten Teig?', 'An den Blasen am Rand. Ich sehe an einer Pizza, ob jemand beim Kneten verliebt war.', 'Ofen prüfen', 'Der Stein hält die Hitze. Du darfst die nächste Pizza ausfahren, bevor ich sie selbst esse.'],
  Nachbarin: ['Wer wohnt über dir?', 'Eine Cellistin. Sie übt im Treppenhaus, weil dort sogar die falschen Töne gut klingen.', 'Hausklatsch', 'Am Kanal wird der erste Balkon mit Kräutergarten ausgezeichnet. Das Basilikum ist schon nervös.'],
  Trainer: ['Was hilft gegen Seitenstechen?', 'Geh ein Stück langsamer. Eine Pause zählt bei uns als Teil des Trainings.', 'Aufwärmen', 'Wir kreisen die Schultern. Jetzt sehen wir beide aus, als hätten wir einen imaginären Mantel an.'],
  Kurier: ['Was war dein schwerstes Paket?', 'Ein Karton mit Hanteln. Auf dem Etikett stand «Bitte leicht werfen».', 'Tourentipp', 'Steck kleine Briefe nach Strassennamen zusammen. Mein erster Stapel war nach Briefmarkenfarben sortiert.'],
  Hafenmeisterin: ['Wie viele Schiffe liegen draussen?', 'Zwei warten auf freie Plätze. Ein drittes ist ein Restaurant und hat sich noch nie bewegt.', 'Hafenfunk', 'Der Kapitän der Irene meldet schlechte Sicht. Er muss nur die Zeitung weglegen.'],
  Köchin: ['Was kommt in den Eintopf?', 'Weisse Bohnen, Rosmarin und eine Zitronenschale für den letzten Moment.', 'Abschmecken', 'Ein bisschen Säure, genau. Jetzt schmeckt man plötzlich den ganzen Garten.'],
  Rennfahrer: ['Was kostet dich am meisten Zeit?', 'Zu spät bremsen. Und nach dem Rennen alle meine Ausreden aufzuzählen.', 'Ideallinie', 'Schau in die nächste Kurve statt auf die Stoppuhr. Die Uhr fährt schon allein mit.'],
  Teeverkäuferin: ['Welchen Tee trinkst du bei Regen?', 'Gerösteten Reis mit Grüntee. Für einen Moment riecht der Kiosk nach warmem Brot.', 'Duftprobe', 'Minze und ein Blatt vom Zitronenbaum. Die Leute am Kai nennen das meinen flüssigen Garten.'],
  Fotografin: ['Warum fotografierst du leere Stühle?', 'Du kannst dir selbst ausdenken, wer da sass und wohin die Person gegangen ist.', 'Motiv suchen', 'Schau durch zwei Finger. Schon hat das alltäglichste Fenster einen Rahmen.'],
  Filmvorführerin: ['Ist euch mal ein Film gerissen?', 'Mitten im Heiratsantrag. In der Pause hat das ganze Kino über die richtige Antwort abgestimmt.', 'Filmtrick', 'Halte die Hand vor die Linse und nimm sie am nächsten Ort wieder weg. Schon bist du um die Welt gereist.'],
  Trödler: ['Wie alt ist dieser Wecker?', 'Älter als ich. Er behauptet, es sei immer noch Dienstag.', 'Fundstück', 'Eine Gabel mit einer Krone. Vielleicht vom König. Wahrscheinlicher aus der Hotelkantine.'],
  Gärtnerin: ['Was blüht als Nächstes?', 'Die Seerosen. Miso hält sie für kleine Flosse und ist schon zweimal baden gegangen.', 'Blatt prüfen', 'Die helle Unterseite verrät die Silberweide. Bei Wind blitzt der ganze Baum.'],
  Pendlerin: ['Wann ist der Zug am leersten?', 'Kurz nachdem ich ihn verpasst habe. Das ist meine Spezialität.', 'Gleiswechsel', 'Die Uhr beim Nordbahnhof geht vor. Sie rettet mir dreimal die Woche den Tag.'],
  Bauleiter: ['Wie hoch wird das Haus?', 'Hoch genug, dass der Lift auf der Fahrt nach oben Zeit für eine Wettervorhersage hat.', 'Bauplan', 'Die dicke blaue Linie ist der Kanal. Die dünne braune ist mein Kaffee.'],
  Mechanikerin: ['Was klappert da im Motor?', 'Heute ausnahmsweise mein Schlüsselbund. Normalerweise lasse ich den im Büro liegen.', 'Motor hören', 'Im Leerlauf klingt der Motor rund. Bei harten Schlägen lieber gleich in die Werkstatt.'],
  Gemüsehändler: ['Wie testest du eine Melone?', 'Ich klopfe. Antwortet sie, ist der Kasten für die Reklamationen gleich hier.', 'Markttipp', 'Die krummen Rüebli gibt es am Schluss günstiger. Der Suppe ist die Form egal.'],
  Rettungsschwimmer: ['Warum gibt es am Strand rote Bojen?', 'Sie trennen den Bootsweg von der Badebucht. Die Möwen haben sie zusätzlich als Aussichtsplattform gebucht.', 'Wasserstand', 'Das Wasser am Steg ist tief. Wer schwimmen möchte, nimmt lieber die flache Bucht.'],
  Flugbegleiter: ['Was vergisst man im Flugzeug?', 'Lesebrillen, Regenschirme und einmal einen Kontrabass. Mir ist das Wie bis heute ein Rätsel.', 'Ankunftstafel', 'Die Maschine aus Süden rollt ans Terminal. Der Pilot grüsst wie immer mit dem Scheibenwischer.'],
  Schachspieler: ['Was spielt ihr im Winter?', 'Schach im Lesesaal. Das Brett ist aus Stoff, die Figuren passen in eine Jackentasche.', 'Schachtrick', 'Such zuerst die Felder, auf die der König fliehen könnte. Dann verrät sich der Mattzug oft selbst.'],
  Schneiderin: ['Wie nähst du einen Knopf fest?', 'Viermal durchs Loch, dann wickle ich den Faden darunter. So bleibt Platz für den Stoff.', 'Stoff prüfen', 'Das ist echtes Leinen. Einmal geknittert trägt es die Erinnerung an jede Reise.'],
  Buchbinder: ['Wie rettest du einen Buchrücken?', 'Ich nähe die Lagen neu zusammen. Bei einem Krimi weiss ich dabei jedes Mal zuerst, wer es war.', 'Papier fühlen', 'Mit der Faserrichtung lässt es sich leichter biegen. Genau so gehört es in den Einband.'],
  Buchhändlerin: ['Welches Buch empfiehlst du heute?', '«Die letzte Fähre». Hundert Seiten lang stehen alle am falschen Anleger.', 'Buchtipp', 'Auf Seite zwölf liegt noch mein Lesezeichen. Genau da fängt es an zu regnen.'],
  Gleisarbeiter: ['Wie merkt ihr, dass ein Gleis lose ist?', 'Wir messen nach. Nur unser Vorarbeiter behauptet, er hört das schon vom Pausenraum aus.', 'Schichtplan', 'Nach dem letzten Zug gehört die Strecke uns. Vor dem ersten sind wir wieder weg.'],
  Musikerin: ['Wo klingt die Trompete am besten?', 'Unter dem Dach am Gleis. Die Durchsage singt manchmal die zweite Stimme.', 'Rhythmus', 'Zweimal klatschen, einmal warten. Hörst du, wie der Zug den Takt aufnimmt?'],
  Stadtführer: ['Warum heisst der Platz Fischmarkt?', 'Früher lagen die Schiffe hier am Rand. Heute liegt dort vor allem der Bürgermeister in der Sonne.', 'Geheimtipp', 'Vom Nordhang kannst du die Gärten bis zur Bucht zählen. Ich komme jedes Mal auf eine andere Zahl.'],
  Bäckerin: ['Wann stehst du für das erste Brot auf?', 'Um halb vier. Wenn Westkai die Augen aufmacht, schläft mein Wecker schon wieder.', 'Brot prüfen', 'Klopf auf die Unterseite. Ein fertiges Brot klingt hohl wie der Kopf meines Lehrlings am Montag.'],
  Gärtner: ['Warum lässt du das Laub liegen?', 'Darin wohnen Käfer, die den Garten im Frühjahr für mich aufräumen.', 'Saat bestimmen', 'Die winzigen Schirmchen gehören zum Löwenzahn. Heute übernimmt der Wind das Säen.'],
  Läuferin: ['Was ist deine Lieblingsrunde?', 'Einmal zum Nordhang und zurück. Zurück geht es deutlich schneller.', 'Tempo fühlen', 'Wenn wir noch ganze Sätze sagen können, passt das Tempo. Jetzt darfst du reden.'],
  Elternteil: ['Was spielt ihr heute?', 'Wer zuerst drei rote Dinge findet. Die Kleinen haben schon vor dem Start einen Bus entdeckt.', 'Mitspielen', 'Wir suchen etwas, das lauter ist als der Spielplatz. Der Hafenkran führt knapp.'],
  Hundebesitzer: ['Worauf hört Fips am besten?', 'Auf das Rascheln einer Käsepackung. Seinen Namen hält er für eine höfliche Empfehlung.', 'Pfote geben', 'Fips hebt beide Pfoten und kippt vor Begeisterung fast um.'],
  Trainerin: ['Wie übt man den Freiwurf?', 'Einmal ausatmen, dann jedes Mal die gleiche Bewegung. Die Eltern auf der Bank wissen es natürlich besser.', 'Wurfhaltung', 'Ellbogen unter den Ball. Jetzt sieht es schon aus, als hätten wir eine Chance.'],
  Leser: ['Wer hat den Kompass gestohlen?', 'Die Bibliothekarin. Oder der Papagei. Bitte verrat mir das Ende nicht.', 'Seite merken', 'Du klemmst ein Blatt zwischen die Seiten. Ich schulde dir ein Ende.'],
  Floristin: ['Welche Blumen mögen den Hafen?', 'Strandflieder. Die salzige Luft macht ihm weniger aus als meinem Lieferwagen.', 'Strauss binden', 'Die Stiele drehen wir immer in dieselbe Richtung. Jetzt steht der Strauss sogar allein.'],
  Gehilfe: ['Wie trägst du so viele Töpfe?', 'In leeren Obstkisten. Meine erste Woche habe ich jede Treppe im Quartier zweimal gezählt.', 'Kiste heben', 'Danke! Genau die eine mit dem nassen Boden hätte ich sonst genommen.'],
  Mittagsgast: ['Was steht heute auf der Karte?', 'Ein Tagesmenü mit einer Suppe, die ich seit Montag wiedererkenne.', 'Tisch teilen', 'Der Platz am Fenster ist frei. Man sieht von hier sogar, wer zu spät zur Arbeit kommt.'],
  Velokurier: ['Wie bleibt die Ladung trocken?', 'Mit einer Tasche, in der das Wasser draussen bleibt und der Geruch von Curry drinnen.', 'Klingeltest', 'Ding! Jetzt weiss sogar die Taube, dass ich Vortritt möchte.'],
  Konditorin: ['Warum fällt der Kuchen zusammen?', 'Der Ofen war zu früh offen. Auch ein Kuchen braucht mal seine Ruhe.', 'Zuckerguss', 'Du ziehst einen Stern über das Törtchen. Der letzte Zacken gilt als künstlerische Freiheit.'],
  Tontechniker: ['Was ist das leiseste Geräusch der Stadt?', 'Der Moment zwischen zwei Durchsagen am Bahnhof. Ich habe ihn auf Band.', 'Tonprobe', 'Eins, zwei … die Möwe antwortet auf Kanal drei.'],
  Kaffeerösterin: ['Wie erkennst du die richtige Röstung?', 'Die Bohnen knacken ein wenig wie Popcorn. Spätestens dann stehen alle Nachbarn vor der Tür.', 'Aromaprobe', 'Nuss, Kirsche, ganz wenig Rauch. Der Rauch kommt hoffentlich aus dem Röster.'],
  Illustratorin: ['Wie fängst du eine Zeichnung an?', 'Mit den Schatten. Dann weiss ich, wo ich Platz für die Sonne lasse.', 'Modell stehen', 'Einen Moment so bleiben. Perfekt, sogar die schiefe Mütze sitzt.'],
  Plattensammler: ['Welche Platte fehlt dir noch?', 'Das Livealbum von der Hafentreppe mit dem falsch gedruckten Datum.', 'Hülle drehen', 'Da ist die Unterschrift. Der Fleck daneben ist die berühmte Tomatensuppe von 1984.'],
  DJ: ['Wann wechselst du den Song?', 'Wenn die Leute an der Bar plötzlich mit den Füssen mitspielen, weiss ich, dass der nächste passt.', 'Song wünschen', 'Aufgeschrieben. Die Nachbarn haben sich übrigens schon wieder Stille gewünscht.'],
  Uhrmacherin: ['Was ist die älteste Uhr in der Stadt?', 'Die am Nordbahnhof. Sie geht vor, weil der Bahnhofsvorstand gern pünktlich schliesst.', 'Uhr stellen', 'Die kleine Krone rastet ein. Jetzt stimmt die Zeit bis auf die letzte Sekunde.'],
  Kinogast: ['Liest du vor dem Film die Kritik?', 'Nur hinterher. Ich will mich ohne fremde Hilfe über das Ende ärgern.', 'Platz tauschen', 'Du kriegst den Gangplatz. Ich verteidige derweil unser Popcorn.'],
  Koch: ['Was ist heute in der Pfanne?', 'Kartoffeln mit Rosmarin. Der Rosmarin vom Fenster ist der einzige Mitarbeiter ohne Lohnforderung.', 'Sauce kosten', 'Ein Löffel genügt. Die zweite Portion müsstest du dann bezahlen.'],
  Reisende: ['Was hast du im Koffer?', 'Eine Regenjacke, zwölf Postkarten und viel zu viele Bücher für eine Nacht.', 'Foto anbieten', 'Danke! Endlich ein Bild von mir, auf dem die Hälfte des Bahnhofs zu sehen ist.'],
  Zugbegleiter: ['Wo schläft man am besten im Zug?', 'Am Fenster, aber stell dir den Wecker. Ich habe schon Menschen bis in den Betriebshof begleitet.', 'Billett zeigen', 'Gültig bis zum Meer. Weiter fahren wir nur bei starkem Hochwasser.'],
  Nachtportier: ['Wer kommt um drei Uhr morgens?', 'Leute mit viel Gepäck und sehr schlechten Ausreden für den verlorenen Zimmerschlüssel.', 'Weckruf', 'Notiert. Falls das Telefon nicht reicht, nehme ich die Trompete.'],
  Botanikerin: ['Wann öffnen sich die Seerosen?', 'Bei Sonne schon morgens. Die weissen hier lassen sich immer etwas länger Zeit.', 'Blüte zählen', 'Acht Blüten, und auf der neunten sitzt ein Frosch. Den zählen wir nächstes Mal.'],
  Läufer: ['Wie lange trainierst du schon?', 'Seit der Bus einmal vor meiner Nase abgefahren ist. Das hat meinen Ehrgeiz geweckt.', 'Startzeichen', 'Auf die Plätze, fertig … das war die schnellste Taube in der Geschichte des Nordrings.'],
  Zeichnerin: ['Welche Farbe hat der Brunnen?', 'Gerade ist er blau. Wenn der rote Bus kommt, hat er Streifen.', 'Skizze ansehen', 'Die Flecken am Rand waren ein Regenschauer. Jetzt gehören sie zum Bild.'],
  Grossmutter: ['Wie lernt Jori den Schulweg?', 'Jeden Morgen darf Jori eine andere Farbe suchen. An der Strasse warten wir aufeinander.', 'Rätsel lösen', 'Zwei Räder, ein Lenker, keine Klingel. Jori meint, es sei das Velo vom Nachbarn.'],
  Hausbewohner: ['Was machst du gerne zu Hause?', 'Ich lasse beim Kochen das Fenster offen und höre unten die Strassenmusik.', 'Fensterblick', 'Von hier sieht man alle, die den Bus um eine Sekunde verpassen.'],
  Nachbar: ['Was steht im Treppenhaus?', 'Ein Regal für gelesene Bücher. Die Krimis wechseln am schnellsten den Stock.', 'Buch tauschen', 'Du bekommst den Krimi mit dem blauen Einband. Im letzten Kapitel fehlt zum Glück nur ein Rezept.'],
  Hauswart: ['Welche Treppe führt zu den Wohnungen?', 'Die Stockwerke sind neben dem Treppenaufgang angeschrieben.', 'Klingeln prüfen', 'Hier wohnt ein ganzer Chor. Die einzige stille Klingel gehört dem Dirigenten.'],
  Besuch: ['Bist du oft hier?', 'Meistens komme ich kurz vor Feierabend vorbei und bleibe dann viel zu lange.', 'Tipp tauschen', 'Beim nächsten Mal treffen wir uns am Wasser. Da hört man besser, wenn der Bus kommt.'],
  Barista: ['Wie schaffst du das Blatt im Milchschaum?', 'Mit einer ruhigen Hand und dem Glück, dass niemand in dem Moment eine Frage stellt.', 'Latte-Art', 'Ein Herz mit zwei Ohren. Wir nennen es heute Hauskatze.'],
  Service: ['Welcher Tisch macht am meisten Arbeit?', 'Der Ecktisch. Dort sitzt ein Herr, der seine Bestellung mit einer Skizze abgibt.', 'Karte zeigen', 'Die kleine Sonne markiert das Tagesgericht. Der Fleck ist ein verunglückter Espresso.'],
  Sportcoach: ['Was üben wir zuerst?', 'Gleichgewicht. Wer das beherrscht, kommt sogar mit dem schwankenden Stadtbus klar.', 'Dehnen', 'Ganz langsam nach rechts. Der Muskel hat jetzt verstanden, dass wir ihn meinen.'],
  Verkauf: ['Gibt es oft Reklamationen?', 'Gestern wollte jemand einen Regenschirm zurückgeben. Seit dem Kauf hatte es nie geregnet.', 'Etikett lesen', 'Die kleinen Zahlen sind der Preis. Die grossen sind mein Versuch, ihn freundlich aussehen zu lassen.'],
  Filmvorführung: ['Was passiert nach der Vorstellung?', 'Die Filmrollen kommen in ihre Büchsen. Die vergessenen Schals haben ein eigenes Regal.', 'Bild schärfen', 'Eine halbe Drehung. Jetzt kannst du auf dem Plakat sogar die falsche Telefonnummer lesen.'],
  Büro: ['Was ist das für ein Formular?', 'Ein Antrag auf weniger Formulare. Die zweite Seite braucht drei Unterschriften.', 'Stempeln', 'Erledigt. Mit dem roten Stempel sieht ein leeres Blatt sofort wichtig aus.'],
  Lagerlogistik: ['Wie findet ihr die richtige Kiste?', 'Jedes Regal hat eine Nummer. Nur das Regal mit den Nummern ist verschwunden.', 'Bestand zählen', 'Vier Kisten statt drei. Der Fehler in der Liste hat Nachwuchs bekommen.'],
  Werkstatt: ['Was reparierst du am liebsten?', 'Alte Motoren. Die sagen einem mit ihrem Klappern genau, was sie brauchen.', 'Lack prüfen', 'Im Tageslicht erkennt man die zweite Farbe. Den Kratzer nennen wir jetzt Zierstreifen.'],
  Empfang: ['Was wird am häufigsten abgegeben?', 'Einzelne Handschuhe. Wir könnten einen Laden für einhändige Menschen eröffnen.', 'Fundsachen', 'Schau mal nach dem Schlüssel mit dem kleinen Schuh. Den sucht seit gestern jemand.'],
  Rezeption: ['Wie findest du bei so vielen Paketen den Überblick?', 'Jede Lieferung bekommt eine Nummer. Nur der Paketbote hat seinen eigenen Stapel noch nie gefunden.', 'Hausplan lesen', 'Die erste Zahl ist die Etage, die letzte die Tür. 203 ist also im zweiten Stock die dritte Tür.'],
  Bankschalter: ['Was kostet eine Auskunft?', 'Die erste ist gratis. Für die zweite musst du schon einen Kredit aufnehmen.', 'Hausplan lesen', 'Hier ist die Filiale. Oben liegen die Büros. Am Lift kannst du die Etage wählen.'],
  Bodencrew: ['Wer gibt das Zeichen zum Start?', 'Wir melden die Piste frei. Der Tower hat das letzte Wort.', 'Windsack', 'Er zeigt zur Halle. Von der anderen Seite kommt heute der Wind.'],
  Reiseauskunft: ['Wie komme ich ans Meer?', 'Mit dem Stadtbus bis Muschelstrand. Die Möwen sagen dir, wann du aussteigen musst.', 'Fahrplan lesen', 'Das kleine H bezeichnet einen Halt. Die Fahrt kostet dich nur ein bisschen Zeit.'],
  Automatentechnik: ['Warum blinkt der Automat?', 'Er meldet einen neuen Rekord. Manchmal ist der Rekord auch nur meine letzte Reparaturzeit.', 'Knöpfe testen', 'Rot und Grün funktionieren. Der gelbe Knopf hat sich einen freien Nachmittag genommen.'],
  Flugtechnik: ['Wie lange dauert eine Wartung?', 'So lange, bis der letzte Haken auf der Liste sitzt. Der Kaffee ist dann meistens kalt.', 'Checkliste', 'Alle Markierungen stimmen. Sogar der Bleistift ist wieder da.'],
  Flugleitung: ['Wie behältst du alle im Blick?', 'Jede Maschine hat ein Rufzeichen. Nur die Möwen weigern sich beharrlich.', 'Towerfunk', 'Piste frei. Ein Kofferkarren meldet sich freiwillig für den nächsten Start.'],
  Materialdienst: ['Warum stehen hier so viele Spinde?', 'Jeder hat seinen eigenen. Die Schlüssel wohnen alle zusammen in einer Schachtel.', 'Schild lesen', 'Hinter der Markierung beginnt gesperrtes Gelände. Hier endet die Führung.'],
  Rettungsdienst: ['Wohin fährt der Wagen?', 'Ins Krankenhaus Westkai. Die Kolleginnen dort wissen schon Bescheid.', 'Platz machen', 'Danke. Lass uns den Weg zwischen der Trage und dem Wagen frei.'],
  Kind: ['Was war heute das Beste?', 'Eine Ente ist eine ganze Runde mit uns spaziert.', 'Abklatschen', 'Gib fünf! Das hat bis zur Schaukel geklatscht.'],
  Polizist: ['Was passiert bei einer Meldung?', 'Die Wache nimmt sie auf. Die nächste freie Streife fährt dann zum gemeldeten Ort.', 'Auskunft', 'Fahrzeuge bitte abseits der Kreuzung abstellen. Dort ist die Sicht ohnehin schon schlecht.'],
  Popcornverkäuferin:['Warum hört man es noch knallen?', 'Ich gebe die letzten Körner immer erst hinein, wenn die erste Vorstellung beginnt.', 'Lieblingssorte', 'Zimt und Salz. Probier mal.'],
  Saftmixer:['Woher kommen die Äpfel?', 'Vom Hof oberhalb des Hafens. Der Fahrer liefert sie im Morgengrauen.', 'Saft des Tages', 'Heute gibt es Apfelsaft, morgen Birne.'],
  Fahrer: ['Wie läuft der Verkehr?', 'Am Markt stockt es immer. Sonst komme ich ganz gut durch.', 'Weg fragen', 'Schau auf der Karte nach dem Ziel. Am Abend sind die Nebenstrassen angenehmer.'],
  Bergmann: ['Was ist aus der Grube geworden?', 'Der letzte Wagen steht noch da, wo mein Grossvater ihn abgestellt hat. Auf den Lohn wartet er angeblich heute noch.', 'Erz ansehen', 'Das grüne Muster hat das Kupfer hinterlassen. Einmal Regen und der ganze Hang duftet nach alten Münzen.'],
  Höhlenführerin: ['Woher kommen die kleinen Sterne?', 'Die Kristalle werfen das Licht zurück. Nach Regen sieht es hier aus wie am Nachthimmel.', 'Echo rufen', 'Hoi! … Hoi! … Hoi! Zumindest die Höhle grüsst immer zurück.'],
};

const fallback = ['Was war heute bei dir los?', 'Ich wollte nur kurz raus. Inzwischen kenne ich den ganzen Fahrplan.', 'Ortstipp', 'Am Kai beginnt mein Lieblingsweg. Folge einfach den Laternen.'];

const types = ['herzlich', 'eilig', 'vorsichtig', 'mürrisch', 'mutig', 'trocken'];
const seed = id => {
  let h = 37;
  for (const c of String(id)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return h;
};

export const personalityOf = actor => actor.personality || types[seed(actor.id) % types.length];

function tradeFor(actor) {
  const role = actor.kind === 'child' ? 'Kind' : actor.kind === 'police' ? 'Polizist' :
    actor.id === 'driver' ? 'Fahrer' : actor.role;
  return Object.hasOwn(trades, role) ? trades[role] : fallback;
}

const choreQuestions = {
  puzzle: ['Welches Teil fehlt noch?', 'Ein winziges Stück Himmel. Wenn ich es nicht finde, klebe ich dort eine Möwe hin.'],
  letters: ['Wer hat dir geschrieben?', 'Mein Grossvater hat meiner Grossmutter jeden Tag vom Hafen geschrieben. Die beiden wohnten drei Türen auseinander.'],
  accounts: ['Was ist denn so teuer geworden?', 'Ich habe jeden Kaffee einzeln aufgeschrieben. Jetzt überlege ich, mir eine Thermoskanne zu kaufen.'],
  hinge: ['Hält das Scharnier wieder?', 'Ja, aber jetzt schliesst die Tür so leise, dass ich ständig nachsehe, ob sie zu ist.'],
  music: ['Was hörst du gerade?', 'Eine alte Aufnahme vom Hafenfest. Mein Vater klatscht immer einen Schlag zu früh.'],
  register: ['Stimmt die Kasse?', 'Jetzt schon. Die letzte Münze klebte unter dem Bonrollenhalter.'],
  stock: ['Was fehlt im Regal?', 'Die Lieferung aus dem Hafen. Ich lasse die unterste Reihe frei, dann muss ich die schweren Kisten nur einmal heben.'],
  pour: ['Warum klopfst du mit der Kanne?', 'Damit die grossen Luftblasen platzen. Für die feinen Linien brauche ich ganz glatten Schaum.'],
};
export function occupationQuestion(actor) {
  if(actor.lichtHost){
    const {choice,text}=actor.lichtHost;
    return {choice,text,emotion:'happy'};
  }
  if (Object.hasOwn(choreQuestions, actor.choreName)) {
    const [choice, text] = choreQuestions[actor.choreName];
    return { choice, text, emotion: 'happy' };
  }
  const [choice, text] = tradeFor(actor);
  return { choice, text, emotion: 'happy' };
}

export function witnessReply(a, state) {
  const event = a.witnessed;
  if (!event || !a.adult || a.storyActor || a.animal || a.kind === 'child' ||
      !(state.time >= event.at && state.time < event.at + 60)) return null;
  if (event.kind === 'shot') return { choice: 'Hat jemand die Polizei gerufen?',
    text: event.reported ? 'Ja, ich habe der Wache den Ort durchgegeben. Bitte bleib in Deckung.' :
      'Ich habe den Schuss gehört und bin losgerannt. Ich weiss nicht, wer angerufen hat.', emotion: 'afraid' };
  if (event.callUntil) return { choice:'Wen hast du angerufen?',
    text:event.kind==='crash' ? 'Die Verkehrszentrale. Die müssen die Strasse sichern, bevor noch etwas passiert.' :
      event.kind==='fight' ? 'Den Rettungsdienst. Ich bleibe hier und zeige ihnen, wo die verletzte Person liegt.' :
      'Die Wache. Ich war nah genug, um den Überfall zu sehen. Sie haben meine Nummer für Rückfragen.', emotion:'afraid' };
  if (event.kind === 'fight') return { choice:'Was ist passiert?', text:'Plötzlich hat jemand zugeschlagen. Ich warte hier auf den Rettungswagen.', emotion:'afraid' };
  if (event.kind === 'robbery') return { choice: 'Wie geht es dir nach dem Überfall?',
    text: a.family ? 'Ich will nur mit meiner Familie nach Hause.' : a.kind === 'worker' ?
      'Ich habe den Leuten den Ausgang gezeigt. Jetzt zittern mir die Knie.' : 'Ich hatte Angst, dass ich als Nächstes dran bin.', emotion: 'afraid' };
  return { choice: 'Hast du den Unfall gesehen?',
    text: a.family ? 'Ich habe sofort die Kleinen von der Strasse geholt.' :
      'Ich habe den Krach gehört und bin zur Seite gesprungen. Wie es passiert ist, weiss ich nicht.', emotion: 'surprised' };
}

export function roleAction(actor, state = {}) {
  if (!actor || actor.animal) return null;
  if (actor.crew && crewWary(state)) return { choice: 'Abstand halten', text: 'Heute nicht. Lass uns in Ruhe.', emotion: 'angry' };
  if (actor.fleeUntil > state.time || actor.intruder && !actor.welcomes || keepsDistance(state,actor)) {
    return { choice: 'Entschuldigen', text: 'Gut. Bitte lass uns jetzt etwas Platz.', emotion: 'confused' };
  }
  const concern = witnessReply(actor, state);
  if (concern) return { ...concern, choice: 'Nachfragen' };
  if(actor.duty)return shiftChoice(actor,state);
  if(actor.lichtHost)return hostAction(actor);
  const [, , choice, text] = tradeFor(actor);
  return { choice, text, emotion: 'happy' };
}

const maxIncidents = 256;
const dayOf = state => Number.isSafeInteger(state.day) && state.day > 0 ? state.day : 1;

// An incident belongs to the individual, or to the register in a shop.
// Keep a hard bound for imported JSON and prevent an overfull journal from
// deleting today's oldest incident and paying the same victim out twice.
export function loadNeighbours(saved) {
  const incidents = [], seen = new Set();
  for (const item of Array.isArray(saved?.incidents) ? saved.incidents.slice(-maxIncidents) : []) {
    if (!item || typeof item.id !== 'string' || !item.id.length || item.id.length > 112 ||
        !Number.isSafeInteger(item.day) || item.day < 1 || seen.has(item.id)) continue;
    seen.add(item.id);
    incidents.push({ id: item.id, day: item.day, ...(item.refused===true ?
      {refused:true,...(item.duel===true?{duel:true}:{})} : {}) });
  }
  const stage = saved?.canal;
  const peace=saved?.peace;
  const topics=Array.isArray(saved?.topics)?saved.topics.slice(-14).filter(id=>typeof id==='string' && /^[a-z]{1,24}$/.test(id)):[];
  return { incidents, ...(topics.length?{topics}:{}), canal: Number.isInteger(stage) && stage >= 0 && stage <= 4 ? stage : 0,
    ...(Number.isSafeInteger(peace?.day) && peace.day>0 && Number.isInteger(peace.mask) && peace.mask>0 && peace.mask<=7?
      {peace:{day:peace.day,mask:peace.mask}} : {}),
    ...([-2,-1,1,2].includes(saved?.resistance) ? {resistance:saved.resistance} : {}),
    ...(saved?.streets?{streets:loadStreetRecord(saved.streets)}:{}) };
}

export function saveNeighbours(state) {
  const { incidents, ...progress } = loadNeighbours(state.neighbours);
  return { ...progress, incidents: incidents.filter(it => it.day <= dayOf(state) && it.day >= dayOf(state) - 1) };
}

// The three crew members stay within sight of the alley. The errand can
// resume from any member without taking over a campaign or phone waypoint.
export const canalCrew = [
  ['rika', 'Rika', 'Chefin', -151, 78, 'mutig'],
  ['jaro', 'Jaro', 'Fahrer', -159, 88, 'eilig'],
  ['zora', 'Zora', 'DJ', -139, 90, 'trocken'],
];
const handoffs = [
  ['rika', 'Kann ich im Hof helfen?', 'In einem geklauten Radio steckte Dils alte Kassette. Bring ihr die Aufnahme zurück. Frag Jaro links im Hof nach dem Radio.'],
  ['jaro', 'Wo ist Dils Kassette?', 'Die steckte noch im Schacht. Hier, nimm sie. Das Band hängt raus. Zora rechts im Hof hat eine ruhige Hand.'],
  ['zora', 'Kannst du das Band retten?', 'Einmal mit dem Stift aufwickeln … da! Dil singt beim letzten Werftfest. Bring ihr die Kassette an den nördlichen Eingang bei Nummer 9.'],
  ['dil', 'Deine Aufnahme vom Werftfest', 'Die zweite Stimme ist meine Mutter. Ich hatte ganz vergessen, wie wir zusammen klingen. Hier, für deinen Weg. +$18 · +2 Ansehen'],
];
export function crewWary(s) {
  return canalCrew.some(([id]) => keepsDistance(s,{id}));
}
export function canalQuestion(s, a) {
  if (!a.crew && a.id !== 'dil') return null;
  const stage = s.neighbours?.canal ?? 0;
  if (a.crew && crewWary(s)) return { choice: 'Ist zwischen uns alles klar?',
    text: 'Du hast jemanden von uns angegriffen. Bring das erst wieder in Ordnung. Wir halten zusammen.', emotion: 'angry' };
  if (stage === 4) return { choice: 'Läuft das Band noch?', text: a.crew ?
    'Dil lässt uns beim nächsten Hoffest auflegen. Du stehst auf der Gästeliste.' : 'Zora hat mir eine Kopie gemacht. Das Original bleibt bei mir.', emotion: 'love' };
  const [id, choice, text] = handoffs[stage];
  if (a.id === id) return { choice, text, canalStep: stage, emotion: 'happy' };
  return { choice: 'Die Kassette vom Werftfest?', text: [
    'Frag Rika im schmalen Durchgang zwischen den Häusern 9 und 10. Sie kennt die ganze Geschichte.',
    'Jaro steht auf der Westseite des Hofs, vor Haus 11. Er hatte das Radio zuletzt.',
    'Zora ist auf der Ostseite, vor Haus 12. Sie kriegt sogar das alte Band wieder hin.',
    'Geh zu Dil an der Kanalstrasse 9, aussen an der Nordseite. Sie wartet auf die Aufnahme.',
  ][stage], emotion: 'confused' };
}
export function advanceCanal(s, a, step) {
  if (!Number.isInteger(step) || !a.adult || a.animal || a.storyActor || a.kind === 'child' ||
      a.fleeUntil > s.time || remembersRobbery(s, a) || canalQuestion(s, a)?.canalStep !== step) return false;
  s.neighbours ??= loadNeighbours();
  s.neighbours.canal = step + 1;
  if (step === 3) {
    s.money += 18;
    if (s.life) s.life.reputation = Math.min(100, s.life.reputation + 2);
  }
  return true;
}

export const hasMet = (state, actor) => !!state.journal?.contacts?.some(c => c.id
  ? c.id === actor.id : c.name === actor.name && c.role === actor.role);

export const sameSpace = (state, actor) => (actor.interior || null) === (state.interior || null) &&
  (!state.interior || actor.storyActor || (actor.unit || '') === (state.unit || ''));

const registerTypes = new Set(['shop', 'shopping', 'pizzeria', 'cafe', 'restaurant', 'arcade', 'cinema', 'garage']);
const officialRooms = new Set(['barracks', 'police', 'tower', 'bank', 'hospital', 'prison', 'clinic', 'jail']);
export const shopKeeper = a => a.kind === 'worker' && registerTypes.has(a.roomKind);
export const officer = a => a.kind==='police' || a.role==='Polizist' || a.role==='Polizistin' ||
  a.id==='police' || a.roomKind==='police' && a.kind==='worker';

export function walkAway(s,a) {
  if (!a?.adult || !a.visible || a.family || a.storyActor || a.animal || a.responder || a.intruder ||
      a.seat || officer(a) || keepsDistance(s,a) || a.chaseAgain>s.time || a.fleeUntil>s.time || a.resistUntil>s.time ||
      s.inCar || a.pose==='down' || !sameSpace(s,a) || Math.hypot(a.x-s.x,a.z-s.z)>6) return;
  const mood=personalityOf(a);
  const line={
    'mürrisch':'Weglaufen kannst du gut. Und was wird aus unserer Abmachung?',
    eilig:'Moment! Sag mir schnell, ob ich warten soll!',
    herzlich:'Hey, warte! Ich wollte dir noch was zeigen.',
    mutig:'Wir waren noch nicht fertig.',
    trocken:'Interessantes Ende. Fehlt nur noch der Abspann.'
  }[mood];
  if (!line) return;
  a.chaseAgain=s.time+35;
  a.talkUntil=0;
  a.followUpUntil=s.time+(a.kind==='worker' ? .65 : 1.65);
  a.detour=null;
  express(a,mood==='mürrisch'?'angry':'confused',a.followUpUntil+.45);
  s.events.push({type:'subtitle',speaker:a.name,person:a.id,text:line});
}

function victimId(actor) {
  return shopKeeper(actor) ? 'shop:' + actor.interior : actor.id;
}

export function remembersRobbery(state, actor) {
  const id = victimId(actor), day = dayOf(state);
  return !!state.neighbours?.incidents?.some(it => (it.id === id || it.id === actor.id) && it.day >= day - 1 && it.day <= day);
}
export const keepsDistance=(s,a)=>remembersRobbery(s,a)||hasGrudge(s,a);

export const atSchool = state => state.interior==='b:-1:0:3';

// Keep all contextual threats out of protected spaces and story scenes.
// The normal conversation options remain available there.
export function civilianTarget(state, actor) {
  if (!actor || actor.adult!==true || actor.animal || actor.family || actor.kind === 'child' || actor.responder ||
      actor.protected || actor.teacher || actor.role==='Lehrperson' || atSchool(state) || state.jail ||
      actor.storyActor || actor.kind === 'medic' || actor.pose === 'patient' ||
      officer(actor) || actor.kind === 'guard' || officialRooms.has(actor.roomKind) ||
      actor.id==='driver' && actor.until>state.time ||
      actor.id === 'toni' || actor.id === 'rosa' || actor.unhoused || state.customCast ||
      state.rating === 'friendly' || state.swimming || state.climb || state.onTrain || state.busRide ||
      actor.pose === 'down' || !sameSpace(state, actor)) return false;
  return true;
}

export function eligibleVictim(state, actor) {
  if(!civilianTarget(state,actor) || state.streetResistance || state.streetDuelCall ||
    state.police?.surrender?.defeated || actor.fleeUntil>state.time || actor.resistUntil>state.time) return false;
  const day = dayOf(state), id = victimId(actor);
  let today = 0;
  for (const item of state.neighbours?.incidents ?? []) {
    if (item.day !== day) continue;
    if (item.id === id) return false;
    today++;
  }
  return today < maxIncidents;
}

function express(actor, emotion, until) {
  actor.emotion = emotion;
  actor.emotionAge = 0;
  actor.reactionUntil = until;
}

const streetReactions = {
  mutig: { frequency: 10, pose: 'talk', style: 'pressure', text: 'Ich behalte mein Portemonnaie. Geh, solange du noch kannst.' },
  'mürrisch': { frequency: 7, pose: 'talk', style: 'heavy', text: 'Du hast mich gehört. Noch einen Schritt und ich wehre mich.' },
  trocken: { frequency: 5, pose: 'talk', style: 'patient', text: 'Meinst du das ernst? Ich gehe hier jedenfalls nicht weg.' },
  eilig: { frequency: 3, pose: 'talk', style: 'quick', text: 'Ausgerechnet jetzt. Lass mich durch, sonst wehre ich mich.' },
  herzlich: { frequency: 3, pose: 'talk', style: 'patient', text: 'Ich will keinen Streit. Aber das Geld bleibt bei mir.' },
  vorsichtig: { frequency: 2, pose: 'step', style: 'quick', text: 'Stopp. Keinen Schritt näher. Ich lasse mich nicht anfassen.' }
};

function streetResistance(s,actor,food,shop,temperament,day) {
  if (food || shop || s.interior || s.rating !== 'brutal' || s.detained || s.arrest || s.defeat ||
    s.knockedAt != null || s.ferry || s.seat || s.crossing || s.construction?.operating ||
    actor.seat || Math.hypot(actor.x - s.x, actor.z - s.z) >= 4) return null;
  // The armed canal crew draw at range instead of charging. Their warning
  // window is a separate encounter and must not spend a passer-by's turn.
  if(actor.crew && Math.hypot(actor.x-s.x,actor.z-s.z)>2.65)return null;
  const profile = streetReactions[actor.crew ? 'mutig' : temperament] || streetReactions.trocken;
  // Mix the daily seed so adjacent actors and days don't share the same roll.
  let roll = seed(day+'/stance/'+actor.id);
  roll = Math.imul(roll ^ (roll >>> 16),0x45d9f3b);
  roll = Math.imul(roll ^ (roll >>> 16),0x45d9f3b);
  const chance = ((roll ^ (roll >>> 16)) >>> 0) % 10;
  // One challenger per three first encounters. A positive count is the
  // number passed over, a negative one is the remainder after a challenge.
  // Store it with the wallet journal, so a reload cannot reroll the group.
  const journal = s.neighbours ??= {};
  const count = journal.resistance || 0;
  const fights = count===2 || count>=0 && chance<profile.frequency;
  journal.resistance = fights ? count-2 : count+1;
  return fights ? profile : null;
}

// Only commit this after the UI has confirmed the action and rechecked reach.
export function resolveRobbery(state, actor, food=false) {
  if (!eligibleVictim(state, actor)) return null;
  if (food && (!state.life || !['pizzeria','restaurant','cafe'].includes(actor.roomKind) ||
      !shopKeeper(actor) || state.life.meal>=999)) return null;
  const shop = shopKeeper(actor), temperament = personalityOf(actor);
  const day = dayOf(state), id = victimId(actor), t = state.time || 0;
  const number = seed(id + '/' + day);
  const duel = streetResistance(state,actor,food,shop,temperament,day);
  const brave = !food && (!!duel || temperament === 'mutig' || temperament === 'mürrisch' && number % 3 === 0);
  const resisting=brave && !duel && state.rating==='brutal' && (actor.crew || state.life?.item==='pistol');
  const armed=resisting && (actor.crew || number%4===0);
  const amount = brave || food ? 0 : shop ? 28 + number % 42 : 3 + number % 16;
  const previous = saveNeighbours(state).incidents.filter(item => item.id !== id);
  const current = previous.filter(item => item.day === day);
  const older = previous.filter(item => item.day < day);
  state.neighbours ??= {};
  state.neighbours.incidents = [...older, ...current, { day, id,
    ...(resisting || duel ? {refused:true} : {}), ...(duel ? {duel:true} : {}) }].slice(-maxIncidents);
  damageTrust(state, actor);
  state.money = (state.money || 0) + amount;
  if(food) state.life.meal++;
  actor.talkUntil = actor.bumpUntil = actor.startledUntil = actor.retryAt = 0;
  actor.detour = actor.goal = null;
  actor.heading = Math.atan2(state.x - actor.x, state.z - actor.z);
  actor.escape = { x: actor.x - Math.sin(actor.heading) * 8, z: actor.z - Math.cos(actor.heading) * 8 };
  actor.fleeUntil = brave ? 0 : t + 5.4;
  actor.nextEscape=0;
  actor.resistUntil = brave ? t + (duel ? 7 : resisting ? 5 : 3) : 0;
  actor.counter = resisting ? {armed,at:t+2.2,hits:0,cash:3+number%16,day} : null;
  if (duel) {
    const pending = { actor, day, cash:3+number%16, until:actor.resistUntil, profile:duel, started:false };
    state.streetResistance = pending;
    actor.streetResistance = duel;
  }
  actor.followUpUntil=0;
  const emotion = duel?.style === 'quick' ? 'afraid' : brave ? 'angry' : 'afraid';
  express(actor, emotion, t + 6.4);
  actor.pose = duel?.pose ?? (resisting ? armed?'aim':'talk' : brave ? 'phone' : 'run');
  actor.task = duel ? 'Wehrt sich gegen den Überfall' : brave ? 'Meldet den Überfall' : 'Sucht Schutz';
  state.disturbance = { kind: 'robbery', victim: actor.id, at: t, x: actor.x, z: actor.z };
  if(food||brave||shop)cut(state,food?'food-theft':armed?'draw':resisting||duel?'resist':brave?'refusal':'till-take',actor,{priority:true});
  else if(Math.hypot(actor.x-state.x,actor.z-state.z)<=1.92&&state.rating==='brutal')
    cycle(state,'hold-up',['snatch','give-in','shake-down','caught'],actor);
  else cycle(state,'handover',['give-in','caught'],actor);
  const words = brave ? [
    'Die Kasse bleibt zu. Die Polizei ist schon am Telefon!',
    'Meine Antwort ist nein. Ich rufe jetzt die Wache.'
  ] : shop ? [
    'Nimm das Geld aus der Kasse und geh. Die Leute hier können nichts dafür!',
    'Da, die Tageseinnahmen! Ich will nur, dass alle sicher rauskommen.'
  ] : [
    'Hier, das ist alles. Lass mich bitte durch!',
    'Nimm das Geld. Ich will nur nach Hause.',
    'Gut, du hast mein Portemonnaie. Lass mich jetzt in Ruhe!'
  ];
  const text=food ? 'He! Dafür hast du nicht bezahlt! Ich melde das.' :
    duel?.text ?? (armed ? 'Geh weg! Ich habe auch eine Waffe.' : resisting ? 'Vergiss es. Noch einen Schritt und ich wehre mich!' :
    words[brave ? Number(!shop) : number % words.length]);
  return { amount, text, resisting:resisting || !!duel, duel:!!duel, armed, food, emotion,
    reports: !duel, shop, brave, name: actor.name || 'Zeuge' };
}

// The actor can be recreated when the crowd refreshes. Spend the refusal
// against the same daily receipt as a direct handover, never against the mesh.
export function claimWallet(s,actor,counter=actor.counter) {
  if(!(counter?.cash>0))return false;
  const receipt=s.neighbours?.incidents?.find(i=>i.id===victimId(actor) && i.day===counter.day);
  if(!receipt?.refused || receipt.duel && (s.streetResistance!==counter || counter.actor!==actor))return false;
  delete receipt.refused;
  delete receipt.duel;
  return true;
}

export function startTalking(state, actor) {
  if (actor.animal || actor.fleeUntil > state.time || actor.resistUntil > state.time) return;
  actor.followUpUntil=0;
  actor.talkUntil = state.time + 3.5;
  actor.heading = Math.atan2(state.x - actor.x, state.z - actor.z);
  if (!actor.seat) actor.pose = 'talk';
}

export const bumpLines = {
  herzlich: ['Alles in Ordnung? Wir haben wohl beide die gleiche Lücke gesehen.', 'Hoppla! Komm, ich lass dich durch.'],
  eilig: ['Ich komme schon zu spät zur Arbeit!', 'Oh nein, mein Bus! Darf ich mal durch?'],
  vorsichtig: ['Bitte ein bisschen Abstand.', 'Uff. Ich hätte fast meinen Kaffee fallen lassen.'],
  mürrisch: ['Das ist ein Trottoir und keine Bowlingbahn.', 'Meine Füsse sind Privatgrund!'],
  mutig: ['Halt. Wir passen hier auch zu zweit durch.', 'Eins nach dem anderen. Du nimmst die linke Seite.'],
  trocken: ['Meine Versicherung kennt dich bald beim Vornamen.', 'Glückwunsch. Das war der langsamste Unfall des Tages.'],
};

export function bumpPerson(state, actor) {
  const time = state.time ?? 0;
  if (!actor?.visible || !actor.id || state.inCar || state.onRoof || actor.animal || actor.pose === 'down' ||
      actor.fleeUntil > time || actor.resistUntil > time || actor.talkUntil > time || actor.bumpAgainAt > time ||
      !sameSpace(state, actor) || Math.hypot(actor.x - state.x, actor.z - state.z) > 1.15) return false;
  const mood = personalityOf(actor), lines = bumpLines[mood] ?? bumpLines.vorsichtig;
  const wary=keepsDistance(state,actor);
  const text = wary?'Lass mich in Ruhe.':actor.kind === 'child' ? 'Hoppla! Ich bleib lieber bei ' + (actor.relative || 'meiner Familie') + '.' :
    lines[(seed(actor.id) + Math.floor(time / 12)) % lines.length];
  actor.bumpUntil = time + (mood === 'eilig' ? 0.42 : 1.05);
  actor.bumpAgainAt = time + 7;
  actor.heading = Math.atan2(state.x - actor.x, state.z - actor.z);
  const rude = wary || mood === 'mürrisch' || mood === 'eilig';
  express(actor, actor.kind === 'child' ? 'confused' : rude ? 'angry' : mood === 'herzlich' ? 'happy' : 'confused', time + 1.8);
  actor.remark = text;
  if (!actor.seat) actor.pose = 'talk';
  if (!(state.bumpSubtitleUntil > time)) {
    state.events?.push({ type: 'subtitle', speaker: actor.name, text, person: actor.id });
    state.bumpSubtitleUntil = time + 2;
  }
  return true;
}
