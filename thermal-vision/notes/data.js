// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#ffffff', ink: '#1d0b3a', soft: '#5d5470', line: '#d9d4e0', tint: '#fff1e4', accent: '#b93c0b', head: '"Sofia Sans Condensed","Arial Narrow",sans-serif', body: '"Sofia Sans","Segoe UI",system-ui,sans-serif', weight: 800 },

  intro: {
    what: 'Thermal cameras that find a breakdown before it happens',
    why: 'A folded belt or a crooked motor gets warm long before it stops the line. People walk past and do not see it.',
    usual: 'Someone walks the line with a hand camera now and then',
    here: 'Fixed cameras watch the same spots all the time and open the ticket themselves',
    more: 'The vendor\'s system watched belts, motors, cabinets and fluid on the belt, and passed its tickets to the maintenance system.',
    role: 'Pilot lead, Amazon',
    did: 'I led the pilot: requirements with the vendor, factory and site acceptance tests, whitepaper and finance negotiation.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Led the pilot', 'Requirements, factory test, site test, whitepaper and finance.'],
      ['The pilot led to less downtime', 'Folded and drifting belts and misaligned motors showed up as heat.'],
      ['Connected heat to action', 'The system opened maintenance tickets and connected to Amazon\'s MES.'],
      ['Negotiated with the vendor', 'Finance negotiation, next to the requirements and both tests.']
    ],
    goals: ['See trouble before the line stops', 'Watch belts, motors, electrical cabinets and fluid on the belt', 'Create a maintenance ticket, not only a picture', 'Reduce downtime'],
    skills: [
      ['Project leadership', 'Pilot lead, work with the vendor, whitepaper'],
      ['Acceptance testing', 'FAT and SAT against written requirements'],
      ['Finance', 'Finance negotiation with the vendor'],
      ['Reliability', 'Predictive maintenance, thermal patterns'],
      ['Systems', 'Camera regions, tickets, MES connection']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'What the cameras looked at is real. Temperatures and limits are examples from the simulation on this page.',
    parts: [
      { title: 'Five problems and their heat', about: 'What the pilot watched', blocks: [
        { kind: 'table', noSource: true, head: ['Problem', 'What shows', 'Compared with', 'What the mechanic does'], rows: [
          ['Belt not aligned', 'One warm edge', 'The other edge', 'Center the belt, check the side guide'],
          ['Belt folded', 'A warm line along the fold', 'The flat belt beside it', 'Stop in the planned window, flatten it'],
          ['Motor not aligned', 'Warm bearing side', 'The twin motor', 'Align it with the shaft, check the bearing'],
          ['Electrical cabinet', 'One hot terminal', 'The terminals beside it', 'Power off, tighten, inspect the wire'],
          ['Fluid on the belt', 'A cool patch', 'The dry belt', 'Wipe it, find the leak']
        ] }
      ] },
      { title: 'When does heat become a ticket?', about: 'The rule in the simulation', blocks: [
        { kind: 'table', head: ['Rule', 'Value'], rows: [
          ['Reading', 'Every 5 minutes', 'demo'], ['Difference from its twin', '8 °C or more', 'demo'], ['Must last', '5 readings in a row, 25 minutes', 'demo'], ['Limit for a cool patch', 'Half of that, 4 °C', 'demo']
        ] },
        { kind: 'text', text: 'The difference counts, not the temperature. A hall is warmer in the afternoon, and every motor warms up under load. A twin that does the same work cancels both out. The waiting time removes a warm parcel passing by.' }
      ] },
      { title: 'How small a spot can the camera see?', about: 'Distance decides', blocks: [
        { kind: 'eq', items: [['Point size = 2 · distance · tan(angle ÷ 2) ÷ points', 'One measuring point on the target. A safe reading needs about three points across.']] },
        { kind: 'calc', title: 'Try it: place the camera', inputs: [
          { id: 'd', label: 'Distance', min: 1, max: 15, step: 0.5, value: 6, unit: 'm' },
          { id: 'a', label: 'View angle', min: 10, max: 90, step: 5, value: 45, unit: '°' },
          { id: 'n', label: 'Points across the picture', min: 160, max: 1280, step: 160, value: 640, unit: '' }
        ], result: function (v) {
          var w = 2 * v.d * Math.tan(v.a * Math.PI / 360), p = w / v.n * 1000;
          return { rows: [['Width of the view', w.toFixed(1) + ' m'], ['One point covers', p.toFixed(1) + ' mm'], ['Smallest safe spot', (3 * p).toFixed(0) + ' mm']],
            say: 3 * p <= 12 ? 'Small enough for a cable terminal.' : 3 * p <= 60 ? 'Fine for belts and motors. A terminal would be mixed with its cooler surroundings and look harmless.' : 'Only good for large surfaces.' };
        } }
      ] },
      { title: 'From need to decision', about: 'The steps are real, their order is an example', blocks: [
        { kind: 'steps', items: [
          ['Requirements', 'What must it see, how early, and where does the ticket go?', 'every line can be tested'],
          ['Factory test (FAT)', 'Try each requirement at the vendor\'s place.', 'open points have a name and a date'],
          ['Site test (SAT)', 'The same tests again, with real belts, dust and heat.', 'it works on the real line'],
          ['Pilot', 'Compare tickets with what the mechanics find.', 'enough cases to judge'],
          ['Whitepaper and finance', 'What it found, what it costs, what a wider use would bring.', 'a decision is made']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What a maintenance or finance manager asks about such a pilot. The bold line is the short answer.',
    hint: 'Search: ticket, motor, FAT',
    groups: [
      { title: 'The idea', items: [
        Q('What does the system do?', 'It sees unusual heat and opens a maintenance ticket.', 'Fixed cameras point at chosen regions. The vendor\'s system makes the ticket and connects to Amazon\'s MES.', 1),
        Q('What did it find?', 'Folded belts, belts and motors out of line, and similar.', null, 1),
        Q('Did it help?', 'Yes, it led to less downtime.', null, 1),
        Q('Why heat, and not vibration or sound?', 'One camera watches many parts without touching any.', 'A vibration sensor finds a bearing problem earlier, but each motor needs its own. For the most critical motors, use both.')
      ] },
      { title: 'Reading the heat', items: [
        Q('How hot is too hot?', 'Wrong question. How different is it from its twin?', 'A busy motor may run at 60 °C and be fine. If its neighbor with the same work runs at 45 °C, something is wrong.'),
        Q('How can a camera see fluid on a belt?', 'It is cooler.', 'Evaporation takes heat away, so a wet patch looks dark in the thermal picture.'),
        Q('Can it look into an electrical cabinet?', 'Not through a closed door.', 'It needs an infrared window or a camera inside. Glass and metal block this kind of light.'),
        Q('Why does shiny metal give wrong values?', 'It mirrors the heat around it.', 'A polished bar at 80 °C can read about 32 °C. A piece of matte tape on the measuring spot solves it.'),
        Q('Does the camera know the cause?', 'No, only the place.', 'A hot motor can have a bad bearing or a dragging belt. The mechanic still makes the diagnosis.')
      ] },
      { title: 'Tickets and trust', items: [
        Q('What is the most difficult part?', 'Deciding when to raise a ticket.', 'Too sensitive, and mechanics stop believing it. Too relaxed, and the warning comes too late.'),
        Q('How do you avoid false tickets?', 'Compare with a twin, and wait a little.', 'A warm parcel is gone after one reading. A real fault stays and grows.'),
        Q('What belongs in a good ticket?', 'Where, how much warmer than normal, since when, and a picture.', 'Then the mechanic arrives with the right part and tool.')
      ] },
      { title: 'Leading the pilot', items: [
        Q('What was your part?', 'I led the pilot, from the requirements to the site test.', 'Requirements, FAT, SAT, whitepaper and finance negotiation with the vendor.', 1),
        Q('What is the difference between FAT and SAT?', 'FAT: does it work? SAT: does it work here?', 'The factory test happens at the vendor. The site test repeats it with real dust, light and parcels.'),
        Q('What makes a good requirement?', 'Two people would test it the same way.', '“Detects hot motors” is a wish. “Raises a ticket within 30 minutes when a motor is 10 °C above its twin” is a requirement.'),
        Q('How do you make the case for the money?', 'Count the stops it would have prevented.', 'Take the site\'s own history, price an hour of standstill, and use only the faults that heat can really show.'),
        Q('When should a pilot be stopped?', 'Decide that before it starts.', 'Write down the result you need and the date. Otherwise a pilot runs on for years, and nobody says yes or no.')
      ] }
    ]
  }
}; }
