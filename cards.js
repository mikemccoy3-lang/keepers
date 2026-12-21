// Starter cards. Row format: [title, idea, source].
// IDs come from position, so only ever ADD rows to the end of a topic.
(() => {
  const DECK = {
    Fitness: [
      ["Muscle is a savings account", "Adults lose muscle with age unless they give the body a reason to keep it. Lifting is the reason. Every session is a deposit you draw on later, when stairs, luggage and falls start to matter.", "General principle: strength training and aging"],
      ["The weekly minimum", "Aim for 150 minutes of moderate movement a week, plus two days that work your major muscles. That is about 22 minutes a day. A brisk walk counts.", "CDC physical activity guidelines for adults"],
      ["Use the talk test", "At a moderate pace you can talk but not sing. At a vigorous pace you can only get out a few words. No watch or heart rate zone needed.", "CDC, measuring activity intensity"],
      ["The hotel room five", "Squat, push-up, split squat, plank, and a loaded carry with your suitcase. Three rounds. No gym, no excuse, about 20 minutes.", "Starter card"],
      ["Protein at every meal", "Older muscle responds less strongly to small doses of protein. Spreading a solid serving across breakfast, lunch and dinner works better than saving it all for a big steak at night. If you have kidney disease, ask your doctor first.", "General principle: protein and aging"],
      ["Add a little, often", "Your body adapts to what you ask of it. One more rep, five more pounds, or a slower descent. Small increases you can repeat beat a heroic session that costs you a week.", "Progressive overload"],
      ["Walk after you eat", "Ten to fifteen minutes of easy walking after a meal helps blunt the rise in blood sugar. It is the easiest workout you will ever schedule, because dinner already reminds you.", "General principle: post-meal walking"],
      ["Practice standing on one leg", "Balance fades quietly until the day you need it. Stand on one leg while you brush your teeth, near the counter. Switch legs at the halfway mark.", "Starter card"],
      ["Order first, look later", "At a restaurant, decide on protein and a vegetable before you open the menu. The menu is written to change your mind. Walk in with it already made up.", "Starter card"],
      ["Never miss twice", "One missed workout is life. Two is the start of a new habit. When you miss, make the next one short and certain, even if it is only ten minutes.", "Common habit rule"]
    ],
    Habits: [
      ["Make a when-then plan", "\"I'll exercise more\" is a wish. \"When I set down my bag at the hotel, then I change into gym clothes\" is a plan. Tying an action to a specific moment makes follow-through much more likely.", "Peter Gollwitzer, implementation intentions"],
      ["Shrink it until it's silly", "On your worst day, what version could you still do? One push-up. One sentence. Start there. Showing up is the habit. The size can grow later.", "Starter card"],
      ["Stack it on something solid", "New habits stick best when they ride on old ones. After I pour my coffee, I write down the one thing that matters today. The coffee does the remembering.", "Habit stacking"],
      ["Design beats discipline", "Put the thing you want to do in your path and the thing you don't in another room. You will lose fewer arguments with yourself if you have fewer of them.", "General principle: environment design"],
      ["Habits take longer than 21 days", "In one well-known study, a new habit took about 66 days on average to feel automatic, and the range ran from 18 to 254. If week four still feels like work, nothing is wrong.", "Phillippa Lally and colleagues, 2009"],
      ["Get it out of your head", "Your brain is good at having ideas and bad at storing them. Capture the thought in one trusted place the moment it shows up, then go back to what you were doing.", "General principle: capture"],
      ["Work with a visible clock", "Set a timer for 20 minutes and do one thing. A visible end makes starting easier, and starting is usually the hard part.", "Starter card"],
      ["Decide tomorrow, tonight", "Write down the first task for tomorrow before you stop today. Morning you should be following instructions, not holding a meeting.", "Starter card"],
      ["Finish before you start", "A half-built thing pays nothing. Before you begin something new, ask what one step would get the last one across the line.", "Starter card"],
      ["Reward it right away", "The payoff for most good habits is months out, and your brain wants it now. Add something small and immediate: check the box, play the song, say \"that's done\" out loud.", "General principle: immediate rewards"]
    ],
    Money: [
      ["Pay yourself first", "Money that sits in checking gets spent. Move savings out automatically on payday, before you see it, and live on what is left.", "Classic personal finance rule"],
      ["The rule of 72", "Divide 72 by the yearly rate to estimate how many years it takes money to double. At 6 percent, about 12 years. It works on debt too: at 24 percent, what you owe doubles in about 3.", "Rule of 72"],
      ["Freedom is a spending number", "How soon work becomes optional depends as much on what you spend as on what you have. Every regular expense you cut lowers the finish line and speeds you toward it.", "General principle: financial independence"],
      ["Revenue is not profit", "A $1,000 job that takes $400 in materials and 30 hours pays $20 an hour, before tax. Price from what you keep, not from what they pay.", "Starter card"],
      ["Set tax aside the day you're paid", "Side income arrives with no tax taken out. Move a set share of each payment to a separate account the same day. It was never yours to spend.", "Starter card"],
      ["An emergency fund buys calm", "Cash for a few months of bills turns a disaster into an errand. Its real return is every bad decision you don't have to make in a hurry.", "General principle: emergency savings"],
      ["Know the rule of 55", "If you leave a job in or after the year you turn 55, you can often withdraw from that employer's 401(k) without the 10 percent early penalty. Income tax still applies, and plans differ, so check yours first.", "IRS exception for separation from service"],
      ["Sunk cost is already gone", "The money you spent is gone whether you continue or quit. Ask only this: knowing what I know today, would I start it now?", "Sunk cost fallacy"],
      ["Price the hours, not the thing", "Divide the price by what you take home in an hour. A $300 gadget at $30 an hour is ten hours of your life. Sometimes that's a bargain. Sometimes it isn't.", "Starter card"],
      ["Small recurring beats big once", "A $15 monthly subscription is $180 a year, every year, for something you may have forgotten. Read one statement line by line this month and cancel something.", "Starter card"]
    ],
    AI: [
      ["Brief it like a new hire", "A smart new hire still needs the goal, the audience, an example and what done looks like. So does AI. Most weak answers trace back to a thin brief.", "Starter card"],
      ["Show one good example", "Pasting in one sample of what you want often beats a paragraph describing it. Examples carry tone, length and format all at once.", "General principle: example-based prompting"],
      ["Confident is not correct", "AI can state a wrong fact in the same steady voice as a right one. Check names, numbers, quotes and laws against the original source before they leave your desk.", "General principle: AI hallucination"],
      ["Ask it to argue with you", "Try: \"What is the strongest case against this plan?\" You'll get more from a sparring partner than from a cheerleader.", "Starter card"],
      ["Automate what already works", "Automating a messy process gives you a faster mess. Do it by hand until the steps are boring, then hand over the boring part.", "Starter card"],
      ["Keep a human on the big calls", "Let AI draft, sort and summarize. Keep your name on anything that touches safety, money, health or somebody's job.", "Starter card"],
      ["Save the prompts that work", "When a prompt gives you a great result, save it with a note on what it's for. You're building a toolbox, not having a conversation.", "Starter card"],
      ["Ask for questions first", "End a big request with: \"Before you start, ask me what you need to know.\" Two minutes of questions can save an hour of fixing.", "Starter card"],
      ["Think before you paste", "Treat a chat box like an email to an outside company. Leave out passwords, customer details and anything your employer calls confidential, unless the tool is approved for it.", "Starter card"],
      ["Your experience is the edge", "Everyone can get the same tool. Few people know which problems in your field are worth solving. Decades of knowing where things go wrong is the part that can't be downloaded.", "Starter card"]
    ],
    Leadership: [
      ["Praise the catch", "When someone reports a problem, thank them before you fix it. The first reaction they get decides whether you hear about the next one.", "General principle: speak-up culture"],
      ["Go and look", "The report tells you what someone thought was worth writing down. Walk to where the work happens and watch for ten minutes. Then ask what gets in the way.", "Gemba, from the Toyota Production System"],
      ["Clear is kind", "Hinting at a problem feels polite, but it leaves people guessing. Say what you saw, why it matters, and what you need next. Then stop talking.", "Idea popularized by Brené Brown"],
      ["Ask why the smart person did it", "Most mistakes made sense to the person at the time. Find out what made the wrong choice look right, and you can fix it for everyone who comes next.", "General principle: human factors"],
      ["What you walk past, you approve", "People learn the real standard from what you ignore, not from the poster on the wall. If it matters, stop. If you never stop, it doesn't matter.", "Common leadership saying"],
      ["End with who and when", "A meeting without a name and a date next to each decision was just a conversation. Take the last three minutes to say both out loud.", "Starter card"],
      ["Speak last", "Once the boss gives an opinion, the room tends to agree with it. Ask everyone else first, starting with the newest person.", "Starter card"],
      ["Fix the system first", "If three different people make the same mistake, it isn't a people problem. Change the layout, the tool or the step before you schedule more training.", "General principle: systems thinking"],
      ["Give the reason", "People follow a rule while you're watching. They follow a reason when you're not. Explain what the rule prevents, with a real example if you have one.", "Starter card"],
      ["Run a premortem", "Before you launch, imagine it's six months from now and the project failed. Have everyone write down why. People will say things they'd never raise as an objection.", "Gary Klein, the premortem"]
    ],
    Marriage: [
      ["Five to one", "Couples who stay happy tend to have about five positive moments for every negative one, even during conflict. You can't avoid every rough patch. You can keep the account full.", "John Gottman's research"],
      ["Catch the small bids", "\"Look at that bird\" isn't about the bird. It's a small request for attention. Looking up is a yes, and those little yeses add up over the years.", "John Gottman, bids for connection"],
      ["Start softly", "How a hard talk begins has a lot to do with how it ends. Open with \"I feel\" and \"I need\" instead of \"you always.\"", "John Gottman, softened start-up"],
      ["Fix it or hear it?", "Before you offer a solution, ask: \"Do you want help with this, or do you want me to listen?\" It takes five seconds and saves the evening.", "Starter card"],
      ["Call before you're tired", "On the road, make the call before dinner, not after everything else is done. Give the best ten minutes of the evening, not the last ten.", "Starter card"],
      ["Ask a better question", "\"How was your day?\" gets \"fine.\" Try \"What was the best part?\" or \"What are you dreading tomorrow?\" Then ask one follow-up.", "Starter card"],
      ["Do something new together", "Couples who share new activities, not just pleasant ones, tend to feel closer. Keep the regular Friday spot, and once a month pick a place neither of you has been.", "Arthur Aron and colleagues, shared novelty"],
      ["Say the thank you out loud", "Long marriages run on work nobody mentions. Name one specific thing today: \"Thanks for handling the insurance call.\" Specific beats grand.", "Starter card"],
      ["Take twenty, then come back", "When your heart is pounding, you can't listen well. Say \"I need twenty minutes and I'll be back,\" and then really come back.", "John Gottman, flooding"],
      ["Get curious again", "After decades together it's easy to assume you know the answer. People keep changing. Ask your spouse what they want the next five years to look like, and don't answer for them.", "Starter card"]
    ],
    // For quotes the title is who said it and the idea is their exact words.
    Quotes: [
      ["Theodore Roosevelt", "It is not the critic who counts, not the man who points out how the strong man stumbled, or where the doer of deeds could have done better. The credit belongs to the man who is actually in the arena.", "Citizenship in a Republic, 1910"],
      ["Theodore Roosevelt", "Far and away the best prize that life offers is the chance to work hard at work worth doing.", "Labor Day speech, 1903"],
      ["Marcus Aurelius", "No longer talk at all about the kind of man that a good man ought to be, but be such.", "Meditations, book 10, translated by George Long"],
      ["Marcus Aurelius", "In the morning when thou risest unwillingly, let this thought be present: I am rising to the work of a human being.", "Meditations, book 5, translated by George Long"],
      ["Seneca", "It is not that we have a short space of time, but that we waste much of it.", "On the Shortness of Life, translated by John W. Basore"],
      ["Seneca", "We suffer more often in imagination than in reality.", "Moral Letters to Lucilius, letter 13"],
      ["Epictetus", "Men are disturbed, not by things, but by the principles and notions which they form concerning things.", "Enchiridion, chapter 5"],
      ["Henry David Thoreau", "If one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours.", "Walden, 1854"],
      ["Henry David Thoreau", "If you have built castles in the air, your work need not be lost; that is where they should be. Now put the foundations under them.", "Walden, 1854"],
      ["Ralph Waldo Emerson", "Nothing great was ever achieved without enthusiasm.", "Circles, 1841"],
      ["Frederick Douglass", "If there is no struggle, there is no progress.", "West India Emancipation speech, 1857"],
      ["Franklin D. Roosevelt", "The only thing we have to fear is fear itself.", "First inaugural address, 1933"],
      ["John F. Kennedy", "We choose to go to the moon in this decade and do the other things, not because they are easy, but because they are hard.", "Speech at Rice University, 1962"],
      ["Booker T. Washington", "Success is to be measured not so much by the position that one has reached in life as by the obstacles which he has overcome while trying to succeed.", "Up from Slavery, 1901"],
      ["William Ernest Henley", "I am the master of my fate:\nI am the captain of my soul.", "Invictus, 1875"],
      ["Rudyard Kipling", "If you can fill the unforgiving minute\nWith sixty seconds' worth of distance run,\nYours is the Earth and everything that's in it.", "If, 1910"],
      ["Alfred, Lord Tennyson", "To strive, to seek, to find, and not to yield.", "Ulysses, 1842"],
      ["Thomas Edison", "Genius is one percent inspiration, ninety-nine percent perspiration.", "Confirmed as his own in a 1927 letter"],
      ["Abraham Lincoln", "Always bear in mind that your own resolution to succeed is more important than any other one thing.", "Letter to Isham Reavis, 1855"],
      ["Benjamin Franklin", "Well done is better than well said.", "Poor Richard's Almanack, 1737"],
      ["Proverbs 27:17", "Iron sharpeneth iron; so a man sharpeneth the countenance of his friend.", "King James Bible"],
      ["Galatians 6:9", "Let us not be weary in well doing: for in due season we shall reap, if we faint not.", "King James Bible"],
      ["Henry Wadsworth Longfellow", "Let us, then, be up and doing,\nWith a heart for any fate.", "A Psalm of Life, 1838"],
      ["Lao Tzu", "The journey of a thousand li commenced with a single step.", "Tao Te Ching, chapter 64, translated by James Legge. A li is about a third of a mile."],
      ["Helen Keller", "Although the world is full of suffering, it is full also of the overcoming of it.", "Optimism, 1903"],
      ["Dwight D. Eisenhower", "Plans are worthless, but planning is everything.", "1957 speech, repeating a saying he heard in the Army"],
      ["William Shakespeare", "Our doubts are traitors,\nAnd make us lose the good we oft might win,\nBy fearing to attempt.", "Measure for Measure, act 1, scene 4"],
      ["Susan B. Anthony", "Failure is impossible.", "Speech in Baltimore, 1906"],
      ["Louis Pasteur", "Where observation is concerned, chance favors only the prepared mind.", "Lecture at the University of Lille, 1854"]
    ]
  };
  window.STARTER_CARDS = Object.entries(DECK).flatMap(([topic, rows]) =>
    rows.map(([title, idea, source], i) => ({ id: `${topic.toLowerCase()}-${i + 1}`, topic, title, idea, source, link: "" })));
})();
