// Sources of the values: real, demo (example), calc (worked out)
// Q(question, short answer, detail, 1 = from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#f3f5f4', ink: '#182124', soft: '#516064', line: '#c9d0d0', tint: '#e4e8e7', accent: '#1467c8', head: '"Avenir Next","Segoe UI","Helvetica Neue",Arial,sans-serif', body: '"Avenir Next","Segoe UI","Helvetica Neue",Arial,sans-serif', weight: 700, r: '4px' },

  intro: {
    what: 'A control room that shows the first cause, not every alarm',
    why: 'When one machine stops, everything before it reports a fault too. In this simulation one emergency stop raises 42 alarms. People need the one that matters.',
    nums: [['10', 'sort centers, Boston and Canada'], ['4 to 5', 'engineers and technicians per site']],
    usual: 'Every machine reports its own alarm, and the operator searches for the cause',
    here: 'The system follows the parcel flow to the first cause and names the next step',
    more: 'Restart stays locked until a technician reports the area clear. If the connection is cut, the site works on and sends the missing values later.',
    role: 'Managed the controls teams of ten sort centers, Amazon',
    did: 'Control engineers and technicians in Boston and Canada. This page is my own simulation, not the system used there.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Managed the controls teams of ten sites', 'Control engineers and technicians, about 4 to 5 per site.'],
      ['Teams on many kinds of sorting equipment', 'Crossbelt sorters, singulators, matrix singulators and sorters of other types.'],
      ['Led a pilot of thermal cameras for maintenance', 'Project lead. The cameras found heat early, opened repair tickets in the site system, and led to less downtime.']
    ],
    goalsTitle: 'Goals of this simulation',
    goals: [
      'Show the operator the first cause, not forty consequences',
      'Let a slow loss be seen before it becomes a stop',
      'Keep every site sorting when the control room is offline',
      'Leave safety and restarts to the people at the machine',
      'Compare ten sites fairly, with the same screens and names',
      'Turn an alarm into a repair ticket without retyping'
    ],
    skills: [
      ['Leadership', 'Controls teams across ten sites, pilot project lead'],
      ['Sorting technology', 'Crossbelt sorters, singulators, matrix singulators'],
      ['SCADA, shown in this demo', 'Alarm design, trends, screen levels, stored history, server changeover'],
      ['Controls, shown in this demo', 'Interlocks, jam detection, restart rules, tag names']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'The demo runs on these numbers. The mark beside each value says where it comes from.',
    parts: [
      { title: 'The sort center in numbers', about: 'Belts, sorter, chutes and rates', blocks: [
        { kind: 'table', head: ['Item', 'Value'], rows: [
          ['Building', '140 × 70 m, 6 doors in, 8 doors out', 'demo'],
          ['Lines from the docks', '2, with 54 m and 114 m of main belt', 'demo'],
          ['Belt speeds', '1.1 m/s collecting, 1.25 m/s transition, 1.7 m/s singulator, 1.9 m/s scanner', 'demo'],
          ['Matrix singulator', '96 small belts, 16 by 6, each with its own speed', 'demo'],
          ['Sorter', '147 carriers, 1.20 m apart, 2.2 m/s', 'demo'],
          ['Sorter length', '176.5 m (147 × 1.201 m)', 'calc'],
          ['Time for one lap', '80 s (176.5 ÷ 2.2)', 'calc'],
          ['Carriers passing one point', 'About 6,600 an hour', 'calc'],
          ['Chutes', '40, each with a container for 45 parcels and a slide for 6', 'demo'],
          ['Manual coding', '1 parcel in 5 s, 14 places', 'demo'],
          ['Plan per site', '4,100 to 5,600 parcels an hour', 'demo']
        ] }
      ] },
      { title: 'How much can the sorter take?', about: 'Carriers, extra laps and free places', blocks: [
        { kind: 'text', text: 'A carrier is free again after it drops its parcel, so two inductions on opposite sides can use the same carrier twice per lap. Extra laps take that away.' },
        { kind: 'calc', title: 'Parcels on the sorter', inputs: [
          { id: 'q', label: 'Parcels arriving', min: 2000, max: 9000, step: 100, value: 5600, unit: 'an hour' },
          { id: 'd', label: 'Average ride to the chute', min: 20, max: 60, step: 1, value: 32, unit: 's' },
          { id: 'x', label: 'Parcels that need an extra lap', min: 0, max: 60, step: 1, value: 0, unit: '%' }
        ], result: function (v) { var t = v.d + v.x / 100 * 80, n = v.q / 3600 * t, f = n / 147 * 100; return { rows: [['Average time on the sorter', t.toFixed(0) + ' s'], ['Parcels on it at any moment', n.toFixed(0) + ' of 147'], ['Sorter filled', Math.min(100, f).toFixed(0) + '%']], say: f > 95 ? 'Full. The lines from the docks have to wait.' : f > 72 ? 'Above the 72% limit. Free carriers become rare, and the alarm comes.' : 'Enough free carriers for both lines.' }; } },
        { kind: 'eq', items: [['parcels = rate × time', 'Little’s law. It holds for any queue, and it explains why extra laps fill a sorter although no more parcels arrive.'], ['laps = share × 80 s', 'Each parcel that misses its chute stays one more lap.']] }
      ] },
      { title: 'From a light barrier to a repair ticket', about: 'What happens in a jam, and who decides', blocks: [
        { kind: 'steps', items: [
          ['A parcel blocks the light barrier', 'The sensor at the end of the belt turns on and stays on.', 'the belt runs and the sensor stays on for 3 s'],
          ['The PLC stops the belt', 'It does not ask SCADA. The belts before it stop one after another when a parcel waits at their end.', 'at once'],
          ['SCADA receives the changes', 'One jam and several belts that only wait. Rules link them to the jam.', 'the first cause is known'],
          ['The operator sees one alarm', 'With the place, what happened and the next step.', 'the operator sends a technician'],
          ['A ticket goes to maintenance', 'Tag, time and text are filled in by the system.', 'the technician reports the area clear'],
          ['The operator restarts', 'The button is locked until the report. The belts start with a delay of 1.1 s each, from the front to the back.', 'parcels flow again']
        ] }
      ] },
      { title: 'Alarm rules in this demo', about: 'Limits, delays and priorities', blocks: [
        { kind: 'table', head: ['Alarm', 'Raised when', 'Priority'], rows: [
          ['XB60.ESTOP', 'The pull cord at the sorter is used', '1, act now', 'demo'],
          ['A.CV20.JAM', 'The light barrier stays blocked for 3 s while the belt runs', '1, act now', 'demo'],
          ['B.SC40.READ', 'Fewer than 90% of labels read, for 4 s', '2, act soon', 'demo'],
          ['XB60.CARRIER', 'The same carrier drops late 3 times in 10 minutes', '2, act soon', 'demo'],
          ['XB60.CHUTES', 'Three or more slides are full', '2, act soon', 'demo'],
          ['HC70.FULL', '13 of 14 places taken, for 3 s', '2, act soon', 'demo'],
          ['XB60.LOAD', 'Sorter more than 72% filled, for 10 s', '2, act soon', 'demo'],
          ['SITE.RATE', 'Less than 60% of the plan, for 10 s', '2, act soon', 'demo'],
          ['CV, SG, EX: waits, speed, light barrier', 'The machine stands because of another one', '3, linked to the first cause', 'demo']
        ] },
        { kind: 'text', text: 'Industry guides for alarm systems (EEMUA 191 and ISA-18.2) call about one alarm in 10 minutes per operator acceptable, and more than 10 in 10 minutes a flood.' },
        { kind: 'calc', title: 'How many alarms can one operator handle?', inputs: [
          { id: 's', label: 'Sites per operator', min: 1, max: 10, step: 1, value: 10, unit: 'sites' },
          { id: 'f', label: 'Faults per site in an hour', min: 0.2, max: 6, step: 0.2, value: 1, unit: '' },
          { id: 'n', label: 'Alarms that follow from one fault', min: 0, max: 40, step: 1, value: 9, unit: '' }
        ], result: function (v) { var a = v.s * v.f / 6, r = a * (1 + v.n); return { rows: [['Every alarm, in 10 minutes', r.toFixed(1)], ['First causes only, in 10 minutes', a.toFixed(1)]], say: a > 2 ? 'Too much even with first causes. Fewer sites per person, or fewer faults.' : r > 10 ? 'A flood without linking. With first causes one person can follow.' : 'One person can follow both.' }; } }
      ] },
      { title: 'Tag names', about: 'The same name for the same machine at every site', blocks: [
        { kind: 'eq', items: [['BOS1.A.CV20.JAM', 'Site, line, machine, signal'], ['CV', 'Conveyor belt'], ['SG', 'Singulator'], ['SC', 'Scan tunnel'], ['IN', 'Induction to the sorter'], ['XB', 'Crossbelt sorter'], ['CH', 'Chute'], ['HC', 'Manual coding'], ['EX', 'Extendable dock belt']] },
        { kind: 'text', text: 'With one scheme, a screen is drawn once and used ten times. A new site is a new first word, not a new project. The page leaves out the site part, because it stands at the top of the screen.' }
      ] },
      { title: 'What still works when something fails', about: 'Line, server, controller', blocks: [
        { kind: 'table', head: ['Lost', 'Still works', 'What the control room sees'], rows: [
          ['Line to the region', 'Everything at the site, including local screens', 'Last values, marked as old', 'demo'],
          ['One region server', 'Everything. The other server takes over after 6 s', 'A short pause', 'demo'],
          ['Both region servers', 'All ten sites sort on', 'Nothing new until one is back', 'demo'],
          ['Emergency stop used', 'Both lines until their belts are full', 'One alarm. No way to undo it from the screen', 'demo']
        ] },
        { kind: 'text', text: 'During a cut the site server keeps one record every 5 seconds. When the line is back it sends them in order, and the trend shows that time on a blue ground.' }
      ] },
      { title: 'How much history does a site produce?', about: 'Tags, changes and storage', blocks: [
        { kind: 'calc', title: 'Storage for one site', inputs: [
          { id: 't', label: 'Stored tags', min: 500, max: 20000, step: 500, value: 5000, unit: 'tags' },
          { id: 'c', label: 'Changes per tag', min: 1, max: 60, step: 1, value: 6, unit: 'a minute' },
          { id: 'b', label: 'Size of one value', min: 8, max: 64, step: 4, value: 24, unit: 'bytes' }
        ], result: function (v) { var s = v.t * v.c / 60, d = s * 86400 * v.b / 1e9; return { rows: [['Values each second', Math.round(s).toLocaleString('en-US')], ['One day', d.toFixed(1) + ' GB'], ['One year', Math.round(d * 365).toLocaleString('en-US') + ' GB']], say: 'Before compression. Storing only real changes, with a small dead band, usually helps more than a bigger disk.' }; } }
      ] },
      { title: 'How the demo is tested', about: 'The same checks run after every change', blocks: [
        { kind: 'table', noSource: true, head: ['Check', 'Must be true'], rows: [
          ['Normal run', 'All ten sites reach at least 90% of their plan, without a single alarm'],
          ['Jam', 'One first cause, the other alarms linked to it, Line B keeps sorting'],
          ['Restart', 'Refused before the technician reports the area clear'],
          ['Emergency stop', 'The sorter stands still until cord and restart are both done'],
          ['Dirty scanner', 'The read rate falls first, extra laps come later'],
          ['Weak carrier', 'Carrier 47 is found, and no other carrier is blamed'],
          ['Singulator', 'Parcels reach the scanner one at a time, with a gap'],
          ['Lost connection', 'The site sorts on, and no record is missing afterwards']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What an engineer or a manager asks about this control room. The bold line is the short answer. “From the real project” marks what I did. The rest explains this demo and the engineering behind it.',
    hint: 'Search: alarm, restart, scanner',
    groups: [
      { title: 'The project', items: [
        Q('What does this system do?', 'It lets one operator watch ten sort centers and act on the first cause.', 'It collects values from the controllers, shows them, stores them, raises alarms and sends tickets to maintenance.'),
        Q('What is real here, and what is a demo?', 'The experience is real. The system on this page is a simulation.', 'I managed the controls teams of ten Amazon sort centers. Layout, numbers and screens here are my own examples.', 1),
        Q('Which equipment did the real sites have?', 'Crossbelt sorters, singulators, matrix singulators and other sorters.', 'About 4 to 5 control engineers and technicians per site looked after it.', 1),
        Q('What is different from a usual SCADA screen?', 'It shows one cause instead of a list of consequences.', 'It also locks the restart until the area is clear, and marks old values as old.'),
        Q('Why simulate every parcel instead of playing an animation?', 'So that causes and effects are not scripted.', 'A dirty scanner fills the coding lane, that causes extra laps, and those fill the sorter. Nobody typed in that order.'),
        Q('What does the PLC do, and what does SCADA do?', 'The PLC acts. SCADA informs.', 'The PLC stops a jammed belt by itself after 3 seconds. SCADA says where, why and what to do next.')
      ] },
      { title: 'Alarms', items: [
        Q('How does it find the first cause?', 'It follows the parcel flow to the machine that stopped by itself.', 'A belt that only waits is linked to that machine. In a jam, 1 alarm is shown and 8 are linked to it.'),
        Q('How bad can it get without that?', 'One emergency stop raises 42 alarms.', 'Industry guides call more than 10 in 10 minutes a flood. Nobody reads 42 lines while the building stands still.'),
        Q('Is it dangerous to hide 41 alarms?', 'They are grouped, not hidden.', 'The number is shown, and one click opens the full list. If one stays after the cause is gone, it appears by itself.'),
        Q('When is something an alarm, and when only a log entry?', 'An alarm needs a person to act.', 'If nobody has to do anything, it goes to the event log. So every alarm here has a next step.'),
        Q('How are the three priorities chosen?', 'By what happens if nobody acts, and how soon.', '1: the line stands. 2: it will lose parcels soon. 3: a machine waits for another one.'),
        Q('Why do some alarms wait a few seconds?', 'To ignore things that solve themselves.', 'A parcel may block a light barrier for a moment. After 3 seconds on a running belt it is a jam.'),
        Q('What does “Acknowledge” do?', 'It says that a person has seen the alarm. It fixes nothing.', 'An alarm leaves the list when the cause is gone and someone has seen it.'),
        Q('How would you clean up a site with too many alarms?', 'Count one month, then fix the ten most frequent first.', 'For each one ask who acts, and how. No answer means it becomes a log entry. Repeat every month with the people on shift.')
      ] },
      { title: 'Sorting', items: [
        Q('How does the crossbelt sorter drop a parcel?', 'Each carrier has its own small belt, which spins at the right chute.', 'The carriers move at 2.2 m/s. A start 10 ms late moves the drop by 2 cm.'),
        Q('What does the matrix singulator do?', 'It turns a crowd of parcels into a single line.', '96 small belts each have their own speed. Some hold a parcel back, others let it go, until the gaps are right.'),
        Q('Why do the gaps matter?', 'Two parcels without a gap are read as one.', 'Then one of them goes to the wrong place. In the test, no gap under the scanner was below half a meter.'),
        Q('How do you find one weak carrier among 147?', 'Count late drops by carrier, not by chute.', 'By chute they look random. By carrier one bar stands out. The alarm comes after 3 late drops in 10 minutes.'),
        Q('Why not stop the sorter to repair it?', 'It is one place of 147.', 'Take it out of use, sort on with 146, and repair it in the next break.'),
        Q('Why is the limit 72% and not 100%?', 'Each line needs a free carrier at the right moment.', 'When most are taken, parcels wait at the induction. Then the belts stop, and the docks after them.'),
        Q('Why watch extra laps?', 'They show trouble before the output falls.', 'Each lap lasts 80 seconds and takes the place of a new parcel. The causes are full chutes and unread labels.'),
        Q('What happens to an unread label?', 'The parcel goes to a person who types the address.', 'One person manages about 12 a minute. With a dirty scanner the 14 places fill up, and parcels keep going around.')
      ] },
      { title: 'Restart and safety', items: [
        Q('Why can the screen not reset the emergency stop?', 'Because the control room cannot see why it was pulled.', 'Someone goes there, looks, and resets the cord by hand. Only then does the restart button work.'),
        Q('Why is the restart locked after a jam?', 'Hands may still be in the belt.', 'The button opens when the technician reports the area clear. The test tries to restart earlier and must fail.'),
        Q('Is this lock a safety function?', 'No. It is a second barrier, not the first.', 'Real protection is locking out the power at the machine and a safety controller that works without SCADA.'),
        Q('Which commands may come from far away?', 'Only those that cannot hurt anybody.', 'For example: acknowledge an alarm, or take a carrier out of use. A restart after a fault needs a person at the machine.'),
        Q('In which order do the belts start again?', 'From the sorter back to the docks.', 'Each one waits 1.1 seconds. Otherwise parcels are pushed into a belt that still stands.')
      ] },
      { title: 'Screens and trends', items: [
        Q('Why is everything gray?', 'So that color means something.', 'If normal machines are green and blue, a red alarm is one color among many. Here a normal site has almost no color.'),
        Q('Why do alarms have shapes and numbers too?', 'Some people cannot tell red from orange.', 'Square 1, diamond 2 and triangle 3 can be read without color.'),
        Q('Why show what a belt needs to run?', 'It answers the most common call: “It does not start.”', 'The missing condition is marked. Nobody has to open the PLC program at night.'),
        Q('When is a trend better than an alarm?', 'When something gets worse slowly.', 'The scanner starts to fall well before its 90% limit. The alarm says it is bad. The trend says since when.'),
        Q('Why do all charts share one time line?', 'To see what came first.', 'Read rate falls, extra laps rise, the sorter fills. The order points to the cause.'),
        Q('Why a view from above and not 3D?', 'A plan is faster to read when something is wrong.', 'It still has a real camera height, so tall things lean outward. 3D helps more with training and planning.')
      ] },
      { title: 'Network and data', items: [
        Q('What happens when a site loses its connection?', 'It sorts on. Only the control room is blind.', 'PLCs and site server do not need the region. One record every 5 seconds is kept and sent later.'),
        Q('Why cover the picture when the data is old?', 'A frozen screen that looks normal is the worst case.', 'People would decide on numbers that are no longer true.'),
        Q('Why two region servers?', 'So that one update or one broken disk does not blind ten sites.', 'The second one takes over after 6 seconds here. That must be tested on purpose, a few times a year.'),
        Q('How would controllers of different makers connect?', 'Through a common language, such as OPC UA or MQTT.', 'Older controllers may need a gateway. Agreeing on names and units is usually more work than the cable.'),
        Q('How are the tags named?', 'Site, line, machine, signal: BOS1.A.CV20.JAM.', 'The same machine has the same name everywhere. So a screen is drawn once and used ten times.'),
        Q('How would you protect it?', 'Separate the machine network, and give each person their own account.', 'Remote access goes through one recorded door. Backups are only real when a restore was tested. IEC 62443 is the usual standard.')
      ] },
      { title: 'Leading ten sites', items: [
        Q('What must be the same at every site?', 'Names, priorities, colors and the way a ticket is written.', 'Then an engineer from one site can help another at night. Limits and plans stay local.'),
        Q('How would you roll it out?', 'One site first, then two, then the rest.', 'Run old and new side by side and fix what the shift complains about. A site is done when the old screens are off.'),
        Q('How do you get operators to trust it?', 'Remove false alarms before adding features.', 'Fix what annoys them in the same week. If the screen is wrong twice, they go back to the phone.'),
        Q('How do you compare sites fairly?', 'Each one with its own plan and its own past.', '4,300 parcels an hour is a good hour at one site and a bad one at another.'),
        Q('How do you prove that it is worth the money?', 'Measure lost minutes by cause before and after.', 'Add the time until a technician arrives, and extra laps. Count only what the change can explain.'),
        Q('How did thermal cameras fit in?', 'I led a pilot in which they opened repair tickets when something got too warm.', 'Fixed cameras watched belts, motors and cabinets. It led to less downtime. I was the project lead.', 1)
      ] }
    ]
  }
}; }
