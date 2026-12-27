// Read-only reports, with native table equivalents for every visual.
import {report,history,categories,dailyPlan,dailyHistory} from './finance.js?v=3813';
import * as B from './facilities.js?v=3813';
import * as R from './research.js?v=3813';
import * as M from './manufacturing.js?v=3813';
import {clockText,durationText,payroll,dailyCosts,deployable,deploymentIssue,nextPassiveIncome} from './campaign.js?v=392';
const cr=n=>n.toLocaleString('en-US')+' CR';
const averageCR=n=>n.toLocaleString('en-US',{maximumFractionDigits:1})+' CR/day';
const signed=n=>(n>0?'+':'')+cr(n);
const el=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node;}; // safe text
function list(node,rows){
 node.replaceChildren(...rows.map(([key,value])=>{
  const line=el('div','');line.append(el('dt',key),el('dd',value));return line;
 })); // one statistic per aligned row
} // definition list
function table(node,rows,rowHeaders=false){
 node.replaceChildren(...rows.map(values=>{
  const tr=el('tr','');
  for(const [index,value] of values.entries()){
   const cell=el(rowHeaders&&index===0?'th':'td',value);
   if(rowHeaders&&index===0)cell.scope='row';
   tr.append(cell);
  } // category names are row headers in daily tables
  return tr;
 })); // table body
} // table
function breakdown(bars,body,values,total,kind){
 const entries=Object.entries(values).sort((a,b)=>b[1]-a[1]);
 bars.replaceChildren();
 for(const [category,value] of entries){
  const row=el('div','');row.className='financeBarRow';
  row.append(el('span',categories[category]+' — '+cr(value)));
  const track=el('div','');track.className='financeBarTrack';
  const bar=el('div','');bar.className='financeBar '+kind;bar.style.width=(100*value/total)+'%';
  track.append(bar);row.append(track);bars.append(row);
 } // exact same categories as table
 table(body,entries.length?entries.map(([category,value])=>[categories[category],cr(value),(100*value/total).toFixed(1)+'%']):[['No recorded transactions',cr(0),'—']]);
} // breakdown
function chart(container,trend){
 if(!trend.length){container.replaceChildren();return;} // no invented history
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 600 190');svg.setAttribute('class','financeTrend');
 const values=trend.flatMap(r=>[r.income,r.expense,r.net]),min=Math.min(0,...values),max=Math.max(1,...values),range=max-min;
 const x=i=>45+535*i/Math.max(1,trend.length-1),y=n=>15+145*(max-n)/range;
 function shape(tag,props){
  const node=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(props))node.setAttribute(k,v);svg.append(node);return node;
 } // draw
 for(const n of [...new Set([min,0,max])]){
  shape('line',{x1:45,x2:580,y1:y(n),y2:y(n),stroke:'#82949d','stroke-width':1});
  shape('text',{x:42,y:y(n)+4,'text-anchor':'end',fill:'currentColor','font-size':10}).textContent=n.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1});
 } // grid lines
 for(const [key,color,dash] of [['income','#84e8ad',''],['expense','#ffad8e','8 4'],['net','#a4d9ff','2 4']]){
  const points=trend.map((r,i)=>x(i)+','+y(r[key])).join(' ');
  shape('polyline',{points,fill:'none',stroke:color,'stroke-width':3,'stroke-dasharray':dash});
  for(const [i,r] of trend.entries())shape('circle',{cx:x(i),cy:y(r[key]),r:3,fill:color});
 } // color and distinct line styles
 shape('text',{x:45,y:180,fill:'currentColor','font-size':12}).textContent=clockText(trend[0].minute);
 if(trend.length>1)shape('text',{x:580,y:180,fill:'currentColor','font-size':12,'text-anchor':'end'}).textContent=clockText(trend.at(-1).minute);
 const legend=el('p','Income (solid) · Expenses (dashed) · Net earnings (dotted)');container.replaceChildren(svg,legend);
} // trend chart
export function initFinance($){
 let state=null,page=0;
 const size=25;
 function averageRows(result){
  const a=result.average;
  return [['Average daily income',a?averageCR(a.income):'Not available'],['Average daily expenses',a?averageCR(a.expense):'Not available'],['Average daily profit / loss',a?(a.net>0?'+':'')+averageCR(a.net):'Not available']];
 } // completed-day averages
 function averagePeriod(result){
  return result.count?'Based on '+result.count+' completed strategic '+(result.count===1?'day':'days')+'; excludes today.':'No completed strategic days yet.';
 } // explicit denominator
 function renderDailyComparison(){
  const daily=dailyHistory(state,Number($('financeDailyPeriod').value));
  $('financeDailyStatus').textContent=averagePeriod(daily);
  list($('financeDailyAverages'),averageRows(daily));
  chart($('financeDailyChart'),daily.days);
  table($('financeDailyRows'),daily.days.slice().reverse().map(row=>['Day '+row.day,cr(row.income),cr(row.expense),signed(row.net)]),true);
 } // daily comparisons independent of transaction report period
 function renderOverview(){
  const plan=dailyPlan(state,payroll(state),nextPassiveIncome(state)),r=plan.today,hulls=Object.values(state.mechs),pilots=Object.values(state.pilots);
  const attempts=state.ledger.filter(row=>row.outcome!==undefined),wins=attempts.filter(row=>row.outcome==='victory').length;
  $('companyDay').textContent=clockText(state.minute)+' — '+durationText(plan.minutesLeft)+' remaining until the next day.';
  list($('companyOverviewFinances'),[['Total cash reserves',cr(state.credits)],["Today's income",cr(r.income)],["Today's expenses",cr(r.expense)],["Today's profit / loss",signed(r.net)+' — '+(r.net>0?'Profit':r.net<0?'Loss':'Break even')],['Additional net income needed to break even today',cr(plan.breakEvenGap)],['Opening cash today',cr(r.opening)]]);
  list($('companyPayrollPlan'),[['Next pilot salaries',cr(pilots.reduce((n,p)=>n+p.salary,0))],['Next scientist salaries',cr(R.workforcePay(state,'scientists'))],['Next engineer salaries',cr(R.workforcePay(state,'engineers'))],['Next specialist salaries',cr(R.specialistPay(state))],['Next base upkeep',cr(dailyCosts(state)[0][1])],['Next facility wages and upkeep',cr(B.midnightFlows(state,true).reduce((n,row)=>n+row.wages+row.upkeep,0))],['Total next recurring cost',cr(plan.nextCost)],['Projected facility income at midnight',cr(plan.nextIncome)],['Time until payroll',durationText(plan.minutesLeft)],['Projected cash after next payroll',signed(plan.afterPayroll)],['Additional cash needed to cover payroll',cr(plan.payrollGap)]]);
  function dailyRows(values,known){
   const keys=[...new Set([...known,...Object.keys(values)])];
   return keys.map(key=>[categories[key],cr(values[key]??0)]);
  } // keep active sources visible even on a quiet day
  table($('companyDailyIncome'),dailyRows(r.sources,['jobs','main','special','facilityIncome']),true);
  table($('companyDailyExpense'),dailyRows(r.costs,['salary','upkeep','ammo','repair','parts','mechs','hire','scienceSalary','scienceHire','engineeringSalary','engineeringHire','specialistSalary','specialistHire','research','manufacturing','facilityConstruction','facilityHire','facilitySalary','facilityUpkeep']),true);
  const recent=dailyHistory(state,7);
  $('companyAveragePeriod').textContent=averagePeriod(recent);
  list($('companyDailyAverages'),averageRows(recent));
  list($('companyReadiness'),[['Operational hulls',hulls.filter(h=>!deploymentIssue(h)).length+' of '+hulls.length],['Deployable pairs',String(deployable(state).length)],['Employed pilots',String(pilots.length)],['Reserve pilots',String(pilots.filter(p=>!p.mechId).length)],['Active research',R.projectById(state.research.active?.projectId)?.name??'None'],['Active manufacturing',M.orderSummary(state)],['Completed technologies',String(R.researchProjects.filter(p=>R.hasResearch(state,p.id)).length)],['Tracked settled missions',String(attempts.length)+' (since finance tracking began)'],['Tracked victories',String(wins)],['Tracked victory rate',attempts.length?(wins/attempts.length*100).toFixed(1)+'%':'Not yet available']]);
 } // overview
 function renderFinances(){
  const r=report(state,$('financePeriod').value);
  $('financeStatus').textContent=clockText(r.start)+' through '+clockText(state.minute)+'. Income '+cr(r.income)+', expenses '+cr(r.expense)+', net '+signed(r.net)+'.';
  list($('financeSummary'),[['Opening balance',cr(r.opening)],['Gameplay income',cr(r.income)],['Gameplay expenses',cr(r.expense)],['Net earnings',signed(r.net)],['Capital / opening entries',cr(r.capital)],['Developer adjustments',signed(r.adjustment)],['Closing balance',cr(r.closing)]]);
  breakdown($('financeIncomeBars'),$('financeIncome'),r.sources,r.income,'income');
  breakdown($('financeExpenseBars'),$('financeExpense'),r.costs,r.expense,'expense');
  chart($('financeTrendChart'),r.trend);
  table($('financeTrend'),r.trend.map(row=>[clockText(row.minute),cr(row.income),cr(row.expense),signed(row.net)]));
 } // financial dashboard
 function renderHistory(){
  const r=report(state,$('historyPeriod').value),sort=$('historySort').value;
  const rows=history(r.rows,{type:$('historyType').value,category:$('historyCategory').value,sort}); // selected filters
  const pages=Math.max(1,Math.ceil(rows.length/size));page=Math.min(page,pages-1);
  table($('campaignLedger'),rows.slice(page*size,(page+1)*size).map(row=>[clockText(row.minute),row.label+(row.missionTitle?' — '+row.missionTitle:'')+(row.outcome?' ('+row.outcome+')':''),categories[row.category],signed(row.amount),cr(row.balance)]));
  $('historyStatus').textContent=clockText(r.start)+' through '+clockText(state.minute)+'. '+(rows.length?rows.length+' transactions. Page '+(page+1)+' of '+pages+'.':'No matching transactions.');
  for(const id of ['historyDateHeader','historyCategoryHeader','historyAmountHeader'])$(id).removeAttribute('aria-sort');
  $(sort==='category'?'historyCategoryHeader':sort.startsWith('amount')?'historyAmountHeader':'historyDateHeader').setAttribute('aria-sort',['oldest','amount-low','category'].includes(sort)?'ascending':'descending');
  // Keep pagination controls focusable even at an endpoint; aria-disabled prevents activation.
  $('historyPrevious').setAttribute('aria-disabled',String(page===0));$('historyNext').setAttribute('aria-disabled',String(page>=pages-1));
 } // transaction history
 $('financeDailyPeriod').onchange=()=>{if(state)renderDailyComparison();}; // historical selection
 $('financePeriod').onchange=()=>{if(state)renderFinances();}; // update in place
 for(const id of ['historyPeriod','historyType','historyCategory','historySort'])$(id).onchange=()=>{page=0;if(state)renderHistory();}; // reset page
 $('historyPrevious').onclick=()=>{if(state&&page>0){page--;renderHistory();}}; // previous page
 $('historyNext').onclick=()=>{if(state&&$('historyNext').getAttribute('aria-disabled')==='false'){page++;renderHistory();}}; // next page
 for(const [key,label] of Object.entries(categories)){
  const option=el('option',label);option.value=key;$('historyCategory').append(option);
 } // stable categories
 return next=>{
  state=next;renderOverview();renderFinances();renderDailyComparison();renderHistory();
 }; // update from committed state only
} // initFinance
