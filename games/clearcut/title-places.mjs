// Both the title sequence and the optional map filter use these place names.
// Destinations refer to existing game objects. No scene can launch a mission.
const summit={
  scene:'summit',place:'Himmelsgrat',action:'Mit dem Bike vom Gipfel ans Meer.',
  marker:'down:crown',tip:'Nimm die Gipfelbahn. Oben beim Leihvelo startet „Vom Gipfel zum Meer“ mit 36 Toren.'
};

const nightPlaces=[
  {scene:'vault',place:'Stadtbank',movie:'bank',action:'Knack den Tresor. Raus durch die Hintertür.',
    civic:'bank',tip:'Kapitel 2 · Frag Juri nach dem Code. Mit der Beute kannst du durch die grüne Personaltür verschwinden.'},
  {scene:'drive',place:'Inver',action:'Bis zur Sperre im Auto. Dann zu Fuss.',
    marker:'inver',tip:'Kapitel 4 · Hol nach dem Versteck das Auto an der Heimgarage. Steig vor der Schranke aus.'},
  {scene:'market',place:'Nachtmarkt',action:'Bei Nela kauft man ohne Quittung.',
    civic:'nightMarket',tip:'Kapitel 5 · Unter den Gleisen verkauft Nela Ausrüstung und Proviant. Denk an die Miete.'},
  {scene:'rail',place:'Kupfertal',action:'Zieh auf dem Zugdach die Notbremse.',
    operation:'express',tip:'Weiche den Signalen aus. Zerstöre die beiden gelben Sperren und zieh die Notbremse.'},
  summit,
  {scene:'spire',place:'Lichtbrück',action:'Klau das Funkgerät auf Dach 78.',
    operation:'dach',tip:'Schalte beide Störsender aus. Voss hat das Funkgerät am Landeplatz.'},
  {scene:'sunset',place:'Alte Werft',action:'Hol die Akte. Flieh mit dem Boot.',
    operation:'werft',tip:'Triff die gelben Schaltkästen, heb den Container an und flieh mit dem Boot.'}
];

const dayPlaces=[
  {scene:'moon',place:'Westkai',action:'Mit der Fähre nach Lichtbrück.',
    marker:'strait-west',tip:'Geh zu Fuss zum Anleger am Inselkai. Am anderen Ufer erreichst du die Hochbahn am Osttor.'},
  {scene:'passenger',place:'Kupfertal',action:'Mit der Inselbahn durch die Berge.',
    marker:'rail-copper',tip:'Steig am Bahnsteig ein. Die Inselbahn verbindet sechs Halte vom Hafen bis zum Flughafen.'},
  {scene:'skyline',place:'Lichtbrück',action:'Mit der Hochbahn zur Nadel aus Licht.',
    marker:'rail-nadel',tip:'Nimm die Linie L zur Nadel aus Licht. Direkt neben der Station steht der 256 Meter hohe Turm.'},
  summit
];

const afterInver=[
  {scene:'flight',place:'Werkstatt West',movie:'inver',action:'Mit Tobi über die Dächer fliehen.',
    marker:'b:-1:0:landmark',tip:'Hier hat Tobi dich abgesetzt. Park vor der Werkstatt und ändere in der Garage für $10 die Lackfarbe.'},
  ...nightPlaces
];

export function titlePlaces(night,film){
  if(!night)return dayPlaces;
  return film?.inver?.done===true?afterInver:nightPlaces;
}

// Never replace campaign progress, even for a completed slot. An operation
// marker is only an address until the player is eligible and interacts there.
export function scenePins(state,registry){
  const night=state.rating==='brutal';
  return titlePlaces(night,state.film).map(info=>{
    const point=info.operation?registry.operation(info.operation):
      info.civic?registry.entrance(info.civic):registry.marker(info.marker);
    let status='';
    let tip=info.tip;
    if(info.scene==='summit'&&state.hill?.crown){
      const {hits,time,medal}=state.hill.crown;
      status=['','Bronze','Silber','Gold'][medal]+' · '+hits+'/36 Tore · '+String(time).replace('.',',')+' s';
    }
    if(info.operation){
      if(state.film?.scene!=='free')status='Nach der Hauptstory';
      else if(state.stars)status='Erst die Fahndung abschütteln';
      else {
        const record=state.operations?.[info.operation];
        status=record?.wins?'Erneut zu Fuss starten':'Zu Fuss starten';
        if(record?.best)status+=' · Rekord '+record.best;
      }
    }
    if(info.scene==='vault' && state.film?.scene==='free')tip='Kapitel 2 ist vorbei. Die Stadtbank bleibt begehbar. Der Überfall gehört zur Hauptstory.';
    if(info.scene==='drive' && state.film?.inver?.done)tip='Die Sperre ist gefallen. Die Küstenstrasse führt weiter zum Inselkai.';
    if(info.scene==='drive' && state.film?.scene==='free' && !state.film?.inver?.done){
      tip=registry.missedInver?'Geh ohne Fahndung zu Fuss zur Heimgarage an der Marktgasse 17. Dort beginnt Tobis Fahrt nach Inver.':
        'Die Fahrt zur Sperre gehört zur Hauptstory. Folge der Küstenstrasse zum Inselkai.';
    }
    return {...point,scene:info.scene,name:info.place,action:info.action,status,tip,movie:info.movie,
      alias:[point.name,point.alias,info.action,info.place,'Titelbild Schauplatz Schauplätze'].filter(Boolean).join(' ')};
  });
}
