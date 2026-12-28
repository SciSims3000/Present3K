import type { Deck } from '../types';

export const moonPhasesDeck: Deck = {
  id: 'template-year7-moon-phases',
  title: 'Year 7.1 — What causes Moon phases?',
  description: 'Observing the Universe · Year 7 Science · 40–50 minute introductory lesson. Investigate the changing illuminated fraction of the Moon using observations, a model and retrieval practice. Images: NASA Moon Phases (https://science.nasa.gov/moon/moon-phases/).',
  version: '0.3.1',
  updatedAt: '2026-12-28T00:00:00Z',
  slides: [
    {id:'moon-01',type:'title',title:'What causes Moon phases?',body:'The Moon changes its appearance over a month. What is actually changing?',theme:'science',layout:'centred'},
    {id:'moon-02',type:'content',title:'Our mission',body:'Observe the Moon’s changing shape.\nUse a model to explain why phases occur.\nDistinguish a Moon phase from a lunar eclipse.',theme:'light'},
    {id:'moon-03',type:'image',title:'Observe: full Moon',imageUrl:'https://science.nasa.gov/wp-content/uploads/2023/08/full.jpg',imageAlt:'Almost the entire visible lunar disc is illuminated.',body:'Describe the illuminated area. Image: NASA.',theme:'dark',layout:'split'},
    {id:'moon-04',type:'image',title:'Observe: last quarter',imageUrl:'https://science.nasa.gov/wp-content/uploads/2023/08/third-quarter.jpg',imageAlt:'Approximately half the visible lunar disc is illuminated.',body:'What has changed since the previous image? Image: NASA. Orientation may differ from the Australian sky.',theme:'dark',layout:'split'},
    {id:'moon-05',type:'timer',title:'Predict — think independently',body:'Why can we see different amounts of the Moon’s illuminated surface? Write or sketch a prediction.',durationSeconds:45,theme:'science',layout:'centred'},
    {id:'moon-06',type:'discussion',title:'Compare your explanations',prompt:'What causes the Moon to appear to change shape? Give a reason or evidence for your idea.',identityMode:'anonymous',submissionsOpen:true,theme:'light'},
    {id:'moon-07',type:'webpage',title:'Investigate with Moon Phase Lab',url:'https://scisims3000.github.io/SciSims/EarthSims/MoonPhaseLab/',theme:'light'},
    {id:'moon-08',type:'reveal',title:'Build the model',body:'Predict each next step before revealing it.',revealSteps:'The Sun illuminates half of the Moon (except during a lunar eclipse).\nThe Moon orbits Earth.\nFrom Earth, we see different fractions of the illuminated half.\nThese changing views are called phases.\nThe phase cycle repeats about every 29.5 days.',theme:'science'},
    {id:'moon-09',type:'content',title:'Test your model',body:'Use the simulation to locate a new Moon, full Moon and quarter Moon.\nSketch the Sun, Earth and Moon for each.\nMark the direction of sunlight and the part of the Moon visible from Earth.',theme:'light'},
    {id:'moon-10',type:'reveal',title:'Is Earth’s shadow responsible?',body:'True or false: ordinary Moon phases are caused by Earth’s shadow.',revealSteps:'False.\nOrdinary phases occur because our view of the illuminated half changes.\nA lunar eclipse occurs when the Moon passes into Earth’s shadow.\nExplain why a lunar eclipse does not occur every full Moon: the Moon’s orbit is tilted relative to Earth’s orbital plane.',theme:'dark'},
    {id:'moon-11',type:'timer',title:'Retrieve without notes',body:'Explain Moon phases in two sentences. Include sunlight, orbit and our view from Earth.',durationSeconds:60,theme:'science',layout:'centred'},
    {id:'moon-12',type:'discussion',title:'Exit ticket',prompt:'Explain why the Moon appears partly illuminated. What evidence from the simulation supports your explanation?',identityMode:'anonymous',submissionsOpen:true,theme:'light'},
    {id:'moon-13',type:'summary',title:'Take-home idea',body:'The Moon does not produce its own light.\nSunlight illuminates its surface. As the Moon orbits Earth, we see different portions of its illuminated half.\nObserve the Moon on clear nights and sketch how its appearance changes.',theme:'science',layout:'centred'},
  ]
};
