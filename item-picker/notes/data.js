// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#eef2f1', ink: '#13211f', soft: '#4b5c59', line: '#c5d0ce', tint: '#e0e8e6', accent: '#1557d6', head: '"Avenir Next","Segoe UI",system-ui,sans-serif', body: '"Avenir Next","Segoe UI",system-ui,sans-serif', weight: 700 },

  intro: {
    what: 'A robot that picks items it was never programmed for',
    why: 'Shops sell thousands of small products, and the range keeps changing. Nobody can teach a robot each one.',
    nums: [['99.7%', 'success rate of the original cell'], ['1', 'engineer built it all']],
    usual: 'Every product is taught: a model, a photo, a grip point',
    here: 'The vision finds the shape and the grip point, not the product',
    more: 'It was pretrained on common objects and needed little extra training. The barcode, read while the item hangs in the grip, says where it goes.',
    role: 'Sole developer and tradeshow lead, ABB',
    did: 'Vision, robot program and barcode sorting. Then I presented the cell at the show and ran it there.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Built the complete cell alone', 'Machine learning vision, robot program and barcode sorting.'],
      ['Reached a 99.7% success rate', 'On small, mixed items.'],
      ['Led the tradeshow', 'Presented the cell and ran it, together with other robot systems.'],
      ['Showed a new technology before it was finished', 'The machine learning vision was still in development.']
    ],
    goals: ['Pick items the system has seen little or nothing of', 'Work out the pick point from the shape alone', 'Scan every item in the grip, so no extra station is needed', 'Put each item in the right compartment'],
    skills: [
      ['Machine learning vision', 'Pretrained network, object outlines, pick point'],
      ['Robotics', '6-axis robot programming, vacuum gripping'],
      ['Identification', 'Barcode reading in the grip, sorting logic'],
      ['Integration', 'Vision, robot, readers and sorting working as one'],
      ['Presenting', 'Tradeshow lead, live demos']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'The mark beside each value says where it comes from. The simulation is my rebuild, not the original software.',
    parts: [
      { title: 'The cell in numbers', about: 'What is real, and what the rebuild measures', blocks: [
        { kind: 'table', head: ['Value', 'Size'], rows: [
          ['Success rate', '99.7%', 'real'],
          ['Vision', 'Pretrained on common objects, recognizes shapes', 'real'],
          ['Identification', 'Barcode, read while the item is in the grip', 'real'],
          ['Time per item', '2.5 to 2.8 s', 'demo'],
          ['Next pick already planned while the arm works', '97% of picks', 'demo'],
          ['Items sorted wrong', '0 of 281', 'demo'],
          ['Suction cup', '18 mm wide', 'demo'],
          ['Camera detail', '3 mm for each point', 'demo'],
          ['Steepest surface it will grip', '35 degrees', 'demo'],
          ['Barcode readers', '3, from three sides', 'demo'],
          ['Compartments', '6', 'demo']
        ] },
        { kind: 'text', text: 'Simulation values: five runs with different random items, 281 picks.' }
      ] },
      { title: 'From picture to pick point', about: 'How the rebuild decides, step by step', blocks: [
        { kind: 'steps', items: [
          ['Picture', 'Color and height of the whole tote.', 'the arm is out of the way'],
          ['Split', 'Cut the picture where height or color jumps. Each piece is one item, or part of one.', 'the pieces are found'],
          ['Try every spot', 'Lay the suction cup on each point and fit a flat patch under it.', 'every point has a score'],
          ['Throw out', 'Too steep, too rough, too close to the wall.', 'only safe spots are left'],
          ['Rank', 'Smooth, central, level, not on the barcode. Items on top go first.', 'one spot wins'],
          ['Pick, scan, place', 'The vacuum confirms the grip. The readers look for the code.', 'the code names a compartment']
        ] },
        { kind: 'eq', items: [
          ['Score = seal · center · level · no code', 'Four factors, multiplied. One bad factor is enough to sink a spot.'],
          ['Seal', 'How flat the patch under the rim is. A bump of one millimeter already costs more than half of the score.']
        ] }
      ] },
      { title: 'Will the vacuum hold?', about: 'Try cup size, vacuum and weight', blocks: [
        { kind: 'eq', items: [['Holding force = Δp · A', 'Vacuum times the area inside the lip.'], ['Force needed = m · (g + a)', 'Weight, plus what the arm\'s acceleration adds.']] },
        { kind: 'calc', title: 'Try it: safety factor of one suction cup', inputs: [
          { id: 'd', label: 'Cup width', min: 8, max: 40, step: 1, value: 18, unit: 'mm' },
          { id: 'p', label: 'Vacuum', min: 10, max: 80, step: 5, value: 50, unit: 'kPa' },
          { id: 'm', label: 'Item weight', min: 20, max: 1000, step: 10, value: 200, unit: 'g' },
          { id: 'a', label: 'Acceleration', min: 0, max: 30, step: 1, value: 12, unit: 'm/s²' }
        ], result: function (v) {
          var h = v.p * 1000 * Math.PI * Math.pow(v.d / 2000, 2), n = v.m / 1000 * (9.81 + v.a), f = h / n;
          return { rows: [['Holding force', h.toFixed(1) + ' N'], ['Force needed', n.toFixed(1) + ' N'], ['Safety factor', f.toFixed(1)]],
            say: f >= 4 ? 'Holds, even when the arm turns the item sideways.' : f >= 2 ? 'Holds straight up. Turning the item sideways could shear it off.' : f >= 1 ? 'Too tight. One leak and the item drops.' : 'The item falls.' };
        } }
      ] },
      { title: 'What 99.7% means on a shift', about: 'Small percentages become real work', blocks: [
        { kind: 'calc', title: 'Try it: how many picks need a second try or a person?', inputs: [
          { id: 'r', label: 'Success rate', min: 98, max: 99.9, step: 0.1, value: 99.7, unit: '%' },
          { id: 'n', label: 'Picks an hour', min: 200, max: 1400, step: 50, value: 600, unit: '' },
          { id: 'h', label: 'Shift', min: 4, max: 12, step: 1, value: 8, unit: 'h' }
        ], result: function (v) {
          var all = v.n * v.h, bad = all * (100 - v.r) / 100;
          return { rows: [['Picks in the shift', all.toLocaleString('en-US')], ['Failed picks', bad.toFixed(0)], ['One failure every', (v.h * 60 / Math.max(bad, 0.01)).toFixed(0) + ' min']],
            say: 'The rate decides how often a person walks over. That is why the last tenths matter most.' };
        } }
      ] },
      { title: 'When something goes wrong', about: 'Every failure has a planned answer', blocks: [
        { kind: 'table', noSource: true, head: ['What happens', 'What the cell does'], rows: [
          ['No good spot on any item', 'Shakes the tote so the items land another way, then takes a new picture'],
          ['The vacuum does not build up', 'Lifts, takes a new picture, picks another spot'],
          ['The item drops on the way', 'The vacuum sensor should see it at once and end the job'],
          ['No reader sees the code', 'Tilts the item and looks again'],
          ['Still no code', 'Goes to the tray for a person. It never guesses'],
          ['Two items hang together', 'The weight or the second code gives it away. Back to the tote']
        ] },
        { kind: 'text', text: 'The dropped item and the two items together are not in the simulation. They show how a real warehouse cell should react.' }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What visitors and engineers ask about this cell. The bold line is the short answer. “From the real project” marks what I did and saw.',
    hint: 'Search: barcode, suction, training',
    groups: [
      { title: 'The idea', items: [
        Q('What does the cell do?', 'It picks mixed small items and sorts them by barcode.', 'Vision finds an item and its pick point. The robot grips it, scans it in the grip and puts it in its compartment.', 1),
        Q('What is different from classic bin picking?', 'Nobody teaches it the products.', 'Classic systems compare the picture with a stored model of each part. That works for ten parts, not for a shop with thousands.'),
        Q('Where is this used?', 'In online shops, pharmacies and spare parts stores.', 'Everywhere orders hold a few small, different things and people do the picking today.'),
        Q('Was this a product or a demo?', 'A demo for a tradeshow.', 'It showed the machine learning vision while it was still in development.', 1)
      ] },
      { title: 'Vision', items: [
        Q('How can it pick something it has never seen?', 'It looks for shapes, not for products.', 'A network trained on many common objects has learned where one thing ends and the next begins. That holds for new things too.'),
        Q('How much training did it need?', 'Little. The network was pretrained on popular objects.', null, 1),
        Q('Why color and height together?', 'Each one is blind where the other sees.', 'Two white boxes side by side look like one in color, but height shows the gap. A flat envelope has no height, but color shows its edge.'),
        Q('Why not always grip the middle?', 'The middle can be a gap, a curve or a label edge.', 'Think of a roll of tape: the center is a hole. The best spot is the smoothest one near the center of weight.'),
        Q('Which items are hard for the camera?', 'Clear, shiny and black ones.', 'Clear film and glass give no height. Shiny film reflects the lamp. Black swallows the light. Color pictures from two sides help.'),
        Q('What if two items lie on top of each other?', 'Take the top one.', 'The spot has to be free all around. Lifting a covered item throws the one above it out of place.'),
        Q('How do you know the network is good enough?', 'Test it on items it never saw in training.', 'Count failed picks per type of item, not only the average. A good average can hide one type that fails every time.')
      ] },
      { title: 'Gripping', items: [
        Q('Why a suction cup and not fingers?', 'It needs only one free surface.', 'In a full tote there is no room beside an item for fingers. The price: it needs a smooth, closed patch.'),
        Q('How do you know the item is really on the cup?', 'The vacuum level tells you.', 'A closed cup reaches its level fast. A leak shows as a slow or low value, before the arm has moved far.'),
        Q('Which cup size is right?', 'As large as the smallest flat patch allows.', 'Double width gives four times the force. But a cup wider than the patch leaks and holds nothing.'),
        Q('Why a long, thin tool?', 'To reach the bottom corner without hitting the wall.', 'The robot\'s wrist is wider than the item. The tool keeps it above the edge of the tote.')
      ] },
      { title: 'Scan and sort', items: [
        Q('Why scan in the grip?', 'It saves a station and a second pick.', 'The arm passes the readers on its way to the compartments. The item is identified while it travels.', 0),
        Q('Which side has the barcode?', 'Nobody knows, so look from several sides.', 'In the rebuild three readers cover three directions. If they see nothing, the arm tilts the item and tries again.'),
        Q('What if the cup covers the code?', 'The planner avoids spots on a code.', 'In the rebuild a spot on the code loses up to half its score. It is chosen only if nothing else holds.'),
        Q('Vision or barcode: who decides where it goes?', 'The barcode.', 'Vision answers “where can I grip?”. The code answers “what is it?”. Keeping these apart means a new product needs no training to be sorted.')
      ] },
      { title: 'Speed and results', items: [
        Q('How good was it?', '99.7% success rate.', null, 1),
        Q('Is 99.7% enough for a warehouse?', 'It is a strong start, but look at what the rest costs.', 'At 600 picks an hour, 0.3% is about 14 failures in 8 hours. If each fixes itself with a second try, nobody notices. If each needs a person, everybody does.'),
        Q('What limits the speed?', 'The arm\'s travel, once the camera works in the background.', 'So take the next picture the moment the arm leaves the tote. In the rebuild the next pick is almost always planned before the arm is back.'),
        Q('How would you make it faster?', 'Shorter ways first, then two cups.', 'Move tote, readers and compartments closer. A tool that takes two items saves almost a full trip, but both must be scanned.')
      ] },
      { title: 'My part', items: [
        Q('What did you build yourself?', 'All of it: vision, robot program and barcode sorting.', null, 1),
        Q('What did you do at the show?', 'I led it: presented the cell and ran it.', 'It ran there together with other robot systems.', 1),
        Q('What makes a tradeshow cell different?', 'It must recover by itself, in front of people.', 'A lost item is fine if the robot simply tries again. A stopped robot with an engineer behind the fence is not.'),
        Q('What would it need for a real warehouse?', 'A link to the order system, tote conveyors and a safety concept.', 'Then weeks of testing with the customer\'s own items, including the ugliest ones.')
      ] }
    ]
  }
}; }
