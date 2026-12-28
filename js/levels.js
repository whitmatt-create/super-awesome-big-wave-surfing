/* How hard each level is, as plain data.
   size     how big the waves come, from 0 (the spot's smallest) to 1 (its biggest)
   early, late  the best moment to let go of the rope, in face heights before the break. soft: how much being off it costs
   assist   how much the board helps hold a line when the stick is let go
   shaky    how hard the wave tries to knock you off balance, and right: how much you right yourself
   room     extra room before the foam ball catches you, in face heights
   tuck     ducks under the lip for you
   coach    2 tells you what to do and when, 1 only shows the gauges, 0 leaves you to it
   nose     how steeply you can hit the bottom before the nose digs in, in radians
   Rescue: air is how many seconds a surfer with average lungs lasts under water, up how long they stay up, aim how close a mark has to be in metres, set how often a wave comes through */
export const LEVELS={
 grom:{n:'Grommet',tag:'Smaller days, and someone shouting what to do',size:[0,.35],early:-3.1,late:-1.2,soft:1.6,assist:1,shaky:.35,right:1.5,room:.9,tuck:true,coach:2,nose:9,air:34,up:[2.4,3.8],aim:7,set:21,pts:.85},
 charger:{n:'Charger',tag:'Proper waves. Balance starts to matter',size:[.3,.75],early:-2.7,late:-1.3,soft:1.1,assist:.45,shaky:.66,right:.6,room:.35,tuck:false,coach:1,nose:1.36,air:27,up:[1.7,3],aim:5.5,set:18,pts:1},
 legend:{n:'Legend',tag:'The biggest days of the year, and nobody helps',size:[.65,1],early:-2.4,late:-1.4,soft:.75,assist:0,shaky:.95,right:.2,room:0,tuck:false,coach:0,nose:1.27,air:22,up:[1.2,2.3],aim:4.5,set:15,pts:1.15}};
