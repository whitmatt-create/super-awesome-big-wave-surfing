/* How hard each level is, as plain data.
   size     how big the waves come, from 0 (the spot's smallest) to 1 (its biggest)
   early, late  the best moment to let go of the rope, in face heights before the break. soft: how much being off it costs
   assist   how much the board helps hold a line when the stick is let go
   slowest  how slow a stall can take you, in metres a second. Below 3.4 the board sinks
   shaky    how hard the wave tries to knock you off balance, and right: how much you right yourself
   room     extra room before the foam ball catches you, in face heights
   tuck     ducks under the lip for you
   coach    2 tells you what to do and when, 1 only shows the gauges, 0 leaves you to it
   nose     how steeply you can hit the bottom before the nose digs in, in radians
   Rescue: air is how many seconds a surfer with average lungs lasts under water, up and down how long they stay up and under, aim how close a mark has to be in metres, set how many seconds' warning you get of the next wave */
export const LEVELS={
 grom:{n:'Grommet',tag:'Smaller days, and someone shouting what to do',size:[0,.35],early:-3.1,late:-1.2,soft:1.6,assist:1,slowest:5.2,shaky:.35,right:1.5,room:.9,tuck:true,coach:2,nose:9,air:60,up:[3.6,5.5],down:[1.4,2.8],aim:11,set:24,pts:.85},
 charger:{n:'Charger',tag:'Proper waves. Balance starts to matter',size:[.3,.75],early:-2.7,late:-1.3,soft:1.1,assist:.45,slowest:4.4,shaky:.66,right:.6,room:.35,tuck:false,coach:1,nose:1.36,air:44,up:[2.8,4.4],down:[1.7,3.4],aim:9,set:21,pts:1},
 legend:{n:'Legend',tag:'The biggest days of the year, and nobody helps',size:[.65,1],early:-2.4,late:-1.4,soft:.75,assist:0,slowest:3.5,shaky:.95,right:.2,room:0,tuck:false,coach:0,nose:1.27,air:28,up:[1.7,3],down:[2,4.2],aim:7,set:18,pts:1.15}};
