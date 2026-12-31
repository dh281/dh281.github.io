// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#ffffff', ink: '#1d2025', soft: '#5a6068', line: '#dcdad4', tint: '#f3f1ec', accent: '#2f5bd8', head: '"Schibsted Grotesk","Avenir Next","Segoe UI",sans-serif', body: '"Schibsted Grotesk","Avenir Next","Segoe UI",sans-serif', weight: 800 },

  intro: {
    what: 'Will a robot do this job? The answer, before the customer pays',
    why: 'A robot cell is expensive to change once it is built. Time, reach and risk must be clear before the order.',
    usual: 'A quote from a catalog and a drawing, problems found later',
    here: 'The cell is timed, reached and simulated before the purchase order',
    more: 'Four sample projects show it: assembly, electronics, welding and material handling. Each compares the simple concept with the better one.',
    role: 'Regional application portfolio, South East',
    did: 'Presales. I took the customer\'s request and did time study, reach study, simulation and feasibility. At the order, I handed the design over to project engineering.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Covered a whole region', 'Application portfolio for the South East, from first request to purchase order.'],
      ['Worked across four fields', 'Assembly, electronic assembly, welding and material handling.'],
      ['Turned requests into concepts', 'Time study, reach study, simulation and feasibility for each.'],
      ['Handed over designs that others could build', 'At the order, the design went to project engineering.']
    ],
    goalsTitle: 'Goals of these sample studies',
    goals: ['Find out what the customer really needs', 'Prove cycle time and reach before the order', 'Name the risks early, with a test for each', 'Hand over a package without gaps'],
    skills: [
      ['Studies', 'Cycle time, reach, clearance, feasibility'],
      ['Simulation', 'Robot cells before the order'],
      ['Applications', 'Assembly, electronic assembly, welding, material handling'],
      ['Customer work', 'Customer requests, product promotion, presales'],
      ['Handover', 'Design passed on to the project engineers']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'The four projects are samples with invented customers and parts. The times are calculated by the simulation on this page.',
    parts: [
      { title: 'Four applications side by side', about: 'Simple concept against proposal', blocks: [
        { kind: 'table', noSource: true, head: ['Application', 'Needed', 'Time limit', 'Simple concept', 'Proposal'], rows: [
          ['Pump cover assembly', '150 an hour', '21.6 s', 'One screwdriver: 23.9 s, too slow', 'Two screwdrivers: 15.0 s'],
          ['Control board assembly', '215 an hour', '15.1 s', 'One gripper: 14.8 s, almost no spare', 'Two grippers: 14.2 s'],
          ['Bracket welding', '52 an hour', '60.9 s', 'Fixed table: 83.2 s, too slow', 'Turntable: 54.8 s'],
          ['Loading two lathes', '136 an hour', '24.4 s', 'One gripper: 24.8 s, too slow', 'Two grippers: 23.0 s']
        ] },
        { kind: 'eq', items: [['Time limit = 3,600 ÷ rate · efficiency', 'Efficiency is 88 to 92% here. A cell that needs every second on paper fails on the floor.']] }
      ] },
      { title: 'Does the cycle fit?', about: 'The first calculation of every request', blocks: [
        { kind: 'calc', title: 'Try it: time you have against time you need', inputs: [
          { id: 'r', label: 'Parts an hour', min: 20, max: 400, step: 5, value: 150, unit: '' },
          { id: 'e', label: 'Efficiency', min: 70, max: 98, step: 1, value: 90, unit: '%' },
          { id: 'p', label: 'Process: screwing, welding, pressing', min: 0, max: 60, step: 0.5, value: 7, unit: 's' },
          { id: 'm', label: 'Robot moves', min: 1, max: 30, step: 1, value: 10, unit: '' },
          { id: 's', label: 'Average time per move', min: 0.4, max: 2, step: 0.1, value: 0.8, unit: 's' }
        ], result: function (v) {
          var a = 3600 / v.r * v.e / 100, n = v.p + v.m * v.s, d = (a - n) / a * 100;
          return { rows: [['Time you have', a.toFixed(1) + ' s'], ['Time you need', n.toFixed(1) + ' s'], ['Spare', d.toFixed(0) + '%']],
            say: d < 0 ? 'Too slow. Cut the largest part first, or split the work over two stations.' : d < 5 ? 'It fits only on paper. One slow part is enough to miss the rate.' : 'It fits. Now check the reach.' };
        } }
      ] },
      { title: 'Reach and load', about: 'Which robot size, and where does it stand?', blocks: [
        { kind: 'steps', items: [
          ['Collect every point', 'Also the ones used once a day: tool change, cleaning, service.', 'nothing is missing'],
          ['Check the angle, not only the distance', 'A point reached at the wrong angle is not reached.', 'every tool angle works'],
          ['Stay below 93% of the arm', 'A stretched arm is slow and has no reserve.', 'there is room to move the base'],
          ['Look for the way in between', 'Doors, clamps, the part in the gripper.', 'nothing touches'],
          ['Add up the load', 'Tool, part, cables, and how far they stand from the wrist.', 'it stays inside the load chart']
        ] },
        { kind: 'text', text: 'Moving the base by 10 cm often helps more than the next larger robot. A larger robot costs more, needs more floor and moves more slowly.' }
      ] },
      { title: 'Welding: how long does the arc burn?', about: 'The number that pays for a welding cell', blocks: [
        { kind: 'calc', title: 'Try it: arc time in the cycle', inputs: [
          { id: 'l', label: 'Seam length per part', min: 100, max: 3000, step: 20, value: 480, unit: 'mm' },
          { id: 'v', label: 'Welding speed', min: 4, max: 25, step: 1, value: 12, unit: 'mm/s' },
          { id: 'm', label: 'Moves between seams, cleaning', min: 2, max: 40, step: 1, value: 11, unit: 's' },
          { id: 'w', label: 'Loading, while the arc is off', min: 0, max: 90, step: 1, value: 4, unit: 's' }
        ], result: function (v) {
          var a = v.l / v.v, c = a + v.m + v.w;
          return { rows: [['Arc burns for', a.toFixed(0) + ' s'], ['Whole cycle', c.toFixed(0) + ' s'], ['Arc time', (100 * a / c).toFixed(0) + '%']],
            say: 'Set loading to 32 s to see a fixed table. The turntable hides loading behind the screen, so the robot hardly waits.' };
        } }
      ] },
      { title: 'Risks, and how to test them', about: 'What the customer sees before signing', blocks: [
        { kind: 'table', noSource: true, head: ['Application', 'Risk', 'Test before the order'], rows: [
          ['Assembly', 'Covers sit unevenly in bent trays', 'Set 50 covers from real trays, record every torque'],
          ['Electronics', 'Pins stand differently from each supplier', 'Insert 100 connectors, check every pin'],
          ['Welding', 'Gaps larger than on the drawing', 'Weld 20 real brackets, cut them open'],
          ['Material handling', 'Chips stay in the chuck', 'Load blanks into a chuck with chips and coolant']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What customers ask before they buy, sorted by application. The bold line is the short answer.',
    hint: 'Search: torque, gap, chuck',
    groups: [
      { title: 'Before the order', items: [
        Q('What was your role?', 'The regional application portfolio for the South East.', 'I found out whether a robot can do the job before the customer pays: request, time study, reach study, simulation, feasibility. At the purchase order I handed the design to project engineering.', 1),
        Q('What do you ask first?', 'What happens today, and why is that a problem?', 'Speed, quality, missing people or injuries lead to different cells. The first request often names a robot, not the problem.'),
        Q('What do customers forget to mention?', 'The exceptions.', 'The second variant, the bent tray, the part that comes in wet. Ask the operator, not only the manager.'),
        Q('Time study or reach study first?', 'A rough time first.', 'If the process alone takes longer than the cycle, no robot can help. Reach decides the size and position after that.'),
        Q('How far can you trust a simulation?', 'For reach and motion, very far. For parts, not at all.', 'It does not know bent sheets, dust or a tired gripper. That is why each proposal lists a test with real parts.'),
        Q('When do you say no?', 'When the parts vary more than the cell can handle.', 'Or when a simple fixture solves it for a tenth of the price. A customer remembers an honest no.')
      ] },
      { title: 'Assembly', items: [
        Q('Why two screwdrivers and not a faster robot?', 'The screws take the time, not the arm.', 'Six screws at 2.4 s are 14.4 s. Two at a time halves that. A faster robot saves almost nothing.'),
        Q('Why tighten opposite screws together?', 'The cover comes down evenly.', 'One side first tilts it, and the seal is pinched on that side.'),
        Q('Is the right torque enough to know the screw is good?', 'No. Look at the angle too.', 'A crossed thread reaches the torque after too few turns. A stripped one keeps turning and never gets there.'),
        Q('How does the cover find its place?', 'Pins, a soft tool, or force control.', 'The robot repeats within a few hundredths of a millimeter. The housing on its carrier does not.'),
        Q('What stops a screwing cell most often?', 'The screw feeder.', 'Mixed, dirty or wrong screws jam it. Agree on the screw quality, and make the feeder easy to open.')
      ] },
      { title: 'Electronic assembly', items: [
        Q('Why look at the part from below?', 'The pins count, not the housing.', 'Both can differ by some tenths of a millimeter. The camera measures the pins, and the robot corrects before it inserts.'),
        Q('How do you press without bending a pin?', 'Watch the force while moving slowly.', 'A pin that hits the board shows as an early rise. The robot stops and tries again a little to the side.'),
        Q('Why does a second gripper bring so little here?', 'Because the pressing takes the time, not the travel.', 'Only half a second a board in this example. It is worth it because the simple concept had almost no spare time.'),
        Q('What about static electricity?', 'Everything that touches the part must be grounded.', 'Fingers, trays, floor and people. A damaged chip may pass the test today and fail in a month.'),
        Q('Does the board bend?', 'Yes, if nothing supports it.', 'Pins below the board carry the force. Bending can crack small parts that were already soldered.')
      ] },
      { title: 'Welding', items: [
        Q('Why a turntable?', 'The robot welds while the operator loads.', 'In this example it cuts the cycle from 83 to 55 seconds, with the same robot and the same seams.'),
        Q('What does robot welding need most?', 'Parts that fit.', 'A welder closes a gap by eye. A robot follows its path. As a rule of thumb, keep the gap below half of the wire\'s thickness.'),
        Q('What if the seam is not always in the same place?', 'Let the robot search for it.', 'Touching the part with the wire is cheap but slow. A laser sensor in front of the arc is fast but costs more.'),
        Q('How do you know a weld is good inside?', 'Cut some open.', 'A smooth seam can hide missing fusion. Cut samples at the start, then record current, voltage and speed for each part.'),
        Q('Why clean the torch in every cycle?', 'Spatter blocks the gas.', 'Then the seam gets pores. Two seconds of cleaning are cheaper than rework.'),
        Q('How is the operator protected?', 'A screen on the table, extraction, and a safe table drive.', 'The table may turn only when the operator is out and has confirmed it. ANSI/RIA R15.06 and the welding rules apply together.')
      ] },
      { title: 'Material handling', items: [
        Q('Why two grippers for loading a lathe?', 'The robot arrives with the new part in hand.', 'It takes the finished one out and puts the blank in, in one visit. The lathe stands still for one swap, not for a round trip.'),
        Q('What sets the pace of this cell?', 'The lathe.', 'It cuts for 40 seconds. So the goal is not a fast robot, but a lathe that waits as little as possible.'),
        Q('How many machines can one robot serve?', 'Cutting time divided by swap time, plus a reserve.', 'With 40 s of cutting and 12 s for each visit, three at most. Their cycles must not all end at once.'),
        Q('What is the most common problem?', 'Chips in the chuck.', 'The part sits crooked and the next cut is wrong. Blow the chuck clean and check the seat before cutting.'),
        Q('How do robot and lathe talk?', 'With a few clear signals, checked both ways.', 'Door open, chuck open, part seated, robot out. Older machines may not have them, so look at the cabinet before quoting.')
      ] },
      { title: 'After the order', items: [
        Q('What do you hand over?', 'Layout, cycle, robot choice and open risks.', 'The risks matter most. What stays unsaid here comes back during installation.'),
        Q('Who is responsible if the rate is missed?', 'That must be in the quote.', 'Rate, with which parts, over which time, and what is not included. A clear page here saves a long argument later.'),
        Q('Are these real customer projects?', 'No, they are samples.', 'Customers, parts and rates are invented. The steps are the ones of my job: time study, reach study, simulation, feasibility.', 1)
      ] }
    ]
  }
}; }
