// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#ffffff', ink: '#1c1210', soft: '#66504a', line: '#e0d6cd', tint: '#f6f1ea', accent: '#a93a26', head: '"DIN Alternate","Bahnschrift","Barlow","Roboto",Arial,sans-serif', body: '"Avenir Next","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif', weight: 700 },

  intro: {
    what: 'Mobile robots that find their way by codes on the floor',
    why: 'A robot arm is only as good as its supply. Pallets that arrive late leave an expensive arm waiting.',
    usual: 'Forklifts, or carts that follow a fixed strip on the floor',
    here: 'Each floor code is an address, so a new route is only software',
    more: 'In this redesign, eight robots supply four arms. Every robot books its whole way in advance, so no two ever claim the same square.',
    role: 'Developer and portfolio expert',
    did: 'I developed on a mobile robot that followed QR codes on the floor, supported demos and explained it to customers.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Developed on a mobile robot', 'It found its way by reading QR codes on the floor.'],
      ['Demo support', 'Supported demos of the robot.'],
      ['Explained it to customers', 'Customer contact and explanation.'],
      ['Became portfolio expert', 'Expert for the product portfolio.']
    ],
    goalsTitle: 'Goals of this redesign',
    goals: ['Bring pallets to the arms on time', 'Know the exact position at every code', 'Change a route without touching the floor', 'Keep many robots moving without jams', 'Compare three ways to navigate'],
    skills: [
      ['Navigation', 'Floor codes, magnetic strip, lidar'],
      ['Mobile robotics', 'Development on a robot guided by floor codes'],
      ['Fleet traffic', 'Shown in this redesign: booking squares, sizing a fleet'],
      ['Customer work', 'Demo support, explanation, portfolio knowledge']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'The navigation knowledge is mine from the real robot. All sizes and results belong to the redesign on this page.',
    parts: [
      { title: 'Three ways to find the way', about: 'Which one fits which site', blocks: [
        { kind: 'table', noSource: true, head: ['Question', 'Codes on the floor', 'Magnetic strip', 'Lidar'], rows: [
          ['How it works', 'Reads an address at each code, counts wheel turns between them', 'Follows the strip', 'Measures walls and compares them with a map'],
          ['New route', 'Software only', 'New strip on the floor', 'Software only'],
          ['Something in the way', 'Takes other squares', 'Stops and waits', 'Drives around it'],
          ['Weak point', 'Dirty or torn codes', 'Fixed routes', 'Changing surroundings, long empty halls'],
          ['Fits best', 'Many robots on a closed floor', 'Few, simple routes', 'Mixed areas with people']
        ] }
      ] },
      { title: 'The hall in numbers', about: 'The redesign on this page', blocks: [
        { kind: 'table', head: ['Value', 'Size'], rows: [
          ['Floor', '28 by 15 squares of 1.4 m', 'demo'],
          ['Area', '39 by 21 m', 'calc'],
          ['Robots and arms', '8 robots, 4 arms', 'demo'],
          ['Speed', 'One square a second, 1.4 m/s', 'demo'],
          ['Boxes stacked', '1,412 an hour', 'demo'],
          ['Upper limit of two stacking arms', '1,800 an hour (one box every 4 s each)', 'calc'],
          ['Pallets filled', 'About 118 an hour, 12 boxes each', 'calc'],
          ['Two robots on one square', 'Never, in all tests', 'demo']
        ] }
      ] },
      { title: 'Between two codes', about: 'Wheels slip, codes correct', blocks: [
        { kind: 'text', text: 'Between codes the robot only counts wheel turns. A little slip or a worn wheel pulls it to one side. The next code shows the error and the robot steers back. So the distance between codes sets the accuracy.' },
        { kind: 'calc', title: 'Try it: how far off before the next code?', inputs: [
          { id: 'd', label: 'Distance between codes', min: 0.5, max: 5, step: 0.1, value: 1.4, unit: 'm' },
          { id: 'a', label: 'Heading error', min: 0, max: 2, step: 0.1, value: 0.5, unit: '°' },
          { id: 'w', label: 'Difference between the wheels', min: 0, max: 1, step: 0.05, value: 0.2, unit: '%' },
          { id: 'b', label: 'Distance between the wheels', min: 0.3, max: 0.8, step: 0.05, value: 0.5, unit: 'm' }
        ], result: function (v) {
          var one = v.d * Math.tan(v.a * Math.PI / 180) * 1000, two = v.d * v.d * v.w / 100 / v.b / 2 * 1000, s = one + two;
          return { rows: [['From the heading', one.toFixed(0) + ' mm'], ['From the wheels', two.toFixed(0) + ' mm'], ['Sideways error', s.toFixed(0) + ' mm']],
            say: s <= 25 ? 'The next code is still in the camera\'s view, with an example limit of 25 mm.' : 'The camera could miss the next code. Put the codes closer together. The wheel part grows with the square of the distance.' };
        } }
      ] },
      { title: 'How many robots?', about: 'More is not always faster', blocks: [
        { kind: 'table', head: ['Robots', 'Boxes an hour', 'Arms busy'], rows: [
          ['2', '500', '28%', 'demo'], ['4', '916', '51%', 'demo'], ['6', '1,225', '69%', 'demo'], ['8', '1,412', '79%', 'demo'], ['10', '1,440', '80%', 'demo'], ['12', '1,446', '80%', 'demo']
        ] },
        { kind: 'text', text: 'Three simulated runs of 40 minutes for each fleet. From eight robots on, the arms set the pace.' },
        { kind: 'calc', title: 'Try it: a first estimate for any site', inputs: [
          { id: 'n', label: 'Transports an hour', min: 20, max: 400, step: 10, value: 240, unit: '' },
          { id: 'm', label: 'Way there and back', min: 20, max: 400, step: 10, value: 60, unit: 'm' },
          { id: 'v', label: 'Average speed, turns included', min: 0.3, max: 1.8, step: 0.1, value: 0.9, unit: 'm/s' },
          { id: 'h', label: 'Lift, set down, wait', min: 5, max: 90, step: 5, value: 20, unit: 's' },
          { id: 'c', label: 'Time for charging', min: 0, max: 40, step: 5, value: 15, unit: '%' }
        ], result: function (v) {
          var t = v.m / v.v + v.h, r = v.n * t / 3600 / (1 - v.c / 100);
          return { rows: [['Time per transport', t.toFixed(0) + ' s'], ['Robots, on paper', r.toFixed(1)], ['Order at least', String(Math.ceil(r + 0.0001))]],
            say: 'Then simulate it. Waiting at crossings is not in this formula, and it grows with every robot.' };
        } }
      ] },
      { title: 'The traffic rule', about: 'Order matters, not the clock', blocks: [
        { kind: 'steps', items: [
          ['Plan the whole job', 'From the first turn to the place where the pallet is set down.', 'every square on the way is free in time'],
          ['Book', 'Each square keeps a waiting line of robots.', 'all bookings are accepted'],
          ['Drive', 'A robot enters only when it is first in line.', 'the square is empty'],
          ['Release', 'The line moves up.', 'the robot has left the square']
        ] },
        { kind: 'text', text: 'If one robot is late, the others wait their turn. Nobody has to plan again, and nobody can meet. A job always ends on a square where the robot may stay, so it never blocks a crossing.' }
      ] },
      { title: 'When something goes wrong', about: 'How a fleet should react', blocks: [
        { kind: 'table', noSource: true, head: ['What happens', 'What the fleet does'], rows: [
          ['A code is dirty', 'The robot drives on to the next one and reports the bad code'],
          ['Two codes in a row are missing', 'It stops. Driving blind is not allowed'],
          ['A robot breaks down', 'Its square is closed, the others plan around it'],
          ['A person steps in the way', 'The safety scanner stops the robot, without asking the fleet software'],
          ['The network fails', 'Each robot ends on a square it has already booked, and waits'],
          ['The battery is low', 'No new job. It charges first']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'Common questions about mobile robots. The bold line is the short answer.',
    hint: 'Search: lidar, battery, traffic',
    groups: [
      { title: 'Finding the way', items: [
        Q('How did the robot know where it was?', 'It read QR codes on the floor.', null, 1),
        Q('What is in a floor code?', 'An address, not a command.', 'The code says “column 12, row 7”. What to do there comes from the software. So the floor never changes when the job does.'),
        Q('What happens between two codes?', 'The robot counts its wheel turns.', 'That drifts. Every code resets the error, in position and in heading.'),
        Q('When is a magnetic strip the better choice?', 'For one simple route that will not change.', 'It is cheap, robust and does not mind dust. But a robot on a strip cannot drive around anything.'),
        Q('When would you choose lidar?', 'When people, forklifts and robots share the floor.', 'It needs nothing on the floor and can go around obstacles. It has trouble in long empty aisles and when stacks move every day.'),
        Q('AGV or AMR, what is the difference?', 'An AGV follows a path. An AMR finds one.', 'A code robot sits between them: its places are fixed, but the software chooses the route through them.')
      ] },
      { title: 'Traffic', items: [
        Q('How do you keep two robots from colliding?', 'One square, one robot.', 'Every square is booked before a robot enters. On top of that, each robot has its own safety scanner.'),
        Q('What is a deadlock?', 'Each robot waits for the next one, in a circle.', 'Nobody can move and nobody is broken. Booking the whole job in advance prevents it. Repairing it later is much harder.'),
        Q('Why does the order count and not the time?', 'Because robots are never exactly on time.', 'A plan by the clock breaks with the first delay. A plan by order only gets slower.'),
        Q('Why are one-way aisles popular?', 'Two robots can never meet head on.', 'The price is longer ways. With good booking software, two directions work as well.')
      ] },
      { title: 'Feeding the arms', items: [
        Q('Why combine mobile robots with palletizing arms?', 'Unloading makes empty pallets, stacking needs them.', 'The mobile robots close that loop. An empty pallet goes straight to the arm that needs it next.'),
        Q('Why drive under the pallet instead of using forks?', 'It needs far less room.', 'The robot is not longer than its load and turns on the spot. The pallet has to stand on a frame with open ends.'),
        Q('Why turn below the pallet?', 'So the corners do not swing into the neighbor.', 'The robot turns, the lifting plate holds the pallet still.'),
        Q('How exact must it stop?', 'As exact as the next machine needs.', 'For a stand, some centimeters. For an arm without a camera, a few millimeters. A camera on the arm makes the robot\'s job easier.'),
        Q('What does the arm do if a pallet is late?', 'It waits, and that is the real cost.', 'So keep one full pallet waiting beside each arm. A small buffer is cheaper than a faster robot.')
      ] },
      { title: 'Planning a fleet', items: [
        Q('How many robots does a site need?', 'Transports per hour times minutes per transport, divided by 60.', 'Add charging, then simulate. In this hall eight are enough. Twelve bring only 2 percent more.'),
        Q('How do they charge?', 'Often and shortly, whenever there is nothing to carry.', 'That avoids long breaks. Plan for the hour when all of them are low at once.'),
        Q('What does the floor have to be like?', 'Flat, clean and dry, without wide gaps.', 'Small wheels feel every joint. For floor codes, think about cleaning machines and forklift tires as well.'),
        Q('Which software does a fleet talk to?', 'The warehouse or production system that gives the orders.', 'It says what to move. The fleet software decides which robot goes and how. Doors, wrappers and conveyors need a signal too.'),
        Q('How do you start without stopping production?', 'One route, two robots, beside the forklifts.', 'People learn to trust them, and the first errors stay small. Then add routes, not everything at once.'),
        Q('Which rules cover safety?', 'ISO 3691-4 for driverless trucks, ANSI/RIA R15.08 for mobile robots in the US.', 'Both start with the site: aisle width, people, crossings. A safe robot in a bad layout is not safe.')
      ] },
      { title: 'My part', items: [
        Q('What did you do?', 'Developer, demo support, customer contact and portfolio expert.', 'I developed on a mobile robot, supported its demos and explained it to customers.', 1),
        Q('What should a demo show first?', 'What the robot does when someone walks in front of it.', 'Safety is the first worry in any building with people. After that come route and load.'),
        Q('How do you advise on the right robot?', 'Start with the load and the route, not the robot.', 'What is moved, how often, how far, past whom? Often this already decides the navigation.'),
        Q('Is the hall on this page a real one?', 'No. It is my own redesign.', 'I took the idea of floor codes and added palletizing arms that need a steady supply of pallets.', 1)
      ] }
    ]
  }
}; }
