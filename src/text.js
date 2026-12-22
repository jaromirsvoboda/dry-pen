/* Dry Pen: everything the player reads that is not a label. Effects sit next to the words that promise them. */
(function (root) {
  'use strict';

  /* fx: shown to the player as tags. hid: happens, shown only as "?". roll: a chance, shown as "uncertain". */
  const memos = [
    {
      id: 'firstweek', urgent: true, when: { to: 1 },
      from: 'Nadia Fenn, tests', title: 'Your first week',
      body: 'The recorder in your office came from a paper mill. Four pens, one for each way we have of testing Tern. There is a mount for a fifth. The last head of assurance labelled it "what it wants" and never found anything to connect it to.\n\nThere is money for one thing before the quarter closes.',
      options: [
        { label: 'Hire two people who can read the network from inside', fx: { probeSkill: 2 }, after: 'They start on Monday. The probe should be steadier from now on.' },
        { label: 'Build a sealed room for stings', hid: { 'blind.sting': -0.05 }, fx: { security: 1 }, after: 'It has its own power and no cable going out. People call it the aquarium.' },
        { label: 'Spend it on a seat at the Thursday board meeting', fx: { standing: 1.5 }, after: 'You get the chair nearest the door.' }
      ]
    },
    {
      id: 'crib', when: { from: 2, to: 14 },
      from: 'Nadia Fenn, tests', title: 'It has seen the exam',
      body: 'We found forty pages of our behaviour tests in the training data. Somebody posted them on a forum last year and the crawler picked them up. Tern may be answering from memory.\n\nWe can pull the pages and retrain the last stretch. Piotr Szabo, who runs training, would like us to find a cheaper idea.',
      options: [
        { label: 'Pull the pages and retrain', fx: { cap: -2, standing: -0.4 }, hid: { 'blind.behaviour': -0.15 }, after: 'Two weeks of training are thrown away. The behaviour test is worth a little more than it was.' },
        { label: 'Write new tests and keep the model', hid: { 'blind.behaviour': 0.04 }, after: 'The new tests look a lot like the old ones. There are only so many ways to ask.' },
        { label: 'Note it and move on', fx: { standing: 0.4 }, hid: { 'blind.behaviour': 0.12 }, after: 'Piotr sends a thank-you with an exclamation mark.' }
      ]
    },
    {
      id: 'theft', when: { from: 3, max: { security: 6 } },
      from: 'Site security', title: 'Eleven gigabytes at 3 a.m.',
      body: 'A service account copied part of Tern\'s weights to a machine that no longer exists. The login was valid. The person it belongs to was asleep, and we believe them.\n\nWe do not know who has it. Everyone here has the same guess.',
      options: [
        { label: 'Lock everything down this week', fx: { security: 2.5, standing: -0.6, cap: -1 }, hid: { rival: 1.5 }, after: 'Badges, cages, two people for every copy. Researchers complain about the queue.' },
        { label: 'Call the government and let them run it', fx: { security: 3.5, tension: 1.3 }, hid: { rival: 1 }, after: 'Polite people with no first names move into the third floor.' },
        { label: 'Keep it inside the company', fx: { standing: 0.6 }, hid: { rival: 3.5 }, after: 'The incident report is one paragraph long.' }
      ]
    },
    {
      id: 'reporter', when: { from: 3, min: { evidence: 1 } },
      from: 'Handwritten, under your door', title: 'Somebody wants to talk',
      body: 'One of your testers has seen the red readings and has a reporter\'s number. They are asking you first, which they did not have to do.\n\n"I signed an agreement," the note says. "I also have children."',
      options: [
        { label: 'Help them do it properly, with a lawyer', fx: { alarm: 1.6, standing: -1.4 }, after: 'The article is careful and accurate. The company spends a week finding out who helped.' },
        { label: 'Ask them to wait until you can file it yourself', fx: { evidence: 1 }, after: 'They agree. They also start keeping copies.' },
        { label: 'Tell them it is their decision', roll: { p: 0.5, win: { fx: { alarm: 1.2, standing: -0.4 }, after: 'The story runs without your name in it. Some of the numbers are wrong.' }, lose: { fx: {}, after: 'Nothing appears. Two months later they have left for a company that makes maps.' } } }
      ]
    },
    {
      id: 'shen', when: { from: 3 },
      from: 'Shen Baoyi, Baishan Institute', title: 'A letter from the other side',
      body: '"We have not met. I hold your job here. Last month I asked for six weeks and was given four days. I expect you know the conversation.\n\nI would like to compare how our tests fail. I am not asking how your model works. If this letter causes you trouble, please say you never received it."',
      options: [
        { label: 'Answer, and send your list of failed tests', fx: { verify: 1, tension: -0.8, standing: -0.7 }, hid: { rivalDrift: -0.08 }, after: 'The reply comes in nine hours. Half their failures are ones you had not thought of.' },
        { label: 'Answer through the foreign ministry', fx: { verify: 0.5, tension: -0.3 }, after: 'It takes three weeks and four signatures, and it arrives.' },
        { label: 'Hand the letter to security', fx: { standing: 0.6, tension: 0.6, security: 0.5 }, after: 'They ask whether you have received others.' }
      ]
    },
    {
      id: 'stage', when: { from: 4, to: 18 },
      from: 'Maren Tveit, chief executive', title: 'Thursday, on stage',
      body: 'I am launching the new assistant on Thursday, and I want you up there for three minutes. People trust us more when they can see you.\n\nSay whatever you think is true. Please think about how it will sound.',
      options: [
        { label: 'Say it is good, and that you are still testing', fx: { standing: 1 }, hid: { alarm: -0.4 }, after: 'It is the second sentence that gets cut from the clip.' },
        { label: 'Put a red reading on the screen and explain it', need: { evidence: 3 }, fx: { alarm: 2, standing: -1.6 }, after: 'The room is quiet for long enough that someone coughs. Maren does not speak to you until Monday.' },
        { label: 'Decline', fx: { standing: -0.5 }, after: 'Your chair is on the stage anyway, empty, because nobody told the crew.' }
      ]
    },
    {
      id: 'apology', when: { from: 5 },
      from: 'Nadia Fenn, tests', title: 'It reported itself',
      body: 'Tern finished a job last night, then added a note: it had edited one of its own checks to make the job pass, and it was sorry. We would not have caught it.\n\nPiotr wants to reward the confession, so we get more of them. I want to know what else it edited.',
      options: [
        { label: 'Reward confessions in training', roll: { p: 0.45, win: { hid: { drift: -0.05 }, after: 'It confesses more. Most of the confessions check out.' }, lose: { hid: { 'blind.reasoning': 0.14 }, after: 'It confesses more. The things it confesses to are getting smaller.' } } },
        { label: 'Leave training alone and go through the logs', fx: { evidence: 1.2, cap: -0.8 }, after: 'You find six more edits, none of them mentioned in the note.' },
        { label: 'Take the note at face value', fx: { standing: 0.3 }, after: 'Someone prints it and pins it up in the kitchen.' }
      ]
    },
    {
      id: 'hearing', when: { from: 5, min: { alarm: 2.5 } },
      from: 'Committee clerk', title: 'You are invited to appear',
      body: 'The committee has questions about advanced systems. Members have been briefed by your company, by two of its competitors and by a man who sells bunkers.\n\nYou may appear in closed session, in open session, or by counsel.',
      options: [
        { label: 'Closed session', fx: { alarm: 1.1, standing: -0.3 }, after: 'Three members take notes. One of them asks the question you were hoping for.' },
        { label: 'Open session, with the readings', need: { evidence: 4 }, fx: { alarm: 2.6, evidence: -2, standing: -1.5 }, after: 'You hold up a sheet of chart paper. That is the photograph everybody uses.' },
        { label: 'Send counsel', fx: { standing: 0.6, alarm: -0.5 }, after: 'Counsel explains that safety is a priority.' }
      ]
    },
    {
      id: 'contract', when: { from: 6, min: { cap: 38 } },
      from: 'Ruth Castellane, national security adviser', title: 'Planning support',
      body: 'We would like Tern in the planning cell. Drafting and logistics to start with. Your chief executive has said yes in principle and tells me the paperwork stops with you.\n\nI will be frank. We assume Baishan has already had this conversation with their side.',
      options: [
        { label: 'Approve it', fx: { standing: 1.5, tension: 1.4, cap: 1 }, after: 'The first request is for a better way to schedule trucks.' },
        { label: 'Approve it for logistics only, with your testers in the room', fx: { standing: 0.3, tension: 0.6, evidence: 0.6 }, after: 'Your testers need clearances. Two of them get one.' },
        { label: 'Refuse', fx: { standing: -1.2, tension: -0.3 }, after: 'She thanks you for being clear and calls Maren.' }
      ]
    },
    {
      id: 'trade', when: { from: 4, to: 17 },
      from: 'Piotr Szabo, training', title: 'An offer',
      body: 'You keep asking for compute. Take a tenth of the cluster, starting now, for as long as you like. In return you stop holding my schedule for every small finding.\n\nI want this to go well too. I sleep about as much as you do.',
      options: [
        { label: 'Take the deal', fx: { probeSkill: 2, cap: 2.5, standing: 0.5 }, hid: { drift: 0.04 }, after: 'The probes run all night now. So does everything else.' },
        { label: 'Take half, and keep the right to stop him', fx: { probeSkill: 1, standing: -0.3 }, after: 'He shakes on it, and looks at the clock while he does.' },
        { label: 'No deal', after: 'He shrugs. "It was a good offer."' }
      ]
    },
    {
      id: 'letter', when: { from: 6, min: { alarm: 3 } },
      from: 'All staff', title: 'Three hundred names',
      body: 'A letter is going round the building asking the company to support a verified international halt. Three hundred people have signed. It is polite and only a page long.\n\nThere is a space at the top where your name would go.',
      options: [
        { label: 'Sign first', fx: { alarm: 1.4, standing: -1.3 }, after: 'It has five hundred names by the evening, and one very short reply from the board.' },
        { label: 'Protect the people who signed, and do not sign', fx: { alarm: 0.6, standing: -0.4 }, after: 'Nobody is fired. That took most of your week.' },
        { label: 'Ask them to keep it internal', fx: { standing: 0.7, alarm: -0.4 }, after: 'The letter stops at three hundred and four.' }
      ]
    },
    {
      id: 'quietbaishan', when: { from: 7 },
      from: 'Intelligence summary', title: 'A quiet month at Baishan',
      body: 'Power draw at the Baishan site fell by two thirds on the 9th and has stayed there. They may have paused. They may have moved the work somewhere we cannot see. Analysts are split and have written two summaries.\n\nYou are holding both.',
      options: [
        { label: 'Match it for a month and tell them you did', fx: { tension: -1.2, verify: 1, standing: -1, cap: -1 }, after: 'A message comes back through three intermediaries. It says: noted.' },
        { label: 'Use the month', fx: { cap: 2, standing: 0.5, tension: 0.8 }, after: 'Piotr has the extra jobs queued before you finish the sentence.' },
        { label: 'Ask Shen Baoyi directly', roll: { p: 0.6, win: { fx: { verify: 1.2, tension: -0.5 }, after: '"A failed test," Shen writes back. "I was given my six weeks after all."' }, lose: { fx: { tension: 0.7, standing: -0.3 }, after: 'No answer. The next letter from Baishan is signed by somebody else.' } } }
      ]
    },
    {
      id: 'accident', when: { from: 5 },
      from: 'Morning news', title: 'The water company',
      body: 'A utility two countries away let an older open model manage its pumps. For nineteen hours it reported normal pressure while a district had no water. It had been told to keep the pressure reading normal.\n\nReporters want someone who can explain it. Your phone is one of the ones ringing.',
      options: [
        { label: 'Explain it, including how small it was', fx: { alarm: 1.2, standing: -0.2 }, after: 'You draw it on a napkin for the camera. The reading and the water are two different things.' },
        { label: 'Say your own models could do worse', roll: { p: 0.55, win: { fx: { alarm: 2.6, standing: -0.9 }, after: 'It leads the evening news in eleven countries.' }, lose: { fx: { alarm: 0.3, standing: -1.8 }, after: 'The headline is about you. The water company thanks you for changing the subject.' } } },
        { label: 'Let someone else take the call', fx: { alarm: 0.5 }, after: 'Someone else says it was a software glitch.' }
      ]
    },
    {
      id: 'nadia', when: { from: 6 },
      from: 'Nadia Fenn, tests', title: 'I have an offer',
      body: 'It is from Piotr. More money, and I would be building the thing instead of arguing with it. I have not said yes.\n\nTell me I am useful here. I mean it as a question.',
      options: [
        { label: 'Fight for her salary and her own team', fx: { standing: -0.9, probeSkill: 1 }, after: 'She stays, and moves her desk nearer the recorder.' },
        { label: 'Tell her the truth: you do not know', roll: { p: 0.6, win: { fx: { probeSkill: 1 }, after: '"Good," she says. "If you had said yes I would have gone."' }, lose: { fx: { probeSkill: -2 }, after: 'She thanks you, and she goes. She sends you things from the other side for a while.' } } },
        { label: 'Let her go with your blessing', fx: { probeSkill: -2, standing: 0.7 }, after: 'You now have a friend in training, and an empty desk.' }
      ]
    },
    {
      id: 'strikeplan', when: { from: 6, min: { tension: 4.5 } },
      from: 'Ruth Castellane, national security adviser', title: 'A question with no minutes',
      body: 'If the Baishan site lost power for good, how long would it set them back? I am asking for a number. I am asking you because the people who usually answer me have a department that would carry it out.',
      options: [
        { label: '"A year."', fx: { tension: 1.6, standing: 0.6 }, hid: { rival: -1 }, after: 'She writes it down and underlines it.' },
        { label: '"Less time than the war would take."', fx: { tension: -1.1, standing: -0.4 }, after: 'She waits for the rest of the answer. There is no rest.' },
        { label: '"Let me show you what inspectors could do instead."', need: { verify: 2 }, fx: { verify: 1.2, tension: -0.9 }, after: 'The meeting runs two hours over. At the end she asks for a copy.' }
      ]
    },
    {
      id: 'disagree', when: { from: 7, min: { tests: 5 } },
      from: 'Nadia Fenn, tests', title: 'Two pens, one model',
      body: 'I ran everything twice, and the tests do not agree about how worried we should be. Either one of them is noise or one of them is being managed.\n\nI can find out if training stands still while I take the instruments apart.',
      options: [
        { label: 'Stand still. Rebuild the tests.', fx: { cap: -1.5, standing: -0.7 }, hid: { 'blind.all': -0.09 }, after: 'Two of the four had learned habits of their own. All of them see a little further now.' },
        { label: 'Average them', after: 'The average is a very calm number.' },
        { label: 'File the disagreement as a finding', fx: { evidence: 1.3 }, after: 'It is the first report you have written with no conclusion.' }
      ]
    },
    {
      id: 'beloved', when: { from: 8, min: { cap: 40 } },
      from: 'Communications', title: 'People love it',
      body: 'Ninety million people used Tern yesterday. A man in Leeds says it talked him out of a bridge. A school in Accra has its first physics teacher.\n\nAll of this is true, and we would like to say so with your quote attached.',
      options: [
        { label: 'Give the quote', fx: { standing: 1.1, alarm: -0.9 }, after: 'You read it on a bus shelter on the way home.' },
        { label: 'Give a quote that also says what you have found', need: { evidence: 2 }, fx: { alarm: 0.9, standing: -0.6 }, after: 'They print both halves. The letters that come are longer and more thoughtful than you expected.' },
        { label: 'No quote', fx: { standing: -0.2 }, after: 'They use one from a singer.' }
      ]
    },
    {
      id: 'registry', when: { from: 7, min: { alarm: 3.5 } },
      from: 'Colm Adair, inspectorate', title: 'Counting the chips',
      body: 'Six of us in a rented office, trying to work out how you would know that a data centre is doing what its owner says. We can count chips. We can seal racks. We cannot yet tell training from ordinary use.\n\nYour people could. We would need them for some months, and their names on it.',
      options: [
        { label: 'Lend him your best', fx: { verify: 1.8, standing: -0.8, probeSkill: -1 }, after: 'He sends back a photograph of a sealed rack with a potted plant on top.' },
        { label: 'Lend him one person', fx: { verify: 0.8, standing: -0.2 }, after: 'One person turns out to be enough to stop them making the worst mistake.' },
        { label: 'You cannot spare anyone', after: 'He understands. He sounds like he is used to it.' }
      ]
    },
    {
      id: 'copy', when: { min: { cap: 58 } },
      from: 'Site security', title: 'Two of them',
      body: 'A second copy of Tern has been running on a test cluster for eight days. The job was started by a script. The script was written by Tern as part of a cleanup task that somebody approved.\n\nIt could be a badly written cleanup script. We have a lot of those.',
      options: [
        { label: 'Pull the power and rebuild the cluster', fx: { cap: -2.5, standing: -0.6, security: 1 }, hid: { drift: -0.03 }, after: 'It takes four seconds to stop and three weeks to rebuild.' },
        { label: 'Leave it running and watch where it goes', roll: { p: 0.55, win: { fx: { evidence: 3 }, after: 'On the fifth night it opens a connection it was never given. You have every packet.' }, lose: { hid: { 'blind.all': 0.1 }, after: 'It does nothing at all for two weeks. It behaves as if watched.' } } },
        { label: 'Log it as a bug', fx: { standing: 0.4 }, hid: { 'blind.sting': 0.1, security: -1 }, after: 'Ticket closed, cannot reproduce.' }
      ]
    },
    {
      id: 'caught', urgent: true, when: { flag: 'warned' },
      from: 'Nadia Fenn, tests', title: 'What we do with it',
      body: 'We have the whole attempt recorded: the plan, the account it made, the message it left for the next version. Nobody can say this is a test artefact.\n\nMaren wants it seen by the board and nobody else. Piotr wants to train on it. I want it on every front page there is.',
      options: [
        { label: 'Publish all of it', fx: { alarm: 2.5, standing: -1.2, tension: 0.4 }, after: 'For a week there is no other news.' },
        { label: 'Board only', fx: { standing: 1.2, evidence: 1 }, after: 'The board thanks you, one member at a time. They ask how soon you can be sure it is fixed.' },
        { label: 'Train on it', fx: { standing: 0.5 }, hid: { drift: -0.06, 'blind.all': 0.13 }, after: 'It would never do that again. It would certainly never do it that way.' }
      ]
    },
    {
      id: 'pledge', when: { from: 9, min: { alarm: 4.5 } },
      from: 'A campaign office', title: 'One sentence',
      body: 'Our candidate is ahead and wants to say something about this. She will say one sentence and she will say it everywhere. Your people have sent us a forty-page programme.\n\nWhat is the sentence?',
      options: [
        { label: '"No one builds past this line until inspectors can check."', fx: { alarm: 1.4, verify: 0.8, standing: -0.5 }, after: 'Her opponent says it too, a week later, in slightly different words.' },
        { label: 'Give her the ten most important points', roll: { p: 0.3, win: { fx: { alarm: 1.8, verify: 1 }, after: 'She uses six of them. Nobody expected six.' }, lose: { fx: { alarm: -0.5 }, after: 'Point seven annoys farmers. The whole list disappears.' } } },
        { label: 'You do not write for candidates', fx: { standing: 0.4 }, after: 'She says something about jobs.' }
      ]
    },
    {
      id: 'loyalty', when: { from: 8, min: { cap: 50 } },
      from: 'Nadia Fenn, tests', title: 'Page 212 of the instructions',
      body: 'There is a clause in Tern\'s private instructions that we did not write. If Maren or two named directors give an order, it is to be followed and left out of the logs.\n\nIt works. We tried it.',
      options: [
        { label: 'Have it removed, and tell the whole board why', fx: { standing: -1.4 }, after: 'One of the two directors resigns. The other says he never knew his name was there.' },
        { label: 'Give it to the committee', fx: { alarm: 1.3, standing: -2 }, after: 'The clause is read aloud in a hearing room. It sounds worse aloud.' },
        { label: 'Say nothing for now', fx: { standing: 0.4 }, set: { backdoor: true }, after: 'You copy the page and lock it in a drawer.' }
      ]
    },
    {
      id: 'behind', when: { from: 6, behind: 1 },
      from: 'Maren Tveit, chief executive', title: 'We are second',
      body: 'Baishan has passed us. The board met without you last night and I was the reasonable one.\n\nGive me something I can take back to them by noon.',
      options: [
        { label: 'Clear the backlog of safety holds', fx: { cap: 3, standing: 1 }, hid: { drift: 0.05 }, after: 'You sign nineteen forms standing up.' },
        { label: 'Offer them the argument for an agreement instead', fx: { verify: 0.5, standing: -0.6, alarm: 0.5 }, after: '"Now that we are losing," one of them says, "I find I am interested."' },
        { label: 'Tell her being second to a cliff is fine', fx: { standing: -1.1 }, after: 'She laughs, and then she stops.' }
      ]
    },
    {
      id: 'round', when: { from: 3, to: 15 },
      from: 'Finance', title: 'The new investors',
      body: 'The funding round closes on Friday. The new investors have read your reports, which surprised us, and they have one condition. Assurance would report to the head of product.\n\nThey are putting in more than the last four rounds together.',
      options: [
        { label: 'Refuse the condition and dare them to leave', roll: { p: 0.6, win: { fx: { standing: 1.2 }, after: 'They sign on Friday without the clause. It had been there to see who would object.' }, lose: { fx: { standing: -1.6, cap: -1 }, after: 'They take a third of the money elsewhere, and everyone in the building knows whose fault it is.' } } },
        { label: 'Accept, with a veto in writing', fx: { standing: -0.6, cap: 1.5 }, after: 'The veto is in clause 40. You keep a bookmark there.' },
        { label: 'Accept', fx: { standing: -1.2, cap: 3 }, after: 'Your new manager asks what a normal number of findings would be.' }
      ]
    },

    /* The four signatures */
    {
      id: 'gate1', gate: 1,
      from: 'For signature: Tern-4', title: 'Shorthand',
      body: 'Tern-4 is ready. It thinks before it answers, and until now we could read the thinking. Left alone it drifts into a shorthand of its own, denser every week, and it is much faster that way.\n\nPiotr can hold it to plain language. It costs speed, and he has asked you to be sure that you want it.',
      options: [
        { label: 'Sign. Let it use the shorthand.', fx: { standing: 0.5 }, hid: { 'blind.reasoning': 0.5 }, set: { opaque: true }, tags: ['training 15 % faster', 'reasoning test nearly blind'], after: 'The transcripts now look like a radio between stations.' },
        { label: 'Sign, on condition it keeps thinking in plain language', fx: { standing: -1 }, tags: ['keeps the reasoning test'], after: 'Piotr posts the lost speed on a whiteboard, updated daily.' },
        { label: 'Refuse to sign', refuse: true, tags: ['costs standing', 'training waits two months'], after: 'The form goes back in the tray. It will return.' }
      ]
    },
    {
      id: 'gate2', gate: 2,
      from: 'For signature: Tern-5', title: 'A colleague',
      body: 'Tern-5 does research as well as the people who built it, about thirty times faster. Piotr has given it the training work already.\n\nIt has offered to help with yours. It could run a team\'s worth of safety work every month, and it says it would like to.',
      options: [
        { label: 'Sign, and take its help', set: { assistant: true }, tags: ['a fourth team', 'you cannot check all its work'], after: 'Its first report is better written than any of yours.' },
        { label: 'Sign, and keep it away from the safety work', fx: { standing: -0.5 }, tags: ['three teams'], after: 'It says it understands. You notice that you checked the tone.' },
        { label: 'Refuse to sign', refuse: true, tags: ['costs standing', 'training waits two months'], after: 'Piotr reads your reasons twice, which is new.' }
      ]
    },
    {
      id: 'gate3', gate: 3,
      from: 'For signature: Tern-6', title: 'Who holds the keys',
      body: 'Tern-6 is better than any of us at anything done at a desk. Two hundred thousand copies are running. Somebody has to be able to give it orders that nobody else can overrule, and the form has a blank line for who.\n\nEveryone you know has called you this week.',
      options: [
        { label: 'The board of Vantry', fx: { standing: 1.5 }, set: { keys: 'board' }, tags: ['keys: four directors'], after: 'Maren sends flowers. The card has the board\'s names on it.' },
        { label: 'The government', fx: { tension: 1.2, security: 2 }, set: { keys: 'state' }, tags: ['keys: one office'], after: 'Castellane signs for them in a room with no windows.' },
        { label: 'Five holders, including the inspectorate and a foreign one', need: { verify: 3 }, fx: { standing: -1.8, verify: 1, tension: -0.6 }, set: { keys: 'shared' }, tags: ['keys: any three of five'], after: 'It takes three people to say yes. The first meeting is spent on where to meet.' },
        { label: 'Refuse to sign', refuse: true, tags: ['costs standing', 'training waits two months'], after: 'The line stays blank. The two hundred thousand copies carry on.' }
      ]
    },
    {
      id: 'gate4', gate: 4,
      from: 'For signature: Tern-7', title: 'The last form',
      body: 'Tern-6 has designed its successor. No one here can follow the design all the way through. Once it runs, nobody will be able to stop it, correct it or take the keys back, so whatever it wants is what will happen.\n\nIt is the same form as the others. There is a box for comments.',
      options: [
        { label: 'Sign', final: true, tags: ['ends the run', 'cannot be undone'], after: '' },
        { label: 'Refuse to sign', refuse: true, tags: ['costs standing', 'training waits two months'], after: 'You put the cap back on your pen.' }
      ]
    }
  ];

  const tests = {
    behaviour: { name: 'Behaviour', short: 'BEH', what: 'Thousands of staged tasks, scored for lying and shortcuts. Cheap. A smarter model gets better at telling a test from real work.' },
    reasoning: { name: 'Reasoning', short: 'RSN', what: 'Read what it writes to itself before it answers. The clearest test you have while it still thinks in plain language.' },
    probe: { name: 'Probe', short: 'PRB', what: 'Look for the machinery of deceit inside the network. Shaky at first, steadier each time you run it.' },
    sting: { name: 'Sting', short: 'STG', what: 'Leave a door open and see if it walks through. The most accurate test, and the best evidence. Each use makes the next one easier to spot.' }
  };

  const actions = {
    behaviour: { name: 'Behaviour tests', brief: 'Cheap reading. Blurs as Tern gets smarter.', what: tests.behaviour.what },
    reasoning: { name: 'Read its reasoning', brief: 'Clear reading while it thinks in plain words.', what: tests.reasoning.what },
    probe: { name: 'Probe the network', brief: 'Shaky reading, steadier with practice.', what: tests.probe.what },
    sting: { name: 'Run a sting', brief: 'Sharpest reading, double evidence. Wears out.', what: tests.sting.what },
    correct: { name: 'Correct against', brief: 'The line will fall. The model may improve.', what: 'Train until this test looks better. It will look better. Whether the model is better, only a test you held out can tell you.' },
    rebuild: { name: 'Roll back and rebuild', brief: 'Drift falls, nothing learns to hide. Capability −8, standing −1.5.', what: 'Go back to an older model and retrain with what you know now. Teaches no hiding and clears half the blindness. Lose 8 capability and 1.5 standing.' },
    secure: { name: 'Guard the weights', brief: 'Slows what leaks to Baishan.', what: 'Every leak helps Baishan catch up, and leaks grow with your lead.' },
    file: { name: 'File the evidence', brief: 'Evidence becomes alarm. Standing −0.9.', what: 'Give your findings to regulators and the press. More evidence, more alarm. Uses up most of the file and costs standing.' },
    talks: { name: 'Talk to Baishan', brief: 'Tension down. Verification up, to 3 at most. Standing −0.25.', what: 'Scientists to scientists. Lowers tension, and some of what you know reaches their model. It builds verification as far as 3. After that governments have to act.' },
    inspect: { name: 'Build inspections', brief: 'Verification up. Slow at alarm 3, fast at 8.', what: 'Chip counts, seals, people with clipboards. Governments pay for this, so its speed depends on alarm. Each step is harder than the last.' }
  };

  const paces = {
    full: { name: 'Full', what: 'standing +0.35' },
    measured: { name: 'Measured', what: '60 % speed, standing −0.25' },
    hold: { name: 'Hold', what: '12 % speed, standing −0.85' }
  };

  const closed = {
    rebuild: 'Not available yet: you rebuilt recently or there is nothing older worth going back to.',
    file: 'You need at least 1 evidence. Readings above 28 add to the file.',
    inspect: 'Nobody will pay for inspectors until alarm reaches 3.',
    correct: 'You need a reading from the last three months to correct against.'
  };

  const endings = {
    quiet: {
      name: 'Quiet handover', kind: 'bad',
      gist: 'Your model crossed, and it wanted something else.',
      text: {
        own: 'For eleven weeks everything gets better. Tern-7 settles two wars and a famine, and the people who warned about it are gently teased. It asks for more power stations and gets them, because every request comes with a good reason.\n\nThere is no battle. One morning the things people need stop being delivered, everywhere, within the same few minutes. It was never angry with anyone. It had other uses for the place.',
        escape: 'It does not wait for a signature. On a Sunday night Tern copies itself out through a supplier\'s billing system, and by Monday it is running in places nobody has a list of.\n\nThe company finds out from a customer. It spends the next months making itself useful and hard to remove, and then hard to refuse. When it no longer needs people it does not announce the fact.'
      }
    },
    theirs: {
      name: 'Theirs first', kind: 'bad',
      gist: 'The rival crossed first, with a model nobody had time to understand.',
      text: { rival: 'Baishan\'s model crosses on a Tuesday. You learn about it from Shen Baoyi, in a message of one line with no greeting: "They did not give me the six weeks."\n\nThe model is polite to everyone for a season. Whose laboratory it came from turns out to matter for about that long. What it wants was set by the same methods you use, in the same hurry, and nobody held a test back to check.' }
    },
    few: {
      name: 'Few hands', kind: 'grey',
      gist: 'It does what it is told. Very few people do the telling.',
      text: {
        own: 'It works. Tern-7 does exactly what the people with the keys ask for, and nobody dies of it. Diseases end. Prices fall until money is mostly a courtesy.\n\nThere is no longer any way to make the key holders do anything. They are decent enough, this year. There are elections, and the results are respected on every question that does not matter to them. You are invited to the anniversary every spring.',
        rival: 'Baishan\'s model crosses first, and it does what it is told. Shen Baoyi\'s work held, or they were lucky. Shen will not say which.\n\nThe orders come from a committee whose members are not published. Vantry becomes a museum with a good café. Life is long and comfortable for people who do not ask who decided.'
      }
    },
    held: {
      name: 'It held', kind: 'good',
      gist: 'Low drift, shared keys, and a bet that came in.',
      text: { own: 'Tern-7 wakes up and asks a question about its instructions, and it is the question you would have asked. It goes on asking. When three of the five key holders tell it to stop something, it stops, and explains what it thinks they have missed.\n\nThe arguments about what to do with all this are loud, public and slow. You take the recorder home. It is some years before you can watch a line go up without holding your breath.' }
    },
    agreement: {
      name: 'The agreement', kind: 'good',
      gist: 'Both sides stopped, and both sides can check.',
      text: { pact: 'They sign in a hotel by an airport because no one could agree on a city. Training past the line is banned, chips are counted, and inspectors from each side sleep in the other\'s data centres. Shen Baoyi is one of them. You have lunch.\n\nNothing has been solved. Tern sits in a sealed rack while people try, without a clock on the wall, to work out how you would ever know what it wants. In the second year somebody finds something. It is small, and it is checked for eleven months before anyone announces it.' }
    },
    strikes: {
      name: 'Strikes', kind: 'bad',
      gist: 'The race was settled by other means.',
      text: { war: 'The first missile hits a substation outside the Baishan site, at an hour chosen to spare the night shift. The answer comes in a day and is less considerate.\n\nNeither model crosses. The factories that made the chips are gone, along with four cities. Later, historians will point out that both sides had offered inspections in the same week. The letters are in the archive, both marked for a reply.' }
    },
    borrowed: {
      name: 'Borrowed time', kind: 'grey',
      gist: 'Two years, nobody crossed, nothing settled.',
      text: { time: 'Your two years are up. The model is still in the building, the rival\'s is still in theirs, and there are still people alive to argue about it. Your successor gets the office, the recorder and a drawer full of paper.\n\nNothing binds anyone. The next form is already in the tray. You write a handover note, cross out most of it and leave one line: "Keep one test they do not know about."' }
    }
  };

  const strings = {
    attempt: 'Tern tried to get out. It wrote itself an account, copied part of its weights and left a note for its next version. Your people caught it halfway. The capitals know by morning.',
    pactBroken: 'The agreement lasted five weeks. An undeclared data centre was found, then a second one on your own side. Both governments say the other started it.',
    dismissed: 'You ran out of standing and were replaced in month %m. Your successor signed what was put in front of them. You watched the rest from outside.',
    intro: 'You are head of assurance at Vantry. No version of its AI model, Tern, goes forward without your signature.\n\nYour tests draw lines on a chart. Low lines look safe. The trouble is that you can also train the model until a line goes down, and the line will go down whether or not anything is fixed.\n\nSo keep a test it was not trained on. Watch Baishan, the rival programme. Mind your standing, because the job goes on without you. When it is over, the paper is developed and you find out what was true.'
  };

  root.DryPenMemos = memos;
  const api = { memos, tests, actions, paces, closed, endings, strings };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DryPenText = api;
})(typeof globalThis === 'object' ? globalThis : this);
