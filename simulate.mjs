import {batch} from './simulation.js';
const count=Number(process.argv[2]??100),scenario=process.argv[3]??'scrap-yard',seed=Number(process.argv[4]??1);
if(!Number.isInteger(count)||count<1||count>10000||!Number.isInteger(seed))throw new Error('Usage: node simulate.mjs [count 1-10000] [scenario] [seed]');
const {results,...summary}=batch({count,scenario,seed,trace:process.argv.includes('--trace')});
console.log(JSON.stringify(process.argv.includes('--trace')?{...summary,results}:summary,null,2));
