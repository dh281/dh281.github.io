// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#f2efe7', ink: '#182022', soft: '#505a59', line: '#cfc9ba', tint: '#e6e1d4', accent: '#b52d1e', head: '"Arial Narrow","Avenir Next Condensed","Roboto Condensed","Helvetica Neue",Arial,sans-serif', body: '"Avenir Next","Segoe UI","Helvetica Neue",Arial,sans-serif', weight: 800 },

  intro: {
    what: 'A robot that labels parcels on a belt that never stops',
    why: 'Operators had to sort by small print on a moving parcel. A color and a number can be read at a glance.',
    nums: [['1,800', 'parcels an hour'], ['40', 'units in the rollout'], ['$28M', 'estimated capital']],
    usual: 'The belt stops, or the robot follows an encoder',
    here: 'The meeting point is estimated in a loop, separate from the robot',
    more: 'Four unknowns, three equations, about 2 cm of accuracy. A small server fan holds the label, so there is no vacuum system.',
    role: 'First member and lead engineer, UPS',
    did: 'Vision, robot, electrical and mechanical. Then alpha and beta pilots, and assistant project manager for the rollout.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Started the project as its first member and lead engineer', 'Responsible for vision, robot, electrical and mechanical work on a robot cell that labels parcels on a conveyor that never stops.'],
      ['Built a modular conveyor tracking method', 'Four unknowns and only three equations, solved by estimating the time in a loop. Labels land within about 2 cm.'],
      ['Led vision and robot in a core team of six engineers', 'The two parts that decide where the label lands. The group later grew to 12.'],
      ['Piloted alpha and beta units in a parcel hub', 'The cell worked on live parcels, not only in a workshop.'],
      ['Assistant project manager for a 40 unit rollout', 'Estimated capital of about $28 million.']
    ],
    goals: [
      'Label parcels without ever stopping the belt',
      'Keep up with 1,800 parcels an hour, some only half a second apart',
      'Handle boxes and bags from 2 to 30 inches tall, at any angle',
      'Never cover a label that is already there',
      'Never touch the neighboring parcel',
      'Give the next operator a label that can be read at a glance'
    ],
    skills: [
      ['Machine vision', '3D camera, measuring mixed parcels, finding a free label spot'],
      ['Robotics', '6-axis robot, motion planning, conveyor tracking, collision avoidance'],
      ['Mechanical', 'End of arm tool that holds a label with a fan instead of a vacuum system'],
      ['Electrical', 'Lead for the electrical work in the first phase'],
      ['Leadership', 'Lead engineer, alpha and beta pilot, multi-unit rollout, capital project']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'Real numbers and examples are kept apart. The mark beside each value says where it comes from.',
    parts: [
      { title: 'What the cell had to do', about: 'Rate, belt speed, parcel sizes and accuracy', blocks: [
        { kind: 'table', head: ['Requirement', 'Value'], rows: [
          ['Rate', '1,800 parcels an hour', 'real'],
          ['Average time per parcel', '2.0 s (3,600 s ÷ 1,800)', 'calc'],
          ['Shortest time between two parcels', '500 ms', 'real'],
          ['Belt speed', 'About 800 to 1,000 in/min, never stopping', 'real'],
          ['Belt speed in metric', '0.34 to 0.42 m/s', 'calc'],
          ['Belt travel in 500 ms', '17 to 21 cm (6.7 to 8.3 in)', 'calc'],
          ['Parcel height', '2 to 30 in (5 to 76 cm)', 'real'],
          ['Parcel types', 'Boxes and bags at any angle. Mesh bags are avoided', 'real'],
          ['Label faces', 'Top and side', 'real'],
          ['Label position', 'Within about 2 cm', 'real'],
          ['Timing error that uses up those 2 cm', '47 to 59 ms', 'calc']
        ] }
      ] },
      { title: 'Equipment', about: 'What is in the cell, and why', blocks: [
        { kind: 'table', head: ['Part', 'What it does', 'Why this way'], rows: [
          ['6-axis industrial robot', 'Carries the label to the parcel', 'Two extra wrist axes let it reach the side of a parcel and follow a tilted angle', 'real'],
          ['One 3D camera', 'Measures each parcel before it reaches the robot', 'Height is one of the unknowns, and a flat picture does not give it', 'real'],
          ['Industrial label printer', 'Prints the sort label', 'Every parcel gets its own color and number', 'real'],
          ['Tool with a small server fan', 'Holds the label by low pressure until it sticks', 'No vacuum pump, hoses or suction cups', 'real'],
          ['Belt speed sensor', 'Tells how far a parcel has moved since the picture', 'Every position after the picture depends on it', 'demo'],
          ['Safety fence, light curtains, emergency stops', 'Keep people out of the arm\'s range', 'The arm moves too fast to share the space with people', 'demo']
        ] }
      ] },
      { title: 'The tracking math', about: 'Four unknowns, three equations, and a loop', blocks: [
        { kind: 'eq', items: [
          ['X = x₀ + v · (wait + T)', 'Along the belt. The spot keeps moving while the camera thinks and while the arm moves.'],
          ['Y = y₀', 'Across the belt. The belt does not move a parcel sideways.'],
          ['Z = h', 'Height, straight from the 3D camera.'],
          ['T = ?', 'Time from printer to parcel. It has no equation of its own: it depends on X, and X depends on it.']
        ] },
        { kind: 'steps', items: [
          ['Guess T', 'Start with a typical move time, for example 0.5 s.'],
          ['Work out X', 'Put T into the first equation.'],
          ['Ask how long the move to X takes', 'That gives a better T.'],
          ['Compare', 'If X moved by less than the limit, stop. If not, go again with the new T.']
        ] },
        { kind: 'text', text: 'Why the loop settles: if T is wrong by 100 ms, X is wrong by only about 4 cm at 0.4 m/s. An arm that averages 2.6 m/s covers 4 cm in about 15 ms. So each loop leaves roughly one seventh of the error before it. In this simulation three or four loops are enough for 2 mm. More loops cost processing time and bring almost nothing.' },
        { kind: 'calc', title: 'Try it: how far off does the label land?', inputs: [
          { id: 'v', label: 'Belt speed', min: 600, max: 1400, step: 50, value: 900, unit: 'in/min' },
          { id: 't', label: 'Timing error', min: 0, max: 120, step: 5, value: 20, unit: 'ms' },
          { id: 'e', label: 'Error in the belt speed', min: 0, max: 3, step: 0.1, value: 0.4, unit: '%' },
          { id: 'd', label: 'Belt travel after the picture', min: 0.5, max: 4, step: 0.1, value: 1.4, unit: 'm' }
        ], result: function (v) {
          var a = v.v * 0.0254 / 60 * v.t / 10, b = v.d * v.e, s = a + b;
          return { rows: [['From timing', a.toFixed(1) + ' cm'], ['From belt speed', b.toFixed(1) + ' cm'], ['Both in the same direction', s.toFixed(1) + ' cm']],
            say: s <= 2 ? 'Inside the 2 cm limit, even in this worst case.' : 'Outside the 2 cm limit. Put the camera closer, or make the time or the speed more exact.' };
        } }
      ] },
      { title: 'Where the last centimeters come from', about: 'Error budget of the simulation at 0.38 m/s', blocks: [
        { kind: 'table', head: ['Source of error', 'Typical size', 'On the label'], rows: [
          ['Camera position', '3 mm', '3 mm', 'demo'],
          ['Belt speed, over 1.44 m of travel', '0.35 %', '5 mm', 'demo'],
          ['Real move time against the estimate', '18 ms', '7 mm', 'demo'],
          ['All three together', '√(3² + 5² + 7²)', '9 mm', 'calc']
        ] },
        { kind: 'text', text: 'These are standard deviations. The 2 cm limit is then about 2.2 of them away, so about 97 of 100 labels should land inside it. Three simulated shifts of 15 minutes gave the same 97 of 100. The sensor errors are assumptions, so this is not a measured UPS result.' }
      ] },
      { title: 'One label, step by step', about: 'The sequence, and what each step waits for', blocks: [
        { kind: 'steps', items: [
          ['Picture', 'The parcel passes under the camera. The picture gets a time stamp.', 'the picture is complete'],
          ['Measure', 'Height, outline, angle, type and existing labels.', 'the parcel is measured, or marked for a person'],
          ['Choose a spot', 'Free places on the top first, then the side.', 'at least one spot is free'],
          ['Estimate the meeting point', 'The loop finds X and T together.', 'X changes by less than the limit'],
          ['Check the neighbors', 'The whole path of arm and tool is tested against every parcel nearby.', 'the path is free, or a later meeting point is'],
          ['Print and hold', 'The label comes out and the fan pulls it onto the tool.', 'the label is on the tool'],
          ['Go and follow', 'The arm moves to the meeting point and matches the belt speed.', 'the tool touches the parcel'],
          ['Press', 'The tool travels with the parcel while the glue grips.', 'the press time is over'],
          ['Clear', 'The arm leaves upward and returns for the next label.', 'the arm is out of the parcels\' way']
        ] },
        { kind: 'text', text: 'The order follows the project. The exact conditions are an example for this page.' }
      ] },
      { title: 'Cycle time and close parcels', about: 'Where the two seconds go, and how long a rush the cell can take', blocks: [
        { kind: 'time', total: 2, unit: 's', bars: [['Printer to parcel', 0, 0.86], ['Press and follow', 0.86, 1.00], ['Back to the printer', 1.00, 1.79], ['Take the next label', 1.79, 1.91], ['Time per parcel at 1,800 an hour', 0, 2, true]] },
        { kind: 'text', text: 'Average times from this simulation, not from the original cell. The arm needs about 1.9 s per label, so it keeps up with one parcel every 2 s. It cannot label two parcels 0.5 s apart one after the other in the same place. It meets the second one further down the belt, and each close pair uses up some of its reach.' },
        { kind: 'calc', title: 'Try it: how many close parcels in a row can the arm label?', inputs: [
          { id: 'g', label: 'Gap between parcels', min: 0.3, max: 2, step: 0.1, value: 0.5, unit: 's' },
          { id: 'v', label: 'Belt speed', min: 600, max: 1400, step: 50, value: 900, unit: 'in/min' },
          { id: 'l', label: 'Parcel length', min: 6, max: 30, step: 1, value: 14, unit: 'in' },
          { id: 'c', label: 'Arm time per label', min: 1.2, max: 2.6, step: 0.1, value: 1.9, unit: 's' }
        ], result: function (v) {
          var s = v.v * 0.0254 / 60, pitch = v.g + v.l * 0.0254 / s, win = 1.1 / s, lack = v.c - pitch;
          var n = lack <= 0.001 ? 0 : 1 + Math.floor(win / lack);
          return { rows: [['A new parcel every', pitch.toFixed(2) + ' s'], ['A parcel stays in reach for', win.toFixed(1) + ' s'], ['Close parcels in a row', n ? 'about ' + n : 'no limit']],
            say: n ? 'After that the arm is too late, and it needs a longer gap to catch up. Assumes 1.1 m of reach along the belt and no tall neighbor in the way.' : 'The arm is faster than the parcels arrive, so it never falls behind. Assumes 1.1 m of reach along the belt.' };
        } }
      ] },
      { title: 'A fan instead of a vacuum system', about: 'Why a few pascals are enough for a paper label', blocks: [
        { kind: 'eq', items: [
          ['Holding force = Δp · A', 'Pressure difference times the area it pulls on.'],
          ['Force needed = m · (g + a)', 'The label\'s weight plus what the arm\'s acceleration adds.']
        ] },
        { kind: 'text', text: 'A label is light and flat, so it has a lot of area for its weight. The pull can be small, but air leaks in at every edge. A fan moves plenty of air at low pressure, which suits this. A vacuum pump does the opposite.' },
        { kind: 'calc', title: 'Try it: does the label stay on?', inputs: [
          { id: 'p', label: 'Pressure from the fan', min: 5, max: 200, step: 5, value: 50, unit: 'Pa' },
          { id: 'o', label: 'Part of the label over holes', min: 10, max: 90, step: 5, value: 50, unit: '%' },
          { id: 'a', label: 'Acceleration of the arm', min: 0, max: 50, step: 5, value: 20, unit: 'm/s²' },
          { id: 'w', label: 'Paper and glue', min: 80, max: 300, step: 10, value: 160, unit: 'g/m²' }
        ], result: function (v) {
          var A = 0.12 * 0.078, h = v.p * A * v.o / 100, n = v.w / 1000 * A * (9.81 + v.a), f = h / n;
          return { rows: [['Holding force', (h * 1000).toFixed(0) + ' mN'], ['Force needed', (n * 1000).toFixed(0) + ' mN'], ['Safety factor', f.toFixed(1)]],
            say: (f >= 3 ? 'Holds with room to spare.' : f >= 1 ? 'Holds, but a curled corner or an air gust could take it off.' : 'The label falls off.') + ' Example label of 12 by 7.8 cm. Air drag is left out.' };
        } }
      ] },
      { title: 'Signals between the machines', about: 'An example I/O list for a cell like this', blocks: [
        { kind: 'text', text: 'Written for this page to show how the parts talk to each other. It is not the original list.' },
        { kind: 'table', noSource: true, head: ['Signal', 'From and to', 'What it is for'], rows: [
          ['Parcel at camera', 'Photo eye to camera', 'Starts the picture and sets time zero'],
          ['Belt position', 'Encoder to controller', 'Turns time into distance. A stop of the belt is seen at once'],
          ['Parcel data', 'Camera to controller', 'Number, time stamp, X, Y, height, angle, type, free spots'],
          ['Sort code', 'Hub system to controller', 'RED 2, YEL 1, GRN 3, BRN 4 or NOREAD'],
          ['Print and label ready', 'Controller to printer and back', 'The arm leaves only with the right label'],
          ['Fan on, label held', 'Controller to tool and back', 'A pressure change shows that a label is really there'],
          ['Meeting point and start', 'Controller to robot', 'X, Y, Z, angle, belt speed and start time'],
          ['Robot clear', 'Robot to controller', 'The arm is above the tallest parcel'],
          ['Leave for a person', 'Controller to line', 'Mesh bags and parcels without a free spot pass untouched'],
          ['Gate, light curtain, emergency stop', 'Safety devices to safety controller', 'Two channels each, on their own safety circuit']
        ] }
      ] },
      { title: 'When something goes wrong', about: 'An example of how the cell should react', blocks: [
        { kind: 'table', noSource: true, head: ['What happens', 'What the cell does', 'What a person does'], rows: [
          ['Mesh bag, or no free spot', 'Lets it pass and reports it', 'Labels it by hand'],
          ['Sort code cannot be read', 'Prints NOREAD', 'Looks up the address'],
          ['No label on the tool', 'Does not go to the parcel, tries the next label', 'Checks the roll if it repeats'],
          ['Label roll runs low', 'Warns early, not when it is empty', 'Changes the roll during a gap'],
          ['Belt speed changes', 'Drops the old meeting points and estimates again', 'Nothing'],
          ['Next parcel not measured yet', 'Treats it as the tallest possible one and waits', 'Nothing'],
          ['Gate opened or light curtain broken', 'Safe stop of the arm. Parcels are kept away from it', 'Clears the cell, closes it and resets'],
          ['Restart', 'Forgets all old parcels and starts with fresh pictures', 'Confirms that the cell is empty']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What an engineer or a manager asks about this cell. The bold line is the short answer. “From the real project” marks what we did. The rest explains the engineering behind it.',
    hint: 'Search: encoder, bags, safety',
    groups: [
      { title: 'The task', items: [
        Q('What does the robot do?', 'It puts a sort label on every parcel while the belt keeps moving.', 'The label shows a color and a number, such as RED 2. The next operator sorts by it, without reading the address.', 1),
        Q('Every parcel has a shipping label. Why add another one?', 'Because nobody can read small print at belt speed.', 'A name and a ZIP code take time to read. One color and one number can be read at a glance.', 1),
        Q('Why not stop the belt for a second?', 'It would cost half of the line.', 'At 1,800 parcels an hour there are only 2 seconds per parcel. Stopping also makes parcels slide, and then the measured position is wrong.'),
        Q('What made this hard?', 'Everything varies at once: size, type, angle, position and distance.', 'The belt does not wait, the time from printer to parcel is not known in advance, and the next parcel can stand in the way.', 1),
        Q('Which parcels does the robot leave alone?', 'Mesh bags. They were avoided on purpose.', null, 1),
        Q('Why is a mesh bag a bad surface?', 'It is mostly holes, so the glue has nothing to grip.', 'It also moves when pressed, and a 3D camera sees through it. A clear rule to skip it beats many labels that fall off.')
      ] },
      { title: 'Vision', items: [
        Q('Why a 3D camera and not a normal one?', 'The robot needs the height, and a flat picture does not give it.', 'Height also shifts the position. With a camera 2.5 m above the belt, a point 30 cm off center on a 30 inch parcel would seem about 13 cm too far out.'),
        Q('What must the camera deliver for each parcel?', 'Position, height, outline, angle, type, covered areas, and the time of the picture.', 'Without the time, a position on a moving belt is useless.'),
        Q('How do you find a free spot for the label?', 'Block the existing labels, then slide the new label\'s shape over what is left.', 'Rank every place where it fits: flat, near the middle, easy to reach.'),
        Q('Why label the side of a parcel at all?', 'Because the top is sometimes full.', 'The side is harder. The tool has to turn and come in from the edge of the belt, close to the neighbors.'),
        Q('How do you tell a box from a bag?', 'By shape. A box has a flat top and straight edges, a bag has neither.', 'The surface around the label spot matters more than the name. If it is flat enough, the label holds.'),
        Q('Does the moving belt blur the picture?', 'Very little: 0.4 mm for each millisecond at 0.4 m/s.', 'With a few milliseconds of exposure that is far below the 2 cm we aim for. Strong light keeps the exposure short.'),
        Q('What makes vision fail in a parcel hub?', 'Shiny film, very dark parcels, touching parcels, dust and sunlight.', 'Test each one on purpose before the pilot, not during it.'),
        Q('How do camera and robot share the same coordinates?', 'Both measure the same target on the belt.', 'They see different parts of the belt, so the target travels a known belt distance between them. That checks the belt scale as well.')
      ] },
      { title: 'Tracking', items: [
        Q('What are the four unknowns and three equations?', 'X, Y and Z of the label spot, and T, the time to get there.', 'Camera and belt give an equation for X, Y and Z. There is none for T.', 1),
        Q('How did you solve it with one equation missing?', 'By estimating the time in a loop.', 'Guess T, work out where the parcel will be, see how long the robot needs to get there, and use that as the next guess.', 1),
        Q('Why not run the loop until it is exact?', 'Because the parcel keeps moving while you calculate.', 'More loops mean more processing time. So it stops when the result is good enough.', 1),
        Q('How do you know the loop will settle?', 'The arm is much faster than the belt.', 'With 0.4 m/s against 2.6 m/s, each loop leaves about 15 percent of the error. If the belt were as fast as the arm, it would not settle, and the arm could not catch the parcel anyway.'),
        Q('How is this different from standard conveyor tracking?', 'It is separate from the robot. It hands the robot a meeting point.', 'The usual package ties the robot to a belt encoder and follows a part whose place is known. The price here is accuracy: about 2 cm, not millimeters.'),
        Q('Is 2 cm good enough?', 'Yes, because a person reads the label.', 'It has to be on the parcel, readable, and clear of other labels. A part that fits into another part would need millimeters.', 1),
        Q('Which hurts more, a speed error or a timing error?', 'Speed, if the camera is far away. Timing, if it is close.', '20 ms at 0.4 m/s is 8 mm, at any distance. A speed error of 1 percent is 15 mm after 1.5 m of travel, and it keeps growing.'),
        Q('Why does the time stamp matter so much?', 'It makes the processing time harmless.', 'Link the position to the moment of the picture, not to the moment the result arrives. Then a slow calculation no longer moves the label.'),
        Q('What if a parcel slips after the picture?', 'Then the estimate is wrong, because it assumes the parcel rides with the belt.', 'Short distances and smooth belt joints help. A second sensor just before the robot catches the rest.')
      ] },
      { title: 'Robot, tool and label', items: [
        Q('Why a 6-axis robot?', 'The label must lie flat, on the top or on the side, at any angle.', 'A 4-axis robot keeps its tool pointing down, so it could only do the top.'),
        Q('A small parcel stands next to a tall one. What happens?', 'We tried to label both, safely.', 'There may not be enough time for both, because the camera needs its processing time too.', 1),
        Q('How does the simulation avoid a collision?', 'It tests the whole path of arm and tool, in steps of 10 ms.', 'If the path is blocked, it tries a later meeting point, a higher approach or another spot. If nothing is free, a person labels that parcel.'),
        Q('What if the next parcel is not measured yet?', 'Assume the worst: 30 inches tall and as wide as the belt.', 'It costs a little speed and avoids surprises.'),
        Q('Why does the tool move with the parcel while it presses?', 'A tool that stands still would smear the label.', 'At 0.4 m/s and 140 ms of pressing, the parcel slides more than 5 cm.'),
        Q('Why a fan and not vacuum?', 'A small server fan already holds a label.', 'That removes the vacuum system completely.', 1),
        Q('What does leaving out the vacuum save?', 'No pump, no hoses along the arm, no filters, no suction cups.', 'Fewer parts can fail, and the end of the arm gets lighter. What you leave out also leaves the spare parts store.'),
        Q('Where does the fan reach its limit?', 'Anything heavy, curled or not flat.', 'It makes little pressure and pulls in dust. A sensor should confirm that the label is really on the tool.'),
        Q('How does the label leave the tool?', 'The glue is stronger than the fan.', 'The sticky side touches the parcel and stays. The fan can keep running, which saves time.'),
        Q('What does NOREAD mean?', 'No usable sort code, so a person looks at this parcel.', 'An honest NOREAD is better than a wrong color, which sends the parcel the wrong way.'),
        Q('How would you make the cell faster?', 'Move the printer closer.', 'In the simulation the arm spends about 85 percent of its cycle travelling. A faster camera or a shorter press gains far less. After that comes a second robot.')
      ] },
      { title: 'Controls, safety and tests', items: [
        Q('How do you keep each label with its parcel?', 'One number per parcel, from the camera to the result.', 'Position, sort code and label travel under that number. If a parcel is skipped, its label is skipped too, or every label after it is wrong.'),
        Q('Who is in charge of the cell?', 'One controller. Camera, printer and robot report to it.', 'If two devices both decide, faults become very hard to find.'),
        Q('How are people protected?', 'A fence, a monitored gate, and light curtains where the belt passes.', 'It starts with a risk assessment. In North America the guide is ANSI R15.06, based on ISO 10218.'),
        Q('What happens on the belt when the robot stops?', 'Parcels pass unlabeled to people, or the infeed is held.', 'Agree on this with the hub early. A stopped arm must never hang over the belt at parcel height.'),
        Q('Did you test on real parcels?', 'Yes. Alpha and beta units ran as a pilot in a working parcel hub.', null, 1),
        Q('What is the difference between alpha and beta?', 'Alpha: does the idea work? Beta: does it work without us?', 'An alpha unit is built to be changed. A beta unit is close to the final design, and the people of the site run it.'),
        Q('Labels suddenly land 3 cm too far back. Where do you look?', 'Change the belt speed first and see what the error does.', 'If it grows with speed, something got about 75 ms slower. If it stays the same, a position changed, for example a bumped camera.'),
        Q('How do you test rare cases?', 'Build a set of difficult parcels and send it after every software change.', 'The smallest behind the tallest, a full top, shiny film, a mesh bag, two that touch.')
      ] },
      { title: 'Leading and rollout', items: [
        Q('What was your role?', 'First member and lead engineer, then assistant project manager.', 'I started with vision, robot, electrical and mechanical. In the core team of six engineers I kept vision and robot. The group later grew to 12. I was also assistant project manager for the rollout of 40 units, about $28 million of estimated capital.', 1),
        Q('Why do vision and robot belong in one hand?', 'The camera\'s time and position go straight into the robot\'s estimate.', 'A change on one side shows up on the other. Electrical and mechanical work can be handed over with drawings and clear interfaces.'),
        Q('What changes between one unit and 40?', 'One unit can depend on the person who built it. Forty cannot.', 'Drawings, parts lists, software versions, spare parts, training and tests must work for someone who was not there.'),
        Q('What belongs in the budget besides the robot?', 'Everything around it, which often costs more than the arm.', 'Tool, camera, printer, safety, controls, belt changes, power, installation, travel, tests, training, spare parts and a reserve.'),
        Q('How would you roll out across working sites?', 'In waves, and freeze the design before each one.', 'Every site gets the same survey first: belt speed, space, power, network and parcel mix. Installation goes into the quiet hours.'),
        Q('Which risk is easy to forget?', 'Operators who do not trust the label.', 'Then the cell runs and nobody uses it. Involve them from the pilot on.'),
        Q('How do you show that it is worth the money?', 'Compare its full cost with the labeling, wrong sorts and rework it removes.', 'Use measured pilot numbers, not the best day. Show a good case and a bad one.')
      ] }
    ]
  }
}; }
