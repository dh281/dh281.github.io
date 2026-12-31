// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#ffffff', ink: '#14201c', soft: '#54625c', line: '#d2dad6', tint: '#eef3f0', accent: '#0f7a63', head: '"Archivo","Helvetica Neue","Segoe UI",Arial,sans-serif', body: '"Archivo","Helvetica Neue","Segoe UI",Arial,sans-serif', weight: 700 },

  intro: {
    what: 'One big robot unloads 12 pallet lanes in the order the customer needs',
    why: 'A store orders a few cases of many products. Lifting them by hand is heavy, and a mixed pallet only stands well when heavy goods go first.',
    usual: 'People walk the aisles, or cases wait in a sorting buffer',
    here: 'The customer order sets the pick order. No buffer in between',
    more: 'The pallet is planned first. Its stacking order becomes the pick order, and one conveyor carries that order to a second robot that builds the pallet.',
    role: 'Designer, application expert, technical consultant',
    did: 'I designed the cell, studied time, reach and return on investment, advised on feasibility, and estimated cost and timeline. The company is not named, and this page is redrawn with my own example layout.'
  },

  me: {
    title: 'My part in the project',
    didTitle: 'What I did', goalsTitle: 'Goals of the cell',
    did: [
      ['Designer', 'Design of the depalletizing cell.'],
      ['Application expert', 'Time study, reach study and estimate of the return on investment.'],
      ['Technical consultant', 'Advice on feasibility.'],
      ['Estimator', 'Project cost and timeline.']
    ],
    goals: ['Empty 12 lanes with one robot', 'Deliver cases in stacking order', 'Heavy cases below, light cases on top', 'Keep the second robot simple: it only stacks'],
    skills: [
      ['Application studies', 'Time, reach, return on investment'],
      ['Project estimates', 'Feasibility, cost, timeline'],
      ['Robotics', 'Large 6-axis robot on a track as 7th axis'],
      ['Material handling', 'Pallet lanes, roller conveyor, empty pallet return'],
      ['Order logic', 'From customer order to pallet plan to pick order'],
      ['Gripping', 'Vacuum tool, weight check while lifting'],
      ['Cell design', 'Reach, clearance, cycle time, safety distance']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'The mark beside each value says where it comes from. Everything marked as example or calculated belongs to this rebuild, not to the original plant.',
    parts: [
      { title: 'The cell in numbers', about: 'Equipment and speed', blocks: [
        { kind: 'table', head: ['Value', 'Size'], rows: [
          ['Pallet lanes', '12, on 2 levels, all on one side', 'real'],
          ['Unloading', 'One robot on a 7th axis track, down to one conveyor', 'real'],
          ['Pick order', 'Set by the customer order downstream', 'real'],
          ['Loading', 'A second robot builds the customer pallet', 'real'],
          ['Robot class', 'About 125 kg payload, as remembered', 'real'],
          ['Reach', '3.4 m to the wrist', 'demo'],
          ['Track travel', '9.35 m, up to 2 m/s', 'demo'],
          ['Goods', 'Cartons of about 4 to 28 kg, one product per lane', 'real'],
          ['One pick', 'One case, not a full layer', 'real'],
          ['Speed', 'About 400 cases an hour', 'demo'],
          ['Average time per case', '9 s (3,600 s ÷ 400)', 'calc'],
          ['Outgoing conveyor', '12.8 m, 0.45 m/s', 'demo'],
          ['Customer pallet', '1.2 by 0.8 m, goods up to 1.2 m high', 'demo']
        ] }
      ] },
      { title: 'From order to pallet', about: 'What each step waits for', blocks: [
        { kind: 'steps', items: [
          ['Read the order', 'Product and quantity for one customer pallet.', 'every product has a lane with stock'],
          ['Plan the pallet', 'Heavy class first, flat support, lowest free place.', 'every case has a place'],
          ['Set the pick order', 'Same as the stacking order. Among equal choices the nearer lane wins.', 'the list is fixed'],
          ['Pick', 'Drive to the lane, grip from above, weigh while lifting.', 'vacuum and weight are right'],
          ['Put on the belt', 'Always behind the case before it.', 'the gap is free'],
          ['Stack', 'The second robot takes the first case and puts it in its planned place.', 'the pallet is complete']
        ] }
      ] },
      { title: 'Time and reach study', about: 'Where one case spends its 9 seconds, and how far the arm goes', blocks: [
        { kind: 'text', text: 'Average of 266 cases in 40 simulated minutes.' },
        { kind: 'time', total: 10, unit: 's', bars: [['Drive to the lane and grip', 0, 4.04], ['Lift, turn, carry to the belt', 4.04, 8.04], ['Let go and move up', 8.04, 8.41], ['Take empty pallets away, share per case', 8.41, 9.03, true]] },
        { kind: 'table', head: ['Reach', 'Result'], rows: [
          ['Farthest case', 'Back row, top layer, upper level', 'calc'],
          ['Longest stretch', 'Below 97% of the full arm', 'calc'],
          ['Smallest gap from arm to goods', 'More than 10 cm', 'calc']
        ] }
      ] },
      { title: 'Return, cost and timeline', about: 'The first questions of every customer', blocks: [
        { kind: 'text', text: 'All money and weeks here are examples to play with, not figures of the real project.' },
        { kind: 'calc', title: 'Try it: when is the cell paid back?', inputs: [
          { id: 'c', label: 'Cost of the project', min: 400, max: 2500, step: 50, value: 1200, unit: 'thousand $' },
          { id: 'p', label: 'People moved to other work, per shift', min: 1, max: 8, step: 1, value: 4, unit: '' },
          { id: 's', label: 'Shifts per day', min: 1, max: 3, step: 1, value: 2, unit: '' },
          { id: 'w', label: 'Cost of one person per year', min: 30, max: 90, step: 5, value: 60, unit: 'thousand $' },
          { id: 'r', label: 'Service and energy per year', min: 10, max: 150, step: 10, value: 60, unit: 'thousand $' }
        ], result: function (v) {
          var g = v.p * v.s * v.w - v.r, y = v.c / g;
          return { rows: [['Saved per year', g > 0 ? g + ' thousand $' : 'nothing'], ['Paid back after', g > 0 ? y.toFixed(1) + ' years' : 'never']],
            say: g <= 0 ? 'The cell costs more than it saves.' : y <= 2 ? 'Easy to defend.' : y <= 4 ? 'Worth a closer look: a second shift often decides.' : 'Hard to defend with labor alone.' };
        } },
        { kind: 'table', head: ['Step', 'Time'], rows: [
          ['Feasibility: goods, reach, cycle time', '4 weeks', 'demo'],
          ['Design and safety concept', '8 weeks', 'demo'],
          ['Purchase and build', '16 weeks', 'demo'],
          ['Test before delivery', '3 weeks', 'demo'],
          ['Install and start up', '5 weeks', 'demo']
        ] }
      ] },
      { title: 'How far away must a person stand?', about: 'Light curtain, stopping time and walking speed', blocks: [
        { kind: 'eq', items: [['S = K · T + 8 · (d − 14 mm)', 'K is the walking speed, 1,600 mm/s. T is the time until everything stands still. d is the gap between the beams, up to 40 mm. For short distances, up to 500 mm, the formula takes 2,000 mm/s, the speed of a hand.']] },
        { kind: 'calc', title: 'Try it: safety distance of the light curtain', inputs: [
          { id: 't', label: 'Robot and track stop in', min: .2, max: 2, step: .1, value: 1, unit: 's' },
          { id: 'r', label: 'Light curtain and controller react in', min: 10, max: 150, step: 10, value: 50, unit: 'ms' },
          { id: 'd', label: 'Gap between beams', min: 14, max: 40, step: 1, value: 30, unit: 'mm' }
        ], result: function (v) {
          var T = v.t + v.r / 1000, f = function (k) { return k * T + 8 * (v.d - 14); }, s = f(2000); if (s > 500) s = Math.max(500, f(1600));
          return { rows: [['Distance needed', (s / 1000).toFixed(2) + ' m'], ['Distance in this cell', '2.00 m']],
            say: s <= 2000 ? 'The light curtain is far enough away.' : 'Too near. Move the light curtain out, or make the robot stop faster.' };
        } },
        { kind: 'text', text: 'A real cell uses the measured stopping time and the current text of ISO 13855.' }
      ] },
      { title: 'Why such a big robot for a 28 kg case?', about: 'Tool, distance and speed count, not only the case', blocks: [
        { kind: 'eq', items: [['Wrist torque = (case · offset + tool · offset) · (g + a)', 'The load diagram of a robot shrinks when the weight hangs far from the wrist.']] },
        { kind: 'calc', title: 'Try it: load on the wrist', inputs: [
          { id: 'm', label: 'Case', min: 4, max: 60, step: 1, value: 28, unit: 'kg' },
          { id: 't', label: 'Tool', min: 20, max: 90, step: 5, value: 55, unit: 'kg' },
          { id: 'o', label: 'Case off center', min: 0, max: 40, step: 5, value: 20, unit: 'cm' },
          { id: 'a', label: 'Acceleration', min: 0, max: 15, step: 1, value: 6, unit: 'm/s²' }
        ], result: function (v) {
          var w = v.m + v.t, q = (v.m * v.o / 100 + v.t * .03) * (9.81 + v.a);
          return { rows: [['Weight on the flange', w + ' kg'], ['Share of 125 kg', (w / 1.25).toFixed(0) + '%'], ['Tilting torque', q.toFixed(0) + ' Nm']],
            say: w > 125 ? 'Too heavy for this class.' : w > 100 ? 'Fits, with little left for a heavier product.' : 'Fits, with room for a heavier product or a second case.' };
        } }
      ] },
      { title: 'Can the vacuum hold it?', about: '24 cups, but a small case covers only some of them', blocks: [
        { kind: 'eq', items: [['Holding force = cups · area · Δp', 'Cups beside the case close by themselves, so they do not lose the vacuum.']] },
        { kind: 'calc', title: 'Try it: safety factor of the tool', inputs: [
          { id: 'm', label: 'Case weight', min: 4, max: 40, step: 1, value: 28, unit: 'kg' },
          { id: 'n', label: 'Cups on the case', min: 2, max: 24, step: 1, value: 20, unit: 'of 24' },
          { id: 'p', label: 'Vacuum', min: 10, max: 70, step: 5, value: 35, unit: 'kPa' },
          { id: 'a', label: 'Acceleration', min: 0, max: 15, step: 1, value: 6, unit: 'm/s²' }
        ], result: function (v) {
          var h = v.n * Math.PI * .038 * .038 * v.p * 1000, n = v.m * (9.81 + v.a), f = h / n;
          return { rows: [['Holding force', h.toFixed(0) + ' N'], ['Force needed', n.toFixed(0) + ' N'], ['Safety factor', f.toFixed(1)]],
            say: (f >= 4 ? 'Holds well, also in a fast turn.' : f >= 2 ? 'Holds straight up. Turn gently.' : f >= 1 ? 'Too tight for a real cell.' : 'The case falls.') + ' Cup diameter 7.6 cm inside the lip.' };
        } }
      ] },
      { title: 'Does the sequence survive the belt?', about: 'Two put-down points can swap two cases', blocks: [
        { kind: 'eq', items: [['Case before has moved = belt speed · time between two cases', 'The robot may put the next case down farther along the belt, but never past the case before it.']] },
        { kind: 'calc', title: 'Try it: how far forward may the next case go?', inputs: [
          { id: 'v', label: 'Belt speed', min: .1, max: 1, step: .05, value: .45, unit: 'm/s' },
          { id: 't', label: 'Time between cases', min: 4, max: 15, step: 1, value: 8, unit: 's' },
          { id: 'l', label: 'Case length', min: 30, max: 60, step: 10, value: 60, unit: 'cm' },
          { id: 'd', label: 'Next lane is farther by', min: 0, max: 7, step: .25, value: 2.75, unit: 'm' }
        ], result: function (v) {
          var s = v.v * v.t, f = Math.max(0, s - v.l / 100 - .12);
          return { rows: [['The case before has moved', s.toFixed(1) + ' m'], ['Free way forward', f.toFixed(1) + ' m']],
            say: v.d <= f ? 'Free. The robot puts it down right in front of the lane.' : 'Not free. The robot puts it down ' + (v.d - f).toFixed(1) + ' m earlier on the belt, or waits.' };
        } }
      ] },
      { title: 'When something goes wrong', about: 'How a cell like this should react', blocks: [
        { kind: 'table', noSource: true, head: ['What happens', 'What the cell does'], rows: [
          ['A lane is empty', 'The robot takes the empty pallet away and the next one rolls forward'],
          ['The weight is wrong', 'Two cases stick together, or the wrong product. Put it back and call a person'],
          ['The vacuum drops', 'Lower the case, grip again. After the second try, ask for help'],
          ['A case is lost', 'The pick order has a hole. Stop the belt, pick it again before the next one'],
          ['The second robot stops', 'The belt fills up in order and the big robot waits'],
          ['Someone crosses the light curtain', 'Both robots and the track stop. Each zone has its own reset, at a place with a full view']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What visitors, customers and engineers ask about this cell. The bold line is the short answer.',
    hint: 'Search: lane, order, track',
    groups: [
      { title: 'The idea', items: [
        Q('What does the cell do?', 'It turns 12 single product pallets into one mixed customer pallet.', 'A big robot on a track unloads, one conveyor carries, a second robot stacks.', 1),
        Q('Who decides which case is next?', 'The customer order.', 'The finished pallet is planned first. The order of stacking is then the order of picking.'),
        Q('Why not pick lane by lane? It is shorter.', 'Then heavy cases land on light ones.', 'In 300 simulated orders the lane by lane rule saved about 5 m of driving per pallet, but put about 2 cases on a lighter class.'),
        Q('What would you need without this order?', 'A buffer between the robots.', 'Racks or loops that hold cases until their turn. That is more floor space, more machines and one more thing that can stop.'),
        Q('Where does it make sense?', 'Few products, many orders, heavy cases.', 'With 12 products one robot reaches all of them. With thousands of products a storage system has to feed the lanes.')
      ] },
      { title: 'Lanes and layout', items: [
        Q('Why two levels?', 'Twelve lanes in the width of six.', 'The track stays short, so the robot spends less time driving.'),
        Q('Why are all lanes on one side?', 'The other side is free for the outgoing conveyor.', 'Fork trucks load from the back, and nobody has to cross the robot area.'),
        Q('Why does the lower level stick out to the front?', 'So the arm can come from above on both levels.', 'A lane that ends under the upper level could only be emptied from the front.'),
        Q('Which goods go up, which go down?', 'Heavy below, light above.', 'Less weight on the frame, less lifting for the fork trucks, and shorter moves for the heavy cases.'),
        Q('What happens to empty pallets?', 'The same robot takes them away.', 'It lifts the empty pallet with the vacuum tool and stacks it at the end of the track. Then the next full pallet rolls forward.')
      ] },
      { title: 'Robot and track', items: [
        Q('Why a track and not two robots?', 'One robot is enough for this speed.', 'One tool, one program, one set of spare parts. The price: if the robot or its track stops, everything stops.'),
        Q('Does driving cost time?', 'Little, because the arm moves at the same time.', 'Turning from the lanes to the belt takes about as long as driving to the next lanes.'),
        Q('Why about 125 kg for cases below 30 kg?', 'The tool weighs more than the case.', 'Add the long reach, fast turns and an empty pallet of about 25 kg. A smaller arm would also not reach the upper level.'),
        Q('How does the arm avoid the neighbors?', 'Lift, pull in, turn, reach out.', 'The arm turns only when the case is above the lower goods and close to the robot. The parts of the move overlap to save time.'),
        Q('What limits the reach?', 'The far case in the top layer of the upper level.', 'There the arm is almost straight. This case decided the height of the robot base and of the upper level.')
      ] },
      { title: 'Sequence and stacking', items: [
        Q('How is the pallet planned?', 'Heavy, then medium, then light.', 'Each case gets the lowest place with flat support under it. The four corners must rest on something.'),
        Q('Can the sequence get lost on the belt?', 'Yes, if the next case is put down ahead of the last one.', 'So the robot chooses a point behind the case before it, even if another point would be nearer.'),
        Q('What if the second robot is slower?', 'The cases queue in the right order.', 'When the belt is full the big robot waits. Nothing has to be sorted again.'),
        Q('Why does the second robot need no camera here?', 'Each case arrives in a known order at a known stop.', 'Size and place come from the plan. A real cell would still check size and position at the stop.')
      ] },
      { title: 'Gripping and checking', items: [
        Q('How does the robot find a case on the pallet?', 'By its known pattern in this rebuild.', 'A real pallet shifts during transport, so a camera or laser should correct the position before each new layer.'),
        Q('How do you know that the right case was taken?', 'Weigh it while lifting.', 'Each lane has its own weight. A double pick or a wrong pallet shows up at once.'),
        Q('What if the case is smaller than the tool?', 'Unused cups close by themselves.', 'The tool may hang over the neighbors, because they are never higher than the case it takes.')
      ] },
      { title: 'Safety and numbers', items: [
        Q('Why does the operator stand so far back?', 'The robot must stand still before a person can reach it.', 'With 1 second to stop, the light curtain needs 1.8 m to the nearest point of tool or case. Here it is 2 m, and the operator panel stands outside.'),
        Q('What happens when someone crosses the light curtain?', 'Both robots and the track stop.', 'They start again only after a reset from outside, at a place where the whole cell can be seen.'),
        Q('How do fork trucks and robot stay apart?', 'The pallets fill the lane openings, and light curtains watch them.', 'A pallet may pass the curtain, a person may not. The robot area itself is fenced.'),
        Q('How fast is it?', 'About 400 cases an hour in the simulation.', 'That is a value of this rebuild. Weight, wrapping and case quality decide the speed of a real cell.'),
        Q('What would you improve next?', 'Take two cases at once.', 'When an order needs the same product twice in a row, one trip is enough. The robot is strong enough for it.')
      ] }
    ]
  }
}; }
