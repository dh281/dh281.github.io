// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#ffffff', ink: '#2b1b20', soft: '#6a585d', line: '#ded6d3', tint: '#f4efec', accent: '#b8321f', head: '"Avenir Next","Century Gothic","Segoe UI","Helvetica Neue",Arial,sans-serif', body: '"Avenir Next","Century Gothic","Segoe UI","Helvetica Neue",Arial,sans-serif', weight: 800 },

  intro: {
    what: 'Ten parcel sort centers in two countries, one controls team',
    why: 'Parcels cross a sort center overnight. When a sorter stops, trucks wait and customers get their parcels late.',
    nums: [['10', 'sort centers'], ['2', 'countries'], ['4 to 5', 'engineers and technicians per site']],
    usual: 'Every site fixes its own problems, alone and at night',
    here: 'One team: a fix, a skill or a spare part at one site helps all ten',
    more: 'The page shows this way of leading with a sample program: fewer projects at once, two people for every skill, and nothing new before peak season.',
    role: 'Managed regional controls engineering, Amazon',
    did: 'I managed the controls engineers and technicians in the Boston area and Canada, and led the pilot of a thermal camera system.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Managed controls for ten sort centers', 'Boston area and Canada, about four to five engineers and technicians per site.'],
      ['Sites with many kinds of sorting machines', 'Crossbelt sorters, singulators, matrix singulators, a Siemens sorter, a Hippo sorter and more.'],
      ['Drove projects across the whole region'],
      ['Led a thermal camera pilot', 'Vendor requirements, factory and site acceptance tests, whitepaper and finance. It led to less downtime.']
    ],
    goalsTitle: 'Goals of the sample program',
    goals: ['Keep every sorter running through the night', 'Make each site able to help itself', 'Never depend on one person', 'Finish projects before peak season', 'Spread a good fix to all ten sites'],
    skills: [
      ['Leadership', 'Managing engineers and technicians at ten sites'],
      ['Projects', 'Driving projects across ten sites'],
      ['Controls', 'Controls engineering for parcel sorting'],
      ['Sorting technology', 'Crossbelt sorters, singulators, matrix singulators'],
      ['Reliability', 'Preventive maintenance, thermal camera pilot'],
      ['Vendors', 'Requirements, FAT, SAT, finance negotiation']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'How the machines work, and the numbers a controls manager looks at. The numbers are examples made for this page, not Amazon data.',
    parts: [
      { title: 'The machines', about: 'What each one does, and how it fails', blocks: [
        { kind: 'table', noSource: true, head: ['Machine', 'What it does', 'Typical fault', 'What you see'], rows: [
          ['Singulator', 'Turns a crowd into a single line, with angled rollers and rising speeds', 'Worn rollers', 'Two parcels leave side by side and are read as one'],
          ['Matrix singulator', 'A camera controls a field of small belts, one speed for each', 'One dead belt', 'Parcels turn, and the line behind slows down'],
          ['Scan tunnel', 'Reads the label from several sides', 'Dirt, glare, bad print', 'Unread parcels go around again'],
          ['Crossbelt sorter', 'Each carrier has its own belt and throws the parcel into its chute', 'One weak carrier', 'A few wrong drops on every lap'],
          ['Transition belts', 'Hand parcels over at matching speed', 'Belt off center, slipping', 'Parcels turn or stop at the gap'],
          ['Chutes', 'Collect parcels for each route', 'Full or blocked', 'The sorter fills up with parcels that cannot leave']
        ] }
      ] },
      { title: 'Crossbelt sorter: speed and timing', about: 'Why ten milliseconds matter', blocks: [
        { kind: 'eq', items: [['Capacity = speed ÷ carrier spacing · 3,600', 'The most parcels it could carry in an hour, with every carrier full.'], ['Miss = speed · delay', 'How far the parcel travels while the carrier hesitates.']] },
        { kind: 'calc', title: 'Try it: capacity and drop error', inputs: [
          { id: 'v', label: 'Loop speed', min: 1, max: 3, step: 0.1, value: 2.2, unit: 'm/s' },
          { id: 'c', label: 'Carrier spacing', min: 0.5, max: 1.4, step: 0.05, value: 0.8, unit: 'm' },
          { id: 'u', label: 'Carriers in use', min: 30, max: 100, step: 5, value: 75, unit: '%' },
          { id: 't', label: 'Carrier starts late by', min: 0, max: 150, step: 5, value: 40, unit: 'ms' }
        ], result: function (v) {
          var m = v.v / v.c * 3600, e = v.v * v.t / 10;
          return { rows: [['Capacity, every carrier full', Math.round(m / 10) * 10 + ' an hour'], ['At this fill', Math.round(m * v.u / 1000) * 10 + ' an hour'], ['Drop error', e.toFixed(1) + ' cm']],
            say: e < 10 ? 'The parcel still lands in its chute.' : 'Close to the chute edge. If one carrier does this, only its parcels go wrong. If all do, look at the controls.' };
        } }
      ] },
      { title: 'How available is a line?', about: 'Fewer stops or shorter stops?', blocks: [
        { kind: 'eq', items: [['Availability = MTBF ÷ (MTBF + MTTR)', 'Time between failures against time to repair.']] },
        { kind: 'calc', title: 'Try it: lost sorting time', inputs: [
          { id: 'b', label: 'Hours between stops', min: 5, max: 200, step: 5, value: 40, unit: 'h' },
          { id: 'r', label: 'Time to repair', min: 5, max: 180, step: 5, value: 45, unit: 'min' },
          { id: 'h', label: 'Sorting hours a week, per site', min: 40, max: 160, step: 5, value: 100, unit: 'h' },
          { id: 's', label: 'Sites', min: 1, max: 10, step: 1, value: 10, unit: '' }
        ], result: function (v) {
          var a = v.b / (v.b + v.r / 60), l = v.h * v.s * (1 - a);
          return { rows: [['Availability', (a * 100).toFixed(1) + '%'], ['Lost each week, all sites', l.toFixed(1) + ' h'], ['With repairs twice as fast', (v.h * v.s * (1 - v.b / (v.b + v.r / 120))).toFixed(1) + ' h']],
            say: 'Halving the repair time brings about as much as halving the number of stops, and it is often easier: spare parts, saved programs, a clear call list.' };
        } }
      ] },
      { title: 'How many spare parts?', about: 'One shelf for ten sites', blocks: [
        { kind: 'calc', title: 'Try it: parts on the shelf', inputs: [
          { id: 'n', label: 'Same part in use, all sites', min: 5, max: 500, step: 5, value: 120, unit: '' },
          { id: 'f', label: 'Fail each year', min: 1, max: 30, step: 1, value: 5, unit: '%' },
          { id: 'w', label: 'Delivery time', min: 1, max: 40, step: 1, value: 12, unit: 'weeks' }
        ], result: function (v) {
          function need(m) { var p = Math.exp(-m), s = p, k = 0; while (s < 0.95 && k < 200) { k++; p *= m / k; s += p; } return k; }
          var m = v.n * v.f / 100 * v.w / 52, one = need(m), ten = 10 * need(m / 10);
          return { rows: [['Failures during one delivery', m.toFixed(1)], ['One shared shelf', one + ' parts'], ['A shelf at each of ten sites', ten + ' parts']],
            say: 'Both cover 95% of cases, counted per shelf. Sharing needs fewer parts, as long as a van can reach every site in time. Two countries may need two shelves, because of the border.' };
        } }
      ] },
      { title: 'Changing a controller in 24 hours', about: 'An example plan with a way back', blocks: [
        { kind: 'time', total: 24, unit: 'h', bars: [['Lock out, prove it is dead', 0, 1], ['Last backup, photos, labels', 1, 2.5], ['Swap the controller', 2.5, 5.5], ['Check every signal', 5.5, 9.5], ['Run empty', 9.5, 11.5], ['Run 500 test parcels', 11.5, 13.5], ['Kept free for the way back', 17, 24, true]] },
        { kind: 'text', text: 'Bringing the old controller back takes 5 hours, and 2 more are kept spare. So the decision falls at hour 17, not at hour 24. It is written down before anyone picks up a tool.' }
      ] },
      { title: 'When a sorter stops', about: 'Who comes in, and when. An example', blocks: [
        { kind: 'steps', items: [
          ['Now', 'Technician on shift: make it safe, look, start the clock.', '15 minutes without a cause'],
          ['Engineer on call', 'Joins from home. Both look at the same screen.', '30 minutes without a repair'],
          ['Site lead and operations', 'Agree on plan B: other lane, hand sort, hold trailers.', '60 minutes'],
          ['Regional manager', 'Calls the vendor, moves a part or a person between sites.', 'the sorter runs'],
          ['Everyone, within 3 days', 'One page: what failed, why, and what the other nine sites should check.']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What an engineer, an operations manager or a recruiter asks. The bold line is the short answer. “From the real project” marks my facts. The rest explains the machines and one good way to lead such a team.',
    hint: 'Search: carrier, spares, peak',
    groups: [
      { title: 'The job', items: [
        Q('What did you manage?', 'Controls engineers and technicians for ten sort centers.', 'In the Boston area and Canada, about four to five people per site.', 1),
        Q('Which machines did the sites run?', 'Crossbelt sorters, singulators, matrix singulators, a Siemens sorter, a Hippo sorter and more.', null, 1),
        Q('What is a sort center?', 'The middle of the way, between warehouse and local delivery.', 'Parcels arrive mixed and leave sorted by region. Most of it happens at night, in a few hours.'),
        Q('What does a controls team do there?', 'It keeps the brain of the machines working.', 'PLC programs, drives, scanners, networks and safety devices. Mechanics keep the body working. Good sites do not let the two argue.'),
        Q('What is different when you lead ten sites and not one?', 'You cannot fix things yourself any more.', 'You choose what gets fixed first, who learns what, and which good idea travels to the other nine.')
      ] },
      { title: 'Crossbelt sorter', items: [
        Q('How does a crossbelt sorter work?', 'Every carrier has its own small belt.', 'The carriers run in a loop past the chutes. At the right moment the belt spins and the parcel slides off sideways.'),
        Q('How does it know where a parcel is?', 'It counts carriers.', 'The parcel is matched to its carrier at the infeed. From then on the sorter tracks only the carrier number, against a sensor at a fixed point.'),
        Q('A few parcels go wrong on every lap. Where do you look?', 'Count the wrong drops by carrier number.', 'If one number leads the list, it is that carrier: motor, belt or contact. If the errors spread evenly, look at the tracking or the scanner.'),
        Q('Parcels go wrong only at one chute. And now?', 'Then it is the chute, not the carriers.', 'A full chute, a shifted sensor or a wrong position in the program. The pattern tells you where to go before you open a cabinet.'),
        Q('What does the infeed have to do?', 'Put the parcel in the middle of a free carrier.', 'It matches speed and moment. A parcel over the edge of its carrier lands badly, or takes the next one\'s place.'),
        Q('Why do parcels go around more than once?', 'Unread label, full chute, or a missed drop.', 'Every extra lap takes a carrier from a new parcel. So the first question on a slow night is: how many are on their second lap?')
      ] },
      { title: 'Singulators and scanners', items: [
        Q('Why must parcels run in single file?', 'Two side by side are read as one.', 'One label then stands for two parcels, and one of them travels to the wrong city.'),
        Q('Roller singulator or matrix singulator?', 'Rollers are simple. A matrix sees and decides.', 'Rollers push everything to one wall. A matrix with a camera gives each small belt its own speed, so it is faster and gentler, with more to maintain.'),
        Q('One small belt in the matrix is dead. Is that urgent?', 'Yes, although nothing stops.', 'Parcels turn on it and the line slows. Nobody gets an alarm, so test each belt at start-up.'),
        Q('The read rate falls from 99 to 97%. What do you do?', 'Sort the unread pictures by cause.', 'Dirt, glare, angle or bad print. One of them is usually much larger than the others. Cleaning the glass comes before replacing the camera.'),
        Q('Is two percent a lot?', 'At 10,000 parcels an hour it is 200 more by hand.', 'Someone must stand there all night. Small percentages are people.')
      ] },
      { title: 'Controls and faults', items: [
        Q('The controller is dead at 2 a.m. What decides how long it takes?', 'Whether the right program is saved, and proven.', 'A backup that nobody has ever restored is only a hope. Test it on a spare controller.'),
        Q('One bad cable stops half of the building. How do you prevent it?', 'Split the network by machine area.', 'Then a fault stays where it is. Label both ends of each cable, and keep a set-up spare switch on the shelf.'),
        Q('One fault raises forty alarms. What do you change?', 'Show the first cause, hide what follows from it.', 'And write what to do, in the words of the shift. People stop reading a list that is always full.'),
        Q('Operations asks to bridge a safety switch until morning. Your answer?', 'No. Never to run parcels.', 'Use the other lane and get a switch from the nearest site. The technician should not have to say this alone at night, so the rule must come from the top.'),
        Q('Why are drives replaced in groups?', 'They are the same age and fail in the same hot week.', 'Swap them on quiet days, and keep the good old ones as spares.'),
        Q('Do you repair the cause or restart the line?', 'Restart first, but write down the minute and the place.', 'Five notes on the same spot start a project. Without notes, the same jam is cleared every night for a year.')
      ] },
      { title: 'Projects', items: [
        Q('Ten sites, a hundred ideas. How do you choose?', 'By lost sorting hours, then by how many sites it helps.', 'A small fix for ten sites often beats a large one for a single site.'),
        Q('How many projects at once?', 'Two or three.', 'Each extra one costs attention. Six started projects help nobody until the first one is finished.'),
        Q('How do you roll out a fix to ten sites?', 'One site proves it, a second one repeats it without help.', 'If the second site needs the inventor, the instructions are not ready. Then the other eight follow in waves.'),
        Q('Why does everything stop before peak season?', 'A new fault in peak costs more than any project gains.', 'Test at peak speed in autumn, fix, stock parts, then freeze changes until January.'),
        Q('A project is two weeks late, and the freeze is one week away. What now?', 'Stop it. Put a tested backup and a spare on the shelf.', 'A late project is a line in a report. A failed change in peak stops the building.'),
        Q('What do you want from a vendor?', 'One list of open faults for all sites, with a name and a date.', 'Ten sites that argue one by one get ten excuses. One list gets an answer.'),
        Q('Which project did you lead from the start?', 'The pilot of a thermal camera system for maintenance.', 'Vendor requirements, factory and site acceptance tests, whitepaper and finance. It has its own page.', 1)
      ] },
      { title: 'People', items: [
        Q('How do you lead people you see every few weeks?', 'With a fixed talk each week that never moves.', 'On site, walk the line and talk to those who are not leads. They know what the reports leave out.'),
        Q('One engineer can fix everything. Is that good?', 'It is the largest risk in the building.', 'Pair them with a second person, take them off call for a while, and offer a way up. Otherwise they burn out, and the knowledge leaves with them.'),
        Q('How do you know where skills are missing?', 'A simple table: who can do this alone, on which shift?', 'Every field with fewer than two names is a training plan.'),
        Q('How do you keep an on-call rota fair?', 'All sites share it, never two weeks in a row.', 'A call at night means a late start. And each call gets a question: how do we make sure this one does not come again?'),
        Q('What do you look for when hiring?', 'How someone searches for a fault.', 'Give them one and listen. Good people ask what changed, and what still works, before they name a part.'),
        Q('What changes across the border?', 'Rules, holidays, shipping, and French in some places.', 'A panel built in Boston is not automatically allowed in Canada. Share the drawing the same day, build and approve it there.'),
        Q('What do you report to your own manager?', 'Lost hours, their three causes, and what we do about each.', 'On one page. Bad news first, and early enough to help.')
      ] }
    ]
  }
}; }
