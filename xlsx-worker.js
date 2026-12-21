/* Runs SheetJS in a throwaway worker: anything a malformed file does stays here and is discarded. */
importScripts('xlsx.full.min.js');
const p2=n=>String(n).padStart(2,'0');
onmessage=e=>{
  try{
    const wb=XLSX.read(new Uint8Array(e.data),{type:'array',cellDates:true,cellFormula:false,cellHTML:false,cellStyles:false,bookVBA:false});
    const out=[];
    wb.SheetNames.slice(0,10).forEach(n=>{
      const rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:'',blankrows:false});
      rows.slice(0,20000).forEach(r=>out.push(r.slice(0,40).map(c=>{
        if(c instanceof Date){const d=new Date(c.getTime()+30000);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
        return String(c==null?'':c).slice(0,500);
      })));
    });
    postMessage({ok:true,rows:out});
  }catch(err){
    const m=String(err&&err.message||err);
    postMessage({ok:false,error:/password/i.test(m)?'locked':m.slice(0,200)});
  }
};
