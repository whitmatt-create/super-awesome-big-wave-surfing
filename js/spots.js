/* The waves, as plain data. Only the ones with ready:true can be surfed. The rest are placeholders for their own builds.
   shape   how the water stands up and throws. Lengths are in face heights, so 1 is trough to crest
     throwTo   how far in front of the crest the lip lands
     fall      how far along the wave, from where the lip starts to throw, it takes to land
     hold      how much further the barrel stays open after that before it caves in
     hollow    how far the wall is scooped out behind the lip
     lip       how thick the lip is where it leaves the crest
     trough    how far below sea level the wave sucks the water down
   size    smallest and biggest face, in metres
   peel    how fast the break runs along the wave, and c how fast the wave moves at the shore, in metres a second
   speed   how much faster than the clock the ride and the fall run. It keeps a whole ride to 5 or 6 seconds
   run     how far the break runs before it reaches the channel, in metres
   bend    how much the wave wraps towards the channel
   wind    x along the wave, z at the shore. Offshore wind has a negative z
   water   deep: looking into it. thin: with the sun coming through. reef: the bottom. clear: metres you can see down
   sun     the direction to the sun
   shore   where you watch from, and reefAt how far in the dry reef is
   danger  what waits inside for a surfer who is not picked up */
export const SPOTS=[
 {id:'teahupoo',n:'Teahupoʻo',where:'Tahiti',ready:true,tag:'Thick glassy barrels over a razor reef, and a spit that can blow you off your board.',
  shape:{throwTo:1.12,fall:2.0,hold:2.2,hollow:.62,lip:.21,trough:-.25},size:[4.6,8.6],peel:11.5,c:8,run:84,speed:1.6,shore:[165,20,178],reefAt:150,bend:1,wind:[1.2,-5.5],
  water:{deep:[.004,.075,.125],mid:[.0,.26,.33],thin:[.16,.80,.70],reef:[.33,.36,.24],clear:3.4},sun:[.52,.62,-.52],danger:'dry reef'},
 {id:'shipstern',n:'Shipstern Bluff',where:'Tasmania',ready:false,tag:'Steps in the face that throw you into the air.'},
 {id:'theright',n:'The Right',where:'Western Australia',ready:false,tag:'A slab that rears straight up out of deep water.'},
 {id:'nazare',n:'Nazaré',where:'Portugal',ready:false,tag:'The tallest faces on earth, with whitewash to outrun.'},
 {id:'mavericks',n:'Mavericks',where:'California',ready:false,tag:'Cold, heavy and a long way down.'}];
