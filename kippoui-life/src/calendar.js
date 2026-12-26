const c=require('./core');
function todayJ(time=Date.now()){
  const date=new Date(time+9*3600000);
  return c.jdn(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate());
}
function parseBirth(input, today=todayJ()){
  const s=input.normalize('NFKC').trim().replace(/^(\d{4})[-/](\d\d)[-/](\d\d)$/,'$1$2$3');
  if(!/^\d{8}$/.test(s))return null;
  const y=+s.slice(0,4),m=+s.slice(4,6),d=+s.slice(6);
  const j=c.jdn(y,m,d), check=c.fromJdn(j);
  if(y<1900||j>today||check.y!==y||check.m!==m||check.d!==d)return null;
  return {...c.profileFrom(y,m,d,''),tag:''};
}
function details(profile,j){
  const m=c.monthOf(j),people=[profile];
  const year=c.yearBoard(m.ky,people),month=c.monthBoard(m,people),day=c.dayBoard(j,people);
  const daily=c.PAL.filter(p=>c.evalPal(day,p,people).ok);
  return {year,month,day,daily,all:daily.filter(p=>c.monthGrade(m,p,people).ok),
    goodDays:p=>c.goodDays(m,p,people,m.start,31)};
}
module.exports={todayJ,parseBirth,details};
