/* How hard each level is, as plain data.
   size     how big the waves come, from 0 (the spot's smallest) to 1 (its biggest)
   early    the first moment to let go of the rope without losing speed, in face heights before the break. soft: how much going sooner costs
   late     when the friend on the beach shouts to let go. Later still is worth more, until the lip takes you
   assist   how much the board helps hold a line when the stick is let go
   slowest  how slow a stall can take you, in metres a second. Below 3.4 the board sinks
   swing    how steeply a full push of the stick points you up or down the wall once the lip is over. Less is gentler
   shaky    how hard the wave tries to knock you off balance. tippy: how fast a lean gets worse by itself. shock: how hard a late drop lands
   room     extra room before the foam ball catches you, in face heights
   coach    2 tells you what to do and when, 1 only shows the gauges, 0 leaves you to it
   nose     how steeply you can hit the bottom before the nose digs in, in radians
   Rescue: air is how many seconds a surfer with average lungs lasts under water, up and down how long they stay up and under, roam how far the water carries them while they are under, aim how close a mark has to be in metres, set how many seconds' warning you get of the next wave */
export const LEVELS={
 grom:{n:'Grommet',swing:.42,tag:'Smaller days, and someone shouting what to do',size:[0,.35],early:-2.4,late:-1.5,soft:1.6,assist:1,slowest:5.2,shaky:.4,tippy:.15,shock:.6,room:.9,coach:2,nose:9,air:60,up:[3.6,5.5],down:[1.4,2.8],roam:1.2,aim:11,set:24,pts:.85},
 charger:{n:'Charger',swing:.5,tag:'Proper waves. Less help, and less room for a mistake',size:[.3,.75],early:-2.2,late:-1.3,soft:1.1,assist:.58,slowest:4.4,shaky:.56,tippy:.3,shock:.7,room:.35,coach:1,nose:1.36,air:44,up:[2.8,4.4],down:[1.7,3.4],roam:2.4,aim:9,set:21,pts:.93},
 legend:{n:'Legend',swing:.5,tag:'The biggest days of the year, and nobody helps',size:[.65,1],early:-2,late:-1.1,soft:.75,assist:.48,slowest:3.5,shaky:.54,tippy:.45,shock:.9,room:0,coach:0,nose:1.27,air:28,up:[1.7,3],down:[2,4.2],roam:3.6,aim:7,set:18,pts:1}};
