// Original pixel stamps for the flight computer. One character per pixel.
// Primary enamel, lit edges, metal and deep cutouts share the hull palette.
// Pack horizontal runs once. Repeated ledger rows reuse the same paths.
const ink={w:'#fff3cf',g:'#ffe17e',y:'#eaa34d',r:'#ff8275',d:'#b34a54',m:'#71e7cc',
  a:'#299c9d',b:'#84ceff',c:'#497db5',p:'#d3b3ff',v:'#855cac',s:'#b7cfdb',
  t:'#698aa3',k:'#122238',h:'#354e6b',o:'currentColor'};
export const stamps={
  rainvault:'....g...../...ggg..g./..ggggg.../.yyyyyyy../....y...../....mg..../..m.mm..m./...mmmmm../....m...../..aaaaaa..',
  silkfen:'.....m..../...mmmm.../..maawmm../.maaawamm./....mm..../...mgm..../..mgmgm.../.mm.m.mm../..aamaa.../....m.....',
  tidelens:'....bb..../...bwwb.../..bccccb../.bcgbbgcb./.bcgbbgcb./..bccccb../...bwwb.../....bb..../..bb..bb../.c......c.',
  pinion:'...yyyy.../.yy....yy./.y..gg..y./y..g..g..y/y..g..g..y/.y..gg..y./.yy....yy./...yyyy.../....yy..../....dd....',
  latchkey:'...pppp.../..p....p../..p....p../...pppp.../....vv..../....vv..../....vpppp./....vv..../....vppp../....vv....',
  Command:'g........g/gg......gg/.gg....gg./..gg..gg../...gggg.../g...gg...g/.gg....gg./..gg..gg../...gggg.../....gg....',
  Military:'....rr..../...rwwr.../..rw..wr../.rw.rr.wr./rw.rwwr.wr/r.rw..wr.r/..w.rr.w../....rr..../..rrrrrr../....dd....',
  Science:'...pppp.../...v..p.../...v..p.../...v..p.../..p....p../.p..m...p./.p..mmm.p./p.mmmmam.p/pmmammmmmp/.pppppppp.',
  Engineering:'...yyyy.../.yywsswyy./yy.ssws.yy/y.sswss..y/.ywwwwwwy./.yyyyyyyy./..s..s..../..ssss..../..s..s..../..ssss....',
  Medical:'..m....m../.m.m..m.m./m...mm...m/m...ww...m/m..wwww..m/.m..ww..m./..m....m../...m..m.../....mm....',
  Navigation:'.....b..../....bwb.../...bwwb.../..bwwwwb../.bwwwbb.../bbbbbb...b/..bb...bb./.....bb.../...bb...../.bb.......',
  Logistics:'.ssssssss./.swwwwwws./.swggggws./.swggggws./.swwwwwws./..ssssss../.........m/.m......mm/.mmmmmmmmm/........m.',
  Commercial:'....yy..../...ywwy.../..ywwwwy../.ywwwgggy./ywwwwggggy/yggggggggy/.yggggggy./..yggggy../...yggy.../....yy....',
  Intelligence:'....pp..../..pppppp../.pp....pp./p..pwwp..p/pp.pwwp.pp/.pp....pp./..pppppp../....pp..../...p..p.../..p....p..',
  Government:'....ww..../...wbbw.../..wbbbbw../.wbbbbbbw./wwwwwwwwww/.bs.bs.bs./.bs.bs.bs./.bs.bs.bs./wwwwwwwwww/cccccccccc',
  Civilian:'..yy..yy../.yggyyggy./.yggyyggy./..yy..yy../....mm..../...m..m.../..m.ww.m../.m.wwww.m./m........m/..mmmmmm..',
  // Regional insignia. Independent silhouettes let chart readers match a
  // trade note to the correct region even on a monochrome display.
  reach:'.....g...../....gyg..../...ggggg.../..gg.w.gg../.gg..w..gg./gg.wwwww.gg/.gg..w..gg./..gg.w.gg../...ggggg.../....gyg..../.....g.....',
  shoals:'..y.....r../.yy....rr../.wy..s.wr../.wy.ss.wrr./.dy.ss.drr./..y.ss..r../....ss...../..yyyyyyy../.yyrrryyyy./...ddddd...',
  'pilgrim-chain':'....gg..../..gggggg../.gg.gg.gg./.g..gg..g./ggggwwgggg/.m..ww..m./.mm.ww.mm./..mmmmmm../....aa....',
  'cinder-belt':'...r....../...rr..r../..rryryr../..ryyyr.r./.ryyggyyyr/ryyggggyyr/gggggggggg/rrrkkkkrrr/.rrkkkkrr./..dddddd..',
  glasswake:'.....w..../....wb..../...wbb.w../..wbcb.b../.wbccb.b../wbcccb.b../...b..b.../...b.b..b./...bb...b./...b....b.',
  'charter-marches':'..ss....ss/.ss....ss./wwggwwggww/ss....ss../s.wwwwww.s/s.s..s.s.s/s.s..s.s.s/s.s..s.s.s/gggggggggg/yy......yy',
  'quiet-meridian':'....p...../..ppppp.../.p..p..p../p...p...p./p..www..p./pppwwwppp./p...p...p./.p..p..p../..ppppp.../....p.....',
  longward:'...b..b.../...b..b.../..b....b../..b.ww.b../.b.wssw.b./.b..ss..b./b...ss...b/b...ss...b/..wwssww../....ss....',
  'red-verge':'rr......rr/.rr....rr./.dr.ww.rd./..rrwwrr../..rrrrrr../...rddr.../..r.dd.r../.r..dd..r./r...dd...r/....dd....',
  'tessaran-roads':'...mmmm.../..mm..mm../.mm.gg.mm./mm.g..g.mm/m.g....g.m/m.g....g.m/mm.g..g.mm/.mm.gg.mm./..mm..mm../...mmmm...',
  'loam-crown':'....mm..../.m..mm..m./.mm.mm.mm./.mmmmmmmm./..aaaaaa../.gggggggg./...g..g.../..g.gg.g../.g..gg..g./...yyyy...',
  'basalt-reaches':'...yy...../...gy..ss./.ssgy..st./.ssgy..st./.ssgyggst./.ssgyggst./.ssyyggst./.ttydyyst./ttttyyyttt/..hhddhh..',
  'mirror-basin':'....ww..../...wbbw.../..wb..bw../.wb....bw./bbbbbbbbbb/cccccccccc/.bc....cb./..bc..cb../...bccb.../....bb....',
  'anchor-fens':'...www..../...w.w..../...www..../....s...../..sssss.../....s...../m...s...m./mm..s..mm./.mm.s.mm../...mmm....',
  'signal-reach':'b...g....b/.b..g...b./..b.g..b../....g...../...ggg..../...g.g..../..gg.gg.../..g...g.../.ggggggg../.g.....g..',
  'winter-span':'....bb..../.b..bb..b./..b.ww.b../...bwwb.../bbwwrrwwbb/bbwwrrwwbb/...bwwb.../..b.ww.b../.b..bb..b./....bb....',
  'juniper-sound':'.....m..../....mmm.../...mmmmm../....mmm.../..mmmmmmm./....mam.../.mmmmmmmmm/.....y..../.bb..y..bb/...bbbb...',
  'iron-choir':'..s..w..s./..s..w..s./.ss..w..ss/.ss.ww..ss/.ss.ww..ss/...wwww.../..swwwws../.sssssssss/.....gg.../.....yy...',
  'gloam-tract':'.....ppp../...ppv..p./..ppv...../.ppv....w./.ppv...www/.ppv....w./.pppv...../..pppv..p./...ppppp../.....vv...',
  'blue-terminus':'bbbbbbbbbb/bccccccccb/bc......cb/...b..b.../..bbbbbb../.bb.ww.bb./.b..ww..b./....ww..../....ww..../...ssss...',
  'brine-march':'..b....b../.bbb..bbb./bb.bb.b.bb/....bbb.../..bb.bb.../.bb..bb..b/bb...bb.bb/.....bbb../.mmmmmmm../...aaaa...',
  'vane-chain':'...g..rr../...gyrr.../...ggg..../rrrrg...../.rrrwwg.../...gwwrrrr/.....grrrr/...ggg..../..rryg..../.rr..g....',
  breakwater:'...mm...../..m..mm.../.m.....mm./....ww..mm/mm..ww..../.mm.ww.mm./...mwwm.../....ww..mm/.mm.ww.m../ttttsstttt',
  'ashfall-verge':'..r....s../.ry...ss../.y...ss.r./....ss.ry./.s.ss..y../ss.s.....s/s.....s.ss/...rrss.s./..ryss..../..y.s.....',
  'cinder-veil':'r..yyy...r/.r..yyy.r./..r..yyy../...r..yy../....rr..../.gg.dd.gg./..gg..gg../...gggg.../....gg..../....yy....',
  'vesper-static':'.....p..w./....pp..../...pp..w../..pppp..../.pppppp.../...ppp..../..ppp...../.ppp...vv./.pp..vv.../.p..v.....',
  'rime-expanse':'....ww..../.b..ww..b./.bb.ww.bb./..bbwwbb../...bwwb.../bbbbbbbbbb/..cbbbbc../.c.bwwb.c./...bwwb.../....ww....',
  'hush-deep':'mm......mm/mm......mm/..mm..mm../..mm..mm../....aa..../....aa..../..aa..aa../aa......aa/..ssssss../....hh....',
  'mercury-sound':'....ww..../...wbbw.../..wbbbbw../.wbbccbbw./.bbccccbb./..bccccb../....cc..../mm......mm/..mm..mm../....mm....',
  'foundry-shadow':'yyyyyyyyyy/.yyyyyyyy./..yddddy../...yddy.../....yy..../..s.yy.s../.ss....ss./ss..rr..ss/..rrrrrr../.dddddddd.',
  day:'..w....w../.byybbbyyb/btyysssyyt/ccccccccct/bkkkkkkkkt/bkwwkwwkkt/bkwwkwwkkt/bkkkkkkkkt/bkggkggkkt/bkggkggkkt/.tttttttt.',
  cash:'...gggg.../.ggyyyygg./.gyggggyy./gyyywyyyyy/gywwwwwyyy/gyyywyyydy/gyyywyyydy/.gyywyydy./.ygyyyydy./...yddd...',
  loan:'....ww..../..wwggww../wwggggggww/yyyyyyyyyy/.sk.ssk.sk/.sk.ssk.sk/.sk.ssk.sk/.tk.ttk.tk/ssssssssss/hhhhhhhhhh',
  rep:'...r..r.../..rd..rd../..rd..rd../...gggg.../..gwyyyg../.gyywwyyg./.gywwwwyg./.gyywwyyg./..gyyyyg../...yyyy...',
  fuel:'.ggggg..s./.ywwwg..ts/.ykkkg...t/.ybbbg..ct/.ysssg.tc./.ydyygy.tc/.ydyygt.tc/.ydyyg.tt./.ydyyg..../ggggggg...',
  hull:'....ss..../..sswwss../ssbbbbccss/sbbbkcccct/sbbbkcccct/.sbbkccct./.sbbkccct./..sbkcct../...sbct.../....tt....',
  morale:'...mmmm.../.mmmaaamm./.mmmaaaam./mmkkakkmaa/mmkkakkmaa/mmmmaaamaa/mkmmmaamka/.mkkkkkaa./.mammmmaa./...aaaa...',
  crew:'..ww...gg./.wssw.gyyg/.ssst.gyyy/..tt...yy./........../..mm...cc./.mwwm.cbbc/mmssma.bbc/mmssma.ccc/aassaa..cc',
  wrench:'......sss./.....sw.../.....sw..s/.....tssss/....stttt./...swt..../..swt...../.swt....../swtt....../.tt.......',
  warning:'....gg..../....gg..../...gwwg.../...gkkg.../..gykkgg../..gykkgg../.gyyyyyyg./.gyykkgyg./gyyyyyyyyg/yyyyyyyyyy',
  ship:'....ww..../....ss..../...sbbs.../...sccs.../..sskkss../.sstkktts./ssstkkttts/sstwwwwtts/st.y..y.ts/...b..b...',
  route:'......www./......wkw./......www./.......a../..mmmmmm../..a......./..m......./.ggg....../.gkg....../.ggg......',
  yard:'......ss../......st../......st../..b..bst../.bb.bbst../bbbbbbbbbb/bkkbkkbkkt/bggbggbggt/bbbbbbbbbt/cccccccccc',
  check:'.........m/........mm/.......mm./......mm../m....mm.../mm..mm..../.mmmm...../..mm......',
  x:'rr......rr/.rr....rr./..rr..rr../...rrrr.../....rr..../...rrrr.../..rr..rr../.rr....rr./rr......rr',
  dice:'.wwwwwwww./wsssssssst/wkksssskst/wkksssssst/wssskkssst/wssskkssst/wsssssssst/wksssskkst/wsssssksst/.tttttttt.',
  injury:'...wwww.../...wrrw.../...wrrw.../wwwwrrwwww/wrrrrrrrrw/wrrrrrrrrw/wwwwrrwwww/...wrrw.../...wrrw.../...wwww...',
  star:'....gg..../....gg..../...gyyg.../gggwwwwggg/.gywwwwyg./..gywwyg../..gyyyyg../.gyy..yyg./.gy....yg./.g......g.',
  play:'..m......./..mm....../..mmm...../..mmmm..../..mmmmm.../..mmmmmm../..mmmmm.../..mmmm..../..mmm...../..mm....../..m.......',
  forward:'m....m..../mm...mm.../mmm..mmm../mmmm.mmmm./mmmmmmmmmm/mmmmammmma/mmm..mmm../mm...mm.../m....m....',
  save:'bbwwwwwb../bcwsstwbb./bcwsstwbbt/bcwwwwwbbt/bcccccccct/bwwwwwwwbt/bwssssswbt/bwwwwwwwbt/bwssssswbt/cccccccctt',
  menu:'wwwwwwwwww/ssssssssss/........../........../wwwwwwwwww/ssssssssss/........../........../wwwwwwwwww/ssssssssss',
  radio:'..b....b../.b......b./b..m..m..b/b.m....m.b/b.m.gg.m.b/b.m.gg.m.b/b.m....m.b/b..m..m..b/.b......b./..b....b..',
  module:'..s.ss.s../.mmmmmmmm./.mkkkkkkm./smkwwwwkms/.mkwaawkms/smkwaawkm./.mkwwwwkms/.mkkkkkkm./.aaaaaaaa./..s.ss.s..',

  food:'......gg..../...m.gyg..../...amgy..m../..m..gy.ma../...m.gaam.../.sssssssst../.syygggyyt../.sykwwkydt../.sykwmkydt../.sykkkkydt../.syyyyyydt../.ttttttttt..',
  water:'.....ww...../....wbbw..../...wbbbbw.../..wbwwbbcw../.wbwwbbbccw./.bwwbbbbccc./.bwwbbbbccc./.bwbbbbcccc./.bbbbbbccct./..bbbcccct../...cccctt.../....tttt....',
  ore:'.......yy.../....ggyyyd../...gsstyydd./..gsssttddd./..stttthyyd./.sshtthhyyt./.styyssttth./gtyydsshttth/sstddttthhth/sthhhtthhthh/.thhhhhhhtt./..tttttttt..',
  metals:'....wwwwww../...wssssssw./..wssssswt../.wwwwwwwh.../.stttttthww./.hhhhhhhssw./...wssssswc./..wwwwwwwcc./.bssssttcc../.ctttttcc.../.hhhhhhh....',
  parts:'....ssss..../.ss.swwt.ss./.swwsssstst./..ssstttst../sssstkktttss/swwskbbkttst/sssskcckttst/tttttkkttttt/..tttttttt../.stttttttth./.tt.tttt.tt./....hhhh....',
  medicine:'....ssss..../...st..ts.../.wwwwwwwwww./wsssssssssst/wswwwrrwwwst/wswwwrrwwwst/wswrrrrrrwst/wswrrrrrrwst/wswwwrrwwwst/wswwwrrwwwst/.tttttttttt.',
  luxuries:'....gggg..../....yyyy..../....wvvv..../...wppvvv.../..wppppvvv../..wpwppvvv../..wpgggggv../..wpywwgyv../..wpygggyv../..wpppvvvv../..vvvvvvvv../..yyyyyyyy..',
  salvage:'...ss...yy../..st..byy.../.shhhhhh..../.hmmammasst./.hmkkkmaatt./.hmkbkmkatt./.hmkkkmyatt./.hamammyatt./.hhhhhhhhtt./..y..b..t.../.yy..c..ss../.r....c...t.',
  arms:'..yyy..yyy../.ssssssssss./sttthhhhttts/sttrrrrrrtts/sthrkkkkrhts/strkkggkkrts/strkkggkkrts/sthrkkkkrhts/sttrrrrrrtts/sttthhhhttts/.hhhhhhhhhh.',

  Freight:'..wwwwww../.sssyssst./sssyyyssst/sstyystttt/sskyykkkkt/sskyyktkst/sskyykskst/sskyykkkkt/.tttttttt.',
  Passenger:'..ww..ss../.wsss.stt./.ssss.stt./..tt..tt../........../..mm..bb../.mssma.bc./msssstabbc/mammaaacc./aa..aa.ccc',
  Survey:'....m..g../m...m...../.m..m...m./..m....m../...sbbs.../..scbbcs../.stcccccs./...stts.../....ss..../..ss..ss..',
  Escort:'....ww..../...wssw.../g..sccs..g/y.sskkss.y/yysskkssyy/.ytyssyty./..ytssyy../...yssy.../....yy....',
  'Salvage Lead':'...ss...../..stts..b./..s..s..c./...ss...c./....s.bbb./..sss.c.../.st.thc.../.st....st./..st..st../...tttt...',
  'Emergency Delivery':'......rr../.....rr.../..rr.rr.rr/.rrrrrrrrr/...rwwr.../...rwwr.../rrrrrrrrr./rr.rr.rr../...rr...../..rr......',
  'Bounty Hunt':'....rr..../..rr..rr../.r......r./.r..ww..r./rr.wssw.rr/rr..ss..rr/.r.ssss.r./.r......r./..rr..rr../....rr....',
  Scouting:'..m.....m./.mm.....mm/.aam...maa/aaam...maa/aawmmmmaaa/aawmmwmaaa/maamkmmaam/mkkmkkmkkm/mbbmkkmbbm/.aa....aa.',
  Prospecting:'......gg../.....gsyy./....gssyy./...gssyt../....ytt.../..b.tt..m./.bb....mm./.cb.mm.am./.cc.mm.aa./...aaaa...',
  Mining:'..gwww..../...ggww.../.....yww../....ts.yw./...ts...y./..ts.ww.../.ts.ssst../ts.styytt./..sttydttt/..hhhhhhht',
  Scrapping:'..s...y.s./.ts..gy.st/.t..g....t/.t...gg..t/.t..gy...t/.tt.yg..tt/..t.y..tt./..tt...t../...tttt.../....tt....',
  Smuggling:'...ppvp.../..pvpppv../.pvkkkkpv./.vkwkkwkv./..vkkkkv../...vvvv.../.vvvkkvvv./vvkggggkvv/vvkyyyykvv/.vkkkkkkv.',
  Piracy:'...wwww.../..wssssw../..skskks../..skskks../...skks.../r..s.ss..r/.rr....rr./...rrrr.../.rr....rr./r........r',
};
const cache=new Map();
export function stamp(name,cls='stamp'){
  if(!Object.hasOwn(stamps,name))return '';
  if(!cache.has(name)){
    const rows=stamps[name].split('/');
    const side=Math.max(rows.length,...rows.map(r=>r.length)),paths={};
    rows.forEach((row,y)=>{
      for(const run of row.matchAll(/([a-z])\1*/g)){
        const pixel=run[1],n=run[0].length;
        paths[pixel]=(paths[pixel]??'')+'M'+run.index+' '+y+'h'+n+'v1h-'+n+'z';
      }
    });
    const art=Object.entries(paths).map(([key,d])=>'<path fill="'+ink[key]+'" d="'+d+'"/>').join('');
    cache.set(name,'viewBox="0 0 '+side+' '+side+'" shape-rendering="crispEdges" aria-hidden="true">'+art+'</svg>');
  }
  return '<svg class="'+cls+'" '+cache.get(name);
}
