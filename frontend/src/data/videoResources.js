// Curated educational channels with broad, established coverage for each subject.
const channel = (name, url) => ({ name, url })
const neso = channel('Neso Academy', 'https://www.youtube.com/@NesoAcademy')
const gateSmashers = channel('Gate Smashers', 'https://www.youtube.com/@GateSmashers')
const jenny = channel("Jenny's Lectures CS/IT", 'https://www.youtube.com/@JennyslecturesCSIT')
const freeCodeCamp = channel('freeCodeCamp.org', 'https://www.youtube.com/channel/UC8butISFwT-Wl7EV0hUK0BQ')
const statQuest = channel('StatQuest with Josh Starmer', 'https://www.youtube.com/channel/UCtYLUTtgS3k1Fg4y5tAhLbw')
const cs50 = channel('CS50', 'https://www.youtube.com/@cs50')
const blue3 = channel('3Blue1Brown', 'https://www.youtube.com/@3blue1brown')
const abdulBari = channel('Abdul Bari', 'https://www.youtube.com/@abdul_bari')

export const videoResources = {
  dbms: neso,
  'operating-systems': neso,
  'computer-networks': neso,
  sql: freeCodeCamp,
  'machine-learning': statQuest,
  'artificial-intelligence': cs50,
  'data-structures': abdulBari,
  oop: jenny,
  noop: jenny,
  python: freeCodeCamp,
  java: freeCodeCamp,
  cpp: freeCodeCamp,
  architecture: neso,
  'software-engineering': gateSmashers,
  statistics: statQuest,
  'discrete-math': blue3,
  'data-science': freeCodeCamp,
  'web-development': freeCodeCamp,
  'compiler-design': gateSmashers,
  'deep-learning': statQuest,
  'system-design': freeCodeCamp,
  cloud: freeCodeCamp,
  'digital-logic': neso,
  aptitude: gateSmashers,
  reasoning: gateSmashers,
  verbal: cs50,
  'distributed-systems': freeCodeCamp,
  nlp: statQuest,
  'data-warehousing': freeCodeCamp,
  'linear-algebra': blue3,
}
