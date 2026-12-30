// Life outside the watch. These periods use campaign days in both career modes.
export const LIFE_RULES = {
  review: 28, homeVisit: 42, recentStudy: 120, recentWork: 56,
  introductions: 7, referralLimit: 35, familySigningDays: 2
};

export const REQUEST_RULES = {
  interval:28, service:27, cooldown:112, repeat:180, reply:28, extension:14,
  objection:4, protection:7, rememberPressure:60, leave:7, logSize:12,
  effects:{grant:5,decline:-3,ignored:-5,later:0,standDown:6,bonus:2,insist:-8,withdraw:0}
};

export const AMBITIONS = {
  command: 'Earn a command',
  craft: 'Work in my specialty',
  study: 'Keep learning',
  home: 'Stay close to home',
  mentor: 'Teach the next watch',
  vocation: 'Choose meaningful work'
};
