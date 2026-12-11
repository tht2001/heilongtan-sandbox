const fs=require('fs');
const lines=[
 [.55,2.75,'你说过，会来。'],
 [3.25,5.8,'脚步声近了，我又回头。'],
 [6.25,8.8,'风起了，你还没来。'],
 [9.6,15.4,'灯火亮了，身旁的位置仍空着。'],
 [16.8,22,'雪一层层落下，等你的人还在。'],
 [23.2,29.5,'雪落满伞，我还替你留着半边。'],
 [30.5,33.6,'走到桥头，还是忍不住回望。'],
 [34.4,36.5,'雪还在落，你仍未归。'],
 [36.7,39.4,'丽江 · 黑龙潭　｜　象山脚下']
];
const assTime=s=>{const cs=Math.round(s*100);return `${Math.floor(cs/360000)}:${String(Math.floor(cs/6000)%60).padStart(2,'0')}:${String(Math.floor(cs/100)%60).padStart(2,'0')}.${String(cs%100).padStart(2,'0')}`;};
const srtTime=s=>{const ms=Math.round(s*1000);return `00:00:${String(Math.floor(ms/1000)).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`;};
const header=`[Script Info]\nTitle: 桥上，雪又落了 · 心声字幕\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Vigil,宋体,40,&H00E1ECEF,&H00E1ECEF,&H80312A22,&H80000000,0,0,0,0,100,100,3,0,1,0.5,0,2,120,120,23,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
fs.writeFileSync('captions.ass',header+lines.map(([a,b,s])=>`Dialogue: 0,${assTime(a)},${assTime(b)},Vigil,,0,0,0,,{\\fad(420,420)\\blur0.2}${s}`).join('\n')+'\n');
fs.writeFileSync('心声字幕.srt',lines.map(([a,b,s],i)=>`${i+1}\n${srtTime(a)} --> ${srtTime(b)}\n${s}\n`).join('\n'));
fs.writeFileSync('字幕文案.md','# 《桥上，雪又落了》心声字幕\n\n'+lines.map(([a,b,s])=>`- ${a}—${b}秒：${s}`).join('\n')+'\n\n字幕为女孩的内心独白，不配音，不揭示男孩缺席的原因。淡入淡出各420毫秒，暖白色宋体，位于原画面下方黑边。\n');
