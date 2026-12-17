/* Pure, auditable educational functions. No clinical grading or inference is performed.
 * Eq. (1)/(C.4) aggregates already assigned mandatory grades. Appendix E arithmetic
 * calculates only point compatibility and informativeness; uncertainty and qualification
 * are stipulated in the paper, not inferred by this code.
 */
const CPC_ENGINE = (() => {
  'use strict';
  const VERSION='1.0.0';
  const mandatory=['Factual','Observed Reality','Knowledge','Falsification','Provenance audit'];
  const codes=['I-E','I-A','I-D','I-S','I-U'];
  function virtualRequired(claim,{crossWorld=false,paired=false}={}) {
    return ['CC-ITE','CC-PS','CC-ATTR'].includes(claim)||(claim==='CC-STR'&&crossWorld)||paired;
  }
  /** Aggregate exactly the applicable checks; missing or invalid entries cannot pass. */
  function decide(records,requireVirtual=false) {
    const names=requireVirtual?[...mandatory,'Virtual']:mandatory;
    const active=names.map(name=>{
      const row=records[name];
      if(!row||!['P','F','I'].includes(row.grade)) return {name,grade:'I',reasons:['I-E']};
      return {name,grade:row.grade,reasons:row.grade==='I'?codes.filter(c=>(row.reasons||[]).includes(c)):[]};
    });
    const grade=active.some(x=>x.grade==='F')?'F':active.some(x=>x.grade==='I')?'I':'P';
    return {grade,reasons:codes.filter(c=>active.some(x=>x.reasons.includes(c))),active};
  }
  /** Exact Appendix E arithmetic in integer basis points to avoid boundary rounding. */
  function interval({lower=-600,upper=-400,tolerance=100,estimate=-500,competitor=0,maxWidth=null}={}) {
    if(![lower,upper,tolerance,estimate,competitor].every(Number.isInteger)||lower>upper||tolerance<0||(maxWidth!==null&&(!Number.isInteger(maxWidth)||maxWidth<0))) throw Error('Invalid interval inputs');
    const distance=Math.max(lower-estimate,estimate-upper,0), lo=lower-tolerance, hi=upper+tolerance;
    return {distance,lo,hi,width:hi-lo,compatible:distance<=tolerance,excludes:hi<competitor,widthOK:maxWidth===null||hi-lo<=maxWidth};
  }
  /** Fixed paper replay, not a general clinical grading algorithm. */
  function replay(id='baseline') {
    const scenarios={baseline:{estimate:-500,maxWidth:null,observed:'P',reasons:[]},width:{estimate:-500,maxWidth:300,observed:'I',reasons:['I-E']},assumption:{estimate:-500,maxWidth:null,observed:'I',reasons:['I-A']},contradiction:{estimate:600,maxWidth:null,observed:'F',reasons:[]}};
    if(!Object.hasOwn(scenarios,id)) throw Error('Unknown scenario');
    const s=scenarios[id];
    const records=Object.fromEntries(mandatory.map(name=>[name,{grade:'P',reasons:[]}]));
    records['Observed Reality']={grade:s.observed,reasons:s.reasons};
    return {id,...s,arithmetic:interval(s),records,decision:decide(records)};
  }
  return {VERSION,mandatory,codes,virtualRequired,decide,interval,replay};
})();
if(typeof module!=='undefined') module.exports=CPC_ENGINE;
