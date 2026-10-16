export function dateOffset(date, days) {
  const value = new Date(`${date}T12:00:00Z`); value.setUTCDate(value.getUTCDate() + days); return value.toISOString().slice(0,10);
}
export function localDate() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function exampleProject(today = localDate()) {
  return {
    project:{id:crypto.randomUUID(),title:'Campus water audit',deadline:dateOffset(today,5)},
    members:[{id:'maya',name:'Maya'},{id:'noah',name:'Noah'}],
    capacity:[{memberId:'maya',date:dateOffset(today,1),minutes:60},{memberId:'noah',date:dateOffset(today,1),minutes:60},{memberId:'noah',date:dateOffset(today,2),minutes:60}],
    criteria:[{id:'method',title:'Explain a reproducible sampling method',required:true},{id:'analysis',title:'Show the data and its limitations',required:true},{id:'prototype',title:'Demonstrate the working dashboard',required:true},{id:'walkthrough',title:'Record a clear two-minute walkthrough',required:true}],
    tasks:[{id:'method-task',title:'Write the sampling protocol',criterionId:'method',ownerId:'maya',minutes:60,status:'done'},{id:'analysis-task',title:'Summarize the readings',criterionId:'analysis',ownerId:'noah',minutes:90,status:'done'},{id:'prototype-task',title:'Check the dashboard with a new dataset',criterionId:'prototype',ownerId:'maya',minutes:90,status:'todo'},{id:'walkthrough-task',title:'Record and review the walkthrough',criterionId:'walkthrough',ownerId:'noah',minutes:120,status:'todo'}],
    evidence:[{id:'method-evidence',criterionId:'method',title:'Sampling protocol',location:'example/protocol.pdf',verified:true,note:'Synthetic example: review flag is illustrative. No real file is attached.'},{id:'prototype-evidence',criterionId:'prototype',title:'Dashboard build',location:'example/dashboard/',verified:false,note:'Synthetic placeholder. Needs a clean run with the new dataset.'}]
  };
}
export function blankProject(today=localDate()) {return {project:{id:crypto.randomUUID(),title:'My course project',deadline:dateOffset(today,7)},members:[{id:'me',name:'Me'}],capacity:[],criteria:[{id:'first',title:'Demonstrate the core result',required:true}],tasks:[],evidence:[]};}
