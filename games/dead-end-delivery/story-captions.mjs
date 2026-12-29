// Screen text only. The German source owns the edit points and voice keys.
// Keep city names recognisable on signs and in the player's navigation.
const english={
  ward:['01  /  Marktgasse 17 · Flat 101','Seven dollars, that’s all I’ve got.','$180 by tomorrow morning or I’m out.'],
  notice:['01  /  Final notice','Sofia wants the rent.','She changes the locks tomorrow.'],
  decision:['01  /  The decision','I asked for a loan three times.','Fine. I’m done asking.'],
  bank:['02  /  City Bank · Late shift','Get the cash. Get out.','Damn. Why did it have to be Juri?'],
  dispatch:['02  /  Westkai dispatch','Bank alarm in Westkai.','Unit 13 is on the way.'],
  charge:['02  /  Last resort','It’s set.','Move!'],
  blast:['02  /  Behind steel','[Bang]','We’re clear!'],
  spark:['02  /  No turning back','Got it!','Run!'],
  echo:['02  /  Echo','[Bang]','Shit!'],
  lookout:['03  /  Kanalhof garage','Shut the door. Cops!','They drove past. Kira’s at the table.'],
  arrival:['03  /  Back room','[Footsteps]','Come in. I’m at the table.'],
  parcel:['03  /  Kira’s table','Here’s the bag, Kira.','For your rent.'],
  knock:['03  /  Kanalhof','But the street was empty…','Police! Open up!'],
  warning:['04  /  A call from Tobi','The cops know where you live.','Take your car. A7 to Inver!'],
  backseat:['04  /  Back seat','Under the jacket!','It’s from Kira.'],
  contract:['05  /  First job','You’ll need a scope.','Get the sniper rifle from Nela.'],
  inver:['04  /  The last skid','Hold on, Milo! We’re flying over the harbour.','Next time I’ll take the bus.'],
  shower:['04  /  Marktgasse 17','Home at last.','A moment of peace.'],
  cancelled:['05  /  Outstanding rent','Sofia’s dead.','We’ve written off your rent.'],
  vanish:['Under Westkai  /  The trail','A hole!','He’s in the sewer!'],
  barred:['Under Westkai  /  The open cell','The grate’s open!','I’m going down.'],
  nordglas:['07  /  Final notice','Tower clear. Everyone is out.','The signal is gone.'],
  tracker:['Felsenpass  /  The signal','Bigfoot.','What’s flashing on its neck?'],
  airstrip:['Airfield  /  H7','Crate secured.','Take H7!'],
  reprise:['05  /  The receipt','The rent’s paid.','Why am I still shaking?'],
  drain:['Block B  /  Under the city','I’m through.','Damn, it’s cold!'],
  hatch:['Block B  /  Back on top','Just the lid…','Fresh air!'],
  receipt:['City Bank  /  Fourth application','Can I appeal?','That costs extra.'],
  silence:['Kanalhof  /  Radio silence','Unit 13, come in.','Send help!'],
  pulse:['A&E  /  Handover','Gunshot wound! Move!','Got a pulse. Keep going!'],
  vacant:['Night patrol  /  Exhibit A','Got the cuffs.','Where’s the rest?'],
  bounced:['Block B  /  Official channels','Who reads this?','The warden himself.'],
  sleeve:['Security  /  The trophy','Is he gone?','Yeah, with my trousers.'],
  poppy:['Komet  /  Back in the bakery','Mohn, where’ve you been?','[Purring]'],
  line13:['Berth 13  /  First crossing','Ring twice.','Route 13 is open to everyone!'],
  gala13:['Berth 13  /  Guest list','Lights on!','Show your room key to board.'],
  projector:['The lost minute  /  Matinee','Lights out, class.','See the harbour railway?'],
  broadcast:['The lost minute  /  On air','We’re live!','Westkai’s watching!'],
  ladle:['Golden Spoon  /  Lunch','Soup’s ready!','There’s our prize.'],
  gavel:['Golden Spoon  /  Lot 13','Sold!','Behind glass from now on.'],
  courtyard:['Mara’s B-side  /  The yard','Turn it up, Milo.','The whole yard’s dancing tonight.'],
  waltz:['Mara’s B-side  /  Just us','Your record, Mara.','Then put on the A-side.']
};

export function filmText(id,scene,language) {
  if(language==='en'&&Object.hasOwn(english,id))return {lang:'en',lines:english[id]};
  return {lang:'de',lines:[scene[0],scene[2],scene[3]]};
}
