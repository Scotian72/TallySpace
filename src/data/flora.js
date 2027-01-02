// The settlement's water and metal survey constrains its climate and native plants.
// Plant IDs stay independent of names and artwork.
export const flora={
  ironroot:{name:'Ironroot',terrain:'rock',good:'metals',units:3,hazard:'habitat',habit:'Iron-rich root plates lift foundations.',colors:['#7e3440','#db6447','#ffc47d']},
  copperlace:{name:'Copper Lace',terrain:'rock',good:'parts',units:2,hazard:'parts',habit:'Conductive fronds short out exposed equipment.',colors:['#7d385b','#f6874b','#ffdc8a']},
  deepvine:{name:'Deepvine',terrain:'ice',good:'water',units:6,hazard:'water',habit:'Tendrils store meltwater and drain nearby pipes.',colors:['#175577','#34acb5','#9ffaff']},
  saltgrass:{name:'Saltgrass',terrain:'sun',good:'food',units:6,hazard:null,habit:'Salt-tolerant grain ripens on exposed flats.',colors:['#697031','#d6ca55','#fff69d']},
  lantern:{name:'Lantern Moss',terrain:'ice',good:'medicine',units:2,hazard:'medicine',habit:'Luminous sacs shed irritating spores near buildings.',colors:['#234885','#469de0','#cbffff']},
  amber:{name:'Amber Bloom',terrain:'sun',good:'medicine',units:2,hazard:null,habit:'Waxy cups preserve medicinal resin in dry air.',colors:['#85561d','#ffa422','#ffeb77']},
  glassleaf:{name:'Glassleaf',terrain:'sun',good:'parts',units:2,hazard:'food',habit:'Sharp fibres spoil food stores near buildings.',colors:['#195e60','#4bdfad','#d6ffcb']},
  snowcap:{name:'Snowcap',terrain:'ice',good:'food',units:5,hazard:null,habit:'Edible caps grow in sheltered seams of ice.',colors:['#6448a0','#b28ffa','#f8dfff']}
};
export const climates={
  marsh:{name:'Glacial marsh',days:5,roster:[['snowcap','amber'],['deepvine','lantern'],['ironroot','copperlace'],['glassleaf','saltgrass']]},
  brine:{name:'Brine flats',days:6,roster:[['saltgrass','snowcap'],['glassleaf','lantern'],['deepvine','amber'],['ironroot','copperlace']]},
  basalt:{name:'Basalt steppe',days:8,roster:[['amber','saltgrass'],['ironroot','copperlace'],['glassleaf','deepvine'],['lantern','snowcap']]},
  scrub:{name:'Wind-scoured scrub',days:7,roster:[['saltgrass','amber'],['glassleaf','copperlace'],['lantern','deepvine'],['ironroot','snowcap']]}
};
export const fieldCosts={identify:460,contain:280,clear:115,plant:720};
