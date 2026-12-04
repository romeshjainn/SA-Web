// WCAG 2.x contrast ratios for Pocket's key token pairs. Run: node tools/contrast.mjs
const L = h => { const c = h.replace('#','').match(/../g).map(x => parseInt(x,16)/255).map(v => v <= 0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; };
const cr = (a,b) => { const [x,y] = [L(a),L(b)].sort((m,n)=>n-m); return (x+0.05)/(y+0.05); };
const T = {
 light: { bg:'#F2F3F0', group:'#FFFFFF', fill:'#EBEDE9', seal:'#E7EAE5', sep:'#DCE0DA', text:'#1B1F1C', text2:'#565E59', text3:'#656C67', accent:'#1D6A5E', onAccent:'#FFFFFF', accentTint:'#E0EEEA', accentText:'#185A50', danger:'#B2352B', dangerTint:'#F8E5E2', warn:'#8A5200', warnTint:'#F6EBD7', focus:'#1D6A5E', control:'#878E89' },
 dark:  { bg:'#111312', group:'#1B1E1C', fill:'#272B28', seal:'#2B302C', sep:'#303532', text:'#ECEFEC', text2:'#A8B0AA', text3:'#959D97', accent:'#7CC6B7', onAccent:'#0D2924', accentTint:'#1D3530', accentText:'#93D2C4', danger:'#F0897F', dangerTint:'#3A1F1C', warn:'#E5B765', warnTint:'#33291A', focus:'#7CC6B7', control:'#6E7671' },
};
const tints = {
 light: { login:['#ECE9F6','#5B4B9F'], card:['#E5ECF6','#2E5A92'], bank:['#E0EFEA','#22685A'], doc:['#F4ECDD','#86581A'], note:['#F0EFD9','#666118'], contact:['#F5E7EC','#97405D'], vehicle:['#E7EBEE','#4A5966'], date:['#F6E8E2','#A0462A'], holding:['#E4EFE1','#3D6E31'] },
 dark:  { login:['#2B2840','#B9AEEE'], card:['#1F2B3B','#9CBDE8'], bank:['#1C312C','#8FD0C0'], doc:['#352C1D','#E2BE83'], note:['#302F1C','#D4CB7D'], contact:['#3A2229','#EDA6BE'], vehicle:['#262C31','#AEBCC8'], date:['#3A251D','#EFA488'], holding:['#22311F','#A5D497'] },
};
const pairs = [
 ['text','group'],['text','bg'],['text2','group'],['text2','bg'],['text3','group'],['text3','bg'],['text','fill'],['text2','fill'],['text','seal'],['text2','seal'],
 ['onAccent','accent'],['accent','group'],['accent','bg'],['accentText','accentTint'],['danger','group'],['danger','bg'],['danger','dangerTint'],['warn','warnTint'],['warn','group'],
 ['focus','group'],['focus','bg'],['control','group'],['sep','group']
];
for (const m of ['light','dark']) {
  console.log(`\n## ${m}`);
  for (const [a,b] of pairs) console.log(`${a} ${T[m][a]} on ${b} ${T[m][b]}: ${cr(T[m][a],T[m][b]).toFixed(2)}`);
  for (const [k,[bg,fg]] of Object.entries(tints[m])) console.log(`tint ${k} icon ${fg} on ${bg}: ${cr(fg,bg).toFixed(2)} · tint disc vs group: ${cr(bg,T[m].group).toFixed(2)}`);
}
