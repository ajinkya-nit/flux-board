const make = (id, type, x, y, text, color, extra = {}) => ({
  id, type, position: { x, y }, data: { text, color, ...extra },
});
const edge = (source, target) => ({ id: source + '-' + target, source, target });
export const templates = [
  {
    title: 'Sprint retrospective', description: 'Collect what worked, what got in the way, and one change for next time.',
    nodes: [
      make('wins','stickyNote',0,0,'What worked well?','#bbf7d0'),
      make('friction','stickyNote',280,0,'What slowed us down?','#fbcfe8'),
      make('next','checklist',560,0,'Next sprint','#bfdbfe',{items:[{id:'action',text:'Agree on one experiment',done:false}]}),
    ], edges: [],
  },
  {
    title: 'Release flowchart', description: 'Map the steps from a proposed change to a release.',
    nodes: [
      make('idea','shape',0,0,'Propose a change','#e9d5ff',{shape:'terminator'}),
      make('review','shape',260,145,'Review and test','#bfdbfe'),
      make('ship','shape',520,290,'Ship the release','#bbf7d0',{shape:'terminator'}),
    ], edges: [edge('idea','review'),edge('review','ship')],
  },
  {
    title: 'Study mind map', description: 'Connect a central question to concepts, examples, and practice.',
    nodes: [
      make('question','text',280,0,'What do I want to understand?','#bfdbfe'),
      make('concepts','stickyNote',0,190,'Key concepts','#e9d5ff'),
      make('examples','stickyNote',280,190,'Worked examples','#fef08a'),
      make('practice','checklist',560,190,'Practice questions','#bbf7d0',{items:[{id:'practice-1',text:'Explain it in my own words',done:false}]}),
    ], edges: [edge('question','concepts'),edge('question','examples'),edge('question','practice')],
  },
];
