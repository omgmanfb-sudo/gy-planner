// The phrases shown with a reward, sorted by the moment they fit. Every phrase must be true whenever its moment comes up.

const PRAISE = {
  // any logged session
  log: {
    name: 'Any session',
    lines: `That counts. All of it.
Quietly getting better at this.
Future you just sent a thank-you note.
One more brick, and the wall looks good.
That time is yours now. Nobody can take it back.
Steady wins this one.
You showed up. That was the hard part.
Your exam paper felt that.
Good work has a sound. It sounds like closing a notebook.
Small orbit, big distance.
Still moving. That's the whole trick.
You did the thing you said you'd do.
Progress, the slow and reliable kind.
A little less to worry about in November.
Your brain is filing that away right now.
Some people plan to study. You studied.
That was time well spent, literally.
Nicely done. Go and stretch.
Another one in the bank.
The syllabus just got a bit smaller.
Momentum looks good on you.
You kept a promise to yourself.
Clean work. Drink some water.
Every hour like this one adds up.
It won't feel like much today. It will later.
That's how hard things get easy.
Logged, counted and earned.
The boring secret of good grades is what you just did.
Solid. No notes.
You'd be impressed if a friend did this.
Focus is a skill, and you just practised it.
Not magic, just you doing the work.
Tomorrow starts a little further ahead.
Nice. The universe noticed, and so did this app.
You make this look normal.
Good session. Let it settle.
One step, but a real one.
Your notes are lucky to have you.
Consistency: spotted.
That's one you won't have to do again.`,
  },
  // 75 minutes or more
  long: {
    name: 'Long session',
    lines: `That was a proper stretch.
You went deep. Come up for air.
That's most of a film's worth of focus.
That's a serious amount of focus.
You could have flown to another country in that time.
Long haul, smooth landing.
Your chair deserves a break too.
Most phones can't go that long without being checked.
That was a marathon pace. Go and walk a little.
Deep work, and you can tell.
Endurance like that is what three-hour papers are made of.
You outlasted the urge to stop. Respect.
A long one. Eat something good.
That's the kind of session people talk about having.
Big effort. Rest is part of it.`,
  },
  // started before 9am
  early: {
    name: 'Early start',
    lines: `Done before most people found their socks.
The sun's barely up and you're already ahead.
Morning you is doing everyone a favour.
That's the day off to a good start.
First one in, and it's still early.
Breakfast tastes better after that.
The rest of the day is downhill from here, in the good way.
You beat the day to it.
Early and earned.
Hard thing first. Smart.
The quiet hours are yours.
One session up before the world gets loud.
Your alarm clock feels appreciated.
Good morning indeed.`,
  },
  // the last study slot of the day
  last: {
    name: 'Last slot of the day',
    lines: `Last one done. Close the books.
That's a wrap for today.
You finished the day the way you planned it.
Lights down soon. You've earned it.
The evening is officially yours.
Nothing left on the list that can't wait.
Strong finish.
You can stop now. Really.
Today is complete. Go and be a person.
Last slot, and you still showed up.
Sleep will do the rest of the work.
Good day. Put it away.
That's the last study slot, done.
Now for the most important subject: sleep.`,
  },
  // the first session after a day or more off
  back: {
    name: 'Back after a break',
    lines: `Good to have you back.
Picked up right where you left off.
The first one back is the heaviest. You lifted it.
Breaks end. This one ended well.
Restarting is a skill, and you have it.
And just like that, you're moving again.
Nothing was lost. Here you are.
The best time to come back was now.
Rust: gone.
You came back. That matters more than never stopping.
Engines on again.
A day off, then a day on. That's how it works.
Welcome back to orbit.
Starting again takes nerve. Nice one.`,
  },
  // a chapter you have marked mistakes in, or have needed several sittings for
  tough: {
    name: 'Tough chapter',
    lines: `That chapter fights back. So do you.
Not an easy one, and you stayed.
Slow going still goes.
Difficult is where the marks are.
You chose the hard one. Good choice.
It makes a bit more sense than it did before.
Stubborn chapter meets stubborn student.
Confusion is what learning feels like from the inside.
You didn't skip it. That's rare.
This is the one you'll be glad about in the exam.
Hard now, familiar soon.
It gave you trouble and you gave it time.
Another round with the tricky one, and you're still standing.
Every pass takes a corner off it.`,
  },
  // lectures or worksheet finished
  chapter: {
    name: 'Finished chapter work',
    lines: `Finished. Say it out loud, it feels good.
That one's behind you now.
From blank page to done.
Start to finish, all you.
That chapter knows your name now.
Closed, and closed properly.
One less thing between you and ready.
You didn't leave this one half done.
That's a whole chunk of the syllabus, handled.
Done is a beautiful word.
You'll open this in revision and smile.
Another piece in place.
The end of a chapter, in every sense.
Remember when this one looked long?
Finished things feel lighter. Notice it.
That's what following through looks like.
Tick. A big one.
You could teach the start of this by now.`,
  },
  paper: {
    name: 'Finished paper',
    lines: `A full paper, done. That's real practice.
The real thing will feel a bit more familiar now.
You just rehearsed for the big day.
Whatever the score, you're better than you were before it.
Every paper takes some of the surprise out of the next one.
Pens down. Well done.
Exam conditions fear you slightly.
That's one the examiners can't use against you.
Marks come from papers like this one.
Mistakes made today are cheap. Collect them.
You did the thing most people put off.
Now for the best part: seeing what to fix.`,
  },
  homework: {
    name: 'Finished homework',
    lines: `Off your plate.
Handled. Your bag feels lighter.
Done, and nobody had to chase you.
That's one less tab open in your head.
Finished before it became a problem.
Your teacher will never know how smooth that was.
That homework: zero. You: one.
In the done pile, where it belongs.
You can stop thinking about it now.
Sorted. What a relief.`,
  },
  // all of the day's planned hours reached: always says it's fine to stop
  goal: {
    name: "Day's hours reached",
    lines: `That's everything you planned. You can stop here.
Today's hours: done. The rest is yours.
Plan made, plan kept. Go and rest.
Enough is enough, in the best way.
Full marks for today. Now put it down.
You did what you set out to do. Time to switch off.
The day is won. Enjoy what's left of it.
Every planned hour, done. Nothing more needed.
This is the finish line. You're allowed to sit down.
You're done. Extra hours can wait for tomorrow.
Today's orbit is complete. Coast from here.
That's a full day's work. Rest counts too.
Goal reached. Go and see some sky.
You've done enough today. That's a fact.
All of it. Every hour. Now be lazy, properly.
Well done. Tomorrow you'll be glad you rested tonight.`,
  },
  // a study streak milestone
  streak: {
    name: 'Study streak',
    lines: `This isn't luck any more. It's a habit.
Day after day after day. It shows.
Look back at day one. You've come a long way.
You built this one day at a time.
That's what people mean by discipline.
Some days were easy, some weren't. You did both kinds.
A streak is just a decision, repeated.
Quite the run.
This is who you are now, apparently.
All those ordinary days made something.
You kept coming back.
You made every link in this chain.
Rest days included. Smart pacing.
Hard to start, and look at you now.
You're the reliable one.
It gets easier from here. You've proved that.`,
  },
  // a habit streak milestone
  habit: {
    name: 'Habit streak',
    lines: `It's starting to run by itself.
Small thing, done often. Powerful.
Your habit has a habit.
You barely had to think about it, did you?
That's how it sticks.
Little and often wins again.
Look at that, a routine.
Tiny effort, long memory.
Automatic is the goal, and you're close.
Same time tomorrow?`,
  },
  // a set of places explored
  set: {
    name: 'A set of places',
    lines: `Every last one. The map is brighter for it.
You studied your way across all of that.
That whole corner of space knows you now.
Collected, one session at a time.
Nobody gives you these. You flew there.
A full set. Very satisfying.
The ship's log has a gold page.
All those hours went somewhere. Several places, in fact.
Space is big. You just made it a bit smaller.
Done here. The next set is waiting whenever you are.
Every stop on that list was real work.
That one took patience, and you had it.`,
  },
  // subjects, used now and then in place of a general phrase
  chem: { name: 'Chemistry', lines: `Activation energy: overcome.
Bonds formed. The strong kind.
Your effort is not the limiting reagent.
That reaction went to completion.
Equilibrium shifted towards you.
No catalyst needed. Just you.` },
  phys: { name: 'Physics', lines: `Work done. You can check the definition.
An object in motion stays in motion. That's you.
Net force: positive.
Potential turned into something kinetic.
Resistance was measured, then ignored.
Your momentum is conserved.` },
  math: { name: 'Maths', lines: `You're trending upwards, and the gradient is positive.
Summed over time, this gets big.
Proof by doing it.
Another term in a series that converges on ready.
Probability of regretting that session: about zero.
Your progress is a strictly increasing function.` },
  econ: { name: 'Economics', lines: `Opportunity cost: worth it.
High return on that investment.
Supply of effort meets demand.
Marginal gains, properly understood.
Scarce time, well allocated.
Your comparative advantage is showing.` },
};
for (const g of Object.values(PRAISE)) g.lines = g.lines.split('\n');

