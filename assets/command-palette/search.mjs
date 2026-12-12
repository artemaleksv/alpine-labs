export const commands = Object.freeze([
  Object.freeze({title:'Engineering Workspace',path:'',keywords:'home dashboard tools'}),
  Object.freeze({title:'Replica Observatory',path:'replica-observatory/',keywords:'replication simulation lag cluster'}),
  Object.freeze({title:'WAL Inspector',path:'wal-inspector/',keywords:'postgresql database lsn distance'})
]);
export function searchCommands(query) {
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return commands.filter(command=>terms.every(term=>(command.title+' '+command.keywords).toLowerCase().includes(term)));
}
