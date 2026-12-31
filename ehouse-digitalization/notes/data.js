// Q(question, short answer, detail, 1 if the whole answer is from the real project)
{ const Q = (q, a, b, real) => ({ q, a: b ? [a, b] : a, real: !!real });
window.PROJECT_NOTES = {
  theme: { bg: '#f4f5f1', ink: '#14282d', soft: '#4d6065', line: '#cbd3d0', tint: '#e6eae5', accent: '#07706a', head: '"Instrument Sans","Segoe UI",system-ui,sans-serif', body: '"Instrument Sans","Segoe UI",system-ui,sans-serif', weight: 700 },

  intro: {
    what: 'A complete electrical room, built and tested inside a semi-trailer',
    why: 'Oil fields and quarries need power and control far from any town, and often before a building could be ready.',
    usual: 'Build a room on site, then install, wire and test it there',
    here: 'Everything is wired and tested in the factory, then driven to the site',
    more: 'All cabinets stand back to back in a room as big as a semi-trailer. On site it is set down, connected and started.',
    role: 'PLC and HMI controls engineer',
    did: 'PLC program, operator screens, electrical drawings, wiring checkout, and deployment at the customer\'s site.'
  },

  me: {
    title: 'Achievements, goals and skills',
    did: [
      ['Programmed the PLC and the operator screens', 'Control for electrical houses in the oil and rock industry.'],
      ['Made the electrical drawings', 'For the cabinets inside the house.'],
      ['Did the wiring checkout', 'Checked the real wiring against the drawings.'],
      ['Deployed at customer sites', 'Deployment to the customer\'s site.']
    ],
    goalsTitle: 'Goals of this rebuild',
    goals: ['Keep pumps and crushers powered', 'Move the slow work from the site to the factory', 'Find wiring errors before the truck leaves', 'Keep the operator screen quiet until it matters'],
    skills: [
      ['PLC', 'Controls for electrical houses'],
      ['HMI', 'Operator screens'],
      ['Electrical design', 'Electrical drawings'],
      ['Commissioning', 'Wiring checkout, deployment on site'],
      ['Industries', 'Oil and rock']
    ]
  },

  tech: {
    title: 'Technical data',
    lead: 'The house on this page is an example with invented ratings. Voltages and rules follow the real regions. The mark beside each value says where it comes from.',
    parts: [
      { title: 'What is inside', about: 'From the utility to the motor', blocks: [
        { kind: 'table', noSource: true, head: ['Part', 'What it does', 'If it fails'], rows: [
          ['Two incoming breakers', 'Connect supply A and supply B', 'The tie takes over'],
          ['Tie breaker', 'Joins both halves when one supply is gone', 'One half stays dark'],
          ['Protection relays', 'Open a breaker on a fault, faster than the PLC', 'The next breaker upstream has to open'],
          ['Motor drives', 'Start and control pumps and crushers', 'That one motor stops'],
          ['PLC and touch panel', 'Decide, show, record', 'Breakers and relays still protect'],
          ['Battery and charger', 'Keep the controls alive without mains', 'The PLC goes dark at the worst moment'],
          ['Two cooling units, heater', 'Hold the room between 22 and 25 °C', 'The second unit takes over'],
          ['Smoke detectors, gas', 'Two must agree before gas is released', 'One alone only raises an alarm']
        ] }
      ] },
      { title: 'Losing a supply', about: 'Two seconds, step by step', blocks: [
        { kind: 'steps', items: [
          ['Voltage is gone', 'Relay 27 sees it.', 'it stays gone for 2 s, so a short dip does nothing'],
          ['Open the incomer', 'The dead supply is disconnected first.', 'its contact reports open'],
          ['Close the tie', 'Only with one incomer open and no fault.', 'the bus has voltage again'],
          ['Restart the motors', 'One by one, a second apart.', 'each one runs'],
          ['Go back', 'When the lost supply returns, open the tie, then close the incomer.', 'it has been steady for 5 s']
        ] },
        { kind: 'table', head: ['Measured in the simulation', 'Result'], rows: [
          ['Time without power on the lost half', '2.1 s', 'demo'],
          ['Two supplies connected together, 2,000 random faults and button presses', 'Never', 'demo'],
          ['Controls on battery with both supplies gone', '30 minutes', 'demo']
        ] }
      ] },
      { title: 'Motor current, two countries', about: 'Why 480 V and 600 V are not the same panel', blocks: [
        { kind: 'eq', items: [['I = P ÷ (√3 · U · cos φ · η)', 'Current from power, voltage, power factor and efficiency.']] },
        { kind: 'calc', title: 'Try it: full load current', inputs: [
          { id: 'p', label: 'Motor power', min: 10, max: 400, step: 10, value: 250, unit: 'kW' },
          { id: 'f', label: 'Power factor', min: 0.7, max: 1, step: 0.01, value: 0.88, unit: '' },
          { id: 'e', label: 'Efficiency', min: 85, max: 98, step: 1, value: 95, unit: '%' }
        ], result: function (v) {
          var i = function (u) { return v.p * 1000 / (1.7320508 * u * v.f * v.e / 100); }, a = i(480), b = i(600);
          return { rows: [['At 480 V, usual in the US', a.toFixed(0) + ' A'], ['At 600 V, usual in Canada', b.toFixed(0) + ' A'], ['Heat in the same cable at 600 V', '36% less']],
            say: 'Less current at 600 V, but breakers, drives and motors must be rated for the higher voltage. A 480 V panel does not simply move north.' };
        } }
      ] },
      { title: 'Heat in a closed box', about: 'Drives are heaters, and the room is small', blocks: [
        { kind: 'eq', items: [['Heat = load · losses + sun and walls', 'Drives turn about 3 to 5 percent of their power into heat.']] },
        { kind: 'calc', title: 'Try it: how much cooling does the house need?', inputs: [
          { id: 'p', label: 'Power through the drives', min: 50, max: 1500, step: 50, value: 600, unit: 'kW' },
          { id: 'l', label: 'Losses', min: 2, max: 6, step: 0.5, value: 4, unit: '%' },
          { id: 'o', label: 'Outside temperature', min: -40, max: 50, step: 1, value: 43, unit: '°C' },
          { id: 'u', label: 'Heat through the walls', min: 50, max: 400, step: 10, value: 150, unit: 'W/K' }
        ], result: function (v) {
          var h = v.p * v.l / 100, w = v.u * (v.o - 25) / 1000, q = h + w;
          return { rows: [['From the drives', h.toFixed(0) + ' kW'], ['Through the walls', w.toFixed(1) + ' kW'], [q > 0 ? 'Cooling needed' : 'Heating needed', Math.abs(q).toFixed(0) + ' kW' + (q > 0 ? ' (' + (q / 3.517).toFixed(0) + ' tons)' : '')]],
            say: q > 0 ? 'Each cooling unit must carry this alone, so that one may fail. Room held at 25 °C, sun on the roof not included.' : 'The motors no longer keep the room warm. This is the case that is easy to forget.' };
        } }
      ] },
      { title: 'Wiring checkout', about: 'How a wire is proven', blocks: [
        { kind: 'steps', items: [
          ['Power off, look', 'Right terminal, right number, tight.', 'the sheet is complete'],
          ['Ring it out', 'Measure from end to end, and against its neighbor.', 'only the right pair answers'],
          ['Control power on', 'Trip each device by hand.', 'the right input lights up'],
          ['Force each output', 'Motor power stays off.', 'the right relay answers'],
          ['Mark the drawing', 'Every change in red, on the same day.', 'drawing and panel say the same']
        ] }
      ] },
      { title: 'United States and Canada', about: 'What changes at the border', blocks: [
        { kind: 'table', noSource: true, head: ['Topic', 'United States', 'Canada'], rows: [
          ['Usual motor voltage', '480 V', '600 V'],
          ['Electrical rules', 'National Electrical Code, NFPA 70', 'Canadian Electrical Code, CSA C22.1'],
          ['Panel without a certificate', 'As the local inspector asks', 'Field evaluation to CSA SPE-1000'],
          ['Hard weather', 'Heat and dust in West Texas', 'Below -40 °C in northern Alberta']
        ] }
      ] }
    ]
  },

  qa: {
    title: 'Questions and answers',
    lead: 'What a plant engineer or an electrician asks about such a house. The bold line is the short answer.',
    hint: 'Search: tie, battery, 600 V',
    groups: [
      { title: 'The idea', items: [
        Q('What is an E-house?', 'An electrical room in a trailer.', 'Cabinets for power and control stand back to back in a space as big as a semi-trailer.', 1),
        Q('Who needs one?', 'The oil and rock industry.', null, 1),
        Q('Why not build a normal room?', 'Because the site is the slow and expensive place.', 'In the factory, wiring goes on while the ground is prepared. In this page\'s example that saves 13 of 50 weeks.'),
        Q('What is the drawback?', 'Everything must fit the road.', 'Width, height and weight are limited. Changes after shipping are hard, so the drawings must be right early.'),
        Q('Why do the cabinets stand back to back?', 'It uses the narrow room best.', 'Both rows open toward an aisle. Check early that every door opens fully and people can still get out.')
      ] },
      { title: 'Power', items: [
        Q('Why two supplies?', 'So that one failure does not stop the plant.', 'Each supply feeds its half. If one is lost, the tie connects its half to the other.'),
        Q('Why must the two supplies never meet?', 'They may be out of step.', 'Then a very large current flows between them, and the available fault current can exceed what the breakers can clear.'),
        Q('How do you make sure of that?', 'Two locks: the program, and a wired interlock.', 'The PLC never sends the command. If it did, the wiring would still refuse it. The second lock must not depend on the first.'),
        Q('Why wait two seconds before switching?', 'Most dips are over by then.', 'Switching at every flicker wears the breakers and stops the motors for nothing.'),
        Q('Why do the motors not restart together?', 'The starting current would pull the supply down again.', 'One by one also keeps the process in order. In a crusher line the last belt starts first, so material always has a way out.'),
        Q('What happens after a short circuit?', 'The breaker opens and stays locked.', 'Relay 86 needs a reset by hand. Closing the tie onto a fault would take the healthy half down as well.'),
        Q('Do all loads fit on one supply?', 'They must, or some have to be dropped.', 'Size each transformer for the full load, or list the loads that switch off first.')
      ] },
      { title: 'PLC', items: [
        Q('What does the PLC do here?', 'Transfers power, restarts motors, holds the room temperature, handles alarms.', 'It does not replace the protection relays. They must work with the PLC switched off.'),
        Q('Why ladder logic?', 'An electrician can read it at two in the morning.', 'It looks like the relay drawings they know. A path that is lit shows at once which contact is missing.'),
        Q('How do you program an output safely?', 'Write down what forbids it first.', 'Tie close: one incomer open, no lockout, tie not already closed. Only then comes the reason to close it.'),
        Q('Command sent, nothing happens. What should the program do?', 'Wait a set time, then raise an alarm.', 'Every command needs an answer from the field. In the example the second cooling unit starts after 5 seconds without one.'),
        Q('What happens when the PLC loses power?', 'Breakers stay as they are, and protection still works.', 'After a restart the program must read the real state first, not assume the last one.')
      ] },
      { title: 'Operator screen', items: [
        Q('What makes a good screen?', 'Gray when all is well. Color only for trouble.', 'If everything is colorful, nothing stands out. The eye should go straight to the one thing that needs a hand.'),
        Q('What belongs in an alarm text?', 'What happened and what to do.', '“Room above 35 °C, drives slowed. Check both cooling units.” A number alone helps nobody.'),
        Q('Should manual mode exist?', 'Yes, but the interlocks stay on.', 'Technicians need it for repair. Manual means that a person decides when, not that danger becomes possible.'),
        Q('How many alarms are too many?', 'When people press “acknowledge” without reading.', 'One fault should give one alarm. The ones that follow from it belong below, not beside it.')
      ] },
      { title: 'Drawings and checkout', items: [
        Q('Why check every wire if the panel shop is good?', 'One swapped pair can open the wrong breaker.', 'It takes minutes to find on the bench. In the field it can take a day and a shutdown.'),
        Q('How do you find two swapped wires?', 'Trip one device and watch which input lights up.', 'Checking only that “an input” reacts misses it. It has to be the right one.'),
        Q('What makes a drawing good?', 'You can find any wire from both ends.', 'Same number on the drawing, the terminal and the wire, and a page reference where it continues.'),
        Q('What is tested before the truck leaves?', 'Every fault that would be dangerous or expensive to try on site.', 'Loss of each supply, a tripped breaker, failed cooling, smoke, an empty battery, and the return of power.')
      ] },
      { title: 'On site', items: [
        Q('What happens at the customer\'s site?', 'Set it down, connect it, prove it again, start it.', 'Transport loosens terminals. So tighten, repeat the key checks, and test motor direction before coupling.'),
        Q('What does cold change?', 'The room can freeze when the motors stop.', 'Running drives heat it. In a blackout at -40 °C that heat is gone, so heaters need power first.'),
        Q('What does heat and dust change?', 'Cooling becomes the weakest part.', 'Two units, clean filters, slight overpressure against dust. If both fail, slow the drives before they trip.'),
        Q('Can the site be watched from far away?', 'Yes, but it must run without the link.', 'Decisions stay in the trailer. The control center sees and plans, and shows openly when its numbers are old.'),
        Q('What was your part?', 'PLC, HMI, electrical drawings, wiring checkout and deployment.', null, 1)
      ] }
    ]
  }
}; }
